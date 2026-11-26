use crate::db::DbState;
use rand::RngCore;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::oneshot;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BridgeStatus {
    pub running: bool,
    pub bind_addr: String,
    pub port: u16,
    pub token: String,
}

pub struct BridgeManager {
    pub running: bool,
    pub port: u16,
    pub token: String,
    shutdown_tx: Option<oneshot::Sender<()>>,
}

impl BridgeManager {
    pub fn new() -> Self {
        Self {
            running: false,
            port: 47821,
            token: generate_token(),
            shutdown_tx: None,
        }
    }

    pub fn status(&self) -> BridgeStatus {
        BridgeStatus {
            running: self.running,
            bind_addr: format!("127.0.0.1:{}", self.port),
            port: self.port,
            token: self.token.clone(),
        }
    }

    pub fn rotate_token(&mut self) -> String {
        self.token = generate_token();
        self.token.clone()
    }
}

pub struct BridgeState(pub Arc<Mutex<BridgeManager>>);

pub fn generate_token() -> String {
    let mut bytes = [0u8; 24];
    rand::thread_rng().fill_bytes(&mut bytes);
    hex::encode(bytes)
}

pub async fn start_bridge(
    app: AppHandle,
    bridge_state: Arc<Mutex<BridgeManager>>,
    port: Option<u16>,
) -> Result<BridgeStatus, String> {
    {
        let mgr = bridge_state.lock().map_err(|e| e.to_string())?;
        if mgr.running {
            return Ok(mgr.status());
        }
    }

    let target_port = port.unwrap_or(47821);
    let addr = format!("127.0.0.1:{}", target_port);
    let listener = TcpListener::bind(&addr)
        .await
        .map_err(|e| format!("Failed to bind localhost bridge on {}: {}", addr, e))?;
    let actual_port = listener.local_addr().map(|a| a.port()).unwrap_or(target_port);

    let (tx, mut rx) = oneshot::channel::<()>();
    let status = {
        let mut mgr = bridge_state.lock().map_err(|e| e.to_string())?;
        mgr.running = true;
        mgr.port = actual_port;
        mgr.shutdown_tx = Some(tx);
        mgr.status()
    };

    let state_clone = bridge_state.clone();
    tauri::async_runtime::spawn(async move {
        loop {
            tokio::select! {
                _ = &mut rx => {
                    break;
                }
                accept_res = listener.accept() => {
                    if let Ok((stream, _)) = accept_res {
                        let app_handle = app.clone();
                        let b_state = state_clone.clone();
                        tokio::spawn(async move {
                            handle_connection(stream, app_handle, b_state).await;
                        });
                    }
                }
            }
        }
        if let Ok(mut mgr) = state_clone.lock() {
            mgr.running = false;
            mgr.shutdown_tx = None;
        }
    });

    Ok(status)
}

pub fn stop_bridge(bridge_state: &Arc<Mutex<BridgeManager>>) -> Result<BridgeStatus, String> {
    let mut mgr = bridge_state.lock().map_err(|e| e.to_string())?;
    if let Some(tx) = mgr.shutdown_tx.take() {
        let _ = tx.send(());
    }
    mgr.running = false;
    Ok(mgr.status())
}

async fn handle_connection(
    mut stream: TcpStream,
    app: AppHandle,
    bridge_state: Arc<Mutex<BridgeManager>>,
) {
    let mut buf = vec![0u8; 65536];
    let n = match stream.read(&mut buf).await {
        Ok(n) if n > 0 => n,
        _ => return,
    };

    let req_str = String::from_utf8_lossy(&buf[..n]).to_string();
    let expected_token = bridge_state
        .lock()
        .map(|m| m.token.clone())
        .unwrap_or_default();

    let (status_code, body) = route_http_request(&req_str, &expected_token, |method, path, body_str| {
        let db_state = app.state::<DbState>();
        let db = db_state.0.lock().map_err(|e| e.to_string())?;
        dispatch_db_route(method, path, body_str, &db)
    });

    let status_text = match status_code {
        200 => "200 OK",
        400 => "400 Bad Request",
        401 => "401 Unauthorized",
        404 => "404 Not Found",
        _ => "500 Internal Server Error",
    };

    let resp_body = body.to_string();
    let resp = format!(
        "HTTP/1.1 {}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        status_text,
        resp_body.len(),
        resp_body
    );
    let _ = stream.write_all(resp.as_bytes()).await;
}

pub fn route_http_request<F>(req_str: &str, expected_token: &str, db_fn: F) -> (u16, Value)
where
    F: FnOnce(&str, &str, &str) -> Result<(u16, Value), String>,
{
    let (head, body_part) = req_str.split_once("\r\n\r\n").unwrap_or((req_str, ""));
    let mut lines = head.lines();
    let request_line = lines.next().unwrap_or("");
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("GET");
    let full_path = parts.next().unwrap_or("/");

    if method == "GET" && full_path == "/health" {
        return (
            200,
            json!({
                "ok": true,
                "service": "raven-studio-bridge",
                "env": crate::db::env_guard::EnvironmentGuard::env_name(),
                "stagingGuard": true
            }),
        );
    }

    // Strict Bearer Token Check for all /api/* endpoints
    let mut auth_ok = false;
    for line in lines {
        if let Some((k, v)) = line.split_once(':') {
            if k.trim().eq_ignore_ascii_case("authorization") {
                let val = v.trim();
                if let Some(tok) = val.strip_prefix("Bearer ") {
                    if tok.trim() == expected_token && !expected_token.is_empty() {
                        auth_ok = true;
                    }
                }
            }
        }
    }

    if !auth_ok {
        return (401, json!({ "error": "Unauthorized: invalid or missing Bearer token" }));
    }

    match db_fn(method, full_path, body_part.trim()) {
        Ok(res) => res,
        Err(err) => (500, json!({ "error": err })),
    }
}

fn dispatch_db_route(
    method: &str,
    full_path: &str,
    body_str: &str,
    db: &crate::db::DatabaseService,
) -> Result<(u16, Value), String> {
    let (path, query_str) = full_path.split_once('?').unwrap_or((full_path, ""));

    match (method, path) {
        ("GET", "/api/projects") => {
            let docs = db.list("documents")?;
            let summary: Vec<Value> = docs
                .into_iter()
                .map(|d| {
                    json!({
                        "id": d.get("id"),
                        "title": d.get("title"),
                        "type": d.get("type"),
                        "updatedAt": d.get("updated_at"),
                    })
                })
                .collect();
            Ok((200, json!({ "projects": summary })))
        }
        ("GET", "/api/knowledge") => {
            let nodes = db.list_knowledge_nodes(None, None)?;
            Ok((200, json!({ "nodes": nodes })))
        }
        ("GET", "/api/search") => {
            let q = query_str
                .split('&')
                .find_map(|kv| kv.strip_prefix("q="))
                .unwrap_or("");
            let hits = db.search_cross_link_targets(q)?;
            Ok((200, json!({ "results": hits })))
        }
        ("POST", "/api/staging/knowledge") => {
            let parsed: Value = serde_json::from_str(body_str)
                .map_err(|e| format!("Invalid JSON body: {e}"))?;
            let title = parsed
                .get("title")
                .and_then(|v| v.as_str())
                .unwrap_or("Agent Draft");
            let project_id = parsed.get("projectId").and_then(|v| v.as_str());
            let parent_id = parsed.get("parentId").and_then(|v| v.as_str());
            let node_type = parsed
                .get("nodeType")
                .and_then(|v| v.as_str())
                .unwrap_or("page");
            let content_json = parsed.get("contentJson").and_then(|v| v.as_str());

            // Staging Guard: Always force updated_by = "agent"
            let node = db.create_knowledge_node(
                project_id,
                parent_id,
                node_type,
                title,
                Some("🤖"),
                None,
                content_json,
                parsed.get("schemaJson"),
                parsed.get("propertiesJson"),
                "agent",
            )?;
            Ok((200, json!({ "success": true, "node": node })))
        }
        _ => Ok((404, json!({ "error": "Not found" }))),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::DatabaseService;
    use std::env;
    use std::fs;

    #[test]
    fn test_bridge_rejects_missing_or_wrong_token() {
        let req = "GET /api/projects HTTP/1.1\r\nHost: 127.0.0.1\r\nAuthorization: Bearer wrong\r\n\r\n";
        let (code, _) = route_http_request(req, "secret_123", |_, _, _| Ok((200, json!({}))));
        assert_eq!(code, 401);
    }

    #[test]
    fn test_bridge_staging_forces_agent_updated_by() {
        let dir = env::temp_dir().join(format!("raven_bridge_test_{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        let db = DatabaseService::init(&dir).unwrap();

        let body = r#"{"title":"n8n Lore Note","contentJson":"Generated note"}"#;
        let req = format!(
            "POST /api/staging/knowledge HTTP/1.1\r\nHost: 127.0.0.1\r\nAuthorization: Bearer secret_123\r\n\r\n{}",
            body
        );

        let (code, res) = route_http_request(&req, "secret_123", |m, p, b| {
            dispatch_db_route(m, p, b, &db)
        });
        assert_eq!(code, 200);
        assert_eq!(res["node"]["updated_by"], "agent");
        assert_eq!(res["node"]["title"], "n8n Lore Note");

        drop(db);
        let _ = fs::remove_dir_all(&dir);
    }
}

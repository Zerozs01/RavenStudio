pub mod bridge;
pub mod db;
pub mod ipc;
pub mod vault;

use bridge::{BridgeManager, BridgeState};
use db::{DatabaseService, DbState};
use ipc::raven_ipc_command;
use std::fs;
use std::sync::{Arc, Mutex};
use tauri::http::Response;
use tauri::Manager;
use vault::{VaultService, VaultState};

pub fn run() {
    let vault_service = VaultService::new();
    let vault_path = vault_service.vault_path.clone();

    let db_service = DatabaseService::init(&vault_path)
        .expect("FATAL: Failed to initialize DatabaseService (EnvironmentGuard or Pre-Migration Backup failed)");

    let vault_assets_vault = vault_path.clone();
    let vault_assets_raven = vault_path.clone();

    tauri::Builder::default()
        .manage(DbState(Mutex::new(db_service)))
        .manage(VaultState(Mutex::new(vault_service)))
        .manage(BridgeState(Arc::new(Mutex::new(BridgeManager::new()))))
        .invoke_handler(tauri::generate_handler![raven_ipc_command])
        // Custom protocol 1: vault:// (Windows WebView2 maps this to http://vault.localhost/)
        .register_uri_scheme_protocol("vault", move |_ctx, request| {
            let uri = request.uri().to_string();
            let decoded_path = extract_protocol_path(&uri, "vault");
            let target_file = vault_assets_vault.join(&decoded_path);

            serve_file_response(&target_file)
        })
        // Custom protocol 2: raven-asset:// (Windows WebView2 maps this to http://raven-asset.localhost/)
        .register_uri_scheme_protocol("raven-asset", move |_ctx, request| {
            let uri = request.uri().to_string();
            let decoded_path = extract_protocol_path(&uri, "raven-asset");
            // Example raven-asset://canvas/xyz/abc.png maps to .canvas_assets/xyz/abc.png
            let final_path = if decoded_path.starts_with("canvas/") {
                decoded_path.replacen("canvas/", ".canvas_assets/", 1)
            } else {
                decoded_path
            };
            let target_file = vault_assets_raven.join(&final_path);

            serve_file_response(&target_file)
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { .. } = event {
                if let Some(db_state) = window.try_state::<DbState>() {
                    if let Ok(db) = db_state.0.lock() {
                        if let Err(err) = db.create_backup(None) {
                            eprintln!("[AutoBackup] Shutdown backup failed: {}", err);
                        }
                    }
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("Error while running RavenStudio Tauri application");
}

fn serve_file_response(target_file: &std::path::Path) -> Response<Vec<u8>> {
    if target_file.exists() && target_file.is_file() {
        match fs::read(target_file) {
            Ok(bytes) => {
                let mime = get_mime_type(target_file);
                Response::builder()
                    .header("Access-Control-Allow-Origin", "*")
                    .header("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS")
                    .header("Access-Control-Allow-Headers", "*")
                    .header("Cross-Origin-Resource-Policy", "cross-origin")
                    .header("Timing-Allow-Origin", "*")
                    .header("Content-Type", mime)
                    .body(bytes)
                    .unwrap()
            }
            Err(_) => Response::builder()
                .status(500)
                .header("Access-Control-Allow-Origin", "*")
                .header("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS")
                .header("Access-Control-Allow-Headers", "*")
                .header("Cross-Origin-Resource-Policy", "cross-origin")
                .body(Vec::new())
                .unwrap(),
        }
    } else {
        Response::builder()
            .status(404)
            .header("Access-Control-Allow-Origin", "*")
            .header("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS")
            .header("Access-Control-Allow-Headers", "*")
            .header("Cross-Origin-Resource-Policy", "cross-origin")
            .body(Vec::new())
            .unwrap()
    }
}

fn extract_protocol_path(uri: &str, scheme: &str) -> String {
    let http_prefix = format!("http://{}.localhost/", scheme);
    let https_prefix = format!("https://{}.localhost/", scheme);
    let scheme_prefix = format!("{}://", scheme);

    let raw = uri
        .strip_prefix(&http_prefix)
        .or_else(|| uri.strip_prefix(&https_prefix))
        .or_else(|| uri.strip_prefix(&scheme_prefix))
        .unwrap_or(uri);
    let raw = raw.strip_prefix("localhost/").unwrap_or(raw);
    let raw = raw.trim_start_matches('/');
    let raw = raw.split('?').next().unwrap_or(raw);
    let raw = raw.split('#').next().unwrap_or(raw);

    urlencoding_decode(raw)
}

fn urlencoding_decode(s: &str) -> String {
    let mut bytes = Vec::with_capacity(s.len());
    let raw = s.as_bytes();
    let mut i = 0;
    while i < raw.len() {
        if raw[i] == b'%' && i + 2 < raw.len() {
            if let Ok(hex_str) = std::str::from_utf8(&raw[i + 1..i + 3]) {
                if let Ok(val) = u8::from_str_radix(hex_str, 16) {
                    bytes.push(val);
                    i += 3;
                    continue;
                }
            }
        }
        bytes.push(raw[i]);
        i += 1;
    }
    String::from_utf8_lossy(&bytes).into_owned()
}

fn get_mime_type(path: &std::path::Path) -> &'static str {
    match path.extension().and_then(|s| s.to_str()).unwrap_or("") {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "svg" => "image/svg+xml",
        "mp4" => "video/mp4",
        "mp3" => "audio/mpeg",
        "pdf" => "application/pdf",
        "json" => "application/json",
        _ => "application/octet-stream",
    }
}

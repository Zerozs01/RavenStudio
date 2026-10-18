pub mod db;
pub mod ipc;
pub mod vault;

use db::{DatabaseService, DbState};
use ipc::raven_ipc_command;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::http::Response;
use vault::{VaultService, VaultState};

pub fn run() {
    let vault_service = VaultService::new();
    let vault_path = vault_service.vault_path.clone();

    let db_service = DatabaseService::init(&vault_path).unwrap_or_else(|e| {
        eprintln!("[DB Error] Failed to initialize SQLite: {}", e);
        DatabaseService::init(&PathBuf::from(".")).expect("Fallback database failed")
    });

    let vault_assets_vault = vault_path.clone();
    let vault_assets_raven = vault_path.clone();

    tauri::Builder::default()
        .manage(DbState(Mutex::new(db_service)))
        .manage(VaultState(Mutex::new(vault_service)))
        .invoke_handler(tauri::generate_handler![raven_ipc_command])
        // Custom protocol 1: vault://
        .register_uri_scheme_protocol("vault", move |_ctx, request| {
            let uri = request.uri().to_string();
            let path_part = uri
                .trim_start_matches("vault://")
                .trim_start_matches("localhost/")
                .trim_start_matches('/');

            let decoded_path = urlencoding_decode(path_part);
            let target_file = vault_assets_vault.join(&decoded_path);

            serve_file_response(&target_file)
        })
        // Custom protocol 2: raven-asset://
        .register_uri_scheme_protocol("raven-asset", move |_ctx, request| {
            let uri = request.uri().to_string();
            let path_part = uri
                .trim_start_matches("raven-asset://")
                .trim_start_matches("localhost/")
                .trim_start_matches('/');

            let decoded_path = urlencoding_decode(path_part);
            // Example raven-asset://canvas/xyz/abc.png maps to .canvas_assets/xyz/abc.png
            let final_path = if decoded_path.starts_with("canvas/") {
                decoded_path.replacen("canvas/", ".canvas_assets/", 1)
            } else {
                decoded_path
            };
            let target_file = vault_assets_raven.join(&final_path);

            serve_file_response(&target_file)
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
                    .header("Content-Type", mime)
                    .body(bytes)
                    .unwrap()
            }
            Err(_) => Response::builder().status(500).body(Vec::new()).unwrap(),
        }
    } else {
        Response::builder().status(404).body(Vec::new()).unwrap()
    }
}

fn urlencoding_decode(s: &str) -> String {
    url::form_urlencoded::parse(s.as_bytes())
        .map(|(k, _)| k.into_owned())
        .collect::<Vec<_>>()
        .join("")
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

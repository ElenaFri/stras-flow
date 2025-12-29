// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use axum::{
    Router,
    routing::get_service,
};
use std::{net::SocketAddr, path::PathBuf};
use tower_http::services::ServeDir;

#[tokio::main]
async fn main() {
    // Démarrer le serveur web en arrière-plan
    tokio::spawn(async {
        start_web_server().await;
    });

    // Attendre un peu que le serveur démarre
    tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;

    // Lancer l'application Tauri
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

async fn start_web_server() {
    // Obtenir le chemin du build web
    let exe_dir = std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|p| p.to_path_buf()))
        .unwrap_or_else(|| PathBuf::from("."));
    
    let static_dir = exe_dir.join("web");

    // Créer le serveur Axum pour servir les fichiers statiques
    let app = Router::new()
        .nest_service("/", get_service(ServeDir::new(static_dir)));

    let addr = SocketAddr::from(([127, 0, 0, 1], 3456));
    
    println!("Web server listening on http://{}", addr);
    
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Failed to bind server");
    
    axum::serve(listener, app)
        .await
        .expect("Failed to start server");
}

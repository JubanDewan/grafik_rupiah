use serde::Serialize;
use tauri::AppHandle;

#[derive(Serialize)]
struct RuntimeInfo {
    platform: &'static str,
    version: &'static str,
    mobile: bool,
}

#[tauri::command]
async fn app_runtime_info() -> Result<RuntimeInfo, String> {
    Ok(RuntimeInfo {
        platform: std::env::consts::OS,
        version: env!("CARGO_PKG_VERSION"),
        mobile: cfg!(mobile),
    })
}

#[tauri::command]
async fn exit_app(app: AppHandle) -> Result<(), String> {
    app.exit(0);
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![app_runtime_info, exit_app])
        .run(tauri::generate_context!())
        .expect("failed to run Grafik Rupiah Tauri application");
}

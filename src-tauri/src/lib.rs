// Sabora desktop shell (Tauri 2). The whiteboard itself is the web
// frontend in `index.html` + `src/`; boards persist in the webview's
// localStorage under the preserved `sabora-v1` key. The only native
// commands are the board export/import file transfer, so moving boards
// between the old browser version and this app uses real save/open
// dialogs instead of webview downloads.

use std::path::PathBuf;

/// Write the exported boards JSON to the path the user picked in the
/// save dialog. The frontend builds and validates the file contents.
#[tauri::command]
fn export_boards(path: String, contents: String) -> Result<(), String> {
    std::fs::write(PathBuf::from(path), contents).map_err(|e| e.to_string())
}

/// Read a boards file the user picked in the open dialog. The frontend
/// parses and validates it before merging anything.
#[tauri::command]
fn import_boards(path: String) -> Result<String, String> {
    std::fs::read_to_string(PathBuf::from(path)).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![export_boards, import_boards])
        .run(tauri::generate_context!())
        .expect("error while running Sabora");
}

use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager};

const ROM_FILE: &str = "Pokemon_Blanche_FR_ALYA.nds";

fn embedded_rom_path(app: &AppHandle) -> Result<PathBuf, String> {
    let resource_dir = app
        .path()
        .resource_dir()
        .map_err(|e| format!("Dossier resources introuvable: {e}"))?;

    let candidates = [
        resource_dir.join("resources").join("roms").join(ROM_FILE),
        resource_dir.join("roms").join(ROM_FILE),
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("resources")
            .join("roms")
            .join(ROM_FILE),
    ];

    candidates
        .into_iter()
        .find(|p| p.is_file())
        .ok_or_else(|| format!("ROM embarquée introuvable: {ROM_FILE}"))
}

#[tauri::command]
pub fn export_embedded_rom(app: AppHandle, destination_path: String) -> Result<u64, String> {
    let source = embedded_rom_path(&app)?;
    let bytes = fs::copy(&source, &destination_path)
        .map_err(|e| format!("Export de la ROM impossible: {e}"))?;
    Ok(bytes)
}

#[tauri::command]
pub fn embedded_rom_info(app: AppHandle) -> Result<String, String> {
    let source = embedded_rom_path(&app)?;
    let metadata = fs::metadata(&source)
        .map_err(|e| format!("Lecture de la ROM impossible: {e}"))?;
    Ok(format!("{}|{}", ROM_FILE, metadata.len()))
}
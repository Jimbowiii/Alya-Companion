use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{fs, io::Read, path::{Path, PathBuf}};
use tauri::{path::BaseDirectory, AppHandle, Manager};
use tauri_plugin_fs::FsExt;

#[derive(Debug, Clone, Deserialize)]
struct SurfPatchManifest {
    patches: Vec<SurfPatch>,
}

#[derive(Debug, Clone, Deserialize)]
struct SurfPatch {
    id: String,
    name: String,
    patch_file: String,
    patch_sha256: String,
    expected_source_sha256: Option<String>,
    expected_output_sha256: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MobileSurfPatchResult {
    pub patch_id: String,
    pub patch_name: String,
    pub output_path: String,
    pub output_sha256: String,
    pub source_sha256: String,
}

fn sha256_file(path: &Path) -> Result<String, String> {
    let mut file = fs::File::open(path)
        .map_err(|e| format!("Impossible d'ouvrir {}: {e}", path.display()))?;
    let mut hasher = Sha256::new();
    let mut buffer = vec![0u8; 1024 * 1024];
    loop {
        let read = file.read(&mut buffer)
            .map_err(|e| format!("Lecture impossible pour {}: {e}", path.display()))?;
        if read == 0 { break; }
        hasher.update(&buffer[..read]);
    }
    Ok(format!("{:x}", hasher.finalize()))
}

fn surf_resource_path(app: &AppHandle, relative: &str) -> Result<PathBuf, String> {
    app.path()
        .resolve(
            format!("resources/surf/{relative}"),
            BaseDirectory::Resource,
        )
        .map_err(|e| format!("Ressource Surf introuvable ({relative}): {e}"))
}

fn load_manifest(app: &AppHandle) -> Result<SurfPatchManifest, String> {
    let manifest_path = surf_resource_path(app, "patches.json")?;
    let raw = app
        .fs()
        .read_to_string(&manifest_path)
        .map_err(|e| format!("Lecture du manifeste Surf impossible: {e}"))?;

    serde_json::from_str::<SurfPatchManifest>(&raw)
        .map_err(|e| format!("Manifeste Surf invalide: {e}"))
}

fn materialize_patch_resource(
    app: &AppHandle,
    patch_file: &str,
    work_dir: &Path,
) -> Result<PathBuf, String> {
    let bundled_path = surf_resource_path(app, patch_file)?;
    let bytes = app
        .fs()
        .read(&bundled_path)
        .map_err(|e| format!("Lecture du patch Surf impossible ({patch_file}): {e}"))?;

    let file_name = Path::new(patch_file)
        .file_name()
        .ok_or_else(|| format!("Nom de patch Surf invalide: {patch_file}"))?;

    let local_path = work_dir.join(file_name);
    fs::write(&local_path, bytes)
        .map_err(|e| format!("Copie locale du patch Surf impossible: {e}"))?;

    Ok(local_path)
}

#[tauri::command]
pub async fn mobile_surf_hash_file(path: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || sha256_file(Path::new(&path)))
        .await
        .map_err(|e| format!("Tache SHA-256 interrompue: {e}"))?
}

#[tauri::command]
pub async fn mobile_surf_apply_patch(
    app: AppHandle,
    source_path: String,
    patch_id: String,
) -> Result<MobileSurfPatchResult, String> {
    let source_path = PathBuf::from(source_path);
    let app_for_task = app.clone();

    tauri::async_runtime::spawn_blocking(move || {
        if !source_path.is_file() {
            return Err("Backup ROM original introuvable. Resélectionne ta ROM.".to_string());
        }

        let manifest = load_manifest(&app_for_task)?;
        let patch = manifest.patches.into_iter()
            .find(|p| p.id == patch_id)
            .ok_or_else(|| format!("Profil Surf inconnu: {patch_id}"))?;

        let source_hash = sha256_file(&source_path)?;
        if let Some(expected) = patch.expected_source_sha256.as_deref() {
            if !expected.is_empty() && !source_hash.eq_ignore_ascii_case(expected) {
                return Err(format!(
                    "ROM incompatible avec ce profil Surf. SHA-256 attendu: {expected}; obtenu: {source_hash}"
                ));
            }
        }

        let work_dir = app_for_task.path().app_data_dir()
            .map_err(|e| format!("Dossier ALYA inaccessible: {e}"))?
            .join("surf-mobile");
        fs::create_dir_all(&work_dir)
            .map_err(|e| format!("Création du dossier Surf impossible: {e}"))?;

        let patch_path = materialize_patch_resource(
            &app_for_task,
            &patch.patch_file,
            &work_dir,
        )?;

        let patch_hash = sha256_file(&patch_path)?;
        if !patch_hash.eq_ignore_ascii_case(&patch.patch_sha256) {
            let _ = fs::remove_file(&patch_path);
            return Err(format!("Patch Surf corrompu: {}", patch.patch_file));
        }
        let output_path = work_dir.join("patched-output.nds");
        let _ = fs::remove_file(&output_path);

        let decode_result = oxidelta::io::decode_file(&source_path, &patch_path, &output_path)
            .map_err(|e| format!("Application xdelta impossible: {e}"));
        let _ = fs::remove_file(&patch_path);
        decode_result?;

        let output_hash = sha256_file(&output_path)?;
        if let Some(expected) = patch.expected_output_sha256.as_deref() {
            if !expected.is_empty() && !output_hash.eq_ignore_ascii_case(expected) {
                let _ = fs::remove_file(&output_path);
                return Err(format!(
                    "Le résultat du patch ne correspond pas au SHA-256 attendu. Attendu: {expected}; obtenu: {output_hash}"
                ));
            }
        }

        Ok(MobileSurfPatchResult {
            patch_id: patch.id,
            patch_name: patch.name,
            output_path: output_path.to_string_lossy().into_owned(),
            output_sha256: output_hash,
            source_sha256: source_hash,
        })
    })
    .await
    .map_err(|e| format!("Tache Surf interrompue: {e}"))?
}

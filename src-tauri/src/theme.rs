use super::*;
use quick_xml::{Reader, events::Event};
use std::io::Write;
use std::sync::Mutex;

const OLD: &str = "AlyArchetype.zip";
const OLD_COPY: &str = "AlyArchetype.backup.zip";
static SWITCH: Mutex<()> = Mutex::new(());

pub(super) fn version(text: &str) -> Result<String,String> {
    let v = normalize_version(text.trim_start_matches('\u{feff}'));
    numeric_version(&v).filter(|n| n.iter().any(|&v| v != 0))
        .map(|_| v).ok_or_else(|| "Version ALYA Theme invalide.".into())
}

fn xml_version(xml: &str) -> Result<Option<String>,String> {
    let mut reader = Reader::from_str(xml);
    loop {
        match reader.read_event().map_err(|e| e.to_string())? {
            Event::Start(root) | Event::Empty(root) if root.name().as_ref() == b"resource" => {
                let attr = root.try_get_attribute("version").map_err(|e| e.to_string())?;
                return Ok(attr.map(|a| String::from_utf8_lossy(&a.value).into_owned()));
            }
            Event::Decl(_) | Event::Comment(_) | Event::Text(_) => (),
            _ => return Err("info.xml invalide.".into()),
        }
    }
}

pub(super) fn read_zip_version(path: &Path) -> Result<String,String> {
    let file = File::open(path).map_err(|e|e.to_string())?;
    let mut archive = ZipArchive::new(file).map_err(|e|format!("Archive ALYA Theme invalide · {e}"))?;
    let mut text = String::new();
    archive.by_name("info.xml").map_err(|_|"info.xml absent à la racine")?
        .take(1048576).read_to_string(&mut text).map_err(|e|e.to_string())?;
    let fallback = xml_version(text.trim_start_matches('\u{feff}'))?;
    let result = match archive.by_name("version.txt") {
        Ok(mut entry) => {
            if entry.size() > 128 { return Err("version.txt trop long".into()); }
            text.clear();
            entry.read_to_string(&mut text).map_err(|e|e.to_string())?;
            version(&text)
        }
        Err(zip::result::ZipError::FileNotFound) => version(&fallback.ok_or("Version absente de info.xml")?),
        Err(e) => Err(e.to_string()),
    };
    result
}

fn store(mods: &Path) -> PathBuf {
    mods.parent().unwrap().join("ALYA-Backups")
}

pub(super) fn backup(mods: &Path) -> Option<PathBuf> {
    let mut folders: Vec<_> = fs::read_dir(store(mods)).into_iter().flatten()
        .filter_map(Result::ok).map(|d| d.path()).filter(|p|p.is_dir()).collect();
    folders.sort();
    folders.into_iter().rev().flat_map(|p|[p.join(ALYARCHETYPE_ASSET),p.join(OLD),p.join(OLD_COPY)])
        .chain([mods.join(OLD_COPY)]).find(|p|p.is_file())
}

pub(super) fn legacy(mods: &Path) -> bool {
    mods.join(OLD).is_file() || mods.join(OLD_COPY).is_file()
}

pub(super) fn installed(mods: &Path) -> Option<String> {
    [ALYARCHETYPE_ASSET,OLD].into_iter().map(|n|mods.join(n)).find(|p|p.is_file())
        .and_then(|p|read_zip_version(&p).ok())
}

// Prepare on the same volume before moving any active file. Never unpack the mod.
pub(super) fn switch(mods:&Path, source:&Path, expected:Option<&str>) -> Result<String,String> {
    let _guard = SWITCH.lock().map_err(|_|"Opération interrompue")?;
    ensure_game_closed()?;
    let root = store(mods);
    fs::create_dir_all(&root).map_err(|e|e.to_string())?;
    let mut staged = tempfile::NamedTempFile::new_in(&root).map_err(|e|e.to_string())?;
    std::io::copy(&mut File::open(source).map_err(|e|e.to_string())?,&mut staged).map_err(|e|e.to_string())?;
    staged.flush().map_err(|e|e.to_string())?;
    staged.as_file().sync_all().map_err(|e|e.to_string())?;
    let v = read_zip_version(staged.path())?;
    if let Some(tag) = expected {
        if v != tag {return Err(format!("Version du mod {v} différente du tag {tag}."));}
        if installed(mods).is_some_and(|local|version_is_newer(&local,tag)) {
            return Err("La version installée est plus récente.".into());
        }
    }
    let id = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e|e.to_string())?.as_nanos();
    let dir = root.join(format!("{id:030}"));
    fs::create_dir(&dir).map_err(|e|e.to_string())?;
    let mut moved = Vec::new();
    let result = (|| -> Result<(),String> {
        for name in [ALYARCHETYPE_ASSET,OLD,OLD_COPY] {
            let from=mods.join(name);
            if from.is_file() {
                let to=dir.join(name);
                fs::rename(&from,&to).map_err(|e|e.to_string())?;
                moved.push((from,to));
            }
        }
        staged.persist_noclobber(mods.join(ALYARCHETYPE_ASSET)).map_err(|e|e.to_string())?;
        Ok(())
    })();
    if let Err(e) = result {
        for (from,to) in moved.iter().rev() {
            if !from.exists() { let _ = fs::rename(to,from); }
        }
        return Err(format!("Installation interrompue · {e}. Sauvegardes dans {}",dir.display()));
    }
    if moved.is_empty() {let _ = fs::remove_dir(dir);}
    Ok(format!("ALYA Theme {v}"))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn fixture(path:&Path,txt:Option<&str>) {
        let mut writer=zip::ZipWriter::new(File::create(path).unwrap());
        let opts=zip::write::SimpleFileOptions::default();
        writer.start_file("info.xml",opts).unwrap();
        writer.write_all(br#"<resource version="1.5.8"/>"#).unwrap();
        if let Some(v)=txt {
            writer.start_file("version.txt",opts).unwrap();
            writer.write_all(v.as_bytes()).unwrap();
        }
        writer.finish().unwrap();
    }
    #[test]
    fn migrate_restore_and_reject_mismatch() {
        let temp=tempdir().unwrap();
        let mods=temp.path().join("mods");
        fs::create_dir(&mods).unwrap();
        let old=mods.join(OLD);
        let source=temp.path().join("download");
        fixture(&old,None);
        fixture(&mods.join(OLD_COPY),Some("1.5.7"));
        fixture(&source,Some("1.5.9"));
        assert_eq!(installed(&mods).unwrap(),"1.5.8");
        assert!(switch(&mods,&source,Some("1.5.10")).is_err());
        assert!(old.is_file());
        switch(&mods,&source,Some("1.5.9")).unwrap();
        assert_eq!(fs::read(mods.join(ALYARCHETYPE_ASSET)).unwrap(),fs::read(source).unwrap());
        assert!(!legacy(&mods));
        let copy=backup(&mods).unwrap();
        assert!(!copy.starts_with(&mods));
        assert!(copy.with_file_name(OLD_COPY).is_file());
        switch(&mods,&copy,None).unwrap();
        assert_eq!(installed(&mods).unwrap(),"1.5.8");
        assert!(!legacy(&mods));
    }
    #[test]
    fn actual_theme() {
        if let Ok(path)=std::env::var("ALYA_THEME_TEST") {
            assert_eq!(read_zip_version(Path::new(&path)).unwrap(),"1.5.9");
        }
    }
    #[test]
    fn versions() {
        assert_eq!(xml_version(r#"<?xml version="1.0"?><resource version="1.5.9"/>"#).unwrap().unwrap(),"1.5.9");
        assert_eq!(version("v1.5.9").unwrap(),"1.5.9");
        assert!(version("").is_err());
        assert!(version_is_newer("1.5.10","1.5.9"));
    }
}

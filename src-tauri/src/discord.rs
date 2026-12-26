// One user-initiated activity on the local Discord desktop client.
#[tauri::command]
pub async fn alya_presence(client: String, activity: String) -> Result<(), String> {
    #[cfg(not(windows))]
    { let _ = (client,activity); Err("Windows uniquement".into()) }
    #[cfg(windows)]
    { tauri::async_runtime::spawn_blocking(move || set(client,activity))
        .await.map_err(|e| e.to_string())? }
}

#[cfg(windows)]
fn set(client: String, activity: String) -> Result<(), String> {
    use serde_json::{json,Value};
    use std::{fs::{File,OpenOptions},io::{Read,Write},sync::Mutex};
    static ACTIVE: Mutex<Option<File>> = Mutex::new(None);
    fn packet(f: &mut File, code: u32, payload: Value) -> Result<Value,String> {
        let bytes = payload.to_string();
        let mut frame = code.to_le_bytes().to_vec();
        frame.extend_from_slice(&(bytes.len() as u32).to_le_bytes());
        frame.extend_from_slice(bytes.as_bytes());
        f.write_all(&frame).map_err(|e| e.to_string())?;
        let mut header = [0;8];
        f.read_exact(&mut header).map_err(|e| e.to_string())?;
        let size = u32::from_le_bytes([header[4],header[5],header[6],header[7]]) as usize;
        if size > 65536 || header[0] != 1 {return Err("Réponse Discord invalide".into());}
        let mut body = vec![0;size];
        f.read_exact(&mut body).map_err(|e| e.to_string())?;
        let response:Value=serde_json::from_slice(&body).map_err(|e| e.to_string())?;
        if response["evt"]=="ERROR" {return Err("Activité refusée par Discord".into());}
        Ok(response)
    }
    let mut slot = ACTIVE.try_lock().map_err(|_| "Discord occupé".to_string())?;
    *slot=None;
    if activity.is_empty(){return Ok(());}
    if !(16..=21).contains(&client.len()) || !client.bytes().all(|b| b.is_ascii_digit())
        || !["Disponible","Hunt","Breed","Raid","Poker","Farm","Absent"].contains(&activity.as_str()) {
        return Err("Application ou activité invalide".into());
    }
    let mut f=(0..10).find_map(|i|OpenOptions::new().read(true).write(true)
        .open(format!(r"\\.\pipe\discord-ipc-{}",i)).ok()).ok_or("Ouvre Discord sur ce PC")?;
    let hello=packet(&mut f,0,json!({"v":1,"client_id":client}))?;
    if hello["evt"]!="READY"{return Err("Discord indisponible".into());}
    let pid=std::process::id();
    packet(&mut f,1,json!({"cmd":"SET_ACTIVITY","nonce":pid.to_string(),
        "args":{"pid":pid,"activity":{"details":"ALYA Companion","state":activity}}}))?;
    *slot=Some(f);
    Ok(())
}

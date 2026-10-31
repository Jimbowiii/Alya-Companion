import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Disc3, Download, FolderOpen } from "lucide-react";

type FolderResult = {
  uri: string;
};

type InstallResult = {
  fileName: string;
  bytes: number;
};

const ROM_FILE = "Pokemon_Blanche_FR_ALYA.nds";
const ROM_ASSET = "alya-roms/Pokemon_Blanche_FR_ALYA.nds";

export function RomsMobilePage() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function installRom() {
    setMessage("");
    setBusy(true);

    try {
      const folder = await invoke<FolderResult>("mobile_pick_mod_folder");

      const result = await invoke<InstallResult>("mobile_install_packaged_mod", {
        treeUri: folder.uri,
        assetName: ROM_ASSET,
        fileName: ROM_FILE,
      });

      const mb = result?.bytes
        ? ` (${(result.bytes / 1024 / 1024).toFixed(1)} Mo)`
        : "";

      setMessage(`ROM installée : ${result?.fileName || ROM_FILE}${mb}`);
    } catch (error) {
      const text = String(error);
      if (!text.toLowerCase().includes("annul")) {
        setMessage(text);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mobile-page roms-mobile-page">
      <header className="mobile-page-header">
        <div>
          <span>UTILITIES</span>
          <h1>ROMs</h1>
          <p>ROMs embarquées dans ALYA Companion.</p>
        </div>
        <Disc3 size={24} />
      </header>

      <article className="mobile-card">
        <div className="mobile-card-title">
          <div>
            <small>ROM EMBARQUÉE</small>
            <h2>Pokémon Blanche FR ALYA</h2>
          </div>
          <Download size={22} />
        </div>

        <p>ROM embarquée dans la version Android.</p>

        <button
          type="button"
          className="primary"
          onClick={installRom}
          disabled={busy}
        >
          <FolderOpen size={16} />
          {busy ? "Installation..." : "Installer la ROM"}
        </button>

        {message && <div className="status-message">{message}</div>}
      </article>
    </section>
  );
}

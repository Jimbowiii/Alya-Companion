import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { save } from "@tauri-apps/plugin-dialog";
import { Download, Monitor } from "lucide-react";

const ROM_FILE = "Pokemon_Blanche_FR_ALYA.nds";

export function RomsPage() {
  const [size, setSize] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    invoke<string>("embedded_rom_info")
      .then((value) => {
        const [, rawSize] = value.split("|");
        setSize(Number(rawSize) || null);
      })
      .catch((error) => setMessage(String(error)));
  }, []);

  async function exportRom() {
    setMessage("");
    const destination = await save({
      title: "Exporter la ROM Pokémon Blanche FR ALYA",
      defaultPath: ROM_FILE,
      filters: [{ name: "ROM Nintendo DS", extensions: ["nds"] }],
    });

    if (!destination) return;

    setBusy(true);
    try {
      await invoke<number>("export_embedded_rom", { destinationPath: destination });
      setMessage("ROM exportée avec succès.");
    } catch (error) {
      setMessage(String(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <span>UTILITIES</span>
          <h1>ROMs</h1>
          <p>ROMs embarquées dans ALYA Companion.</p>
        </div>
        <Monitor size={24} />
      </header>

      <article className="card">
        <div className="card-title">
          <div>
            <small>POKÉMON</small>
            <h2>Pokémon Blanche FR ALYA</h2>
          </div>
          <Download size={22} />
        </div>

        <p>
          ROM embarquée dans la version PC
          {size ? ` · ${(size / 1024 / 1024).toFixed(1)} Mo` : ""}.
        </p>

        <button type="button" onClick={exportRom} disabled={busy}>
          <Download size={16} />
          {busy ? "Export..." : "Exporter la ROM"}
        </button>

        {message && <div className="status-message">{message}</div>}
      </article>
    </section>
  );
}
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  Check,
  Download,
  FolderOpen,
  Import,
  Package,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import {
  MOBILE_MODS,
  type MobileModEntry,
  type MobileModPart,
} from "../mobileModsCatalog";

import { STORAGE_KEY, type MobileTheme } from "../useMobileTheme";

type FolderResult = { uri: string };
type InstallResult = { fileName: string; bytes: number };

async function pickTargetFolder() {
  return invoke<FolderResult>("mobile_pick_mod_folder");
}
async function listTargetFolder(treeUri: string) {
  return invoke<string[]>("mobile_list_mod_folder", { treeUri });
}
async function installRemote(treeUri: string, part: MobileModPart) {
  if (!part.url) throw new Error("URL absente.");
  return invoke<InstallResult>("mobile_download_mod_to_folder", {
    treeUri,
    url: part.url,
    fallbackFileName: part.fallbackName,
  });
}
async function installAsset(treeUri: string, part: MobileModPart) {
  if (!part.assetName) throw new Error("Asset absent.");
  return invoke<InstallResult>("mobile_install_packaged_mod", {
    treeUri,
    assetName: part.assetName,
    fileName: part.fallbackName,
  });
}

export function ModsMobilePage({ theme }: { theme: MobileTheme }) {
  const t = theme.status;
  const [folderUri, setFolderUri] = useState(
    () => localStorage.getItem(STORAGE_KEY) ?? "",
  );
  const [files, setFiles] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const blocked = !!busy || (!!theme.working && theme.working !== "check");
  const [message, setMessage] = useState<string | null>(null);

  const [active, setActive] = useState("");
  const refresh = async (uri = folderUri) => {
    if (!uri) {
      setFiles([]);
      return;
    }
    try {
      setFiles(await listTargetFolder(uri));
    } catch {
      setFiles([]);
      setFolderUri("");
      localStorage.removeItem(STORAGE_KEY);
      void theme.execute();
      setMessage("Accès perdu. Choisis à nouveau ton dossier Mods.");
    }
  };
  useEffect(() => {
    void refresh();
  }, []);
  const run = async (key: string, work: () => Promise<void>) => {
    if (blocked) return;
    setActive(key);
    setBusy(key);
    setMessage(null);
    try {
      await work();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(null);
    }
  };
  const chooseFolder = async () => {
    const { uri } = await pickTargetFolder();
    if (!uri) throw Error("Sélection annulée.");
    const names = await listTargetFolder(uri);
    localStorage.setItem(STORAGE_KEY, uri);
    void theme.execute();
    setFolderUri(uri);
    setFiles(names);
    return uri;
  };
  const installPart = (
    entry: MobileModEntry,
    part: MobileModPart,
    browser = false,
  ) =>
    run(entry.id + ":" + part.label, async () => {
      if (part.url && (browser || entry.manualOnly || !folderUri)) {
        await openUrl(part.url);
        setMessage(
          "Termine dans ton navigateur, puis utilise Importer si nécessaire.",
        );
        return;
      }
      const uri = folderUri || (await chooseFolder());
      const result = part.assetName
        ? await installAsset(uri, part)
        : await installRemote(uri, part);
      setMessage(result.fileName + " enregistré dans le dossier choisi.");
      await refresh(uri);
    });
  const importFile = () =>
    run("import", async () => {
      const uri = folderUri || (await chooseFolder());
      const selected = await open({ multiple: false, directory: false });
      if (!selected || Array.isArray(selected)) return;
      const fallback = decodeURIComponent(
        selected.split("/").pop() || "mod-import.mod",
      )
        .split("/")
        .pop()!;
      const result = await invoke<InstallResult>("mobile_copy_mod_to_folder", {
        treeUri: uri,
        sourceUri: selected,
        fallbackFileName: fallback,
      });
      setMessage(result.fileName + " importé.");
      await refresh(uri);
    });

  const isInstalled = (part: MobileModPart) =>
    files.some(
      (name) => name.toLowerCase() === part.fallbackName.toLowerCase(),
    );

  return (
    <section className="mobile-page mods-mobile-page">
      <header className="mobile-page-header">
        <div>
          <span>UTILITIES</span>
          <h1>Mods</h1>
          <p>
            Télécharge dans le navigateur ou choisis un dossier pour enregistrer
            directement les fichiers. Active ensuite tes mods dans PokeMMO.
          </p>
        </div>
        <Package size={26} />
      </header>

      <article className={`mobile-mod-folder ${folderUri ? "ready" : ""}`}>
        <div>
          <FolderOpen size={20} />
          <div>
            <strong>
              {folderUri ? "Dossier Mods autorisé" : "Choisis ton dossier Mods"}
            </strong>
            <span>
              {folderUri
                ? "Accès Android persistant"
                : "ALYA demandera l'autorisation lecture/écriture."}
            </span>
          </div>
        </div>
        <button
          disabled={blocked}
          onClick={() =>
            void run("folder", async () => {
              await chooseFolder();
            })
          }
        >
          {folderUri ? "Changer" : "Choisir"}
        </button>
      </article>

      <article className="mobile-card theme-panel">
        <small>GITHUB · MOD PC ET ANDROID</small>
        <h2>ALYA Theme</h2>
        <div className="theme-versions">
          <span>
            Installée{" "}
            <b>
              {!folderUri ? "Dossier requis" : t ? t.local || "Absente" : "—"}
            </b>
          </span>
          <span>
            Dernière version <b>{t?.latest || "—"}</b>
          </span>
        </div>
        <p>
          {!folderUri
            ? "Choisis le dossier Mods ci-dessus pour gérer ALYA Theme."
            : t?.newer
              ? "Ta version est plus récente."
              : t?.migration
                ? "L’ancien thème sera sauvegardé puis retiré des mods actifs."
                : t?.update
                  ? "Mise à jour disponible."
                  : t?.local && t.latest
                    ? "Thème à jour."
                    : "Ferme PokeMMO avant toute installation."}
        </p>
        <p>
          Les sauvegardes restent dans le stockage privé du Companion. Elles
          sont supprimées à la désinstallation.
        </p>
        <div className="theme-actions">
          <button
            disabled={!!busy || !!theme.working}
            onClick={() => void theme.execute()}
          >
            Vérifier
          </button>
          <button
            disabled={
              !folderUri || !t?.latest || !!t.newer || !!busy || !!theme.working
            }
            onClick={() => void theme.execute("install")}
          >
            {t?.migration
              ? "Migrer"
              : t?.update
                ? "Mettre à jour"
                : t?.local
                  ? "Réinstaller"
                  : "Installer"}
          </button>
          {t?.backup && (
            <button
              disabled={!folderUri || !!busy || !!theme.working}
              onClick={() => void theme.execute("restore")}
            >
              Restaurer
            </button>
          )}
        </div>
        <div role="status">
          {theme.working
            ? {
                check: "Vérification…",
                install: "Téléchargement et installation…",
                restore: "Restauration…",
              }[theme.working]
            : theme.notice || t?.warning}
        </div>
      </article>
      <div className="mobile-mod-actions">
        <button onClick={() => void importFile()} disabled={blocked}>
          <Import size={16} /> Importer .mod / .zip
        </button>
        <button
          onClick={() => void run("refresh", () => refresh())}
          disabled={!folderUri || !!busy}
        >
          <RefreshCw size={16} /> Actualiser
        </button>
      </div>
      {message && (!active.includes(":") || !folderUri) && (
        <div className="mobile-mod-message">{message}</div>
      )}

      <div className="mobile-card-list">
        {MOBILE_MODS.map((entry) => (
          <article className="mobile-card mobile-mod-card" key={entry.id}>
            <div>
              <small>MOD POKEMMO</small>
              <h2>{entry.title}</h2>
              <p>{entry.description}</p>
              {entry.note && <p className="mobile-note">{entry.note}</p>}
            </div>
            <div className="mobile-mod-parts">
              {entry.parts.map((part) => {
                const key = `${entry.id}:${part.label}`;
                const installed = isInstalled(part);
                const web = part.url && (!folderUri || entry.manualOnly);
                return (
                  <div key={part.label} className="mod-part">
                    <button
                      className={installed ? "installed" : ""}
                      disabled={blocked || installed}
                      onClick={() => void installPart(entry, part)}
                    >
                      {installed ? (
                        <Check size={15} />
                      ) : web ? (
                        <ExternalLink size={15} />
                      ) : (
                        <Download size={15} />
                      )}
                      <span>
                        {busy === key
                          ? "En cours…"
                          : (entry.parts.length > 1 ? part.label + " · " : "") +
                            (installed
                              ? "Installé"
                              : web
                                ? "Télécharger"
                                : folderUri
                                  ? "Installer"
                                  : "Choisir et installer")}
                      </span>
                    </button>
                    {part.url && !web && (
                      <button
                        disabled={blocked}
                        onClick={() => void installPart(entry, part, true)}
                      >
                        <ExternalLink size={15} /> Navigateur
                      </button>
                    )}
                    {active === key && message && (
                      <div role="status">{message}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

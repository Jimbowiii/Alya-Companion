import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
export const STORAGE_KEY = "alya-mobile-mod-folder-uri-v1";
type Status = {
  latest: string;
  local: string;
  backup: boolean;
  migration: boolean;
  update: boolean;
  newer: boolean;
  warning: string;
};
type Op = "check" | "install" | "restore";
export function useMobileTheme() {
  const [status, setStatus] = useState<Status>();
  const [working, setWorking] = useState<Op>();
  const [notice, setNotice] = useState("");
  const serial = useRef(0);
  async function execute(operation: Op = "check") {
    const treeUri = localStorage.getItem(STORAGE_KEY) || "";
    const n = ++serial.current;
    setWorking(operation);
    setNotice("");
    if (operation === "check") setStatus(undefined);
    try {
      const next = await invoke<Status>("mobile_theme", {
        treeUri,
        operation,
        expected: status?.latest || "",
      });
      if (serial.current !== n) return;
      setStatus(next);
      if (operation !== "check")
        setNotice(
          operation === "install"
            ? "Thème enregistré. Active-le dans PokeMMO."
            : "Sauvegarde restaurée.",
        );
    } catch (e) {
      if (serial.current === n) setNotice(String(e));
    } finally {
      if (serial.current === n) setWorking(undefined);
    }
  }
  useEffect(() => {
    const t = setTimeout(() => void execute(), 0);
    return () => clearTimeout(t);
  }, []);
  return { status, working, notice, execute };
}
export type MobileTheme = ReturnType<typeof useMobileTheme>;

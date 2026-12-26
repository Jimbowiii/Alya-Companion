import { useEffect, useRef, useState } from "react";
import { getCurrentWindow, LogicalSize } from "@tauri-apps/api/window";
import { isTauri } from "@tauri-apps/api/core";
import {
  readBerryNames,
  readBerryTimers,
  timerSnapshot,
  formatTimerRemaining,
} from "./berryTimers";
export default function Mini({
  close,
  turn,
  onPoker,
  alarm,
}: {
  close: () => void;
  turn: number;
  onPoker: () => void;
  alarm: string;
}) {
  const [now, tick] = useState(Date.now),
    [opacity, fade] = useState(95),
    [hours, setHours] = useState(
      Number(localStorage.getItem("alya.hours")) || 18,
    ),
    [error, setError] = useState("");
  const restore = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    let cancelled = false;
    async function enter() {
      if (!isTauri()) return;
      const w = getCurrentWindow(),
        max = await w.isMaximized();
      if (cancelled) return;
      if (max) await w.unmaximize();
      const size = await w.innerSize(),
        pos = await w.outerPosition();
      restore.current = async () => {
        await w.setAlwaysOnTop(false);
        await w.setMinSize(new LogicalSize(900, 620));
        await w.setSize(size);
        await w.setPosition(pos);
        if (max) await w.maximize();
      };
      await w.setMinSize(new LogicalSize(320, 270));
      await w.setSize(new LogicalSize(375, 430));
      await w.setAlwaysOnTop(true);
    }
    const ready = enter().catch(() => setError("Épinglage indisponible"));
    return () => {
      cancelled = true;
      clearInterval(timer);
      void ready.then(() => restore.current()).catch(() => {});
    };
  }, []);
  const names = readBerryNames();
  const gyms = Object.entries(
    JSON.parse(localStorage.getItem("alya.gyms") || "{}") as Record<
      string,
      number
    >,
  ).sort((a, b) => a[1] - b[1]);
  return (
    <div className="club mini" style={{ opacity: opacity / 100 }}>
      <div className="crow">
        <strong>✦ ALYA MINI</strong>
        <button onClick={close}>Agrandir ↗</button>
      </div>
      {error}
      {alarm && <p>{alarm}</p>}
      {turn > now && (
        <button onClick={onPoker}>
          ♠ À toi de jouer · {Math.ceil((turn - now) / 1000)} s
        </button>
      )}
      <h4>Baies</h4>
      {Object.entries(readBerryTimers()).map(([k, t]) => {
        const s = timerSnapshot(t, now);
        return (
          <p key={k}>
            {names[k] || k} · {s.nextCheckpoint?.label || "Récolte prête"}{" "}
            {formatTimerRemaining(s.nextRemaining)}
          </p>
        );
      })}
      {!Object.keys(readBerryTimers()).length && "Aucun minuteur"}
      <h4>Champions · délai après validation</h4>
      <label>
        <input
          style={{ width: 75 }}
          type="number"
          min={1}
          max={72}
          value={hours}
          onChange={(e) => {
            const n = Math.min(72, Math.max(1, +e.target.value));
            setHours(n);
            localStorage.setItem("alya.hours", String(n));
          }}
        />{" "}
        h
      </label>
      {!gyms.length && <p>Coche une étape dans Gym Rerun pour démarrer.</p>}
      {gyms.map(([city, date]) => (
        <p key={city}>
          {city} ·{" "}
          {date + hours * 3600000 <= now
            ? "Disponible"
            : formatTimerRemaining(date + hours * 3600000 - now)}
        </p>
      ))}
      <label>
        Opacité{" "}
        <input
          type="range"
          min={40}
          max={100}
          value={opacity}
          onChange={(e) => fade(+e.target.value)}
        />
      </label>
      <small>Redimensionne la fenêtre par ses bords.</small>
    </div>
  );
}

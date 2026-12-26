import { useEffect, useRef, useState } from "react";
import { supabase } from "./auth";
import { Breed, Profit, local } from "./Calculators";
import dex from "./dex.json";
type Hunt = {
  id: string;
  owner: string;
  species: number;
  method: string;
  encounters: number;
  mins: number;
  caught: boolean;
  shared: boolean;
  stamp: string;
  war: number;
  points: number | null;
  tier: string;
  photo: boolean;
  likes: string[];
  comments: { id: string; body: string; author: string }[];
};
type War = {
  year: number;
  starts: string;
  ends: string;
  goal: number;
  baseline: number | null;
  podium: string;
};
type Data = {
  hunts?: Hunt[];
  wars?: War[];
  tasks?: Record<string, number>;
  week?: string;
  season?: number;
  xp?: number;
  balance?: number;
  claimed?: string[];
  locker?: string[];
  wear?: string[][];
};
type Props = {
  page: string;
  id: string;
  staff: boolean;
  who: (id: string) => string;
  show: (s: string) => void;
  style: (s: string[][]) => void;
};
const nameOf = (n: number) => dex.find((d) => d.id === n)?.fr || "?";
const num = (n: number) => n.toLocaleString("fr-FR");
const yearOf = (h: Hunt) => new Date(h.stamp).getFullYear();
const clock = (ms: number) => {
  const s = Math.floor(Math.max(0, ms) / 1000);
  return (
    Math.floor(s / 86400) +
    " j " +
    [(s / 3600) % 24, (s / 60) % 60, s % 60]
      .map((x) => String(Math.floor(x)).padStart(2, "0"))
      .join(":")
  );
};
const missions: [string, string, number, number][] = [
  ["hunt", "Déclarer 10 000 rencontres", 10000, 300],
  ["raid", "Être inscrit à un raid commencé", 1, 150],
  ["social", "Féliciter trois membres différents", 3, 200],
  ["poker", "Gagner une partie de poker", 1, 100],
];
const shop: [string, string, number][] = [
  ["frame", "Cadre animé · Aurore", 100],
  ["title", "Titre · Éclat céleste", 150],
  ["back", "Dos de cartes · Boréal", 200],
  ["name", "Pseudo · Or solaire", 250],
  ["sky", "Profil · Nébuleuse", 300],
  ["badge", "Badge · Étoile ALYA", 400],
  ["felt", "Table · Améthyste", 350],
];
async function compress(file: File) {
  if (file.size > 12000000) throw Error("Image trop lourde · 12 Mo maximum");
  const b = await createImageBitmap(file),
    c = document.createElement("canvas"),
    ratio = Math.min(1, 1400 / b.width, 1000 / b.height);
  c.width = b.width * ratio;
  c.height = b.height * ratio;
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
  b.close();
  for (const q of [0.85, 0.65, 0.45, 0.28]) {
    const uri = c.toDataURL("image/jpeg", q);
    if (uri.length < 380000) return uri;
  }
  throw Error("Recadre la capture puis réessaie.");
}
function Picker({ value, set }: { value: number; set: (n: number) => void }) {
  const [q, query] = useState("");
  const clean = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const choices = dex.filter((d) =>
    clean([d.fr, d.en, d.id].join(" ")).includes(clean(q)),
  );
  return (
    <div>
      <input
        placeholder="Nom FR, EN ou numéro"
        value={q}
        onChange={(e) => query(e.target.value)}
      />
      <select
        aria-label="Espèce"
        value={value}
        onChange={(e) => {
          set(+e.target.value);
          query("");
        }}
      >
        {!choices.some((c) => c.id === value) && (
          <option value={value}>{nameOf(value)}</option>
        )}
        {choices.map((d) => (
          <option key={d.id} value={d.id}>
            {d.id} · {d.fr}
          </option>
        ))}
      </select>
      {q && (
        <p>
          {choices.length
            ? choices.slice(0, 4).map((d) => (
                <button
                  type="button"
                  key={d.id}
                  onClick={() => {
                    set(d.id);
                    query("");
                  }}
                >
                  {d.fr}
                </button>
              ))
            : "Aucun résultat"}
        </p>
      )}
    </div>
  );
}
function summary(list: Hunt[]) {
  const caught = list
      .filter((h) => h.caught)
      .sort((a, b) => a.encounters - b.encounters),
    total = list.reduce((s, h) => s + h.encounters, 0);
  const record = (h?: Hunt) =>
    h ? nameOf(h.species) + " · " + num(h.encounters) : "—";
  return [
    num(total) + " rencontres",
    caught.length + " shinys",
    num(list.reduce((s, h) => s + h.mins, 0)) + " minutes",
    caught.length
      ? "1 shiny / " + num(Math.round(total / caught.length)) + " rencontres"
      : "Aucun taux observé",
    "Plus rapide · " + record(caught[0]),
    "Plus longue · " + record(caught.at(-1)),
  ];
}
function Wrapped({ label, list }: { label: string; list: Hunt[] }) {
  const [pic, save] = useState(""),
    [msg, note] = useState("");
  const lines = summary(list);
  function render() {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1080;
    const g = c.getContext("2d")!,
      grad = g.createLinearGradient(0, 0, 920, 1080);
    grad.addColorStop(0, "#493293");
    grad.addColorStop(1, "#071224");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1080, 1080);
    g.strokeStyle = "#77e6d8";
    g.lineWidth = 4;
    g.strokeRect(45, 45, 990, 990);
    ["✦ ALYA WRAPPED", label, ...lines].forEach((l, i) => {
      g.fillStyle = i < 2 ? "#90f7e4" : "white";
      g.font = "bold " + (i === 0 ? 78 : 45) + "px sans-serif";
      g.fillText(l, 98, 165 + 110 * i, 885);
    });
    save(c.toDataURL());
  }
  return (
    <>
      <article className="recap">
        <small>✦ ALYA WRAPPED</small>
        <h2>{label}</h2>
        {lines.map((l, i) => (
          <h3 key={i} style={{ animationDelay: i * 120 + "ms" }}>
            {l}
          </h3>
        ))}
      </article>
      <button onClick={render}>Créer la carte à partager</button>
      {pic && (
        <>
          <img className="proof" src={pic} alt="Bilan annuel" />
          <a download="ALYA-Wrapped.png" href={pic}>
            Enregistrer le PNG
          </a>{" "}
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  [label, ...lines].join("\n"),
                );
                note("Copié");
              } catch {
                note("Copie indisponible sur cet appareil");
              }
            }}
          >
            Copier pour Discord
          </button>
          {msg}
        </>
      )}
    </>
  );
}
export default function Seasons({ page, id, staff, who, show, style }: Props) {
  const [d, set] = useState<Data>({}),
    [msg, note] = useState(""),
    [busy, lock] = useState(false),
    [now, tick] = useState(Date.now),
    [photos, image] = useState<Record<string, string>>({});
  const [sel, pick] = local("hunt.species." + id, 349),
    [year, choose] = useState(new Date().getFullYear()),
    [warId, select] = useState(0),
    [filter, search] = useState(""),
    [region, focus] = useState("");
  const [timer, time] = local("hunt.clock." + id, {
    start: 0,
    elapsed: 0,
    count: 0,
  });
  const elapsed =
    timer.elapsed + (timer.start ? Math.max(0, now - timer.start) : 0);
  const pending = useRef(false),
    seq = useRef(0);
  async function run(op = "read", p: Record<string, unknown> = {}) {
    if (!supabase || pending.current) return false;
    const n = ++seq.current;
    if (op !== "read") {
      pending.current = true;
      lock(true);
      note("");
    }
    try {
      const { data, error } = await supabase.rpc("alya_season", { op, p });
      if (n !== seq.current) return false;
      if (error || !data) throw Error(error?.message || "Serveur indisponible");
      if (op === "photo")
        image((prev) => ({ ...prev, [String(p.id)]: data.photo }));
      else {
        set(data);
        style(data.wear || []);
      }
      if (op !== "read" && op !== "photo") note("Enregistré");
      return true;
    } catch (e) {
      note(String(e));
      return false;
    } finally {
      if (op !== "read") {
        pending.current = false;
        lock(false);
      }
    }
  }
  const active = [
    "War Live",
    "Chasses",
    "Mur",
    "Palmarès",
    "ALYA Pass",
    "Boutique",
    "Wrapped",
  ].includes(page);
  useEffect(() => {
    note("");
    if (!active) return;
    void run();
    const interval = setInterval(
      () => void run(),
      page === "War Live" ? 8000 : 45000,
    );
    return () => clearInterval(interval);
  }, [page]);
  useEffect(() => {
    if (!["Chasses", "War Live"].includes(page)) return;
    const t = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [page]);
  if (page === "Rentabilité") return <Profit id={id} />;
  if (page === "Breeding") return <Breed id={id} />;
  const mon = dex.find((m) => m.id === sel) || dex[0];
  if (page === "Encyclopédie")
    return (
      <>
        <h2>Encyclopédie des hunts</h2>
        <Picker
          value={sel}
          set={(n) => {
            pick(n);
            focus("");
          }}
        />
        <article>
          <h3>
            {mon.fr} · {mon.en}
          </h3>
          <p>Groupes d’œufs · {mon.eggs.join(", ")}</p>
          <p>
            Risques possibles par niveau ·{" "}
            {mon.risk.join(", ") || "aucun signalé dans la sélection"}
          </p>
          <small>
            Vérifie le niveau et les capacités réelles. Prévois Faux-Chage et un
            endormeur, Moiteur contre Explosion, un moyen de bloquer la fuite
            contre Téléport.
          </small>
        </article>
        <button onClick={() => show("Chasses")}>Suivre cette espèce</button>
        <h3>
          Sélectionne une région pour annoter sa carte · hordes en premier
        </h3>
        {["", "Kanto", "Johto", "Hoenn", "Sinnoh", "Unova"].map((r) => (
          <button
            key={r}
            disabled={!!r && !mon.spots.some((x) => x[0] === r)}
            aria-pressed={r === region}
            onClick={() => focus(r)}
          >
            {r === "Unova" ? "Unys" : r || "Toutes"}
          </button>
        ))}
        {region && mon.spots.some((x) => x[0] === region) && (
          <MapNotes
            key={region + mon.id}
            id={id}
            region={region}
            places={[
              ...new Set(
                mon.spots
                  .filter((x) => x[0] === region)
                  .map((x) => String(x[1])),
              ),
            ]}
          />
        )}
        {!mon.spots.length && (
          <p>Aucune rencontre répertoriée pour cette espèce.</p>
        )}
        {mon.spots
          .filter((x) => !region || x[0] === region)
          .map(([r, l, t, n, s], i) => (
            <p key={i}>
              <em>×{n}</em> {r} · {l} · {t}{" "}
              {Number(n) > 1 ? "· Doux Parfum" : ""} {s === "Any" ? "" : s}
            </p>
          ))}
        <small>
          Sources · PokeMMO Hub et PokéAPI. Certains lieux en anglais,
          disponibilités à vérifier en jeu.
        </small>
      </>
    );
  if (!active) return null;
  const all = d.hunts || [],
    own = all.filter((h) => h.owner === id),
    wall = all.filter((h) => h.shared && h.caught),
    wars = d.wars || [],
    war = wars.find((w) => w.year === warId) || wars[0];
  const entries = war ? wall.filter((h) => h.war === war.year) : [];
  const rank = (rows: Hunt[]) =>
    [...new Set(rows.filter((h) => h.points).map((h) => h.owner))]
      .map((u) => ({
        u,
        pts: rows
          .filter((h) => h.owner === u)
          .reduce((a, h) => a + (h.points || 0), 0),
      }))
      .sort((a, b) => b.pts - a.pts);
  const total = entries.reduce((s, h) => s + (h.points || 0), 0);
  const years = [...new Set([new Date().getFullYear(), ...all.map(yearOf)])];
  const chooser = (
    <select value={year} onChange={(e) => choose(+e.target.value)}>
      {years.map((y) => (
        <option key={y}>{y}</option>
      ))}
    </select>
  );
  const submit =
    (op: string, extra: Record<string, unknown> = {}) =>
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const f = e.currentTarget,
        fields = new FormData(f),
        values: Record<string, unknown> = {
          ...Object.fromEntries(fields),
          ...extra,
        };
      try {
        if (op === "hunt") {
          const file = fields.get("proof") as File;
          values.proof = file?.size ? await compress(file) : null;
          values.caught = !!values.caught;
          values.shared = !!values.shared;
          values.war = values.war || null;
          if (values.war && (!values.proof || !values.caught || !values.shared))
            throw Error(
              "War · coche la capture et le partage, puis joins une preuve.",
            );
          if (values.shared && !values.caught)
            throw Error("Seules les captures peuvent être partagées.");
        }
        if (op === "war")
          for (const k of ["starts", "ends"])
            values[k] = new Date(String(values[k])).toISOString();
        if (await run(op, values)) {
          if (op === "hunt") time({ count: 0, start: 0, elapsed: 0 });
          if (op === "hunt" || op === "reply") f.reset();
        }
      } catch (e) {
        note(String(e));
      }
    };
  function card(h: Hunt) {
    return (
      <article key={h.id}>
        <div className="crow">
          <strong>
            {h.caught ? "★ " : ""}
            {nameOf(h.species)} · {who(h.owner)}
          </strong>
          <small>{new Date(h.stamp).toLocaleString("fr-FR")}</small>
        </div>
        <p>
          {h.method} · {num(h.encounters)} rencontres · {h.mins} min{" "}
          {h.war &&
            " · " +
              (h.points == null
                ? "À valider"
                : h.tier + " · " + h.points + " pts")}
        </p>
        {h.photo &&
          (photos[h.id] ? (
            <img className="proof" src={photos[h.id]} alt="Capture" />
          ) : (
            <button onClick={() => run("photo", { id: h.id })}>
              Afficher la capture
            </button>
          ))}
        {page === "War Live" && staff && h.owner !== id && photos[h.id] && (
          <form onSubmit={submit("judge", { id: h.id })}>
            <input
              name="tier"
              required
              placeholder="Rareté"
              defaultValue={h.tier || ""}
            />
            <input
              name="points"
              required
              type="number"
              min={0}
              max={1000}
              defaultValue={h.points ?? ""}
              placeholder="Points · 0 pour refuser"
            />
            <button>Valider</button>
          </form>
        )}
        {page === "Mur" && (
          <>
            <button
              aria-pressed={h.likes?.includes(id) || false}
              onClick={() => run("like", { id: h.id })}
            >
              ♥ {h.likes?.length || 0}
            </button>
            {h.comments?.map((c) => (
              <p key={c.id}>
                {who(c.author)} · {c.body}{" "}
                {(staff || c.author === id) && (
                  <button onClick={() => run("moderate", { id: c.id })}>
                    Retirer
                  </button>
                )}
              </p>
            ))}
            <form onSubmit={submit("reply", { id: h.id })}>
              <input
                name="body"
                required
                maxLength={220}
                placeholder="Féliciter le membre…"
              />
              <button>Envoyer</button>
            </form>
          </>
        )}
        {(h.owner === id || staff) && (
          <details>
            <summary>Gérer</summary>
            <button onClick={() => run("erase", { id: h.id })}>
              Supprimer cette chasse et ses points
            </button>
          </details>
        )}
      </article>
    );
  }
  const popular = wall
    .filter((h) => Date.parse(h.stamp) > now - 7 * 86400000)
    .sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0))[0];
  const xp = d.xp || 0;
  return (
    <>
      <div className="crow">
        <h2>{page}</h2>
        {msg && <small role="status">{msg}</small>}
      </div>
      <fieldset disabled={busy} className="season">
        {page === "Chasses" && (
          <>
            <Picker value={sel} set={pick} />
            <article>
              <div className="crow">
                <strong>{clock(elapsed)}</strong>
                <button
                  onClick={() => {
                    tick(Date.now());
                    time({
                      ...timer,
                      elapsed,
                      start: timer.start ? 0 : Date.now(),
                    });
                  }}
                >
                  {timer.start ? "Pause" : "Démarrer"}
                </button>
                {[1, 3, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => time({ ...timer, count: timer.count + n })}
                  >
                    +{n}
                  </button>
                ))}
              </div>
              <form onSubmit={submit("hunt", { species: sel })}>
                <select name="method">
                  {[
                    "Solo",
                    "Horde ×3",
                    "Horde ×5",
                    "Pêche",
                    "Œufs",
                    "Fossiles",
                    "Autre",
                  ].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                <label>
                  Rencontres{" "}
                  <input
                    type="number"
                    min={1}
                    required
                    name="encounters"
                    value={timer.count || ""}
                    onChange={(e) => time({ ...timer, count: +e.target.value })}
                  />
                </label>
                <label>
                  Minutes{" "}
                  <input
                    type="number"
                    name="mins"
                    min={0}
                    required
                    value={Math.floor(elapsed / 60000)}
                    onChange={(e) =>
                      time({
                        ...timer,
                        start: 0,
                        elapsed: +e.target.value * 60000,
                      })
                    }
                  />
                </label>
                <label>
                  <input type="checkbox" name="caught" /> Shiny obtenu
                </label>
                <label>
                  <input type="checkbox" name="shared" /> Publier sur le mur de
                  l’équipe
                </label>
                <select name="war">
                  <option value="">Hors compétition</option>
                  {wars
                    .filter(
                      (w) =>
                        Date.parse(w.starts) <= now && now < Date.parse(w.ends),
                    )
                    .map((w) => (
                      <option key={w.year} value={w.year}>
                        War {w.year}
                      </option>
                    ))}
                </select>
                <input
                  name="proof"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                />
                <button>Enregistrer la chasse</button>
              </form>
            </article>
            <div className="cgrid">
              {summary(own).map((l) => (
                <strong key={l}>{l}</strong>
              ))}
            </div>
            {own.map(card)}
          </>
        )}
        {page === "Mur" && (
          <>
            {chooser}{" "}
            <input
              placeholder="Membre ou espèce"
              value={filter}
              onChange={(e) => search(e.target.value)}
            />
            {popular && (
              <p>
                🏆 Sur 7 jours · {nameOf(popular.species)} de{" "}
                {who(popular.owner)}
              </p>
            )}
            {!wall.length && <p>Aucune capture partagée.</p>}
            {wall
              .filter(
                (h) =>
                  yearOf(h) === year &&
                  (who(h.owner) + " " + nameOf(h.species))
                    .toLowerCase()
                    .includes(filter.toLowerCase()),
              )
              .map(card)}
          </>
        )}
        {page === "Wrapped" && (
          <>
            {chooser}
            <Wrapped
              key={year}
              label={who(id) + " · " + year}
              list={own.filter((h) => yearOf(h) === year)}
            />
          </>
        )}
        {page === "War Live" && (
          <>
            {staff && (
              <details>
                <summary>Paramétrer une édition</summary>
                <form onSubmit={submit("war")}>
                  {[
                    "Année",
                    "Début",
                    "Fin",
                    "Objectif",
                    "Points 2026",
                    "Palmarès",
                  ].map((l, i) => (
                    <label key={l}>
                      {l}{" "}
                      <input
                        name={
                          [
                            "war",
                            "starts",
                            "ends",
                            "goal",
                            "baseline",
                            "podium",
                          ][i]
                        }
                        type={
                          i === 5
                            ? "text"
                            : i === 1 || i === 2
                              ? "datetime-local"
                              : "number"
                        }
                        required={i < 4}
                        defaultValue={i === 0 ? 2027 : undefined}
                      />
                    </label>
                  ))}
                  <button>Enregistrer cette édition</button>
                </form>
              </details>
            )}
            {!war ? (
              <p>Dates à définir par la direction.</p>
            ) : (
              <>
                <select
                  value={war.year}
                  onChange={(e) => select(+e.target.value)}
                >
                  {wars.map((w) => (
                    <option key={w.year}>{w.year}</option>
                  ))}
                </select>
                <article>
                  <small>
                    {now < Date.parse(war.starts)
                      ? "Départ dans " + clock(Date.parse(war.starts) - now)
                      : now >= Date.parse(war.ends)
                        ? "Terminée"
                        : "En cours depuis " +
                          clock(now - Date.parse(war.starts)) +
                          " · reste " +
                          clock(Date.parse(war.ends) - now)}
                  </small>
                  <h2>
                    {total} / {war.goal} points
                  </h2>
                  <progress max={war.goal} value={total} />
                  {war.baseline != null && (
                    <p>Écart avec 2026 · {total - war.baseline} pts</p>
                  )}
                </article>
                {rank(entries).map(({ u, pts }, i) => (
                  <p key={u}>
                    {i + 1}. {who(u)} · {pts} pts
                  </p>
                ))}
                <button onClick={() => show("Chasses")}>
                  Déclarer une capture
                </button>
                {entries.map(card)}
              </>
            )}
          </>
        )}
        {page === "Palmarès" && (
          <>
            <article>🏆 Shiny War 2026 · 1er en France · 21e mondial</article>
            {wars.map((w) => {
              const podium = rank(wall.filter((h) => h.war === w.year));
              return (
                <article key={w.year}>
                  {w.year} · {w.podium}{" "}
                  {podium.length > 0 && (
                    <h3>
                      {now < Date.parse(w.ends) ? "En tête" : "MVP"} ·{" "}
                      {who(podium[0].u)} · {podium[0].pts} pts
                    </h3>
                  )}
                </article>
              );
            })}
            <h3>Records des captures publiées</h3>
            {summary(wall)
              .slice(4)
              .map((l) => (
                <p key={l}>{l}</p>
              ))}
            <h3>Premières captures par espèce</h3>
            {[...new Map(wall.map((h) => [h.species, h])).values()].map((h) => (
              <p key={h.id}>
                ★ {nameOf(h.species)} · {who(h.owner)} ·{" "}
                {new Date(h.stamp).toLocaleDateString("fr-FR")}
              </p>
            ))}
          </>
        )}
        {page === "ALYA Pass" && (
          <>
            <article>
              <small>
                Saison {d.season} · semaine du {d.week}
              </small>
              <h2>
                Niveau {1 + Math.floor(xp / 500)} · {xp} XP
              </h2>
              <progress value={xp % 500} max={500} />
              Encore {500 - (xp % 500)} XP · 1 XP gagné = 1 étoile en boutique
            </article>
            {missions.map(([key, title, goal, reward]) => {
              const v = d.tasks?.[key] || 0;
              return (
                <article key={key}>
                  <div className="crow">
                    {title}
                    <button
                      disabled={v < goal || d.claimed?.includes(key)}
                      onClick={() => run("claim", { key })}
                    >
                      {d.claimed?.includes(key) ? "Reçu" : "+" + reward + " XP"}
                    </button>
                  </div>
                  <progress max={goal} value={v} />
                  {v} / {goal}
                </article>
              );
            })}
            <button onClick={() => show("Boutique")}>
              Voir mes récompenses
            </button>
          </>
        )}
        {page === "Boutique" && (
          <>
            <h3>★ {d.balance || 0} étoiles · cosmétiques uniquement</h3>
            <div className="cgrid">
              {shop.map(([key, title, cost]) => {
                const owned = d.locker?.includes(key),
                  wear = d.wear?.some(([u, k]) => u === id && k === key);
                return (
                  <article key={key} className={"cos-" + key}>
                    <h3>{title}</h3>
                    <button
                      disabled={!owned && (d.balance || 0) < cost}
                      onClick={() => run(owned ? "wear" : "buy", { key })}
                    >
                      {owned ? (wear ? "Retirer" : "Équiper") : cost + " ★"}
                    </button>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </fieldset>
    </>
  );
}

export function MapNotes({
  id,
  region,
  places,
}: {
  id: string;
  region: string;
  places: string[];
}) {
  const key = "alya.map." + id + "." + region;
  const [map, save] = local(key, ""),
    [marks, pin] = local<Record<string, number[]>>(key + ".spots", {}),
    [spot, pick] = useState(places[0]),
    [err, fail] = useState("");
  return (
    <details>
      <summary>Carte personnelle · {region}</summary>
      <p>
        Charge une carte de la région, choisis une zone et clique pour la
        marquer. Les repères restent sur cet appareil.
      </p>
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            save(await compress(f));
            pin({});
            fail("");
          } catch {
            fail("Impossible de conserver cette carte.");
          }
        }}
      />
      {err}
      {map && (
        <>
          <select value={spot} onChange={(e) => pick(e.target.value)}>
            {places.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <div
            style={{ position: "relative", cursor: "crosshair" }}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              pin({
                ...marks,
                [spot]: [
                  (100 * (e.clientX - r.left)) / r.width,
                  (100 * (e.clientY - r.top)) / r.height,
                ],
              });
            }}
          >
            <img className="proof" src={map} alt={region} />
            {places
              .filter((l) => marks[l])
              .map((l) => (
                <b
                  key={l}
                  title={l}
                  style={{
                    position: "absolute",
                    left: marks[l][0] + "%",
                    top: marks[l][1] + "%",
                    transform: "translate(-50%,-50%)",
                    color: l === spot ? "gold" : "white",
                    textShadow: "0 1px 5px black",
                    fontSize: 24,
                  }}
                >
                  ★
                </b>
              ))}
          </div>
          <button
            onClick={() =>
              pin(
                Object.fromEntries(
                  Object.entries(marks).filter(([l]) => l !== spot),
                ),
              )
            }
          >
            Retirer le repère
          </button>
        </>
      )}
    </details>
  );
}

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Crosshair, ChevronDown, Plus, Trash2, X } from "lucide-react";
import { supabase } from "./auth";
import { species } from "./baseSpecies";
import "./access.css";

type Row = {
  id: string;
  species: number | null;
  quantity: number;
  goal: number;
};
const blank = (): Row => ({
  id: crypto.randomUUID(),
  species: null,
  quantity: 0,
  goal: 0,
});
const index = new Map(species.map(([id, fr, en]) => [id, { fr, en }]));
const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\s.#'-]/g, "");
const options = species.map(([id, fr, en]) => ({
  id,
  fr,
  en,
  key: clean([String(id).padStart(3, "0"), fr, en].join("|")),
}));
const number = (n: number) =>
  Math.min(9999999, Math.max(0, Math.trunc(n) || 0));
function normalize(rows: unknown): Row[] {
  if (!Array.isArray(rows) || !rows.length) return [blank()];
  return rows.map((r) => ({
    id: crypto.randomUUID(),
    species: index.has(r?.species) ? r.species : null,
    quantity: number(Number(r?.quantity)),
    goal: number(Number(r?.goal)),
  }));
}
const queue = new Map<string, Promise<void>>();
const picture = (id: number) => (
  <img
    alt=""
    loading="lazy"
    width="46"
    height="46"
    src={
      "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/" +
      id +
      ".png"
    }
    onError={(e) => (e.currentTarget.style.visibility = "hidden")}
  />
);
export function TargetSheet({
  userId,
  readOnly = false,
}: {
  userId: string;
  readOnly?: boolean;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [sync, setSync] = useState("Chargement…");
  const [editing, edit] = useState("");
  const [query, search] = useState("");
  const [retry, reload] = useState(0);
  const revision = useRef(0);
  const key = "alya.targets." + userId;
  useEffect(() => {
    let stop = false;
    async function load() {
      try {
        await queue.get(userId)?.catch(() => {});
        if (!supabase) throw Error();
        const { data, error } = await supabase
          .from("alya_targets")
          .select("entries")
          .eq("user_id", userId)
          .maybeSingle();
        if (error) throw error;
        if (stop) return;
        const draft = !readOnly && localStorage.getItem(key);
        setRows(normalize(draft ? JSON.parse(draft) : data?.entries));
        setSync(draft ? "À synchroniser" : "Enregistré");
      } catch {
        if (!stop) setSync("Chargement impossible");
      }
    }
    void load();
    return () => {
      stop = true;
    };
  }, [userId, readOnly, retry]);
  function save(next: Row[]) {
    if (readOnly || !supabase) return;
    const db = supabase,
      rev = ++revision.current;
    setRows(next);
    setSync("Enregistrement…");
    const body = JSON.stringify(next);
    try {
      localStorage.setItem(key, body);
    } catch {}
    const job = (queue.get(userId) || Promise.resolve())
      .catch(() => {})
      .then(async () => {
        if (rev !== revision.current) return;
        const { error } = await db.from("alya_targets").upsert(
          {
            user_id: userId,
            entries: next,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" },
        );
        if (error) throw error;
        if (localStorage.getItem(key) === body) localStorage.removeItem(key);
        if (rev === revision.current) setSync("Enregistré");
      });
    queue.set(userId, job);
    void job
      .catch(() => {
        if (rev === revision.current) setSync("À synchroniser");
      })
      .finally(() => {
        if (queue.get(userId) === job) queue.delete(userId);
      });
  }
  const update = (id: string, data: Partial<Row>) =>
    save(rows.map((r) => (r.id === id ? { ...r, ...data } : r)));
  const filled = rows.filter((r) => r.species);
  const list = readOnly ? filled : rows;
  const matches = options.filter((p) => p.key.includes(clean(query)));
  return (
    <div className="alyaTools targets">
      <div className="toolsHead">
        <div>
          <strong>
            {filled.length} cible{filled.length === 1 ? "" : "s"} ·{" "}
            {filled.reduce((s, r) => s + r.quantity, 0).toLocaleString("fr-FR")}{" "}
            en stock
          </strong>
          <small role="status">
            {sync === "Enregistré" && readOnly ? "Lecture seule" : sync}
          </small>
        </div>
        {sync === "Chargement impossible" ? (
          <button onClick={() => reload((v) => v + 1)}>Réessayer</button>
        ) : (
          !readOnly &&
          rows.length > 0 && (
            <>
              {sync === "À synchroniser" && (
                <button onClick={() => save(rows)}>Réessayer</button>
              )}
              <button className="mint" onClick={() => save([...rows, blank()])}>
                <Plus size={16} /> Ajouter une cible
              </button>
            </>
          )
        )}
      </div>
      {readOnly && !list.length && sync === "Enregistré" && (
        <p>Aucune cible renseignée.</p>
      )}
      {list.map((r, i) => (
        <div className="targetLine" key={r.id}>
          <button
            disabled={readOnly}
            aria-label={"Pokémon de la cible " + (i + 1)}
            className="picker"
            onClick={() => {
              search("");
              edit(r.id);
            }}
          >
            {r.species ? picture(r.species) : <Crosshair size={22} />}
            <span>
              {r.species ? index.get(r.species)?.fr : "Choisir un Pokémon"}
              <small>
                {r.species
                  ? "Nº " +
                    String(r.species).padStart(3, "0") +
                    " · " +
                    index.get(r.species)?.en
                  : "Stade de base · Générations I à V"}
              </small>
            </span>
            {!readOnly && <ChevronDown size={16} />}
          </button>
          <label>
            En stock
            <input
              type="number"
              aria-label={"Stock de la cible " + (i + 1)}
              readOnly={readOnly}
              min={0}
              step={1}
              max={9999999}
              inputMode="numeric"
              value={r.quantity || ""}
              placeholder="0"
              onChange={(e) =>
                update(r.id, {
                  quantity: number(e.currentTarget.valueAsNumber),
                })
              }
            />
          </label>
          <label>
            Objectif
            <input
              type="number"
              aria-label={"Objectif de la cible " + (i + 1)}
              readOnly={readOnly}
              min={0}
              step={1}
              max={9999999}
              inputMode="numeric"
              value={r.goal || ""}
              placeholder="0"
              onChange={(e) =>
                update(r.id, {
                  goal: number(e.currentTarget.valueAsNumber),
                })
              }
            />
          </label>
          {!readOnly && (
            <button
              className="danger"
              title="Supprimer la ligne"
              aria-label={"Supprimer la cible " + (i + 1)}
              onClick={() =>
                save(
                  rows.length === 1
                    ? [blank()]
                    : rows.filter((x) => x.id !== r.id),
                )
              }
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      ))}
      {editing &&
        createPortal(
          <div
            className="alyaTools shade"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) edit("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") edit("");
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-label="Choisir une cible"
            >
              <div className="toolsHead">
                <strong>Choisir une cible</strong>
                <button aria-label="Fermer" onClick={() => edit("")}>
                  <X size={18} />
                </button>
              </div>
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Nom français, anglais ou numéro"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && matches.length === 1) {
                    update(editing, { species: matches[0].id });
                    edit("");
                  }
                }}
              />
              <small>
                {matches.length} / {species.length} espèces de base
              </small>
              <div className="choices" key={query}>
                {matches.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => {
                      update(editing, { species: o.id });
                      edit("");
                    }}
                  >
                    {picture(o.id)}
                    <span>
                      {o.fr}
                      <small>
                        #{String(o.id).padStart(3, "0")} · {o.en}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>,
          document.body,
        )}
    </div>
  );
}

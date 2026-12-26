import { useEffect, useRef, useState } from "react";
import { supabase } from "./auth";
import { local } from "./Calculators";
import dex from "./dex.json";
import { sections } from "./Sections";
import World, { palette, type Visitor } from "./World";
import "./guild.css";

type Member = { id: string; name: string };
type Row = {
  id: string;
  kind: string;
  title: string;
  body: string;
  author: string;
  subject: string;
  status: string;
  created: string;
  deadline: string;
  goal: number;
  winner: string;
  result: string;
  scores?: { member: string; amount: number }[];
};
type Data = {
  movements?: { nickname: string; action: string; recorded: string }[];
  items?: Row[];
  people?: Visitor[];
  rights?: { member: string; wiki: boolean; contracts: boolean }[];
  links?: { member: string; snowflake: string }[];
  ratings?: { member: string; rating: number }[];
  stats?: {
    member: string;
    status: string;
    since: string;
    last: string;
    events: number;
  }[];
  latest?: { owner: string; species: number; stamp: string }[];
};
type Props = {
  id: string;
  staff: boolean;
  page: string;
  members: Member[];
  events: { title: string; starts: string }[];
  who: (u: string) => string;
  show: (s: string) => void;
  open: (s: string) => void;
  desktop: boolean;
};
const date = (v: string) =>
  v
    ? new Date(v).toLocaleString("fr-FR", {
        dateStyle: "short",
        timeStyle: "short",
      })
    : "—";
const regions = ["Kanto", "Johto", "Hoenn", "Sinnoh", "Unova"];
const activities = [
  "Disponible",
  "Hunt",
  "Breed",
  "Raid",
  "Poker",
  "Farm",
  "Absent",
];
const roles = ["Attaquant", "Soutien", "Mur", "Soin", "Contrôle"];
const defaults = {
  accent: "#7be7d4",
  gradient: true,
  particles: false,
  radius: 12,
  sound: "Doux",
  background: "",
};
function sanitize(raw: any) {
  return {
    accent: /^#[0-9a-f]{6}$/i.test(raw.accent)
      ? String(raw.accent)
      : defaults.accent,
    gradient: !!raw.gradient,
    particles: !!raw.particles,
    radius: Math.min(28, Math.max(0, +raw.radius || 0)),
    sound: ["Doux", "Cristal", "Muet"].includes(raw.sound)
      ? String(raw.sound)
      : "Doux",
    background:
      typeof raw.background === "string" &&
      /^data:image\/(gif|webp|jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(
        raw.background,
      ) &&
      raw.background.length < 1500000
        ? raw.background
        : "",
  };
}
function ping(name: string) {
  if (name === "Muet") return;
  try {
    const ctx = new AudioContext(),
      o = ctx.createOscillator(),
      v = ctx.createGain();
    o.frequency.value = name === "Doux" ? 510 : 870;
    v.gain.value = 0.055;
    v.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);
    o.connect(v).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.34);
    o.onended = () => void ctx.close();
  } catch {}
}
export function useGuild(id: string, page: string) {
  const [person, save] = local("guild.person." + id, {
    visible: false,
    activity: "Disponible",
    place: "",
    region: "",
    available: false,
    x: 6 + ((parseInt(id.slice(0, 2), 16) || 3) % 8),
    y: 8,
    color: 0,
    pet: 0,
    discord: false,
  });
  const [theme, update] = local("guild.style." + id, defaults);
  const visible = person.visible,
    room = page === "World";
  useEffect(() => {
    const body = document.body,
      css = body.style;
    body.classList.add("guildTheme");
    body.classList.toggle("dust", theme.particles);
    css.setProperty("--gem", theme.accent);
    css.setProperty("--round", theme.radius + "px");
    css.setProperty(
      "--art",
      theme.background ? 'url("' + theme.background + '")' : "none",
    );
    body.classList.toggle("customArt", !!theme.background);
    body.classList.toggle("iridescent", theme.gradient);
    const ring = () => ping(theme.sound);
    window.addEventListener("alya.ring", ring);
    return () => {
      body.classList.remove("guildTheme", "dust", "customArt", "iridescent");
      window.removeEventListener("alya.ring", ring);
      ["--gem", "--round", "--art"].forEach((x) => css.removeProperty(x));
    };
  }, [theme]);
  const [fault, warn] = useState("");
  useEffect(() => {
    let alive = true;
    const publish = async () => {
      if (!supabase) return;
      const { error } = await supabase.rpc("alya_guild", {
        op: "presence",
        p: { ...person, room },
      });
      if (alive) warn(error ? "Présence non synchronisée" : "");
    };
    const start = setTimeout(publish, room ? 125 : 300);
    const poll = visible ? setInterval(publish, 23000) : undefined;
    return () => {
      alive = false;
      clearInterval(poll);
      clearTimeout(start);
    };
  }, [person, room]);
  return { person, save, theme, update, fault };
}
function Luck({ id }: { id: string }) {
  const [cfg, set] = local("luck." + id, {
    count: 0,
    base: 30000,
    boost: 0,
    size: 1,
  });
  const p = Math.min(1, (1 + cfg.boost / 100) / Math.max(1, cfg.base)),
    pct = (n: number) => (100 * (1 - (1 - p) ** n)).toFixed(3) + " %";
  return (
    <>
      <h2>Chance shiny</h2>
      <p>
        Modèle indépendant. Indique ton dénominateur effectif avec bonus à zéro,
        ou règle un multiplicateur de probabilité.
      </p>
      <div className="cgrid">
        {(["count", "base", "boost", "size"] as const).map((k, i) => (
          <label key={k}>
            {
              [
                "Rencontres individuelles",
                "Taux de base · 1 sur",
                "Bonus de probabilité en %",
                "Pokémon par combat",
              ][i]
            }
            <input
              type="number"
              min={k === "size" || k === "base" ? 1 : 0}
              max={k === "size" ? 5 : 100000000}
              value={cfg[k]}
              onChange={(e) =>
                set({
                  ...cfg,
                  [k]: Math.min(
                    k === "size" ? 5 : 100000000,
                    Math.max(
                      k === "size" || k === "base" ? 1 : 0,
                      Math.floor(+e.target.value),
                    ),
                  ),
                })
              }
            />
          </label>
        ))}
      </div>
      <article>
        <h2>{pct(cfg.count)}</h2>Au moins un shiny sur {cfg.count} rencontres
        <progress value={1 - (1 - p) ** cfg.count} max={1} />
        <p>Aucun shiny · {(100 * (1 - p) ** cfg.count).toFixed(3)} %</p>
        <p>
          Prochain combat · {pct(cfg.size)}　/　10 000 prochaines rencontres ·{" "}
          {pct(10000)}
        </p>
      </article>
      <small>
        Les échecs précédents ne changent pas la probabilité suivante.
      </small>
    </>
  );
}
function Atelier({ theme, update }: ReturnType<typeof useGuild>) {
  const [raw, write] = useState(""),
    [err, note] = useState("");
  function apply(v: typeof theme) {
    try {
      update(sanitize(v));
      note("");
    } catch {
      note("Espace local insuffisant");
    }
  }
  return (
    <>
      <h2>Atelier</h2>
      <article>
        <label>
          Couleur{" "}
          <input
            type="color"
            value={theme.accent}
            onChange={(e) => apply({ ...theme, accent: e.target.value })}
          />
        </label>{" "}
        <label>
          Arrondi{" "}
          <input
            type="range"
            min="0"
            max="28"
            value={theme.radius}
            onChange={(e) => apply({ ...theme, radius: +e.target.value })}
          />
        </label>
        <p>
          <label>
            <input
              type="checkbox"
              checked={theme.gradient}
              onChange={(e) => apply({ ...theme, gradient: e.target.checked })}
            />{" "}
            Dégradé irisé
          </label>{" "}
          <label>
            <input
              type="checkbox"
              checked={theme.particles}
              onChange={(e) => apply({ ...theme, particles: e.target.checked })}
            />{" "}
            Particules
          </label>
        </p>
        <label>
          Fond de l’espace ALYA · GIF, WebP ou image jusqu’à 1 Mo
          <input
            type="file"
            accept="image/gif,image/webp,image/png,image/jpeg"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 1050000) return note("Fichier trop lourd");
              const r = new FileReader();
              r.onload = () =>
                apply({ ...theme, background: String(r.result) });
              r.readAsDataURL(f);
            }}
          />
        </label>
        <p>
          Alertes{" "}
          <select
            value={theme.sound}
            onChange={(e) => {
              apply({ ...theme, sound: e.target.value });
              ping(e.target.value);
            }}
          >
            {["Doux", "Cristal", "Muet"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </p>
      </article>
      <small>Les presets exportés incluent ton image.</small>
      <textarea
        placeholder="Colle un preset ALYA"
        value={raw}
        onChange={(e) => write(e.target.value)}
      />
      <button
        onClick={() => {
          write(JSON.stringify(theme));
          void navigator.clipboard
            .writeText(JSON.stringify(theme))
            .catch(() => note("Sélectionne le texte pour le copier"));
        }}
      >
        Exporter et copier
      </button>
      <button
        onClick={() => {
          try {
            apply(JSON.parse(raw));
          } catch {
            note("Preset illisible");
          }
        }}
      >
        Importer
      </button>
      <button onClick={() => apply(defaults)}>Réinitialiser</button>
      {err}
    </>
  );
}
export default function Guild({
  id,
  page,
  staff,
  who,
  events,
  members,
  show,
  open,
  desktop,
  prefs,
}: Props & { prefs: ReturnType<typeof useGuild> }) {
  const { person, save } = prefs;
  const [data, set] = useState<Data>({}),
    [error, fail] = useState(""),
    [busy, lock] = useState(false),
    [query, filter] = useState(""),
    [region, focus] = useState("Kanto"),
    [uid, choose] = useState(id),
    [plan, need] = useState([2, 1, 1, 0, 0]);
  const seq = useRef(0),
    working = useRef(false);
  const visible = [
    "QG",
    "World",
    "Carte",
    "Raids",
    "Wiki",
    "Contrats",
    "Duels",
    "Direction",
    "Discord",
  ].includes(page);
  async function run(op = "read", p: Record<string, unknown> = {}) {
    if (!supabase || working.current) return false;
    const n = ++seq.current,
      mutate = !["read", "world"].includes(op);
    if (mutate) {
      lock(true);
      working.current = true;
    }
    try {
      const { error, data } = await supabase.rpc("alya_guild", { op, p });
      if (error) throw Error(error.message);
      if (n !== seq.current) return false;
      if (op === "world")
        set((prev) => ({
          ...prev,
          people: data.people,
          items: [
            ...(data.items || []),
            ...(prev.items || []).filter((x) => x.kind !== "chat"),
          ],
        }));
      else set(data);
      fail("");
      return true;
    } catch (e) {
      fail(String(e));
      return false;
    } finally {
      if (mutate) {
        lock(false);
        working.current = false;
      }
    }
  }
  useEffect(() => {
    filter("");
    if (!visible) return;
    void run();
    const t = setInterval(
      () => void run(page === "World" ? "world" : "read"),
      page === "World" ? 2500 : 22000,
    );
    return () => clearInterval(t);
  }, [page]);
  if (page === "Chance") return <Luck id={id} />;
  if (page === "Atelier") return <Atelier {...prefs} />;
  if (!visible) return null;
  const items = data.items || [],
    people = data.people || [],
    list = (k: string) => items.filter((i) => i.kind === k);
  const rights = data.rights?.find((r) => r.member === id),
    manager = staff || rights?.contracts,
    editor = staff || rights?.wiki;
  const me = { ...person, member: id, room: true };
  const player = (skip = false) => (
    <select name="member" required>
      {members
        .filter((m) => !skip || m.id !== id)
        .map((m) => (
          <option value={m.id} key={m.id}>
            {m.name}
          </option>
        ))}
    </select>
  );
  function submit(
    kind: string,
    op = "new",
    more: Record<string, unknown> = {},
  ) {
    return async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const f = e.currentTarget,
        fields = Object.fromEntries(new FormData(f));
      if (fields.deadline)
        fields.deadline = new Date(String(fields.deadline)).toISOString();
      if (fields.role) fields.body = JSON.stringify([fields.role, fields.body]);
      if (await run(op, { kind, ...fields, ...more })) f.reset();
    };
  }
  const title = (
    <input name="title" placeholder="Titre" required maxLength={120} />
  );
  const body = (
    <textarea name="body" placeholder="Détails" required maxLength={4000} />
  );
  const deadline = (
    <label>
      Fin <input name="deadline" type="datetime-local" required />
    </label>
  );
  const remove = (r: Row) =>
    (staff || r.author === id) && (
      <button onClick={() => run("delete", { id: r.id })}>Retirer</button>
    );
  const chip = (v: Visitor) => (
    <p key={v.member}>
      ● {who(v.member)} · {v.activity} {v.available && " · disponible en raid"}{" "}
      {v.place && " · " + v.place}
    </p>
  );
  const point = (g: Row, u: string) =>
    g.scores?.find((s) => s.member === u)?.amount || 0;
  function contract(r: Row) {
    const count = (r.scores || []).reduce((s, c) => s + c.amount, 0);
    return (
      <article key={r.id}>
        <h3>{r.title}</h3>
        <p>{r.body}</p>
        <progress value={count} max={r.goal} />
        {count} / {r.goal} ·{" "}
        {r.status === "paid"
          ? "Récompense remise"
          : r.status === "won"
            ? "Objectif atteint"
            : Date.parse(r.deadline) < Date.now()
              ? "Échu"
              : "Fin le " + date(r.deadline)}
        {r.scores?.map((s) => (
          <small key={s.member}>
            {" "}
            · {who(s.member)} +{s.amount}
          </small>
        ))}
        {manager &&
          page === "Contrats" &&
          r.status === "live" &&
          Date.parse(r.deadline) > Date.now() && (
            <form onSubmit={submit("", "credit", { id: r.id })}>
              {player()}
              <input
                name="amount"
                required
                type="number"
                min={0}
                placeholder="Total validé du membre"
              />
              <button>Valider</button>
            </form>
          )}
        {manager && r.status === "won" && (
          <button onClick={() => run("paid", { id: r.id })}>
            Confirmer la remise manuelle
          </button>
        )}
        {staff && page === "Contrats" && remove(r)}
      </article>
    );
  }
  const presence = (
    <article>
      <label>
        <input
          type="checkbox"
          checked={person.visible}
          onChange={(e) => save({ ...person, visible: e.target.checked })}
        />{" "}
        Partager ma présence et mes indications avec ALYA
      </label>
      <p>
        <select
          value={person.activity}
          onChange={(e) => save({ ...person, activity: e.target.value })}
        >
          {activities.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>{" "}
        <label>
          <input
            type="checkbox"
            checked={person.available}
            onChange={(e) => save({ ...person, available: e.target.checked })}
          />{" "}
          Disponible en raid
        </label>
      </p>
      <small>
        Déclaration manuelle. La direction peut voir la dernière présence
        partagée. {prefs.fault}
      </small>
    </article>
  );
  const roster = list("roster").map((r) => {
    let role = "",
      info = "";
    try {
      const a = JSON.parse(r.body);
      if (Array.isArray(a)) [role, info] = a.map(String);
    } catch {}
    return { ...r, role, info };
  });
  const selected = data.rights?.find((r) => r.member === uid);
  return (
    <fieldset className="season guild" disabled={busy}>
      {error && <p role="alert">{error}</p>}
      {page === "QG" && (
        <>
          <article className="banner">
            <small>✦ ALÉKAIA　/　QUARTIER GÉNÉRAL</small>
            <h2>{list("motd")[0]?.title || "Bienvenue, " + who(id)}</h2>
            <p>{list("motd")[0]?.body}</p>
            <button onClick={() => show("World")}>
              Entrer dans ALYA World ↗
            </button>
          </article>
          {staff && (
            <details>
              <summary>Message de la direction</summary>
              <form onSubmit={submit("motd")}>
                {title}
                {body}
                <button>Publier</button>
              </form>
            </details>
          )}
          {presence}
          <div className="cgrid">
            <article>
              <h3>{people.length} en ligne</h3>
              {people.map(chip)}
            </article>
            <article>
              <h3>Prochains rendez-vous</h3>
              {events
                .filter((e) => Date.parse(e.starts) > Date.now())
                .slice(0, 4)
                .map((e, i) => (
                  <p key={i}>
                    {date(e.starts)} · {e.title}
                  </p>
                ))}
              <button onClick={() => show("Agenda")}>Agenda</button>
            </article>
            <article>
              <h3>Derniers shinys</h3>
              {data.latest?.map((h, i) => (
                <p key={i}>
                  ★ {who(h.owner)} · {dex.find((d) => d.id === h.species)?.fr}
                </p>
              ))}
              <button onClick={() => show("Mur")}>Mur</button>
            </article>
          </div>
          <h3>Objectifs en cours</h3>
          {list("contract")
            .filter(
              (r) => r.status === "live" && Date.parse(r.deadline) > Date.now(),
            )
            .map(contract)}
          <button onClick={() => show("Contrats")}>Contrats</button>
          <button onClick={() => show("Duels")}>Duels</button>
          <button onClick={() => show("Atelier")}>Atelier</button>
        </>
      )}
      {page === "World" && (
        <>
          <div className="crow">
            <strong>
              ALYA WORLD · {person.visible ? "En ligne" : "Invisible"}
            </strong>
            <label>
              <input
                type="checkbox"
                checked={person.visible}
                onChange={(e) => save({ ...person, visible: e.target.checked })}
              />{" "}
              Présence partagée
            </label>
          </div>
          <World
            me={me}
            peers={people}
            move={(x, y) => save({ ...person, x, y })}
            who={who}
            open={open}
          />
          <details>
            <summary>Avatar et familier</summary>
            {palette.map((c, i) => (
              <button
                key={c}
                title={"Tenue " + (i + 1)}
                style={{ background: c, color: "#121026" }}
                onClick={() => save({ ...person, color: i })}
              >
                {i === person.color ? "✓" : "○"}
              </button>
            ))}
            <select
              value={person.pet}
              onChange={(e) => save({ ...person, pet: +e.target.value })}
            >
              {["Mistral", "Goutte", "Flamme", "Éclat"].map((n, i) => (
                <option key={n} value={i}>
                  {n} ★
                </option>
              ))}
            </select>
          </details>
          <form onSubmit={submit("chat", "new", { title: "World" })}>
            <input
              name="body"
              required
              maxLength={320}
              placeholder="Message à la guilde · visible 24 h"
            />
            <button>Envoyer</button>
          </form>
          {list("chat")
            .slice(0, 35)
            .map((r) => (
              <p key={r.id}>
                <strong>{who(r.author)}</strong>　{r.body} {remove(r)}
              </p>
            ))}
        </>
      )}
      {page === "Carte" && (
        <>
          <h2>Carte des membres</h2>
          {presence}
          <div className="cgrid">
            {regions.map((r) => (
              <button
                key={r}
                aria-pressed={region === r}
                onClick={() => focus(r)}
              >
                {r === "Unova" ? "Unys" : r} ·{" "}
                {people.filter((v) => v.region === r).length}
              </button>
            ))}
          </div>
          <article>
            <label>
              Ma zone · {region}{" "}
              <select
                value={person.region === region ? person.place : ""}
                onChange={(e) =>
                  save({
                    ...person,
                    region: e.target.value ? region : "",
                    place: e.target.value,
                  })
                }
              >
                <option value="">Position masquée</option>
                {[
                  ...new Set(
                    dex.flatMap((m) =>
                      m.spots
                        .filter((x) => x[0] === region)
                        .map((x) => String(x[1])),
                    ),
                  ),
                ]
                  .sort()
                  .map((l) => (
                    <option key={l}>{l}</option>
                  ))}
              </select>
            </label>
            <p>Position choisie · {person.place || "aucune"}</p>
            <button onClick={() => save({ ...person, region: "", place: "" })}>
              Effacer
            </button>
          </article>
          <MapView
            key={region}
            id={id}
            region={region}
            people={people}
            who={who}
          />
          {people.filter((v) => v.region === region).map(chip)}
          <form
            onSubmit={submit("spot", "new", {
              title:
                region +
                " · " +
                (person.region === region ? person.place : "Général"),
            })}
          >
            <input
              name="body"
              required
              placeholder="Spot favori ou appel de groupe"
            />
            <button>Partager</button>
          </form>
          {list("spot")
            .filter((r) => r.title.startsWith(region))
            .map((r) => (
              <article key={r.id}>
                {r.title} · {who(r.author)}
                <p>{r.body}</p>
                {remove(r)}
              </article>
            ))}
        </>
      )}
      {page === "Contrats" && (
        <>
          <h2>Contrats de chasse</h2>
          <p>
            Les responsables vérifient les contributions et remettent les
            récompenses en jeu.
          </p>
          {manager && (
            <form onSubmit={submit("contract")}>
              {title}
              <input
                name="body"
                placeholder="Conditions et récompense"
                required
              />
              <input
                name="goal"
                type="number"
                min={1}
                required
                placeholder="Objectif commun"
              />
              {deadline}
              <button>Créer</button>
            </form>
          )}
          {list("contract").map(contract)}
        </>
      )}
      {page === "Duels" && (
        <>
          <h2>Duels · Elo</h2>
          <form onSubmit={submit("duel")}>
            {player(true)}
            <select name="title">
              {[
                "Premier shiny",
                "Type imposé",
                "Course aux shinys",
                "Rentabilité",
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <input
              name="body"
              placeholder="Règles et preuve attendue"
              required
            />
            {deadline}
            <button>Défier</button>
          </form>
          <p>
            {data.ratings
              ?.sort((a, b) => b.rating - a.rating)
              .map((r) => who(r.member) + " " + r.rating)
              .join("　") ||
              "Départ à 1 000 points. Arbitrage par un responsable extérieur."}
          </p>
          {list("duel").map((r) => (
            <article key={r.id}>
              <strong>
                {who(r.author)} {point(r, r.author)} — {point(r, r.subject)}{" "}
                {who(r.subject)}
              </strong>
              <p>
                {r.title} · {r.body} · {date(r.deadline)}
              </p>
              {r.status === "invited" &&
                (Date.parse(r.deadline) <= Date.now() ? (
                  "Invitation expirée"
                ) : r.subject === id ? (
                  <>
                    <button onClick={() => run("join", { id: r.id })}>
                      Accepter
                    </button>
                    <button onClick={() => run("decline", { id: r.id })}>
                      Refuser
                    </button>
                  </>
                ) : (
                  "Invitation envoyée"
                ))}
              {r.status === "declined" && "Refusé"}
              {r.status === "done" &&
                "Vainqueur · " + who(r.winner) + " · " + r.result}
              {r.status === "live" &&
                ([r.author, r.subject].includes(id) ? (
                  Date.parse(r.deadline) > Date.now() ? (
                    <form onSubmit={submit("", "score", { id: r.id })}>
                      <input
                        type="number"
                        min={0}
                        required
                        name="amount"
                        placeholder="Mon score"
                      />
                      <button>Déclarer</button>
                    </form>
                  ) : (
                    "En attente d’arbitrage"
                  )
                ) : staff ? (
                  <form onSubmit={submit("", "settle", { id: r.id })}>
                    <select name="member">
                      {[r.author, r.subject].map((m) => (
                        <option key={m} value={m}>
                          {who(m)}
                        </option>
                      ))}
                    </select>
                    <input name="body" placeholder="Décision" required />
                    <button>Valider le gagnant</button>
                  </form>
                ) : (
                  "En cours"
                ))}
            </article>
          ))}
        </>
      )}
      {page === "Wiki" && (
        <>
          <h2>Wiki ALYA</h2>
          <details>
            <summary>Proposer un guide</summary>
            <form onSubmit={submit("wiki")}>
              {title}
              {body}
              <button>Soumettre</button>
            </form>
          </details>
          <input
            placeholder="Chercher un guide"
            value={query}
            onChange={(e) => filter(e.target.value)}
          />
          {list("wiki")
            .filter((r) =>
              (r.title + " " + r.body)
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
            .map((r) => (
              <article key={r.id}>
                <small>
                  {who(r.author)} ·{" "}
                  {r.status === "live"
                    ? "Publié"
                    : r.status === "pending"
                      ? "À valider"
                      : "Refusé"}
                </small>
                <h3>{r.title}</h3>
                <p>{r.body}</p>
                {editor &&
                  id !== r.author &&
                  r.status === "pending" &&
                  [true, false].map((ok) => (
                    <button
                      key={String(ok)}
                      onClick={() => run("review", { id: r.id, ok })}
                    >
                      {ok ? "Publier" : "Refuser"}
                    </button>
                  ))}
                {remove(r)}
              </article>
            ))}
        </>
      )}
      {page === "Raids" && (
        <>
          <h2>Composition de raid</h2>
          <form onSubmit={submit("roster")}>
            <input name="title" required placeholder="Pokémon" />
            <select name="role">
              {roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <input
              name="body"
              required
              placeholder="Niveau, talents, IV et attaques"
            />
            <button>Ajouter</button>
          </form>
          <p>
            Indique les places à pourvoir. Un joueur disponible occupe au plus
            un poste.
          </p>
          <div className="cgrid">
            {roles.map((r, i) => (
              <label key={r}>
                {r}
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={plan[i]}
                  onChange={(e) =>
                    need(
                      plan.map((x, j) =>
                        i === j
                          ? Math.max(
                              0,
                              Math.min(10, Math.floor(+e.target.value)),
                            )
                          : x,
                      ),
                    )
                  }
                />
              </label>
            ))}
          </div>
          <Roster plan={plan} rows={roster} people={people} who={who} />
          <h3>Stratégies</h3>
          <form onSubmit={submit("raid")}>
            {title}
            {body}
            <button>Enregistrer</button>
          </form>
          {[...list("raid"), ...roster].map((r) => (
            <article key={r.id}>
              {who(r.author)} · {r.title}
              <p>
                {"role" in r && "info" in r
                  ? String(r.role) + " · " + String(r.info)
                  : r.body}
              </p>
              {remove(r)}
            </article>
          ))}
        </>
      )}
      {page === "Direction" && staff && (
        <>
          <h2>Gestion de guilde</h2>
          <button onClick={() => open("user-admin")}>
            Candidatures et sanctions
          </button>
          <select value={uid} onChange={(e) => choose(e.target.value)}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <h3>Délégations · {who(uid)}</h3>
          {(["wiki", "contracts"] as const).map((k) => (
            <button
              key={k}
              aria-pressed={!!selected?.[k]}
              onClick={() =>
                run("permit", {
                  member: uid,
                  wiki: !!selected?.wiki,
                  contracts: !!selected?.contracts,
                  [k]: !selected?.[k],
                })
              }
            >
              {k === "wiki" ? "Modérer le wiki" : "Gérer les contrats"} ·{" "}
              {selected?.[k] ? "oui" : "non"}
            </button>
          ))}
          <form
            onSubmit={submit("note", "new", { member: uid, title: "Interne" })}
          >
            <textarea
              name="body"
              placeholder="Note réservée aux DEV et Gourous"
              required
            />
            <button>Ajouter</button>
          </form>
          {list("note")
            .filter((r) => r.subject === uid)
            .map((r) => (
              <p key={r.id}>
                {date(r.created)} · {who(r.author)} · {r.body} {remove(r)}
              </p>
            ))}
          <details>
            <summary>Entrées et sorties du Companion</summary>
            {data.movements?.map((m, i) => (
              <p key={i}>
                {date(m.recorded)} · {m.nickname} · {m.action}
              </p>
            )) || "Aucun mouvement enregistré."}
          </details>
          {data.stats?.map((s) => (
            <p key={s.member}>
              {who(s.member)} · {s.status} depuis {date(s.since)} · dernière
              présence {date(s.last)} · {s.events} inscription(s)
            </p>
          ))}
        </>
      )}
      {page === "Discord" && (
        <>
          <h2>Discord</h2>
          <p>
            Le relais serveur doit être configuré pour les annonces, rappels et
            rôles. Vérifie ton activité avant de l’afficher.
          </p>
          {presence}
          {desktop && <Discord activity={person.activity} />}
          {staff && (
            <>
              <h3>Association vérifiée par la direction</h3>
              <form onSubmit={submit("", "link")}>
                {player()}
                <input
                  name="body"
                  pattern="[0-9]{16,21}"
                  placeholder="ID Discord ou vide pour retirer"
                />
                <button>Associer</button>
              </form>
              {data.links?.map((l) => (
                <p key={l.member}>
                  {who(l.member)} · {l.snowflake}
                </p>
              ))}
            </>
          )}
        </>
      )}
    </fieldset>
  );
}
function Roster({
  plan,
  rows,
  people,
  who,
}: {
  plan: number[];
  rows: (Row & { role: string; info: string })[];
  people: Visitor[];
  who: (u: string) => string;
}) {
  const seats = roles.flatMap((r, i) => Array(plan[i]).fill(r) as string[]);
  const picks = new Map<string, number>(),
    valid = rows.filter((r) =>
      people.some((v) => v.available && v.member === r.author),
    );
  function match(i: number, visited: Set<string>): boolean {
    for (const r of valid) {
      if (r.role !== seats[i] || visited.has(r.author)) continue;
      visited.add(r.author);
      const j = picks.get(r.author);
      if (j === undefined || match(j, visited)) {
        picks.set(r.author, i);
        return true;
      }
    }
    return false;
  }
  seats.forEach((_, i) => match(i, new Set()));
  return (
    <article>
      {seats.map((s, i) => {
        const u = [...picks].find(([, v]) => v === i)?.[0],
          r = valid.find((x) => x.author === u && x.role === s);
        return (
          <p key={i}>
            {s} ·{" "}
            {r
              ? who(r.author) + " / " + r.title + " · " + r.info
              : "Place libre"}
          </p>
        );
      })}
    </article>
  );
}
function Discord({ activity }: { activity: string }) {
  const [client, set] = local("alya.discord.app", ""),
    [status, note] = useState("");
  async function sync(clear: boolean) {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("alya_presence", {
        client,
        activity: clear ? "" : activity,
      });
      note(clear ? "Présence retirée" : "Activité transmise à Discord");
    } catch (e) {
      note("Connexion impossible · " + String(e));
    }
  }
  return (
    <article>
      Présence Discord Windows · {activity}
      <p>
        <input
          value={client}
          onChange={(e) => set(e.target.value)}
          placeholder="ID application Discord"
        />
      </p>
      <button onClick={() => sync(false)}>Afficher cette activité</button>
      <button onClick={() => sync(true)}>Retirer</button>
      <p>{status}</p>
    </article>
  );
}
import { MapNotes } from "./Seasons";
function MapView({
  id,
  region,
  people,
  who,
}: {
  id: string;
  region: string;
  people: Visitor[];
  who: (u: string) => string;
}) {
  const key = "alya.map." + id + "." + region;
  const [v, refresh] = useState(0);
  const map = localStorage.getItem(key),
    coords = JSON.parse(localStorage.getItem(key + ".spots") || "{}");
  const spots = [
    ...new Set(
      dex.flatMap((m) =>
        m.spots.filter((x) => x[0] === region).map((x) => String(x[1])),
      ),
    ),
  ].sort();
  const shown = people.filter((p) => p.region === region && coords[p.place]);
  return (
    <>
      <MapNotes id={id} region={region} places={spots} />
      <button onClick={() => refresh(v + 1)}>Actualiser les repères</button>
      {map && (
        <div style={{ position: "relative" }}>
          <img className="proof" src={map} alt={region} />
          {[...new Set(shown.map((p) => p.place))].map((l) => (
            <b
              key={l}
              style={{
                position: "absolute",
                background: "#10112be0",
                color: "gold",
                fontSize: 12,
                left: coords[l][0] + "%",
                top: coords[l][1] + "%",
                transform: "translate(-50%,-50%)",
              }}
            >
              ★{" "}
              {shown
                .filter((p) => p.place === l)
                .map((p) => who(p.member))
                .join(", ")}
            </b>
          ))}
        </div>
      )}
    </>
  );
}

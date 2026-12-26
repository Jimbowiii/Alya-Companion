import Guild, { useGuild } from "./Guild";
import { sections } from "./Sections";
import Seasons from "./Seasons";
import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Bell, X, PanelsTopLeft } from "lucide-react";
import { sendNotification } from "@tauri-apps/plugin-notification";
import { ensureBerryNotificationPermission } from "./berryTimers";
import { supabase, getAlyaDashboardEvent } from "./auth";
import Mini from "./Mini";
import { species } from "./baseSpecies";
import "./club.css";

type Member = {
  id: string;
  name: string;
  avatar: string;
  since: string;
  role: string;
  bio: string;
  ready: boolean;
  shinies: string;
  badges: string[];
};
type Post = {
  id: string;
  member: string;
  offer: boolean;
  item: string;
  qty: number;
};
type Meet = {
  id: string;
  title: string;
  kind: string;
  starts: string;
  people: string[];
};
type Score = {
  member: string;
  hands: number;
  games: number;
  wins: number;
  week: number;
  month: number;
};
type ClubData = {
  members?: Member[];
  posts?: Post[];
  events?: Meet[];
  invites?: { sender: string; code: string; created: string }[];
  history?: {
    played: string;
    hand: number;
    net: number;
    result: string;
    board: string[];
    cards: string[];
  }[];
  scores?: Score[];
  targets?: {
    id: string;
    rows: { species: number; quantity: number; goal: number }[];
  }[];
};
type Table = { code: string; lobby: boolean; turn: boolean; end: number };
type Props = {
  id: string;
  staff: boolean;
  pending: number;
  update?: string | null;
  openAdmin?: () => void;
  mobile?: boolean;
  go?: (tab: "poker" | "settings" | "user-admin") => void;
};
const date = (s: string) =>
  new Date(s).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  });
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\s-]/g, "")
    .replace(/^metamorphs?$|^dittos?$/, "ditto");
const positive = (v: unknown) =>
  Math.min(9999999, Math.max(0, Math.floor(Number(v) || 0)));
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const cards = (list: string[]) =>
  list
    .map((c) => c[0].replace("T", "10") + ("♠♥♦♣"["shdc".indexOf(c[1])] || ""))
    .join(" ");
export default function Club({
  id,
  staff,
  pending,
  update,
  go,
  mobile = false,
  openAdmin,
}: Props) {
  const [page, show] = useState(""),
    [data, set] = useState<ClubData>({}),
    [error, fail] = useState(""),
    [busy, lock] = useState(false),
    [success, done] = useState("");
  const [table, sit] = useState<Table | null>(null),
    [now, tick] = useState(Date.now),
    [period, rank] = useState<"week" | "month" | "wins">("week");
  const [stocks, stock] = useState<Record<string, number[]>>({}),
    [news, announce] = useState(""),
    [search, find] = useState("");
  const key = "alya.club." + id;
  const [read, seen] = useState(localStorage.getItem(key) || ""),
    [alarm, remind] = useState(localStorage.getItem(key + ".alarm") || "");
  const [enabled, enable] = useState(
    localStorage.getItem(key + ".notify") === "1",
  );
  const seq = useRef(0),
    submitted = useRef(false);
  async function run(op = "read", payload: Record<string, unknown> = {}) {
    if (!supabase || submitted.current) return;
    const n = ++seq.current;
    if (op !== "read") {
      submitted.current = true;
      lock(true);
      done("");
    }
    try {
      const { data: value, error: e } = await supabase.rpc("alya_club", {
        op,
        payload,
      });
      if (n !== seq.current) return;
      if (e || !value)
        throw Error(
          "Espace équipe indisponible. Vérifie la connexion et la migration RC16.",
        );
      set(value);
      style(value.wear || []);
      fail("");
      if (op !== "read")
        done(op === "invite" ? "Invitation envoyée" : "Enregistré");
    } catch (e) {
      if (n === seq.current) fail(String(e));
    } finally {
      if (op !== "read") {
        submitted.current = false;
        lock(false);
      }
    }
  }
  useEffect(() => {
    const refresh = () => {
      void run();
      void getAlyaDashboardEvent()
        .then((v) =>
          announce(
            v?.active && (!v.ends_at || Date.parse(v.ends_at) > Date.now())
              ? v.title
              : "",
          ),
        )
        .catch(() => {});
    };
    const handle = (e: Event) => sit((e as CustomEvent).detail);
    window.addEventListener("alya.table", handle);
    refresh();
    const poll = setInterval(refresh, 30000),
      clock = setInterval(() => tick(Date.now()), 5000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
      window.removeEventListener("alya.table", handle);
    };
  }, [id]);
  useEffect(() => {
    if (page !== "Prépa" || !staff || !supabase) return;
    let valid = true;
    Promise.all([
      supabase.from("shiny_war_documents").select("user_id,data"),
      supabase.from("alya_shiny_war_extra").select("user_id,breeder_rows"),
    ]).then(([a, b]) => {
      if (!valid) return;
      if (a.error || b.error) {
        fail("Stocks indisponibles");
        return;
      }
      const all: Record<string, number[]> = {};
      for (const d of a.data)
        all[d.user_id] = [
          arr(d.data)
            .flatMap((x) => arr(x?.characters))
            .reduce((s, c) => s + positive(c?.ditto), 0),
          0,
        ];
      for (const d of b.data)
        (all[d.user_id] ??= [0, 0])[1] = arr(d.breeder_rows).reduce(
          (s, r) => s + positive(r?.quantity),
          0,
        );
      stock(all);
    });
    return () => {
      valid = false;
    };
  }, [page, staff]);
  const members = data.members || [],
    posts = data.posts || [],
    events = data.events || [],
    scores = data.scores || [];
  const who = (uid: string) =>
    members.find((m) => m.id === uid)?.name || "Ancien membre";
  const mine = members.find((m) => m.id === id);
  const matches = (p: Post) =>
    posts.filter(
      (q) =>
        q.member !== p.member &&
        q.offer !== p.offer &&
        norm(q.item) === norm(p.item),
    );
  const turn = table?.turn && table.end > now ? table.end : 0;
  const notices: {
    text: string;
    action: () => void;
    key: string;
    urgent?: boolean;
  }[] = [];
  function add(text: string, action: () => void, k = text, urgent = false) {
    notices.push({ text, action, key: k, urgent });
  }
  function navigate(tab: "poker" | "settings" | "user-admin") {
    show("");
    go?.(tab);
  }
  if (turn)
    add("♠ À toi de jouer", () => navigate("poker"), "turn" + turn, true);
  if (staff && pending)
    add(pending + " inscription(s) en attente", () =>
      go ? navigate("user-admin") : (show(""), openAdmin?.()),
    );
  if (update) add("Mise à jour " + update, () => navigate("settings"));
  if (news) add(news, () => show("Agenda"));
  for (const i of data.invites || [])
    add(
      who(i.sender) + " t’invite au poker · " + i.code,
      () => {
        if (go) {
          navigate("poker");
          if (!table)
            window.dispatchEvent(
              new CustomEvent("alya.join", { detail: i.code }),
            );
        } else show("Poker");
      },
      i.created,
      true,
    );
  for (const e of events) {
    const delay = Date.parse(e.starts) - now;
    if (e.kind !== "Annonce" && delay < 0) continue;
    const soon = e.people?.includes(id) && delay <= 900000;
    add(
      (soon ? "Dans moins de 15 min · " : "") + e.kind + " · " + e.title,
      () => show("Agenda"),
      e.id + (soon ? "soon" : ""),
      soon,
    );
  }
  for (const p of posts.filter((p) => p.member === id))
    for (const q of matches(p))
      add(
        who(q.member) +
          (q.offer ? " propose " : " cherche ") +
          q.qty +
          " " +
          q.item,
        () => show("Entraide"),
        p.id + q.id,
        true,
      );
  const alarmText =
    alarm && now >= Date.parse(alarm) ? "Ton rappel · " + date(alarm) : "";
  if (alarmText) add(alarmText, () => show("Alertes"), alarm, true);
  const unread = notices.filter((n) => !read.split("|").includes(n.key));
  useEffect(() => {
    if (!enabled) return;
    for (const n of notices.filter((n) => n.urgent)) {
      const k = key + ".sent." + n.key;
      if (localStorage.getItem(k)) continue;
      localStorage.setItem(k, "1");
      try {
        window.dispatchEvent(new Event("alya.ring"));
        sendNotification({ title: "ALYA Companion", body: n.text });
      } catch {
        localStorage.removeItem(k);
      }
    }
  }, [enabled, notices.map((n) => n.key).join("|")]);
  const names = new Map(species.map(([n, fr]) => [n, fr]));
  const totals = new Map<number, number[]>();
  const targets = (data.targets || []).flatMap((t) =>
    members.some((m) => m.id === t.id)
      ? arr(t.rows)
          .filter((r) => names.has(r?.species))
          .map((r) => ({
            id: t.id,
            n: r.species as number,
            q: positive(r.quantity),
            g: positive(r.goal),
          }))
      : [],
  );
  for (const t of targets) {
    const a = totals.get(t.n) || [0, 0, 0];
    a[0] += t.q;
    a[1] += t.g;
    a[2] += Math.max(0, t.g - t.q);
    totals.set(t.n, a);
  }
  const points = (uid: string) => scores.find((s) => s.member === uid);
  const prefs = useGuild(id, page);
  const category =
    Object.keys(sections).find((k) => sections[k].includes(page)) ||
    (page === "Direction"
      ? "Guilde"
      : page === "Prépa"
        ? "Shiny-Wars"
        : "Équipe");
  const tabs = [
    ...sections[category],
    ...(staff && category === "Guilde" ? ["Direction"] : []),
    ...(staff && category === "Shiny-Wars" ? ["Prépa"] : []),
  ];
  const [styles, style] = useState<string[][]>([]);
  useEffect(() => {
    const el = document.querySelector<HTMLIFrameElement>(".poker-frame");
    const apply = () => {
      const b = el?.contentDocument?.body;
      if (!b) return;
      for (const [item, cls] of [
        ["back", "boreal"],
        ["felt", "amethyst"],
      ])
        b.classList.toggle(
          cls,
          styles.some(([u, k]) => u === id && k === item),
        );
    };
    apply();
    el?.addEventListener("load", apply);
    return () => el?.removeEventListener("load", apply);
  }, [styles, id]);
  const has = (m: string, k: string) =>
    styles.some(([u, x]) => u === m && x === k);
  useEffect(() => {
    const open = (e: Event) => show((e as CustomEvent).detail);
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") show("");
    };
    window.addEventListener("alya.open", open);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("alya.open", open);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  useEffect(() => {
    const el = document.querySelector(".cbody");
    if (el) el.scrollTop = 0;
    done("");
  }, [page]);
  const form = (op: string) => (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if (values.starts)
      values.starts = new Date(String(values.starts)).toISOString();
    if (
      op === "event" &&
      values.kind !== "Annonce" &&
      (!values.starts || Date.parse(String(values.starts)) <= Date.now())
    )
      return fail("Choisis une date à venir.");
    void run(op, { ...values, ready: !!values.ready });
  };
  const [kind, choose] = useState("Raid");
  return (
    <>
      <div className="clubLaunch">
        <button
          className={turn ? "turnNow" : ""}
          title="Espace équipe et notifications"
          onClick={() => {
            if (turn) return navigate("poker");
            show(unread.length ? "Alertes" : "QG");
            void run();
          }}
        >
          <Bell size={16} />
          <span>{turn ? "À toi !" : "ALYA"}</span>
          {unread.length > 0 && <b>{unread.length}</b>}
        </button>
        {go && !mobile && (
          <button title="Mini-compagnon" onClick={() => show("mini")}>
            <PanelsTopLeft size={16} />
          </button>
        )}
      </div>

      {page &&
        createPortal(
          page === "mini" ? (
            <Mini
              close={() => show("")}
              turn={turn}
              onPoker={() => navigate("poker")}
              alarm={alarmText}
            />
          ) : (
            <div
              className="clubShade"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) show("");
              }}
            >
              <section role="dialog" aria-label="Équipe ALYA" className="club">
                <div className="crow">
                  <button title="Quartier général" onClick={() => show("QG")}>
                    ✦ QG
                  </button>
                  <select
                    aria-label="Catégorie"
                    value={category}
                    onChange={(e) => show(sections[e.target.value][0])}
                  >
                    {Object.keys(sections).map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <button aria-label="Fermer" onClick={() => show("")}>
                    <X size={16} />
                  </button>
                </div>
                <nav>
                  {tabs.map((t) => (
                    <button
                      key={t}
                      aria-pressed={page === t}
                      onClick={() => {
                        show(t);
                        done("");
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </nav>
                <div className="cbody">
                  <Guild
                    id={id}
                    page={page}
                    staff={staff}
                    members={members}
                    events={events}
                    who={who}
                    show={show}
                    prefs={prefs}
                    desktop={!!go && !mobile}
                    open={(s) => {
                      if (s === "user-admin") {
                        if (go) navigate("user-admin");
                        else {
                          show("");
                          openAdmin?.();
                        }
                      } else if (s === "Poker" && go) navigate("poker");
                      else show(s);
                    }}
                  />
                  <Seasons
                    page={page}
                    id={id}
                    staff={staff}
                    who={who}
                    style={style}
                    show={show}
                  />
                  {error && <p role="alert">{error}</p>}
                  {success && <small role="status">{success}</small>}
                  {page === "Alertes" && (
                    <>
                      <div className="crow">
                        <h2>Notifications</h2>
                        <button
                          onClick={() => {
                            const s = notices.map((n) => n.key).join("|");
                            seen(s);
                            localStorage.setItem(key, s);
                          }}
                        >
                          Tout marquer comme lu
                        </button>
                      </div>
                      {notices.map((n, i) => (
                        <button
                          key={i}
                          className="noticeRow"
                          onClick={n.action}
                        >
                          {unread.includes(n) ? "● " : ""}
                          {n.text} ↗
                        </button>
                      ))}
                      {!notices.length && <p>Aucune nouvelle alerte.</p>}
                      <article>
                        <h3>Mes rappels</h3>
                        <button
                          onClick={async () => {
                            if (
                              !enabled &&
                              !(await ensureBerryNotificationPermission())
                            )
                              return fail(
                                "Notifications système non autorisées",
                              );
                            localStorage.setItem(
                              key + ".notify",
                              enabled ? "0" : "1",
                            );
                            enable(!enabled);
                          }}
                        >
                          Notifications système ·{" "}
                          {enabled ? "activées" : "désactivées"}
                        </button>
                        <p>
                          Tour de poker, invitations, entraide et événements
                          auxquels tu participes, 15 minutes avant le début.
                          Garde le Companion ouvert.
                        </p>
                        <label>
                          Rappel personnel{" "}
                          <input
                            type="datetime-local"
                            value={alarm}
                            onChange={(e) => {
                              remind(e.target.value);
                              localStorage.setItem(
                                key + ".alarm",
                                e.target.value,
                              );
                            }}
                          />
                        </label>
                      </article>
                    </>
                  )}
                  {page === "Agenda" && (
                    <>
                      <h2>Agenda de l’équipe</h2>
                      {news && <article>{news}</article>}
                      {staff && (
                        <form onSubmit={form("event")}>
                          <select
                            name="kind"
                            value={kind}
                            onChange={(e) => choose(e.target.value)}
                          >
                            {[
                              "Raid",
                              "Chasse",
                              "Tournoi",
                              "Réunion",
                              "Annonce",
                            ].map((k) => (
                              <option key={k}>{k}</option>
                            ))}
                          </select>
                          <input
                            name="title"
                            placeholder="Titre et consignes"
                            maxLength={200}
                            required
                          />
                          {kind !== "Annonce" && (
                            <input
                              name="starts"
                              type="datetime-local"
                              required
                            />
                          )}
                          <button disabled={busy}>Publier</button>
                        </form>
                      )}
                      {!events.length && <p>Pas encore d’événement.</p>}
                      {events.map((e) => (
                        <article key={e.id}>
                          <small>
                            {e.kind} · {date(e.starts)}
                          </small>
                          <h3>{e.title}</h3>
                          {e.kind !== "Annonce" && (
                            <>
                              <p>
                                {e.people?.length || 0} inscrit(s)　
                                {e.people?.map(who).join(" · ")}
                              </p>
                              {Date.parse(e.starts) > now && (
                                <button
                                  disabled={busy}
                                  onClick={() =>
                                    run(
                                      e.people?.includes(id) ? "leave" : "join",
                                      { id: e.id },
                                    )
                                  }
                                >
                                  {e.people?.includes(id)
                                    ? "Me désinscrire"
                                    : "Participer"}
                                </button>
                              )}
                            </>
                          )}
                          {staff && (
                            <button
                              disabled={busy}
                              onClick={() => run("cancel", { id: e.id })}
                            >
                              Retirer
                            </button>
                          )}
                        </article>
                      ))}
                    </>
                  )}
                  {page === "Entraide" && (
                    <>
                      <h2>Banque d’entraide</h2>
                      <form onSubmit={form("post")}>
                        <select name="offer">
                          <option value="false">Je cherche</option>
                          <option value="true">Je propose</option>
                        </select>
                        <input
                          name="item"
                          required
                          maxLength={64}
                          placeholder="Ditto, Barpau…"
                        />
                        <input
                          name="qty"
                          type="number"
                          min={1}
                          max={9999999}
                          defaultValue={1}
                          required
                        />
                        <button disabled={busy}>Ajouter</button>
                      </form>
                      <p>
                        Les quantités sont déclaratives. Confirmez l’échange en
                        jeu.
                      </p>
                      {posts.map((p) => (
                        <article key={p.id}>
                          <div className="crow">
                            <strong>
                              {who(p.member)} {p.offer ? "propose" : "cherche"}{" "}
                              {p.qty} × {p.item}
                            </strong>
                            {p.member === id && (
                              <button
                                disabled={busy}
                                onClick={() => run("remove", { id: p.id })}
                              >
                                Retirer
                              </button>
                            )}
                          </div>
                          {matches(p).map((q) => (
                            <p key={q.id}>
                              ↳ {who(q.member)} · jusqu’à{" "}
                              {Math.min(q.qty, p.qty)} en commun
                            </p>
                          ))}
                        </article>
                      ))}
                    </>
                  )}
                  {page === "Membres" && (
                    <>
                      <h2>{members.length} membres</h2>
                      {mine && (
                        <details>
                          <summary>Modifier ma fiche</summary>
                          <form onSubmit={form("profile")}>
                            <input
                              name="bio"
                              defaultValue={mine.bio || ""}
                              maxLength={180}
                              placeholder="Présentation"
                            />
                            <textarea
                              name="shinies"
                              defaultValue={mine.shinies || ""}
                              placeholder="Mes shinys, un par ligne"
                              maxLength={1500}
                            />
                            <label>
                              <input
                                type="checkbox"
                                name="ready"
                                defaultChecked={mine.ready}
                              />{" "}
                              Prêt pour la Shiny War
                            </label>
                            <button disabled={busy}>Enregistrer</button>
                          </form>
                          <small>
                            Modifie ton avatar depuis ton compte ALYA.
                          </small>
                        </details>
                      )}
                      <input
                        placeholder="Rechercher un membre"
                        value={search}
                        onChange={(e) => find(e.target.value)}
                      />
                      <div className="cgrid">
                        {members
                          .filter((m) => norm(m.name).includes(norm(search)))
                          .map((m) => {
                            const wins = points(m.id)?.wins || 0;
                            return (
                              <article
                                key={m.id}
                                className={styles
                                  .filter((a) => a[0] === m.id)
                                  .map((a) => "cos-" + a[1])
                                  .join(" ")}
                              >
                                {m.avatar && <img src={m.avatar} alt="" />}
                                <h3>{m.name}</h3>
                                {has(m.id, "title") && <em>Éclat céleste</em>}
                                <small>
                                  {m.role} · depuis le{" "}
                                  {date(m.since).split(" ")[0]}
                                </small>
                                <p>{m.bio}</p>
                                <p>
                                  ★{" "}
                                  {m.shinies
                                    ?.split("\n")
                                    .filter((x) => x.trim())
                                    .join(" · ") || "Aucun shiny indiqué"}
                                </p>
                                <p>
                                  {wins} victoire(s) ·{" "}
                                  {
                                    events.filter((e) =>
                                      e.people?.includes(m.id),
                                    ).length
                                  }{" "}
                                  inscription(s) à l’agenda
                                </p>
                                {[
                                  ...(m.badges || []),
                                  ...(has(m.id, "badge")
                                    ? ["★ Étoile ALYA"]
                                    : []),
                                  ...(wins ? ["As du poker"] : []),
                                  ...(wins >= 10 ? ["Dix victoires"] : []),
                                ].map((b) => (
                                  <em key={b}>{b}</em>
                                ))}
                                {table?.lobby && m.id !== id && (
                                  <button
                                    disabled={busy}
                                    onClick={() =>
                                      run("invite", {
                                        id: m.id,
                                        code: table.code,
                                      })
                                    }
                                  >
                                    Inviter au poker
                                  </button>
                                )}
                              </article>
                            );
                          })}
                      </div>
                    </>
                  )}
                  {page === "Poker" && (
                    <>
                      <h2>Palmarès du poker</h2>
                      <p>
                        Depuis la mise en service de la RC16 ·{" "}
                        {points(id)?.hands || 0} mains · {points(id)?.wins || 0}{" "}
                        victoires sur {points(id)?.games || 0} parties
                      </p>
                      {go && (
                        <button onClick={() => navigate("poker")}>
                          Ouvrir la table ↗
                        </button>
                      )}
                      {table?.lobby && (
                        <button onClick={() => show("Membres")}>
                          Inviter des membres
                        </button>
                      )}
                      <h3>Victoires</h3>
                      {(["week", "month", "wins"] as const).map((p, i) => (
                        <button
                          key={p}
                          aria-pressed={period === p}
                          onClick={() => rank(p)}
                        >
                          {["Semaine", "Mois", "Total"][i]}
                        </button>
                      ))}
                      {scores
                        .filter(
                          (s) =>
                            members.some((m) => m.id === s.member) &&
                            s[period] > 0,
                        )
                        .sort((a, b) => b[period] - a[period])
                        .map((s, i) => (
                          <p key={s.member}>
                            {i + 1}. {who(s.member)} · {s[period]}
                          </p>
                        ))}
                      <h3>Mes dernières mains</h3>
                      {!data.history?.length && <p>Aucune main archivée.</p>}
                      {data.history?.map((h, i) => (
                        <article key={i}>
                          <small>
                            {date(h.played)} · Main {h.hand}
                          </small>
                          <h3>
                            {cards(h.cards)}　/　{cards(h.board) || "Préflop"}
                          </h3>
                          {h.result} · Solde {h.net > 0 ? "+" : ""}
                          {h.net}
                        </article>
                      ))}
                    </>
                  )}
                  {page === "Prépa" && staff && (
                    <>
                      <h2>Shiny War · Préparation collective</h2>
                      <div className="cgrid">
                        {[
                          [
                            "Prêts",
                            members.filter((m) => m.ready).length +
                              " / " +
                              members.length,
                          ],
                          ["Dittos", 0],
                          ["Breeders", 1],
                          ["Cibles", totals.size],
                        ].map(([k, v], i) => (
                          <article key={k}>
                            <small>{k}</small>
                            <h2>
                              {i === 1 || i === 2
                                ? members.reduce(
                                    (s, m) =>
                                      s + (stocks[m.id]?.[Number(v)] || 0),
                                    0,
                                  )
                                : v}
                            </h2>
                          </article>
                        ))}
                      </div>
                      {[...totals].map(([n, [q, g, missing]]) => (
                        <article key={n}>
                          <div className="crow">
                            <strong>{names.get(n)}</strong>
                            {q} / {g || "—"} · {missing} manquants
                          </div>
                          {g > 0 && <progress value={g - missing} max={g} />}
                          {targets
                            .filter((t) => t.n === n)
                            .map((t, i) => (
                              <p key={i}>
                                {who(t.id)} · {t.q} / {t.g || "objectif libre"}{" "}
                                {t.g > t.q && " · manque " + (t.g - t.q)}
                              </p>
                            ))}
                          <small>
                            {posts
                              .filter(
                                (p) =>
                                  p.offer &&
                                  species
                                    .find((a) => a[0] === n)
                                    ?.slice(1)
                                    .some(
                                      (x) => norm(String(x)) === norm(p.item),
                                    ),
                              )
                              .map((p) => who(p.member) + " propose " + p.qty)
                              .join(" · ")}
                          </small>
                        </article>
                      ))}
                      {members.map((m) => (
                        <p key={m.id}>
                          {m.ready ? "✓" : "○"} {m.name} ·{" "}
                          {stocks[m.id]?.[0] || 0} Dittos ·{" "}
                          {stocks[m.id]?.[1] || 0} breeders
                        </p>
                      ))}
                    </>
                  )}
                </div>
              </section>
            </div>
          ),
          document.body,
        )}
    </>
  );
}

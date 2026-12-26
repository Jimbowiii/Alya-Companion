import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, X } from "lucide-react";
import { supabase } from "./auth";
import "./access.css";
type Member = {
  id: string;
  name: string;
  role: string;
  status: string;
  reason: string;
  revision: number;
  verified: boolean;
  since: string;
};
type Entry = {
  seq: number;
  actor_name: string;
  subject_name: string;
  decision: string;
  reason: string;
  recorded: string;
};
const labels: Record<string, string> = {
  pending: "En attente",
  active: "Actif",
  banned: "Banni",
  rejected: "Refusé",
  approve: "Accepter",
  reject: "Refuser",
  ban: "Bannir",
  unban: "Débannir",
};
const verbs: Record<string, string> = {
  approve: "Admission",
  reject: "Refus",
  ban: "Bannissement",
  unban: "Réintégration",
};
export function AccessPanel({ id, role }: { id: string; role: string }) {
  const [open, setOpen] = useState(false),
    [tab, select] = useState("all"),
    [query, search] = useState("");
  const [members, setMembers] = useState<Member[]>([]),
    [history, setHistory] = useState<Entry[]>([]);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [reason, setReason] = useState("");
  const [action, choose] = useState<{ m: Member; op: string } | null>(null);
  async function refresh() {
    if (!supabase) return;
    const { data, error } = await supabase.rpc("alya_access_roster");
    if (error || !data) {
      setMembers([]);
      setHistory([]);
      setError("Accès indisponible. Actualise le panneau.");
      return;
    }
    setError("");
    setMembers(data.members);
    setHistory(data.history);
  }
  useEffect(() => {
    if (!open) return;
    void refresh();
    const t = setInterval(() => void refresh(), 20000);
    return () => clearInterval(t);
  }, [open]);
  async function confirm() {
    if (!action || !supabase || busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("alya_decide_access", {
        target: action.m.id,
        decision: action.op,
        motive: reason.trim(),
        expected: action.m.revision,
      });
      if (error) {
        setError(error.message);
        return;
      }
      choose(null);
      await refresh();
      window.dispatchEvent(new Event("alya-access-refresh"));
    } catch {
      setError("Connexion interrompue. Vérifie le statut avant de réessayer.");
    } finally {
      setBusy(false);
    }
  }
  const filtered = members.filter(
    (m) =>
      (tab === "all" || m.status === tab) &&
      (m.name + " " + m.id).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const close = () => {
    if (!busy) {
      choose(null);
      setOpen(false);
      setError("");
    }
  };
  return (
    <>
      <button
        type="button"
        className="ghost accessOpen"
        onClick={() => {
          setOpen(true);
          select("all");
          search("");
        }}
      >
        <ShieldCheck size={17} /> Accès et sanctions
      </button>
      {open &&
        createPortal(
          <div
            className="alyaTools shade"
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
            }}
          >
            <section
              className="adminList"
              role="dialog"
              aria-modal="true"
              aria-label="Gestion des accès"
            >
              <div className="toolsHead">
                <strong>Gestion des accès</strong>
                <button disabled={busy} onClick={close} aria-label="Fermer">
                  <X size={18} />
                </button>
              </div>
              {error && <p role="alert">{error}</p>}
              {action ? (
                <>
                  <h3>
                    {labels[action.op]} · {action.m.name}
                  </h3>
                  <small>
                    {action.m.role} · {action.m.id}
                  </small>
                  <p>
                    {action.op === "ban"
                      ? "Ce membre perdra accès au Companion sur PC et Android. Ses données seront conservées."
                      : action.op === "reject"
                        ? "Cette demande sera refusée."
                        : "Ce membre pourra se connecter au Companion."}
                  </p>
                  <label>
                    {["ban", "reject"].includes(action.op)
                      ? "Motif communiqué au membre"
                      : "Note interne facultative"}
                    <textarea
                      autoFocus
                      maxLength={240}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </label>
                  <div className="toolsHead">
                    <button
                      disabled={busy}
                      onClick={() => {
                        choose(null);
                        setError("");
                      }}
                    >
                      Annuler
                    </button>
                    <button
                      className={
                        ["ban", "reject"].includes(action.op)
                          ? "danger"
                          : "mint"
                      }
                      disabled={
                        busy ||
                        (["ban", "reject"].includes(action.op) &&
                          reason.trim().length < 3)
                      }
                      onClick={confirm}
                    >
                      Confirmer
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="filters">
                    {["all", "pending", "banned", "rejected", "history"].map(
                      (k) => (
                        <button
                          key={k}
                          className={tab === k ? "mint" : ""}
                          onClick={() => {
                            select(k);
                            search("");
                          }}
                        >
                          {labels[k] || (k === "all" ? "Tous" : "Historique")}{" "}
                          {k === "pending"
                            ? members.filter((m) => m.status === k).length
                            : ""}
                        </button>
                      ),
                    )}
                    <button onClick={() => void refresh()}>Actualiser</button>
                  </div>
                  {tab !== "history" && (
                    <input
                      type="search"
                      autoFocus
                      placeholder="Pseudo ou identifiant"
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                  )}
                  <div className="members">
                    {tab === "history" ? (
                      history.length ? (
                        history.map((h) => (
                          <div key={h.seq}>
                            <span>
                              {verbs[h.decision]} · {h.subject_name}
                              <small>
                                {h.actor_name} ·{" "}
                                {new Date(h.recorded).toLocaleString("fr-FR")}
                              </small>
                              {h.reason && <small>{h.reason}</small>}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p>Aucune décision enregistrée.</p>
                      )
                    ) : filtered.length ? (
                      filtered.map((m) => {
                        const protectedMember =
                          m.id === id ||
                          m.role === "DEV" ||
                          (role !== "DEV" && m.role === "Gourou");
                        const actions =
                          m.status === "active"
                            ? ["ban"]
                            : m.status === "pending"
                              ? ["approve", "reject"]
                              : m.status === "banned"
                                ? ["unban"]
                                : ["approve"];
                        return (
                          <div key={m.id}>
                            <span>
                              {m.name} · {m.role}
                              <small>
                                {labels[m.status]} · {m.id.slice(0, 8)} ·{" "}
                                {new Date(m.since).toLocaleDateString("fr-FR")}
                              </small>
                              {!m.verified && (
                                <small>E-mail non confirmé</small>
                              )}
                              {m.reason && <small>{m.reason}</small>}
                            </span>
                            {protectedMember ? (
                              <small>Protégé</small>
                            ) : (
                              actions.map((op) => (
                                <button
                                  key={op}
                                  disabled={op === "approve" && !m.verified}
                                  className={
                                    ["ban", "reject"].includes(op)
                                      ? "danger"
                                      : "mint"
                                  }
                                  onClick={() => {
                                    choose({ m, op });
                                    setReason("");
                                    setError("");
                                  }}
                                >
                                  {labels[op]}
                                </button>
                              ))
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <p>Aucun compte dans cette vue.</p>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}

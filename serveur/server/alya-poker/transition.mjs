import { Table, check } from "./game.mjs";
import { randomBytes } from "node:crypto";
export function transition(row, user, input) {
  const { op, rev, amount } = input;
  const t = Object.assign(new Table(), structuredClone(row?.game));
  const code = row?.code ?? randomBytes(5).toString("hex").toUpperCase();
  let p = t.ps.find((q) => q.id === user.id);
  const prior = row?.rev ?? -1;
  if (op === "watch") {
    check(row && !p, "Spectateur indisponible");
    const v = t.view({ chips: 0, bet: 0 });
    delete v.hands;
    delete v.rabbit;
    v.ps.forEach((q) => (q.cards = q.cards.map(() => "?")));
    return {
      save: null,
      result: { ...v, code, me: -1, max: 0, spectating: true },
    };
  }
  if (!row) {
    check(op === "create", "Table introuvable");
    t.round = 1;
    t.listed = input.listed === true;
  } else check(op !== "create");
  if (op === "create" || op === "join") {
    check(!p, "Déjà assis");
    let name =
      user.username
        .replace(/[^\p{L}\p{N}_ -]/gu, "")
        .trim()
        .slice(0, 32)
        .trim() || "Joueur";
    if (t.ps.some((q) => q.name.toLowerCase() === name.toLowerCase()))
      name = name.slice(0, 22) + "-" + user.id.slice(0, 8);
    p = t.join(name);
    p.id = user.id;
    delete p.key;
  } else {
    check(p, "Accès refusé");
    t.tick();
    if (t.rev === prior && op !== "state") {
      check(rev === prior, "La partie a changé");
      if (op === "start") {
        check(p === t.ps[0]);
        t.start();
      } else if (op === "again") {
        check(t.phase === "Victoire" && p === t.ps[0] && t.ps.length >= 2);
        for (const q of t.ps) Object.assign(q, { chips: 500, bank: 30000 });
        t.round++;
        t.phase = "Salon";
        t.start();
      } else if (op === "leave") {
        check(["Salon", "Victoire"].includes(t.phase));
        t.ps.splice(t.ps.indexOf(p), 1);
        if (t.phase === "Victoire") {
          t.phase = "Salon";
          t.round++;
          t.board = [];
          t.log = [];
          t.hand = 0;
          t.show = false;
          for (const q of t.ps)
            Object.assign(q, {
              chips: 500,
              bank: 30000,
              cards: [],
              bet: 0,
              total: 0,
              win: 0,
              fold: false,
            });
        }
      } else t.act(p, op, amount);
      t.rev++;
    }
  }
  const projections = Object.fromEntries(
    t.ps.map((q) => [
      q.id,
      { id: q.id, state: { ...t.view(q), code, listed: t.listed } },
    ]),
  );
  return {
    save: t.rev !== prior ? { c: code, prior, g: t, projections } : null,
    result: projections[user.id]?.state ?? { left: true },
  };
}

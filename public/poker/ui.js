const $ = (s) => document.querySelector(s),
  root = $("#root"),
  params = new URLSearchParams(location.search);
let state,
  busy = false,
  timer,
  toast,
  watch;
function post(op, extra = {}) {
  parent.postMessage({ action: { op, ...extra } }, "*");
}
function note(msg) {
  clearTimeout(toast);
  $("#notice").textContent = msg;
  toast = setTimeout(() => ($("#notice").textContent = ""), 3500);
}
const brand = '<strong class="brand"><i>♠</i> ALYA <em>POKER</em></strong>';
function home() {
  state = null;
  clearTimeout(timer);
  root.innerHTML = `<section class="home"><div class="art"><div class="hand">${card("As")}${card("Ah")}</div><div class="chip">♠</div></div><div class="intro">${brand}<h1>Table <em>Express</em></h1><p>Texas Hold’em No Limit · 2 à 10 joueurs</p><div class="spec"><div>500 <small>Jetons</small></div><div>5 / 10 <small>Blinds</small></div><div>3 min <small>Niveau</small></div></div><label class="listed"><input type="checkbox" id="listed">Afficher dans le salon ALYA</label><button class="primary" data-op="create">Créer une table</button><div class="divider">ou rejoindre</div><div class="row"><input id="code" maxlength="10" placeholder="Code de table"><button data-op="join">Rejoindre</button></div><div id="rooms"></div><div id="scores"></div></div></section>`;
  post("list");
}
function card(c) {
  const suit = { s: "♠", h: "♥", d: "♦", c: "♣" }[c[1]];
  return c === "?"
    ? '<b class="card back">✧</b>'
    : `<b class="card ${"hd".includes(c[1]) ? "red" : ""}">${c[0] === "T" ? "10" : c[0]}<span>${suit}</span></b>`;
}
function request(op, code) {
  if (busy) return;
  busy = true;
  clearTimeout(watch);
  watch = setTimeout(() => {
    busy = false;
    note("Reconnexion…");
    post("init");
  }, 14000);
  post(op, {
    code: code || state?.code || $("#code")?.value.trim().toUpperCase(),
    rev: state?.rev,
    amount: Number($("#amount")?.value),
    listed: !!$("#listed")?.checked,
  });
}
function schedule() {
  clearTimeout(timer);
  if (state && (state.turn >= 0 || state.phase === "Résultat")) {
    const delay = state.end + state.offset - Date.now() + 120 + state.me * 210;
    timer = setTimeout(() => request("state"), Math.max(300, delay));
  }
}
window.addEventListener("message", (e) => {
  if (e.source !== parent || !e.data?.poker) return;
  const d = e.data.poker;
  if (d.rooms) {
    if (!$("#rooms")) return;
    $("#rooms").replaceChildren();
    for (const r of d.rooms) {
      const button = document.createElement("button");
      button.textContent = r.host + " · " + r.seats + "/10  →  Rejoindre";
      button.onclick = () => request("join", r.code);
      $("#rooms").append(button);
    }
    const tally = new Map();
    for (const r of d.scores)
      tally.set(r.winner, {
        name: r.nickname,
        n: (tally.get(r.winner)?.n || 0) + 1,
      });
    $("#scores").textContent = d.scores.length
      ? "Victoires sur les " +
        d.scores.length +
        " dernières parties · " +
        [...tally.values()]
          .sort((a, b) => b.n - a.n)
          .slice(0, 3)
          .map((r) => r.name + " (" + r.n + ")")
          .join(" · ")
      : "";
    return;
  }
  busy = false;
  clearTimeout(watch);
  if (d.error) {
    note(d.error);
    if (!state) home();
    else timer = setTimeout(() => request("state"), 4000);
    return;
  }
  if (d.left) {
    home();
    return;
  }
  if (d.rev !== state?.rev || d.code !== state?.code) {
    state = d;
    render();
  }
  state.offset = Date.now() - d.now;
  clock();
  schedule();
});
setInterval(() => {
  if (!state && !busy) post("list");
}, 15000);
function clock() {
  if (!state || state.turn < 0 || !$("#clock")) return;
  const now = Date.now() - state.offset,
    bank = now >= state.free;
  $("#clock").textContent =
    (bank ? "Réserve " : "") +
    Math.max(0, Math.ceil(((bank ? state.end : state.free) - now) / 1000)) +
    " s";
}
const slots = [
  [50, 87],
  [25, 85],
  [10, 64],
  [10, 35],
  [26, 13],
  [50, 11],
  [74, 13],
  [90, 35],
  [90, 64],
  [75, 85],
];
function render() {
  const {
    ps,
    me,
    turn,
    phase,
    board,
    hand,
    price,
    step,
    max,
    bb,
    button,
    small,
    big,
    log,
    code,
  } = state;
  const mine = ps[me],
    lobby = phase === "Salon",
    over = phase === "Victoire",
    done = over || phase === "Résultat",
    pot = ps.reduce((s, p) => s + p.total, 0);
  const header = `<header>${brand}<span>${lobby ? "Salon ALYA" : "Main " + hand + " · " + phase}</span><button data-op="copy" title="Copier le code">${code} ⧉</button>${over || lobby ? '<button data-op="leave">Quitter</button>' : ""}</header>`;
  if (lobby) {
    root.innerHTML =
      header +
      `<section class="lobby"><small>TABLE EXPRESS</small><h2>${ps.length} / 10 joueurs</h2><p>${state.listed ? "Visible dans le salon ALYA" : "Table privée · Partage ce code avec tes amis"}</p><div class="roster">${Array.from({ length: 10 }, (_, i) => `<section class="${ps[i] ? "taken" : ""}">${ps[i] ? "♠ " + ps[i].name + (i === 0 ? " ♛" : "") : "Place libre"}</section>`).join("")}</div>${me === 0 ? `<button class="primary" data-op="start" ${ps.length < 2 ? "disabled" : ""}>Lancer la partie</button>` : "En attente du lancement par " + ps[0].name}</section>`;
    return;
  }
  const seats = ps
    .map((p, i) => {
      const [x, y] =
        slots[
          Math.round((((i - me + ps.length) % ps.length) * 10) / ps.length)
        ];
      return `<div class="seat ${turn === i ? "focus" : ""} ${p.win ? "won" : ""} ${p.fold ? "fold" : ""}" style="left:${x}%;top:${y}%"><div class="cards">${p.fold ? "" : p.cards.map(card).join("")}</div><div class="player"><div>${i === button ? "<u>D</u> " : ""}${p.online ? "" : "○ "}${i === me ? "Toi" : p.name}</div><strong>${p.win ? "+" + p.win + " · " : ""}${p.chips || (!p.cards.length || done ? "Éliminé" : "TAPIS")}</strong></div><small>${done ? "" : (i === small ? "SB " : i === big ? "BB " : "") + (p.fold && p.chips ? "Passé" : p.bet ? "◉ " + p.bet : "")}</small></div>`;
    })
    .join("");
  let controls = "";
  if (turn === me) {
    const due = Math.min(price - mine.bet, mine.chips),
      min = Math.min(max, price + step);
    controls = `<div class="row">${due ? '<button data-op="fold" class="danger">Passer</button>' : ""}<button data-op="call">${due ? "Suivre " + due : "Check"}</button>${max > price ? `<input id="amount" type="range" min="${min}" max="${max}" value="${min}"><button data-op="all">Tapis</button><button class="primary" data-op="raise">Relancer à ${min}</button>` : ""}</div>`;
  } else if (over)
    controls =
      me === 0
        ? '<button class="primary" data-op="again">Revanche · 500 jetons</button>'
        : "Revanche à l’initiative de " + ps[0].name;
  else
    controls = done
      ? "Main suivante dans quelques secondes…"
      : (!mine.chips && !mine.cards.length ? "Spectateur · " : "") +
        "Au tour de " +
        ps[turn].name;
  root.innerHTML =
    header +
    `<section class="arena"><div class="felt"></div>${seats}<div class="center"><small>${over ? "★ " + ps.find((p) => p.chips).name + " remporte la partie" : "BLINDS " + bb / 2 + " / " + bb}</small><div class="cards">${board.map(card).join("") + '<b class="slot"></b>'.repeat(5 - board.length)}</div><strong class="pot">◉ Pot · ${pot}</strong></div></section><footer><div class="line"><span>${log[0] || "Distribution des cartes"}</span><b id="clock"></b></div><div class="controls">${controls}</div></footer>`;
  if ($("#amount"))
    $("#amount").oninput = () =>
      ($('[data-op="raise"]').textContent = "Relancer à " + $("#amount").value);
}
root.onclick = async (e) => {
  const op = e.target.closest("button")?.dataset.op;
  if (!op) return;
  if (op === "copy") {
    try {
      await navigator.clipboard.writeText(state.code);
      note("Code copié");
    } catch {
      note(state.code);
    }
    return;
  }
  if (op === "all") {
    $("#amount").value = state.max;
    $("#amount").oninput();
    return;
  }
  request(op);
};
setInterval(clock, 200);
root.innerHTML = "<p>Connexion à ALYA…</p>";
request("init");

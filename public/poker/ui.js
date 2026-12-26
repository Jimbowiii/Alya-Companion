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
  root.innerHTML = `<section class="home"><div class="art"><div class="hand">${card("?")}${card("Ah")}</div><div class="chip">₽</div></div><div class="intro">${brand}<h1>Table <em>Express</em></h1><p>Texas Hold’em No Limit · 2 à 10 joueurs</p><div class="spec"><div>500 <small>Pièces</small></div><div>5 / 10 <small>Blinds</small></div><div>3 min <small>Niveau</small></div></div><label class="listed"><input type="checkbox" id="listed">Afficher dans le salon ALYA</label><button class="primary" data-op="create">Créer une table</button><div class="divider">ou rejoindre</div><div class="row"><input id="code" maxlength="10" placeholder="Code de table"><button data-op="join">Rejoindre</button></div><button data-op="watch">Regarder avec un code</button><div id="rooms"></div><div id="scores"></div></div></section>`;
  post("list");
}
function card(c) {
  const suit = { s: "♠", h: "♥", d: "♦", c: "♣" }[c[1]];
  return c === "?"
    ? '<b class="card back" aria-label="Carte cachée"></b>'
    : `<b data-card="${c}" class="card ${"hd".includes(c[1]) ? "red" : ""}">${c[0] === "T" ? "10" : c[0]}<span>${suit}</span></b>`;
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
  if (state?.spectating) return;
  if (state && (state.turn >= 0 || state.phase === "Résultat")) {
    const delay = state.end + state.offset - Date.now() + 120 + state.me * 210;
    timer = setTimeout(() => request("state"), Math.max(300, delay));
  }
}
window.addEventListener("message", (e) => {
  if(e.source===parent&&e.data?.listRooms&&!state&&!busy)post("list");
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
    const previous = state;
    state = d;
    render(previous);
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
const vertical = [[50,89],[15,80],[13,60],[13,38],[15,18],[50,10],[85,18],[87,38],[87,60],[85,80]];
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
function render(previous) {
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
  const mine = ps[me]||{chips:0,cards:[]},
    lobby = phase === "Salon",
    over = phase === "Victoire",
    done = over || phase === "Résultat",
    pot = ps.reduce((s, p) => s + p.total, 0);
  const header = `<header>${brand}<span>${lobby ? "Salon ALYA" : "Main " + hand + " · " + phase}</span><button data-op="copy" title="Copier le code">${code} ⧉</button>${me<0 || over || lobby ? '<button data-op="leave">Quitter</button>' : ""}</header>`;
  if (lobby) {
    root.innerHTML =
      header +
      `<section class="lobby"><small>TABLE EXPRESS</small><h2>${ps.length} / 10 joueurs</h2><p>${state.listed ? "Visible dans le salon ALYA" : "Table privée · Partage ce code avec tes amis"}</p><div class="roster">${Array.from({ length: 10 }, (_, i) => `<section class="${ps[i] ? "taken" : ""}">${ps[i] ? "♠ " + ps[i].name + (i === 0 ? " ♛" : "") : "Place libre"}</section>`).join("")}</div>${me === 0 ? `<button class="primary" data-op="start" ${ps.length < 2 ? "disabled" : ""}>Lancer la partie</button>` : "En attente du lancement par " + ps[0].name}</section>`;
    return;
  }
  const seats = ps
    .map((p, i) => {
      const index = Math.round((((i - me + ps.length) % ps.length) * 10) / ps.length);
      const [x,y]=slots[index], [px,py]=vertical[index];
      return `<div data-seat="${i}" class="seat ${turn === i ? "focus" : ""} ${p.win ? "won" : ""} ${p.fold ? "fold" : ""}" style="left:${x}%;top:${y}%;--px:${px}%;--py:${py}%"><div class="cards">${p.fold ? "" : p.cards.map(card).join("")}</div><div class="player"><div>${i === button ? "<u>D</u> " : ""}${p.online ? "" : "○ "}${i === me ? "Toi" : p.name}</div><strong>${p.win ? "+" + p.win + " · " : ""}${p.chips || (!p.cards.length || done ? "Éliminé" : "TAPIS")}</strong></div><small>${done ? "" : (i === small ? "SB " : i === big ? "BB " : "") + (p.fold && p.chips ? "Passé" : p.bet ? "₽ " + p.bet : "")}</small></div>`;
    })
    .join("");
  let controls = "";
  if (me>=0 && turn === me) {
    const due = Math.min(price - mine.bet, mine.chips),
      min = Math.min(max, price + step);
    controls = `<div class="row">${due ? '<button data-op="fold" class="danger">Passer</button>' : ""}<button data-op="call">${due ? "Suivre " + due : "Check"}</button>${max > price ? `<input id="amount" type="range" min="${min}" max="${max}" value="${min}"><button data-op="all">Tapis</button><button class="primary" data-op="raise">Relancer à ${min}</button>` : ""}</div>`;
  } else if (over)
    controls =
      me === 0
        ? '<button class="primary" data-op="again">Revanche · 500 pièces</button>'
        : "Revanche à l’initiative de " + ps[0].name;
  else
    controls = done
      ? "Main suivante dans quelques secondes…"
      : (!mine.chips && !mine.cards.length ? "Spectateur · " : "") +
        "Au tour de " +
        ps[turn].name;
  const layout =
    header +
    `<section class="arena"><div class="felt"></div>${seats}<div class="center"><small>${over ? "★ " + ps.find((p) => p.chips).name + " remporte la partie" : "BLINDS " + bb / 2 + " / " + bb}</small><div class="cards">${board.map(card).join("") + '<b class="slot"></b>'.repeat(5 - board.length)}</div><div class="bank"><span class="stacks"></span><strong class="pot"><span>₽</span> <output>${pot}</output></strong></div></div></section><footer><div class="line"><span>${log[0] || "Distribution des cartes"}</span><b id="clock"></b></div><div class="controls">${controls}</div></footer>`;
  const same =
    previous?.hand === hand &&
    previous?.code === code &&
    previous?.phase !== "Victoire" &&
    previous.ps.length === ps.length &&
    !!$(".arena");
  // Keep the existing arena (including moving coins) and all dealt card nodes.
  if (same) {
    const target = document.createElement("template");
    target.innerHTML = layout;
    const next = target.content;
    for (const selector of ["header", "footer", ".center small"]) {
      $(selector).replaceWith(next.querySelector(selector));
    }
    for (const [i, p] of ps.entries()) {
      const sel = '[data-seat="' + i + '"]',
        seat = $(sel),
        updated = next.querySelector(sel);
      seat.className = updated.className;
      for (const field of [".player", "small"])
        seat.querySelector(field).replaceWith(updated.querySelector(field));
      if (
        p.fold !== previous.ps[i].fold ||
        p.cards.join() !== previous.ps[i].cards.join()
      ) {
        const cards = updated.querySelector(".cards");
        seat.querySelector(".cards").replaceWith(cards);
        cards
          .querySelectorAll(".card")
          .forEach((el) => el.classList.add("reveal"));
      }
    }
    const row = $(".center .cards");
    for (let i = previous.board.length; i < board.length; i++) {
      const c = next
        .querySelector(".center .cards")
        .children[i].cloneNode(true);
      c.classList.add("reveal");
      c.style.animationDelay = (i - previous.board.length) * 85 + "ms";
      row.children[i].replaceWith(c);
    }
  } else {
    root.innerHTML = layout;
    document
      .querySelectorAll(".seat .card")
      .forEach((c) => c.classList.add("reveal"));
  }
  animateBank(same ? previous : null, pot);
  if (done) showResult();
  if ($("#amount"))
    $("#amount").oninput = () =>
      ($('[data-op="raise"]').textContent = "Relancer à " + $("#amount").value);
}
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function drawBank(amount) {
  const out = $(".pot output");
  out.textContent = amount;
  const stacks = $(".stacks");
  const count = amount
    ? Math.min(30, Math.max(1, Math.ceil(3 * Math.log2(1 + amount / 6))))
    : 0;
  if (stacks.childElementCount === count) return;
  stacks.innerHTML = Array.from(
    { length: count },
    (_, i) =>
      '<i class="piece" style="--dx:' +
      [0, -15, 15][i % 3] +
      "px;--dy:" +
      Math.floor(i / 3) * 2 +
      'px">₽</i>',
  ).join("");
}
function animateBank(old, total) {
  const arena = $(".arena");
  const first =
    !old &&
    state.phase === "Préflop" &&
    state.rev > 0 &&
    state.ps.filter((p) => p.total).length === 2 &&
    state.ps.every((p) => p.total <= state.bb);
  if ((!old && !first) || reduce()) {
    drawBank(total);
    return;
  }
  const moving = state.ps.map((p, i) => p.total - (old?.ps[i].total || 0));
  if (first) drawBank(0);
  const bank = $(".stacks");
  if (!moving.some((v) => v > 0)) return;
  const bounds = arena.getBoundingClientRect(),
    to = bank.getBoundingClientRect();
  const x = to.left + to.width / 2 - bounds.left,
    y = to.top + to.height / 2 - bounds.top;
  const start = Number($(".pot output").textContent);
  const seq = (arena.dataset.seq = String(state.rev));
  let duration = 0;
  moving.forEach((n, i) => {
    if (n <= 0) return;
    const from = $('[data-seat="' + i + '"] .player').getBoundingClientRect();
    const dx = from.left + from.width / 2 - bounds.left - x,
      dy = from.top + from.height / 2 - bounds.top - y;
    const qty = Math.min(7, Math.ceil(Math.log2(n + 1) / 1.6));
    for (let j = 0; j < qty; j++) {
      const coin = document.createElement("i");
      coin.className = "piece fly";
      coin.textContent = "₽";
      coin.style.left = x + "px";
      coin.style.top = y + "px";
      arena.append(coin);
      const delay = j * 48;
      duration = Math.max(duration, delay + 460);
      const fx = coin.animate(
        [
          {
            transform: "translate(" + dx + "px," + dy + "px) scale(.5)",
            opacity: 0,
          },
          { opacity: 1, offset: 0.12 },
          {
            transform:
              "translate(" +
              (dx * 0.48 + ((j % 3) - 1) * 13) +
              "px," +
              (dy * 0.5 - 32) +
              "px) rotateY(180deg)",
            offset: 0.52,
          },
          {
            transform: "translate(0,0) rotateY(360deg) scale(.74)",
            opacity: 1,
          },
        ],
        { duration: 460, delay, easing: "ease-in-out", fill: "both" },
      );
      fx.onfinish = () => coin.remove();
    }
  });
  const at = performance.now();
  function frame(time) {
    if (!arena.isConnected || arena.dataset.seq !== seq) return;
    const t = Math.max(0, Math.min(1, (time - at - 330) / (duration - 280)));
    drawBank(Math.round(start + (total - start) * t));
    if (t < 1) requestAnimationFrame(frame);
    else
      bank.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.17)" },
          { transform: "scale(1)" },
        ],
        { duration: 240 },
      );
  }
  requestAnimationFrame(frame);
}
let winnerIndex;
function highlight() {
  const hands = state.hands;
  const focus = hands[winnerIndex++ % hands.length];
  const chosen = hands.filter(
    (h) =>
      h.cards.join() === focus.cards.join() ||
      (h.rank === focus.rank && h.rank !== undefined),
  );
  const lit = new Set(chosen.flatMap((h) => h.cards));
  document.querySelectorAll(".arena .card[data-card]").forEach((c) => {
    c.classList.toggle("dim", !lit.has(c.dataset.card));
    c.classList.toggle("lit", lit.has(c.dataset.card));
  });
  const box = $(".resultHand");
  box.textContent =
    chosen.map((h) => state.ps[h.seat].name).join(" & ") + " · " + focus.label;
}
function showResult() {
  const box = $(".controls");
  if (state.rabbit?.length) {
    box.innerHTML =
      '<button data-op="rabbit">Voir la suite</button>' +
      (state.phase === "Victoire" ? box.innerHTML : "");
  } else if (state.hands?.length) {
    winnerIndex = 0;
    const multi = new Set(state.hands.map((h) => h.rank)).size > 1;
    box.innerHTML =
      '<span class="resultHand"></span>' +
      (multi ? '<button data-op="nextHand">Autre pot →</button>' : "") +
      (state.phase === "Victoire" ? box.innerHTML : "");
    highlight();
  }
}

root.onclick = async (e) => {
  const op = e.target.closest("button")?.dataset.op;
  if (op === "rabbit") {
    const row = $(".center .cards");
    state.rabbit.forEach((value, i) => {
      const slot = row.children[state.board.length + i];
      slot.outerHTML = card(value);
      const c = row.children[state.board.length + i];
      c.classList.add("rabbit", "reveal");
      c.style.animationDelay = i * 155 + "ms";
    });
    e.target.closest("button").replaceWith("Suite possible · hors jeu");
    return;
  }
  if (op === "nextHand") {
    highlight();
    return;
  }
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

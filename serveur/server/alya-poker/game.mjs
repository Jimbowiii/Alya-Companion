import { randomInt, randomBytes } from "node:crypto";
export const token = () => randomBytes(24).toString("hex");
export function check(ok, msg = "Action impossible") {
  if (!ok) throw Error(msg);
}
export const names = [
  "Carte haute",
  "Paire",
  "Double paire",
  "Brelan",
  "Suite",
  "Couleur",
  "Full",
  "Carré",
  "Quinte flush",
];
function five(cards) {
  const ranks = cards
    .map((c) => "--23456789TJQKA".indexOf(c[0]))
    .sort((a, b) => b - a);
  const freq = (n) => ranks.filter((x) => x === n).length;
  const u = [...new Set(ranks)].sort((a, b) => freq(b) - freq(a));
  const flush = cards.every((c) => c[1] === cards[0][1]);
  const high =
    u.length === 5 &&
    (u[0] - u[4] === 4 ? u[0] : u.join() === "14,5,4,3,2" ? 5 : 0);
  const kind =
    high && flush
      ? 8
      : freq(u[0]) === 4
        ? 7
        : u.length === 2
          ? 6
          : flush
            ? 5
            : high
              ? 4
              : freq(u[0]) === 3
                ? 3
                : 5 - u.length;
  const key = high ? [high] : u;
  return kind * 15 ** 5 + key.reduce((n, r, i) => n + r * 15 ** (4 - i), 0);
}
export function score(cards) {
  let best = 0;
  for (let i = 0; i < 7; i++)
    for (let j = i + 1; j < 7; j++)
      best = Math.max(best, five(cards.filter((_, k) => k !== i && k !== j)));
  return best;
}
// A showdown highlights the made hand only, without unrelated kickers.
export function madeHand(cards) {
  check(cards.length === 7);
  let best = -1,
    chosen = [];
  for (let i = 0; i < 7; i++)
    for (let j = i + 1; j < 7; j++) {
      const fiveCards = cards.filter((_, k) => k !== i && k !== j);
      const value = five(fiveCards);
      if (value > best) {
        best = value;
        chosen = fiveCards;
      }
    }
  const type = Math.floor(best / 15 ** 5);
  if (type === 0)
    chosen = [
      chosen
        .slice()
        .sort(
          (a, b) =>
            "23456789TJQKA".indexOf(b[0]) - "23456789TJQKA".indexOf(a[0]),
        )[0],
    ];
  else if ([1, 2, 3, 7].includes(type))
    chosen = chosen.filter((c) => chosen.some((d) => d !== c && d[0] === c[0]));
  return { label: names[type], rank: best, cards: chosen };
}
function outcome(t) {
  if (!["Victoire", "Résultat"].includes(t.phase)) return {};
  if (!t.show) {
    const missing = 5 - t.board.length;
    return missing > 0 ? { rabbit: t.deck.slice(-missing).reverse() } : {};
  }
  const hands = [];
  for (const [seat, p] of t.ps.entries()) {
    if (p.fold || !p.win) continue;
    // Exclude a refund of the uncalled portion when only one stack covers it.
    const covered = Math.max(
      ...t.ps.filter((q) => q !== p).map((q) => q.total),
    );
    if (p.win <= Math.max(0, p.total - covered)) continue;
    hands.push({ seat, ...madeHand(p.cards.concat(t.board)) });
  }
  return {
    hands: hands.sort((a, b) => t.ps[b.seat].score - t.ps[a.seat].score),
  };
}
export function distribute(players, button) {
  let last = 0;
  for (const cap of [...new Set(players.map((p) => p.total))].sort(
    (a, b) => a - b,
  )) {
    const contributors = players.filter((p) => p.total >= cap);
    let pot = (cap - last) * contributors.length;
    last = cap;
    if (!pot) continue;
    const eligible = contributors.filter((p) => !p.fold);
    const top = Math.max(...eligible.map((p) => p.score));
    const order = players
      .slice(button + 1)
      .concat(players.slice(0, button + 1));
    const winners = order.filter(
      (p) => eligible.includes(p) && p.score === top,
    );
    check(winners.length);
    winners.forEach(
      (p, i) =>
        (p.win +=
          Math.floor(pot / winners.length) +
          (i < pot % winners.length ? 1 : 0)),
    );
  }
}
const levels = [
  10, 20, 30, 40, 60, 80, 100, 150, 200, 300, 400, 600, 800, 1200, 1600, 2400,
  3200, 5000,
];
const active = (p) => !p.fold && p.chips > 0;
export class Table {
  constructor() {
    this.ps = [];
    this.phase = "Salon";
    this.hand = 0;
    this.board = [];
    this.turn = -1;
    this.rev = 0;
    this.updated = Date.now();
    this.log = [];
  }
  join(name) {
    check(
      this.phase === "Salon" && this.ps.length < 10,
      "Table pleine ou partie en cours",
    );
    check(
      typeof name === "string" &&
        /^[\p{L}\p{N}_ -]{1,32}$/u.test(name) &&
        name.trim() === name &&
        name,
      "Pseudo invalide",
    );
    check(
      !this.ps.some((p) => p.name.toLowerCase() === name.toLowerCase()),
      "Pseudo déjà pris",
    );
    const p = {
      name,
      key: token(),
      chips: 500,
      bank: 30000,
      cards: [],
      bet: 0,
      total: 0,
      seen: Date.now(),
    };
    this.ps.push(p);
    this.rev++;
    return p;
  }
  next(i, fn) {
    for (let n = 0; n < this.ps.length; n++) {
      i = (i + 1) % this.ps.length;
      if (fn(this.ps[i])) return i;
    }
    return -1;
  }
  pay(p, n) {
    n = Math.min(p.chips, n);
    p.chips -= n;
    p.total += n;
    p.bet += n;
  }
  start() {
    check(
      this.phase === "Salon" && this.ps.length >= 2,
      "Il faut au moins deux joueurs",
    );
    this.begin = Date.now();
    this.button = randomInt(this.ps.length);
    this.hand = 0;
    this.log = [];
    this.deal();
  }
  deal() {
    this.hand++;
    this.board = [];
    this.phase = "Préflop";
    this.show = false;
    this.deck = [..."23456789TJQKA"].flatMap((r) =>
      [..."shdc"].map((s) => r + s),
    );
    for (let i = 51; i > 0; i--) {
      let j = randomInt(i + 1);
      [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
    }
    for (const p of this.ps)
      Object.assign(p, {
        fold: !p.chips,
        bet: 0,
        total: 0,
        win: 0,
        score: 0,
        acted: null,
        cards: p.chips ? [this.deck.pop(), this.deck.pop()] : [],
      });
    const live = this.ps.filter(active);
    this.bb =
      levels[
        Math.min(
          levels.length - 1,
          Math.floor((Date.now() - this.begin) / 180000),
        )
      ];
    if (this.hand === 1)
      this.big = this.next(
        live.length === 2 ? this.button : this.next(this.button, active),
        active,
      );
    else this.big = this.next(this.big, active);
    const prev = (i) => {
      do {
        i = (i + this.ps.length - 1) % this.ps.length;
      } while (!active(this.ps[i]));
      return i;
    };
    this.small = prev(this.big);
    this.button = live.length === 2 ? this.small : prev(this.small);
    this.pay(this.ps[this.small], this.bb / 2);
    this.pay(this.ps[this.big], this.bb);
    this.price = this.step = this.bb;
    this.advance(this.big);
  }
  max(p) {
    return this.ps.some((q) => q !== p && active(q)) &&
      (p.acted === null || this.price - p.acted >= this.step)
      ? p.chips + p.bet
      : Math.min(this.price, p.bet + p.chips);
  }
  act(p, action, amount) {
    check(this.turn >= 0 && this.ps[this.turn] === p, "Ce n’est pas ton tour");
    if (action === "raise") {
      check(
        Number.isSafeInteger(amount) &&
          amount > this.price &&
          amount <= this.max(p) &&
          (amount >= this.price + this.step || amount === p.bet + p.chips),
        "Relance invalide",
      );
      this.step = Math.max(this.step, amount - this.price);
      this.price = amount;
    } else
      check(action === "call" || (action === "fold" && p.bet < this.price));
    p.bank = Math.max(0, p.bank - Math.max(0, Date.now() - this.free));
    const due = this.price - p.bet;
    if (action === "fold") p.fold = true;
    else this.pay(p, due);
    p.acted = this.price;
    this.log.unshift(
      p.name +
        " " +
        (p.fold
          ? "passe"
          : !p.chips
            ? "fait tapis à " + p.bet
            : action === "raise"
              ? "relance à " + p.bet
              : due
                ? "suit à " + p.bet
                : "check"),
    );
    this.log.length = Math.min(8, this.log.length);
    this.advance(this.turn);
  }
  advance(i) {
    const remaining = this.ps.filter((p) => !p.fold),
      able = remaining.filter(active);
    if (remaining.length === 1) return this.finish(false);
    if (able.length === 1)
      this.price = Math.min(
        this.price,
        Math.max(...remaining.filter((p) => p !== able[0]).map((p) => p.bet)),
      );
    this.turn = this.next(
      i,
      (p) =>
        active(p) &&
        (p.bet < this.price || (able.length > 1 && p.acted === null)),
    );
    if (this.turn >= 0) {
      this.free = Date.now() + 15000;
      this.end = this.free + this.ps[this.turn].bank;
      return;
    }
    if (this.board.length === 5) return this.finish(true);
    this.phase = ["Flop", "", "", "Turn", "River"][this.board.length];
    for (let n = this.board.length ? 1 : 3; n; n--)
      this.board.push(this.deck.pop());
    this.price = 0;
    this.step = this.bb;
    for (const p of this.ps) {
      p.bet = 0;
      p.acted = null;
    }
    this.advance(this.button);
  }
  finish(show) {
    this.turn = -1;
    this.show = show;
    for (const p of this.ps)
      if (!p.fold && show) p.score = score(p.cards.concat(this.board));
    distribute(this.ps, this.button);
    for (const p of this.ps) p.chips += p.win;
    this.phase =
      this.ps.filter((p) => p.chips).length === 1 ? "Victoire" : "Résultat";
    this.end = Date.now() + 7000;
    this.log.unshift(
      this.ps
        .filter((p) => p.win)
        .map(
          (p) =>
            p.name +
            " reçoit " +
            p.win +
            (show ? " · " + names[Math.floor(p.score / 15 ** 5)] : ""),
        )
        .join(" / "),
    );
  }
  tick() {
    if (Date.now() < this.end) return;
    if (this.phase === "Résultat") this.deal();
    else if (this.turn >= 0) {
      const p = this.ps[this.turn];
      this.act(p, p.bet < this.price ? "fold" : "call");
    } else return;
    this.rev++;
  }
  view(me) {
    const {
      phase,
      hand,
      turn,
      board,
      bb,
      button,
      small,
      big,
      price,
      step,
      end,
      free,
      log,
      rev,
    } = this;
    return {
      phase,
      hand,
      turn,
      board,
      bb,
      button,
      small,
      big,
      price,
      step,
      end,
      free,
      log,
      rev,
      ...outcome(this),
      now: Date.now(),
      me: this.ps.indexOf(me),
      max: turn < 0 ? 0 : this.max(me),
      ps: this.ps.map((p) => ({
        name: p.name,
        online: true,
        chips: p.chips,
        bank: p.bank,
        fold: p.fold,
        bet: p.bet,
        total: p.total,
        win: p.win,
        cards:
          p === me || (this.show && !p.fold) ? p.cards : p.cards.map(() => "?"),
      })),
    };
  }
}

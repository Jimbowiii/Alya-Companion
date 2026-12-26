import { transition } from "../server/alya-poker/transition.mjs";
import assert from "node:assert/strict";
let row;
const who = (i) => ({ id: String(i), username: "M" + i });
function act(i, op) {
  const { save, result } = transition(row, who(i), { op, rev: row?.rev });
  if (save) row = { code: save.c, game: save.g, rev: save.g.rev };
  return result;
}
act(0, "create");
act(1, "join");
act(0, "start");
for (let i = 0; i < 10; i++) {
  const v = act(3, "watch");
  assert.equal(v.me, -1);
  assert(!v.hands && !v.deck && !v.rabbit);
  assert(v.ps.every((p) => p.cards.every((c) => c === "?")));
  assert.throws(() => act(3, "call"));
  if (v.turn < 0) break;
  act(v.turn, "call");
}
assert.equal(row.game.show, true);
console.log("Spectator masking through showdown OK");

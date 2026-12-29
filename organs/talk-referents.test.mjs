import test from "node:test"; import assert from "node:assert/strict";
import { joinNew, unleaned } from "./talk-referents.mjs";
test("a new mention joins an earlier referent only over a half; earlier ones are not returned", () => {
  const first = joinNew({ mentions: ["a", "b"], weights: new Map(), held: new Map() });
  const next = joinNew({ mentions: ["c", "d"], weights: new Map([["c", [{ to: "a", belief: 0.8 }, { to: "b", belief: 0.1 }]], ["d", [{ to: "a", belief: 0.3 }, { to: "b", belief: 0.3 }]]]), held: new Map(Object.entries(first.referents)) });
  assert.deepEqual(Object.keys(next.referents), ["c", "d"]); assert.equal(next.referents.c, first.referents.a); assert.notEqual(next.referents.d, first.referents.a); assert.notEqual(next.referents.d, first.referents.b);
});

const I = { person: "1", number: "Sing", quoted: false }, YOU = { person: "2", number: null, quoted: false };
test("I is the one speaking: the first stands on its own, the next joins it, another speaker's does not", () => {
  const held = new Map([["lena", "R:lena"]]), liked = new Map([["i1", [{ to: "lena", belief: 0.74 }]], ["i2", [{ to: "lena", belief: 0.9 }]], ["i3", [{ to: "i1", belief: 0.9 }]]]), says = new Map([["i1", I], ["i2", I], ["i3", I]]);
  const a = joinNew({ mentions: ["i1", "i2"], weights: liked, held, says, speaker: "asker" }); assert.notEqual(a.referents.i1, "R:lena"); assert.equal(a.referents.i2, a.referents.i1); assert.equal(a.held[0].by, "speaker");
  const after = new Map([...held, ...Object.entries(a.referents)]), b = joinNew({ mentions: ["i3"], weights: liked, held: after, says, speaker: "other", voices: a.voices }); assert.notEqual(b.referents.i3, a.referents.i1);
  const c = joinNew({ mentions: ["i3"], weights: new Map(), held: after, says, speaker: "asker", voices: a.voices }); assert.equal(c.referents.i3, a.referents.i1);
});
test("you is never the one saying it; what is left is weighed again", () => {
  const held = new Map([["i", "R:me"], ["b", "R:b"]]), voices = new Map([["asker", "R:me"]]), says = new Map([["y", YOU]]), at = (n) => joinNew({ mentions: ["y"], weights: new Map([["y", [{ to: "i", belief: 0.6 }, { to: "b", belief: n }]]]), held, says, speaker: "asker", voices }).referents.y;
  assert.equal(at(0.3), "R:b"); assert.notEqual(at(0.1), "R:b"); assert.notEqual(at(0.1), "R:me");
});
test("a quoted I, a word with nothing said of it, and a talk with no speaker go by the weights", () => {
  const held = new Map([["lena", "R:lena"]]), weights = new Map([["q", [{ to: "lena", belief: 0.74 }]]]);
  for (const x of [{ says: new Map([["q", { ...I, quoted: true }]]), speaker: "asker" }, { speaker: "asker" }, { says: new Map([["q", I]]) }]) assert.equal(joinNew({ mentions: ["q"], weights, held, ...x }).referents.q, "R:lena");
});

test("with the reader's lean taken out a weak join is a guess only; the proportions among the others stay", () => {
  const w = { nothing: 0.3, undared: (0.3 * Math.E) / (0.3 * Math.E + 0.7), possible: [{ to: "a", belief: 0.6 }, { to: "b", belief: 0.1 }] }, u = unleaned(w), sum = u.reduce((s, c) => s + c.belief, w.undared), held = new Map([["a", "R:a"], ["b", "R:b"]]);
  assert.ok(Math.abs(sum - 1) < 1e-9); assert.ok(Math.abs(u[0].belief / u[1].belief - 6) < 1e-9);
  assert.equal(joinNew({ mentions: ["m"], weights: new Map([["m", w.possible]]), held }).referents.m, "R:a"); assert.notEqual(joinNew({ mentions: ["m"], weights: new Map([["m", u]]), held }).referents.m, "R:a");
});

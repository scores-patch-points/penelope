// organs/form.test.mjs — the forming pass with the null across texts (`groupOf`): a pattern must hold across texts to form.
import test from "node:test"; import assert from "node:assert/strict";
import { pass, over, overWithin, dealer } from "./form.mjs";

/** a made-up reading: `texts` texts of `per` strands; every strand carries one of 12 doings and one of 12 fillers by a seeded draw */
function reading(texts = 40, per = 30, seed = "form-test") { const r = dealer(seed), S = []; for (let t = 0; t < texts; t++) for (let i = 0; i < per; i++) S.push({ id: `t${String(t).padStart(2, "0")}:${String(i).padStart(2, "0")}`, features: [`d|x=${Math.floor(r() * 12)}`, `f|x=${Math.floor(r() * 12)}`] }); return S; }
const textOf = (s) => s.id.slice(0, s.id.indexOf(":")), slotOf = (f) => f.slice(0, 1), put = (s, d, f) => { s.features = [`d|x=${d}`, `f|x=${f}`]; };
const holds = (out, a, b) => out.tissues.some((t) => { const n = t.cuts.flatMap((i) => out.cuts[i].names); return n.includes(a) && n.includes(b); });

test("overWithin: one text is the plain exact chance; more texts convolve", () => {
  assert.ok(Math.abs(overWithin([[10, 3, 4]], 2) - over(10, 3, 4, 2)) < 1e-9);
  assert.equal(overWithin([[100, 2, 2]], 0), 0);
  const one = overWithin([[100, 2, 2]], 1), three = overWithin([[100, 2, 2], [100, 2, 2], [100, 2, 2]], 3); assert.ok(three > 2 * one && three < 3 * one + 1e-9); // three can also be reached as two and one
  assert.ok(overWithin(Array.from({ length: 300 }, () => [200, 20, 20]), 5000) > 700); // a chance smaller than a double holds is still scored
});

test("a pattern said ten times in ONE text forms under the old null and does not form across texts", () => {
  const S = reading(); for (let i = 0; i < 10; i++) put(S[i], "plantA", "plantB");
  assert.ok(holds(pass(S, { seed: "s", slotOf }), "d|x=plantA", "f|x=plantB"));
  const out = pass(S, { seed: "s", slotOf, groupOf: textOf }); assert.ok(!holds(out, "d|x=plantA", "f|x=plantB")); assert.ok(out.info.clearLine >= out.info.clearLeaveOneOut);
  assert.ok(holds(pass(S, { seed: "s", slotOf, groupOf: textOf, leaveOneOut: false }), "d|x=plantA", "f|x=plantB")); // it is the leave-one-out rule that refuses it
});

test("a pattern met once in each of twelve texts forms across texts", () => {
  const S = reading(); for (let t = 0; t < 12; t++) { put(S[t * 30], "plantA", "plantB"); put(S[t * 30 + 1], "plantA", "1"); put(S[t * 30 + 2], "2", "plantB"); }
  const out = pass(S, { seed: "s", slotOf, groupOf: textOf }); assert.ok(holds(out, "d|x=plantA", "f|x=plantB")); assert.equal(out.info.texts, 40);
});

test("reading with nothing in it forms nothing across texts; same bytes twice; without groupOf nothing is changed", () => {
  const S = reading(), a = pass(S, { seed: "s", slotOf, groupOf: textOf }), b = pass(S, { seed: "s", slotOf, groupOf: textOf });
  assert.equal(a.tissues.length, 0); assert.equal(JSON.stringify(a), JSON.stringify(b));
  const plain = pass(S, { seed: "s", slotOf }); assert.equal(plain.info.texts, undefined); assert.equal(plain.info.clearLine, undefined);
  assert.throws(() => pass(S, { seed: "s", groupOf: () => null }), /typed gap/);
});

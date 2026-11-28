// anaphor-weigh.test.mjs — a giver's claim weighs and never strikes out; each claim with its falsifier.
import test from "node:test";
import assert from "node:assert/strict";
import { weigh, decide, layerFromRate, layerFromCounts, layerFromScore, bodyOf, KIND, CELL } from "./anaphor-weigh.mjs";
const P = { form: "she", at: [10, 13] };
test("a giver that says no lowers a candidate and never removes it", () => {
  const no = layerFromRate({ giver: "name-gender", says: false, right: 13, of: 15 }), yes = layerFromRate({ giver: "name-gender", says: true, right: 13, of: 15 });
  const w = weigh({ pronoun: P, candidates: [{ ref: "boris", layers: [no] }, { ref: "anna", layers: [yes] }] });
  assert.equal(w.top, "anna"); assert.equal(w.ranked.length, 2); assert.ok(w.ranked[1].p > 0, "the mismatched candidate is still there"); assert.ok(Math.abs(w.ranked[0].p + w.ranked[1].p - 1) < 1e-3);
});
test("a perfect record on few cases is not certainty; an unmeasured giver does not weigh; a silent giver adds nothing", () => {
  const l = layerFromRate({ giver: "g", says: false, right: 3, of: 3 }); assert.ok(Number.isFinite(l.weight)); assert.equal(l.rate, 0.8);
  assert.equal(layerFromRate({ giver: "g", says: true }).refused, "unmeasured_giver"); assert.equal(layerFromRate({ giver: "g", says: null, right: 1, of: 2 }).silent, true);
  const w = weigh({ pronoun: P, candidates: [{ ref: "a", layers: [layerFromRate({ giver: "g", says: true })] }, { ref: "b", layers: [] }] }); assert.ok(w.open); assert.equal(decide(w).verdict, "stands-among"); assert.ok(decide(w).why.includes("not evidence"));
});
test("layers add: a strong ranker can outweigh a giver's no, and the weighing says which givers spoke", () => {
  const w = weigh({ pronoun: P, candidates: [{ ref: "boris", layers: [layerFromRate({ giver: "name-gender", says: false, right: 13, of: 15 }), layerFromScore({ giver: "salience", score: 4 })] }, { ref: "anna", layers: [layerFromRate({ giver: "name-gender", says: true, right: 13, of: 15 }), layerFromScore({ giver: "salience", score: 0 })] }] });
  assert.equal(w.top, "boris"); assert.deepEqual(w.givers, ["name-gender", "salience"]);
});
test("counts weigh by their share with one count of doubt each side", () => { const d = layerFromCounts({ giver: "person-kind", yes: 19, no: 0 }), r = layerFromCounts({ giver: "person-kind", yes: 0, no: 20 }); assert.ok(d.weight > r.weight); assert.equal(d.share, +(20 / 21).toFixed(4)); assert.equal(layerFromCounts({ giver: "person-kind" }).silent, true); });
test("weight never confirms: two that stand are stands-among however heavy the top; her strongest word is stands-alone, earned by trials", () => {
  const heavy = weigh({ pronoun: P, candidates: [{ ref: "a", layers: [layerFromScore({ giver: "s", score: 9 })] }, { ref: "b", layers: [layerFromScore({ giver: "s", score: 0 })] }] }), d = decide(heavy);
  assert.equal(d.verdict, "stands-among"); assert.equal(d.ref, "a"); assert.equal(d.standing, 2); assert.ok(d.awaiting);
  const tried = weigh({ pronoun: P, candidates: [{ ref: "a", layers: [layerFromScore({ giver: "s", score: 0 })], trials: [{ rule: "disjoint-reference", failed: false, from: "e1" }] }, { ref: "b", layers: [layerFromScore({ giver: "s", score: 9 })], trials: [{ rule: "disjoint-reference", failed: true, from: "e1" }] }] }), e = decide(tried);
  assert.equal(e.verdict, "stands-alone"); assert.equal(e.ref, "a", "the heavier candidate was knocked out: weight does not save it"); assert.deepEqual(tried.fallen, [{ ref: "b", by: "disjoint-reference", from: "e1" }]); assert.deepEqual(tried.ranked[0].survived, ["disjoint-reference"]); assert.equal(tried.trials, 2);
});
test("a giver's no is never a trial: it cannot knock out; all knocked out is none-stands", () => {
  const w = weigh({ pronoun: P, candidates: [{ ref: "boris", layers: [layerFromRate({ giver: "name-gender", says: false, right: 68, of: 77 })] }] }); assert.equal(decide(w).verdict, "stands-alone"); assert.ok(decide(w).why.includes("nothing tried"));
  const none = weigh({ pronoun: P, candidates: [{ ref: "a", trials: [{ rule: "number-mismatch", failed: true }] }] }); assert.equal(decide(none).verdict, "none-stands"); assert.equal(none.top, null);
});
test("the body is her EVA: every layer, every trial, who fell and by what", () => {
  const w = weigh({ pronoun: P, candidates: [{ ref: "a", layers: [layerFromScore({ giver: "s", score: 3 })] }, { ref: "b", trials: [{ rule: "number-mismatch", failed: true, from: "e9" }] }] }), b = bodyOf(w, { binding: "e1", givers: ["e2"] });
  assert.equal(CELL, "EVA·Figure"); assert.equal(KIND, "anaphor-weighing"); assert.equal(b.decision.verdict, "stands-alone"); assert.equal(b.ranked[0].layers[0].giver, "s"); assert.equal(b.fallen[0].by, "number-mismatch"); assert.deepEqual(b.rests_on, { binding: "e1", givers: ["e2"] });
});
test("no candidates is open, never a choice", () => { const w = weigh({ pronoun: P, candidates: [] }); assert.equal(w.top, null); assert.equal(decide(w).verdict, "none-stands"); });

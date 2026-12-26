// characteristic-sets.test.mjs — things that share planted marks bind into a kind; the same marks dealt at random do not; the same seed gives the same kinds; nothing is declared for the caller.
import test from "node:test"; import assert from "node:assert/strict";
import { characteristicSetKinds } from "./characteristic-sets.mjs"; import { mulberry32 } from "./rng.mjs";
const of = (rows) => new Map(rows.map((marks, i) => [`t${i}`, new Map(marks.map((m) => [m, true]))])), how = { draws: 199, alpha: 0.05, seed: 7 };
const planted = [...Array(12).fill(["wing", "beak", "egg"]), ...Array(12).fill(["fin", "gill", "scale"]), ["wing", "beak"], ["fin"]];
test("two planted kinds are found, and one that shows fewer of a kind's marks is still of it", () => {
  const r = characteristicSetKinds(of(planted), how); assert.deepEqual(r.candidates.map((k) => k.structuralSignatures).sort(), [["beak", "egg", "wing"], ["fin", "gill", "scale"]]); assert.deepEqual(r.candidates.map((k) => k.support), [13, 13]);
  assert.deepEqual(characteristicSetKinds(of(planted), how), r, "the same seed, the same kinds"); });
test("the same marks dealt at random hold no kind, in nearly every deal", () => { let found = 0;
  for (let s = 1; s <= 20; s++) { const next = mulberry32(s), marks = ["a", "b", "c", "d", "e", "f"]; found += characteristicSetKinds(of(Array.from({ length: 24 }, () => marks.filter(() => next() < 0.5))), { ...how, draws: 99, seed: s }).candidates.length > 0; } assert.ok(found <= 4, `${found} of 20`); });
test("a mark set that two equally supported wider sets hold is not joined to either", () => assert.equal(characteristicSetKinds(of([["a", "b"], ["a", "c"], ["a"]]), how).diagnostics.refusedAmbiguous, 1));
test("draws, line and seed are said by the caller, never assumed", () => assert.throws(() => characteristicSetKinds(of(planted), { draws: 9, alpha: 0.05 }), /must be declared/)); // regex-ok: a message

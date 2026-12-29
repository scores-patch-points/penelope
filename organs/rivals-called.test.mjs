import { test } from "node:test"; import assert from "node:assert/strict";
import { left, call } from "./rivals-called.mjs";
const ans = (polarity) => ({ asked: "q", kind: "inference", body: { polarity } }), open = { asked: "q", kind: "unanswered", body: { verdict: "open" } };
const b = (language, weight, a, stops = null) => ({ language, weight, stops, answers: a ? [a] : [] });
test("nothing to call where the readings answer alike, or where the others stop", () => {
  assert.equal(call({ read_as: "a", branches: [b("a", 0.6, ans("affirm")), b("b", 0.4, ans("affirm"))] }, "q"), null);
  assert.equal(call({ read_as: "a", branches: [b("a", 0.6, ans("affirm")), b("b", 0.4, null, "no_reader")] }, "q"), null);
});
test("she takes an answer only with nearly all the weight, else it stays open", () => {
  const r = { read_as: "a", branches: [b("a", 0.3, open), b("b", 0.7, ans("affirm"))] };
  assert.equal(call(r, "q").call, null);
  assert.equal(call(r, "q", [{ language: "b", weight: 0.99 }, { language: "a", weight: 0.01 }]).call, "b");
});
test("a language tried in two ways weighs what each way is worth", () => {
  const pairs = [{ startle: "1", other: "2", language: "b", weight: 0.98 }], r = { read_as: "b", startle: "1", branches: [b("a", 0.02, open), { ...b("b", 0.98, ans("affirm")), along: ["2"] }, { ...b("b", 0.98, open), without: ["2"] }] };
  const c = call(r, "q", null, pairs); assert.equal(c.call, "b"); assert.equal(c.weights[0].weight, 0.9604);
});
test("a doubt the passage that asks leaves nothing of is no doubt", () => {
  const pairs = [{ startle: "q", other: "2", language: "es", weight: 0.99 }], ask = { startle: "q", language: "es" };
  assert.ok(Math.abs(left({ language: "de", along: ["2"] }, "1", pairs, ask) - 0.01) < 1e-9); assert.equal(left({ language: "de" }, "1", pairs, ask), 1); assert.equal(left({ language: "es", along: ["2"] }, "1", pairs, ask), 1); assert.equal(left({ language: "de" }, "1", pairs, null), 1);
});

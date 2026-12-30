import { test } from "node:test"; import assert from "node:assert/strict";
import { left, call, telling } from "./rivals-called.mjs";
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
  const c = call(r, "q", null, pairs); assert.equal(c.call, "b"); assert.ok(c.weights[0].weight > 0.9604 && c.weights[0].weight < 1, "finding an answer speaks for the way that finds it");
});
test("a doubt the passage that asks leaves nothing of is no doubt", () => {
  const pairs = [{ startle: "q", other: "2", language: "es", weight: 0.99 }], ask = { startle: "q", language: "es" };
  assert.ok(Math.abs(left({ language: "de", along: ["2"] }, "1", pairs, ask) - 0.01) < 1e-9); assert.equal(left({ language: "de" }, "1", pairs, ask), 1); assert.equal(left({ language: "es", along: ["2"] }, "1", pairs, ask), 1); assert.equal(left({ language: "de" }, "1", pairs, null), 1);
});
const unread = { asked: "q", kind: "unanswered", body: { verdict: "unread" } };
test("what came of a reading is evidence for it: finding an answer more than understanding, understanding more than making no sense", () => {
  assert.ok(telling("finds") > telling("open") && telling("open") > 1 && telling("unread") < 1);
  // a small doubt that finds nothing does not silence the reading that finds (told in German, asked in Spanish)
  assert.equal(call({ read_as: "es", branches: [b("es", 0.92, ans("affirm")), b("ca", 0.08, open)] }, "q").call, "es");
  // the language she thought she was in makes nothing of the question, another does: that one is taken, whether or not it finds the answer
  assert.equal(call({ read_as: "fr", branches: [b("fr", 0.87, unread, "not_read"), b("de", 0.08, ans("deny"))] }, "q").call, "de");
  assert.equal(call({ read_as: "es", branches: [b("es", 0.58, unread, "not_read"), b("de", 0.42, open)] }, "q").call, "de");
});
test("two readings that find different answers are not told apart by finding: that stays open unless one had nearly all the weight", () => {
  assert.equal(call({ read_as: "a", branches: [b("a", 0.9, ans("affirm")), b("b", 0.1, ans("deny"))] }, "q").call, null);
  assert.equal(call({ read_as: "a", branches: [b("a", 0.97, ans("affirm")), b("b", 0.03, ans("deny"))] }, "q").call, "a");
});

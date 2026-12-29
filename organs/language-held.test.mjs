import { test } from "node:test"; import assert from "node:assert/strict";
import { held, besides, together } from "./language-held.mjs";
const list = (o) => Object.entries(o).map(([language, weight]) => ({ language, weight })), even = { a: 0.5, b: 0.5 };
const say = (saying, ends, { change = 0.05, met = even } = {}) => ({ id: saying, body: { saying, change, ends: list(ends), met: list(met) } }), startle = (id, saying, to) => ({ id, body: { saying, to: list(to) } });
test("open until something else in the talk says which", () => {
  const e = startle("1", "s1", { a: 0.6, b: 0.4 }), first = say("s1", { a: 0.6, b: 0.4 });
  assert.equal(held([e], [first])[0].standing, "open");
  const [x] = held([e], [first, say("s2", { a: 0.01, b: 0.99 }), say("s3", { a: 0.01, b: 0.99 }, { change: 0.02 })]); assert.equal(x.chosen, "b"); assert.equal(x.weights.length, 2); assert.deepEqual(x.over, ["s2", "s3"]);
});
test("a talk that goes back and forth does not drag a sentence into its neighbour's language", () => {
  const e = startle("1", "s2", { a: 0.1, b: 0.9 }), talk = [say("s1", { a: 0.99, b: 0.01 }), say("s2", { a: 0.1, b: 0.9 }, { met: { a: 0.8, b: 0.2 } }), say("s3", { a: 0.99, b: 0.01 }), say("s4", { a: 0.01, b: 0.99 })];
  const often = held([e], talk.map((x) => ({ ...x, body: { ...x.body, change: 0.4 } })))[0], seldom = held([e], talk.map((x) => ({ ...x, body: { ...x.body, change: 0.01 } })))[0], b = (x) => x.weights.find((y) => y.language === "b").weight;
  assert.equal(often.weights[0].language, "b"); assert.ok(b(often) > b(seldom));
});
test("a saying is no witness for itself, and one heard before what it was met with was kept says nothing of its own", () => {
  assert.equal(besides([say("s1", { a: 0.9, b: 0.1 }).body])[0]("a"), 1);
  assert.equal(besides([{ saying: "old", change: 0.05 }, say("new", { a: 1 }).body])[0]("a"), 1);
});
test("two doubtful passages that share a word are one doubt; sharing only a name they are not", () => {
  const sayings = [say("s1", { a: 0.7, b: 0.3 }), say("s2", { a: 0.7, b: 0.3 })], S = [startle("1", "s1", { a: 0.7, b: 0.3 }), startle("2", "s2", { a: 0.7, b: 0.3 })], given = (name) => together(S, sayings, () => ({ languages: ["a", "b"], words: [{ form: "x", name, lp: [-12, -12] }] })).find((p) => p.startle === "1" && p.language === "b").weight;
  const none = together(S, sayings, (e) => ({ languages: ["a", "b"], words: [{ form: e.id, name: 0, lp: [-12, -12] }] })).find((p) => p.startle === "1" && p.language === "b").weight;
  assert.ok(given(0) > 0.99); assert.equal(given(1), none); assert.ok(none < given(0));
});

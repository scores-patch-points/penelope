import { test } from "node:test"; import assert from "node:assert/strict";
import { held, ledTo } from "./language-held.mjs";
const startle = (id, to) => ({ id, body: { to: Object.entries(to).map(([language, weight]) => ({ language, weight })) } });
test("open until something else in the talk says which", () => {
  const first = startle("1", { a: 0.6, b: 0.4 });
  assert.equal(held([first])[0].standing, "open");
  const [x] = held([first, startle("2", { b: 1 }), startle("3", { b: 1 }), ...Array.from({ length: 30 }, (_, i) => startle(`n${i}`, { b: 1 }))]);
  assert.equal(x.chosen, "b"); assert.equal(x.weights.length, 2);
});
test("a plain saying in one of the two, said next, settles it; one said long after a change does not undo it", () => {
  const say = (saying, ends, change = 0.05) => ({ body: { saying, change, ends: Object.entries(ends).map(([language, weight]) => ({ language, weight })) } });
  const e = { id: "1", body: { saying: "s1", to: [{ language: "a", weight: 0.6 }, { language: "b", weight: 0.4 }] } };
  const x = held([e], [say("s0", { b: 1 }), say("s1", { a: 0.6, b: 0.4 }), say("s2", { a: 0.99, b: 0.01 })])[0];
  assert.equal(x.chosen, "a");
  assert.equal(held([e], [say("s1", { a: 0.6, b: 0.4 })])[0].standing, "open");
  const f = held([e], [say("s1", { a: 0.6, b: 0.4 }), say("s2", { a: 0.99, b: 0.01 }), say("s3", { b: 1 }), say("s4", { b: 1 })])[0];
  assert.equal(f.weights[0].language, "a"); assert.ok(f.weights[0].weight > 0.6);
  assert.equal(ledTo([{ saying: "old", change: 0.05 }, { saying: "new", change: 0.05, ends: [{ language: "a", weight: 1 }] }])[0]("a"), 1);
});

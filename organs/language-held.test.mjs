import { test } from "node:test"; import assert from "node:assert/strict";
import { held } from "./language-held.mjs";
const startle = (id, to) => ({ id, body: { to: Object.entries(to).map(([language, weight]) => ({ language, weight })) } });
test("open until something else in the talk says which", () => {
  const first = startle("1", { a: 0.6, b: 0.4 });
  assert.equal(held([first])[0].standing, "open");
  const [x] = held([first, startle("2", { b: 1 }), startle("3", { b: 1 }), ...Array.from({ length: 30 }, (_, i) => startle(`n${i}`, { b: 1 }))]);
  assert.equal(x.chosen, "b"); assert.equal(x.weights.length, 2);
});

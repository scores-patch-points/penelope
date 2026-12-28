import test from "node:test"; import assert from "node:assert/strict";
import { joinNew } from "./talk-referents.mjs";
test("a new mention joins an earlier referent only over a half; earlier ones are not returned", () => {
  const first = joinNew({ mentions: ["a", "b"], weights: new Map(), held: new Map() });
  const next = joinNew({ mentions: ["c", "d"], weights: new Map([["c", [{ to: "a", belief: 0.8 }, { to: "b", belief: 0.1 }]], ["d", [{ to: "a", belief: 0.3 }, { to: "b", belief: 0.3 }]]]), held: new Map(Object.entries(first.referents)) });
  assert.deepEqual(Object.keys(next.referents), ["c", "d"]); assert.equal(next.referents.c, first.referents.a); assert.notEqual(next.referents.d, first.referents.a); assert.notEqual(next.referents.d, first.referents.b);
});

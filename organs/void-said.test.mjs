import test from "node:test"; import assert from "node:assert/strict";
import { sayOf } from "./void-said.mjs";
test("a doing that adds nothing is left out; what nobody told stays open", () => {
  const voids = [{ id: "a", doc: "d", sentence: 2, at: "p", want: null, asked: true, from: null }, { id: "b", doc: "d", sentence: 2, at: "p", want: "kartṛ", asked: true, from: null }];
  const l = { doing: { alias_key: "x" }, slots: [{ karaka: "karman", referent: "r" }] };
  const [s] = sayOf({ voids, meets: [0, 1].map((sentence) => ({ void: "a", doc: "d", sentence, link: "l", round: 1, filler: null })), links: new Map([["l", l]]), textOf: (_, i) => `s${i}`, wordAt: () => "w" });
  assert.deepEqual(s.parts.map((p) => p.text), ["s0"]); assert.equal(s.left_out.length, 1); assert.deepEqual(s.open, [{ want: "kartṛ", of: "w", asked_in: "s2" }]);
});

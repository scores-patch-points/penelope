// second-eye.test.mjs — one vote, no decision: the eye's door is tried only where the chosen one missed who was asked about, and stands only if it holds them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fold, vote, intentOf, holds, decide } from "./second-eye.mjs";

const doors = [{ name: "officeholder", about: "who holds an office" }, { name: "person", about: "who a person is" }];
test("a vote is read for its meaning, no format asked; long content is folded, not cut", async () => {
  const go = async (said) => (await vote({ question: "who is king leopold?", doors, model: async () => said })).voted;
  assert.equal(await go(" Person."), "person");
  assert.equal(await go("I'd check who holds that office."), "officeholder");
  assert.equal(await go("hmm"), null);
  assert.equal(await intentOf("look him up as an individual", doors, async (r, texts) => texts.map((t) => (t.startsWith("person") ? 0.9 : 0.1))), "person");
  assert.equal(await intentOf("no idea", doors, async (r, texts) => texts.map((t, i) => (i === texts.length - 1 ? 0.9 : 0.1))), null);
  const claims = Array.from({ length: 30 }, (_, i) => ({ pred: "see", says: { "kartṛ": `n${i}` }, refs: [i % 2 ? "a" : "b"] }));
  const f = fold(claims, ["a"], 3); assert.deepEqual(f, ["n25: see", "n27: see", "n29: see"]);
});
test("the mechanical choice stands unless it missed them and the eye's door holds them", async () => {
  const wrong = { ok: true, text: "Norodom Sihamoni has been the King of Cambodia." }, right = { ok: true, text: "Leopold I: king of the Belgians." };
  const go = (out, voted, alt) => decide({ mechanical: "officeholder", out, voted, names: ["Leopold"], tryDoor: async () => alt });
  assert.equal((await go(wrong, "person", right)).door, "person");
  assert.equal((await go(wrong, "person", { ok: true, text: "Someone else." })).door, "officeholder");
  assert.equal((await go(wrong, null, right)).door, "officeholder");
  assert.equal((await go(right, "person", wrong)).door, "officeholder", "an answer that holds them is kept");
  assert.equal(holds("anything", []), null);
});

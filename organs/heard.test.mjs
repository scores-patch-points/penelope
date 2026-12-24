// heard.test.mjs — what she took a word for: said on the log with every guess, never over what was typed.
import { test } from "node:test"; import assert from "node:assert/strict"; import { believeHeard, noteHeard } from "./heard.mjs";
const meaning = { nodes: [{ key: "a", lemma: "they" }], arcs: [], markers: [] }, tried = [{ form: "they", belief: .92, listed: true }, { form: null, belief: .08 }];
const rec = (change, more = {}) => ({ surface: { text: "Dey run." }, meaning: { nodes: [{ key: "a", lemma: "dey" }] }, second: { guess: true, text: "They run.", meaning, changes: [change], ...more } });
test("one sign waits, two hold, and every guess is kept", () => {
  const one = believeHeard(rec({ from: "Dey", to: "they", at: 0, tried })); assert.equal(one.took[0].state, "waiting"); assert.deepEqual(one.took[0].signs, ["listed"]); assert.equal(one.took[0].tried.length, 2);
  assert.equal(believeHeard(rec({ from: "Dey", to: "they", at: 0, tried, near: true })).took[0].state, "held"); assert.equal(one.meaning, meaning);
});
test("with no other reading, or none with a meaning, she takes nothing for anything", () => {
  assert.equal(believeHeard({ surface: { text: "x" }, meaning }), null); assert.equal(believeHeard(rec({ from: "a", to: "b" }, { meaning: undefined })), null); assert.equal(believeHeard(rec({ from: "a", to: "b" }, { changes: [] })), null);
});
test("the entry rests on the saying and has one address, so a later taking supersedes it", () => {
  const log = [], P = { hasKind: (h, k) => log.some((e) => e.kind === "kind" && e.body.name === k), weave: (h, e) => (log.push(e), { id: String(log.length), ...e }) }, b = believeHeard(rec({ from: "Dey", to: "they", at: 0, tried }));
  noteHeard(P, {}, { observation: "o1", record: 0, belief: b }); const e = noteHeard(P, {}, { observation: "o1", record: 0, belief: b }); assert.equal(e.addr, "heard:o1:0"); assert.deepEqual(e.of, ["o1"]); assert.equal(log.filter((x) => x.kind === "kind").length, 1); assert.equal(e.body.took[0].from, "Dey");
});

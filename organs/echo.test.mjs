// echo.test.mjs — she is no witness for herself: what she told someone and hears back from them is no voice for it. Entries are made by hand.
import { test } from "node:test"; import assert from "node:assert/strict"; import { echoes, judgeKey, PENELOPE } from "./beliefs.mjs";
/** a log of one asker's question K, her answer that K follows, and what is said after */
const log = (...after) => { const L = [{ id: "r1", kind: "panini.sentence_read", body: { saying: "s1" } }, { id: "h1", kind: "held_text", of: ["r1"], body: {} }, { id: "o1", kind: "observation", body: { held: "h1", source: "a" } }, { id: "q", kind: "clause", addr: "q", body: { observation: "o1", source: "a", key: "K", act: "question", asserted: false } },
  { id: "i", kind: "inference", body: { asked: "q", source: "a", key: "K", polarity: "affirm" } }, { id: "p", kind: "penelope.said", body: { saying: "s1" } }]; after.forEach(([source, polarity = "affirm", key = "K"], n) => L.push({ id: "c" + n, kind: "clause", addr: "c" + n, body: { observation: "x" + n, record: 0, source, key, polarity, asserted: true } })); return L; };
const state = (L) => judgeKey(L, "K").state;
test("said back to her by the one she told it to, it is an echo; the opposite, or another claim, is their own", () => {
  assert.deepEqual([...echoes(log(["a"]))], ["c0"]); assert.deepEqual([...echoes(log(["a", "deny"]))], []); assert.deepEqual([...echoes(log(["a", "affirm", "J"]))], []); assert.deepEqual([...echoes(log(["b"]))], [], "somebody she never told it to");
});
test("an echo and one other voice are one voice, where two of their own would be held", () => {
  assert.equal(state(log(["b"], ["c"])), "held"); assert.notEqual(state(log(["a"], ["b"])), "held"); assert.equal(state(log(["a"])), "unheard");
});
test("told before she said it, it is their own word, however often they say it after", () => {
  const L = log(["a"]), own = { id: "own", kind: "clause", addr: "own", body: { observation: "x9", record: 0, source: "a", key: "K", polarity: "affirm", asserted: true } }; L.unshift(own); assert.deepEqual([...echoes(L)], []);
});
test("a saying given as her own is nobody's telling", () => assert.equal(state([{ id: "c", kind: "clause", addr: "c", body: { observation: "o", record: 0, source: PENELOPE, key: "K", polarity: "affirm", asserted: true } }]), "unheard"));

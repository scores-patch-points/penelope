// herself.test.mjs — a question put to her about herself, by signs in the meaning record. Run: node --test organs/herself.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict";
import { signsOfHerself, noteHerself } from "./herself.mjs";
const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })) });
const YOU = { Person: "2", PronType: "Prs" };
const R = (nodes, root, arcs) => ({ meaning: { nodes, arcs: [...arcs, { from: null, to: root, rel: "root" }], markers: [] } });
test("what she is: the asking word and the one spoken to, joined, whichever the reader makes the head", () => {
  assert.equal(signsOfHerself(R([n("w", "who", "PRON", { PronType: "Rel" }), n("y", "you", "PRON", YOU)], "y", [{ from: "y", to: "w", rel: "nsubj", karaka: "kartṛ" }])).asks, "being");
  assert.equal(signsOfHerself(R([n("w", "what", "PRON", { PronType: "Int" }), n("y", "you", "PRON", YOU)], "w", [{ from: "w", to: "y", rel: "nsubj", karaka: "kartṛ" }])).asks, "being");
});
test("what she does: the one spoken to is the doer and the asking word is what is done", () => {
  assert.equal(signsOfHerself(R([n("w", "what", "PRON", { PronType: "Int" }), n("y", "you", "PRON", YOU), n("d", "do", "VERB")], "d", [{ from: "d", to: "y", rel: "nsubj", karaka: "kartṛ" }, { from: "d", to: "w", rel: "obj", karaka: "karman" }])).asks, "doing");
});
test("FALSIFIER: a question about another, a statement to her, and a doing with more to it are not taken as asked of her", () => {
  assert.equal(signsOfHerself(R([n("w", "who", "PRON", { PronType: "Int" }), n("y", "he", "PRON", { Person: "3", PronType: "Prs" })], "y", [{ from: "y", to: "w", rel: "nsubj", karaka: "kartṛ" }])).asks, null);
  assert.equal(signsOfHerself(R([n("k", "kind", "ADJ"), n("y", "you", "PRON", YOU)], "k", [{ from: "k", to: "y", rel: "nsubj", karaka: "kartṛ" }])).asks, null);
  assert.equal(signsOfHerself(R([n("w", "what", "PRON", { PronType: "Int" }), n("y", "you", "PRON", YOU), n("d", "eat", "VERB"), n("t", "yesterday", "NOUN")], "d", [{ from: "d", to: "y", rel: "nsubj", karaka: "kartṛ" }, { from: "d", to: "w", rel: "obj", karaka: "karman" }, { from: "d", to: "t", rel: "obl" }])).asks, null);
});
test("what she gives is her record as handed in; with none, the gap is written, never a made-up answer", () => {
  const wove = [], P = { hasKind: () => true, weave: (h, e) => (wove.push(e), e) }, q = R([n("w", "who", "PRON", { PronType: "Rel" }), n("y", "you", "PRON", YOU)], "y", [{ from: "y", to: "w", rel: "nsubj", karaka: "kartṛ" }]);
  assert.deepEqual(noteHerself(P, {}, { observation: "o1", record: q, own: { id: "abc", started: "t", parts: { janus: "1" }, met: 3 } }).body.gives, { id: "abc", started: "t", parts: { janus: "1" }, met: 3 });
  assert.deepEqual(noteHerself(P, {}, { observation: "o2", record: q }).body.gives, { gap: "her_record_was_not_handed_in" });
  assert.equal(noteHerself(P, {}, { observation: "o3", record: R([n("k", "kind", "ADJ"), n("y", "you", "PRON", YOU)], "k", [{ from: "k", to: "y", rel: "nsubj" }]) }), null);
});

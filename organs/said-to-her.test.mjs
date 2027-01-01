// said-to-her.test.mjs — a saying that claims and asks nothing, said to her. Run: node --test organs/said-to-her.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict"; import { signsSaidToHer, noteSaidToHer } from "./said-to-her.mjs";
const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })) }), YOU = { Person: "2", PronType: "Prs" };
const R = (nodes, root, arcs = [], markers = []) => ({ meaning: { nodes, arcs: [...arcs, { from: null, to: root, rel: "root" }], markers } });
test("nothing said of anything, and one word alone", () => {
  assert.deepEqual(signsSaidToHer(R([n("g", "good", "ADJ"), n("m", "morning", "NOUN")], "m", [{ from: "m", to: "g", rel: "amod" }])).signs, ["nothing_predicated"]);
  assert.deepEqual(signsSaidToHer(R([n("h", "hi", "INTJ")], "h")).signs, ["bare_word"]); });
test("the one spoken to takes part, nothing asked, nobody else in it", () => {
  assert.ok(signsSaidToHer(R([n("t", "thank", "VERB", { VerbForm: "Fin", Person: "1" }), n("y", "you", "PRON", YOU)], "t", [{ from: "t", to: "y", rel: "obj", karaka: "karman" }])).signs.includes("to_you")); });
test("FALSIFIER: a claim about the world, a question, and a saying with another in it are not taken so", () => {
  assert.equal(signsSaidToHer(R([n("b", "biscuit", "NOUN"), n("l", "like", "VERB", { VerbForm: "Fin" }), n("s", "swim", "VERB", { VerbForm: "Inf" })], "l", [{ from: "l", to: "b", rel: "nsubj", karaka: "kartṛ" }, { from: "l", to: "s", rel: "xcomp" }])).meets, false);
  assert.equal(signsSaidToHer(R([n("w", "how", "ADV", { PronType: "Int" }), n("y", "you", "PRON", YOU)], "w", [{ from: "w", to: "y", rel: "nsubj" }], [{ key: "c", upos: "AUX", rel: "cop" }])).meets, false);
  assert.equal(signsSaidToHer(R([n("s", "see", "VERB", { VerbForm: "Fin" }), n("y", "you", "PRON", YOU), n("t", "Tom", "PROPN")], "s", [{ from: "s", to: "t", rel: "nsubj", karaka: "kartṛ" }, { from: "s", to: "y", rel: "obj", karaka: "karman" }])).meets, false);
  assert.equal(signsSaidToHer(R([n("m", "mortal", "ADJ"), n("s", "man", "NOUN")], "m", [{ from: "m", to: "s", rel: "nsubj" }], [{ key: "c", upos: "AUX", rel: "cop" }])).meets, false); });
test("something is said of a subject where the language writes no \"is\"; the same words with nobody they are said of are still a greeting's", () => {
  assert.equal(signsSaidToHer(R([n("r", "Рекс", "PROPN"), n("v", "верный", "ADJ")], "v", [{ from: "v", to: "r", rel: "nsubj" }])).meets, false);
  assert.deepEqual(signsSaidToHer(R([n("r", "Рекс", "PROPN"), n("v", "верный", "ADJ")], "v", [{ from: "v", to: "r", rel: "vocative" }])).signs, ["nothing_predicated"]); });
test("one word with a copula is a claim whose subject the verb carries; without one it is a word alone", () => {
  assert.equal(signsSaidToHer(R([n("c", "cansado", "ADJ")], "c", [], [{ key: "e", upos: "AUX", rel: "cop" }])).meets, false);
  assert.deepEqual(signsSaidToHer(R([n("c", "cansado", "ADJ")], "c")).signs, ["bare_word"]); });
test("written once on her log, and nothing when she does not take it so", () => { const wove = [], P = { hasKind: () => true, weave: (h, e) => (wove.push(e), e) };
  assert.equal(noteSaidToHer(P, {}, { observation: "o1", record: R([n("h", "hi", "INTJ")], "h") }).body.signs[0], "bare_word"); assert.equal(noteSaidToHer(P, {}, { observation: "o2", record: R([n("m", "mortal", "ADJ"), n("s", "man", "NOUN")], "m", [{ from: "m", to: "s", rel: "nsubj" }], [{ key: "c", upos: "AUX", rel: "cop" }]) }), null); });

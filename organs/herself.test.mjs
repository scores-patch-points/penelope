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
  assert.deepEqual(noteHerself(P, {}, { observation: "o1", record: q, own: { name: "Elinor", id: "abc", started: "t", parts: { janus: "1" }, met: 3 } }).body.gives, { name: "Elinor" }); // who she is: her name, and no more
  const further = R([n("w", "what", "PRON", { PronType: "Int" }), n("y", "your", "PRON", { ...YOU, Poss: "Yes" }), n("v", "version", "NOUN")], "w", [{ from: "w", to: "v", rel: "nsubj" }, { from: "v", to: "y", rel: "nmod:poss" }]);
  assert.deepEqual(noteHerself(P, {}, { observation: "o4", record: further, own: { id: "abc", started: "t", edition: "Elinor:1", parts: { janus: "1" }, met: 3 } }).body.gives, { id: "abc", started: "t", edition: "Elinor:1", parts: { janus: "1" }, met: 3 });
  assert.deepEqual(noteHerself(P, {}, { observation: "o2", record: q }).body.gives, { gap: "her_record_was_not_handed_in" });
  assert.equal(noteHerself(P, {}, { observation: "o3", record: R([n("k", "kind", "ADJ"), n("y", "you", "PRON", YOU)], "k", [{ from: "k", to: "y", rel: "nsubj" }]) }), null);
});
test("round 2: a doing left open under a quality said of her, and an order to tell of herself", () => {
  const able = R([n("w", "what", "PRON", { PronType: "Int" }), n("y", "you", "PRON", YOU), n("a", "able", "ADJ"), n("d", "do", "VERB", { VerbForm: "Inf" })], "w", [{ from: "a", to: "y", rel: "nsubj", karaka: "kartṛ" }, { from: "w", to: "a", rel: "acl:relcl" }, { from: "a", to: "d", rel: "xcomp", karaka: "karman" }]);
  assert.equal(signsOfHerself(able).asks, "doing"); assert.ok(signsOfHerself(able).signs.includes("asks_able"));
  const tell = R([n("t", "tell", "VERB", { Mood: "Imp" }), n("i", "I", "PRON", { Person: "1", PronType: "Prs" }), n("y", "yourself", "PRON", { ...YOU, Reflex: "Yes" })], "t", [{ from: "t", to: "i", rel: "iobj" }, { from: "t", to: "y", rel: "obl", karaka: "karman" }]);
  assert.equal(signsOfHerself(tell).asks, "being");
  // FALSIFIER: a quality with no doing left open ("what are you afraid of"), and an order about another thing
  assert.equal(signsOfHerself(R([n("w", "what", "PRON", { PronType: "Int" }), n("y", "you", "PRON", YOU), n("a", "afraid", "ADJ")], "a", [{ from: "a", to: "y", rel: "nsubj", karaka: "kartṛ" }, { from: "a", to: "w", rel: "obl" }])).asks, null);
  assert.equal(signsOfHerself(R([n("t", "tell", "VERB", { Mood: "Imp" }), n("i", "I", "PRON", { Person: "1", PronType: "Prs" }), n("f", "fox", "NOUN")], "t", [{ from: "t", to: "i", rel: "iobj" }, { from: "t", to: "f", rel: "obl" }])).asks, null);
});
import { propositionsOfHerself } from "./herself.mjs";
test("round 2: her record becomes one proposition a field, and a field not handed in gives none", () => {
  const p = propositionsOfHerself({ name: "Elinor", started: "2026-12-24T21:33:48Z", parts: { janus: "1", khora: "2" }, met: 1 }); assert.deepEqual(p.map((x) => x.field), ["name", "started", "parts", "met"]);
  assert.equal(p[1].rows.at(-1).lemma, "2026-12-24"); assert.equal(p[2].rows[2].lemma, "2"); assert.ok(p[3].rows[4].feats.includes("Number=Sing"));
  assert.deepEqual(propositionsOfHerself({ parts: {}, met: null }), []); for (const x of p) assert.equal(x.rows.filter((r) => r.head === 0).length, 1);
});
test("what she can help with: the asking word in front, its case word left behind, and the one asking the one it is for", () => {
  const help = (more = []) => R([n("w", "what", "PRON", { PronType: "Int" }), n("y", "you", "PRON", YOU), n("d", "help", "VERB"), n("i", "I", "PRON", { Person: "1", PronType: "Prs" }), n("p", "with", "ADP"), ...more.map((x) => x[0])], "d", [{ from: "d", to: "w", rel: "obl" }, { from: "d", to: "y", rel: "nsubj", karaka: "kartṛ" }, { from: "d", to: "i", rel: "obj", karaka: "karman" }, { from: "d", to: "p", rel: "obl" }, ...more.map((x) => x[1])]);
  assert.equal(signsOfHerself(help()).asks, "doing");
  assert.equal(signsOfHerself(help([[n("t", "yesterday", "NOUN"), { from: "d", to: "t", rel: "obl" }]])).asks, null, "a doing with more to it is about that");
  assert.equal(signsOfHerself(R([n("w", "what", "PRON", { PronType: "Int" }), n("y", "you", "PRON", YOU), n("d", "look", "VERB"), n("p", "at", "ADP")], "d", [{ from: "d", to: "w", rel: "obl" }, { from: "d", to: "y", rel: "nsubj", karaka: "kartṛ" }, { from: "d", to: "p", rel: "obl" }])).asks, null, "what are you looking at");
});
import { ableTo } from "./herself.mjs";
test("whether she can, and how a thing is given to her: her parts' own lines, and none that does not name what was asked", () => {
  const can = "- Work a sum.\n- Read a simple cipher.", able = (thing, aux = {}) => { const r = R([n("y", "you", "PRON", YOU), n("d", "solve", "VERB"), n("t", thing, "NOUN")], "d", [{ from: "d", to: "y", rel: "nsubj", karaka: "kartṛ" }, { from: "d", to: "t", rel: "obj", karaka: "karman" }]); r.meaning.markers = [{ ...n("x", "can", "AUX", aux), rel: "aux", attachedTo: "d" }]; return r; };
  assert.equal(signsOfHerself(able("cipher")).asks, "able"); assert.deepEqual(ableTo(able("cipher"), can), ["- Read a simple cipher."]); assert.deepEqual(ableTo(able("bird"), can), []); assert.equal(signsOfHerself(able("tea", { Mood: "Ind" })).asks, null, "do you solve");
  assert.equal(signsOfHerself(R([n("h", "how", "ADV", { PronType: "Int" }), n("i", "I", "PRON", { Person: "1", PronType: "Prs" }), n("g", "give", "VERB"), n("y", "you", "PRON", YOU), n("p", "puzzle", "NOUN")], "g", [{ from: "g", to: "h", rel: "advmod" }, { from: "g", to: "i", rel: "nsubj", karaka: "kartṛ" }, { from: "g", to: "y", rel: "iobj" }, { from: "g", to: "p", rel: "obj", karaka: "karman" }])).asks, "how");
});
test("how she is, or where, is not what she is: an asking adverb takes nothing from her record", () => {
  const q = (w) => signsOfHerself(R([n("w", w, "ADV", { PronType: "Int" }), n("y", "you", "PRON", YOU)], "w", [{ from: "w", to: "y", rel: "nsubj", karaka: "kartṛ" }])); assert.equal(q("how").asks, null); assert.ok(q("how").signs.includes("asks_how_she_is")); assert.equal(q("where").asks, null);
});

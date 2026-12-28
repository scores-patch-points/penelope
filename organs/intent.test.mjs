// intent.test.mjs — what a saying is for, believed from signs no language owns. The records are made by hand in the reader's shape (features, arcs, the written text).
import { test } from "node:test";
import assert from "node:assert/strict";
import { signsOf, believeIntent } from "./intent.mjs";
const f = (o) => Object.entries(o).map(([name, value]) => ({ name, value }));
const rec = (text, nodes, arcs = [], markers = []) => ({ surface: { text }, meaning: { nodes, arcs, markers } });
const pred = (k, feats = {}) => ({ key: k, lemma: k, upos: "VERB", feats: f(feats) }), noun = (k, feats = {}) => ({ key: k, lemma: k, upos: "NOUN", feats: f(feats) });
test("a mark and an asking word together are held; either alone is waiting", () => {
  const both = believeIntent(signsOf(rec("x y ?", [pred("p"), { ...noun("w"), feats: f({ PronType: "Int" }) }], [{ from: "p", to: "w", rel: "nsubj" }])));
  assert.equal(both.intent, "asks"); assert.equal(both.state, "held");
  const markOnly = believeIntent(signsOf(rec("x y ?", [pred("p"), noun("s")], [{ from: "p", to: "s", rel: "nsubj" }])));
  assert.equal(markOnly.intent, "asks"); assert.equal(markOnly.state, "waiting");
  const wordOnly = believeIntent(signsOf(rec("w", [{ ...noun("w"), feats: f({ PronType: "Int" }) }])));
  assert.equal(wordOnly.intent, "asks"); assert.equal(wordOnly.state, "waiting", "an asking word with no mark still asks");
});
test("a saying with a stop tells; a commanding mood requests; a stop on an asking word is contested", () => {
  assert.equal(believeIntent(signsOf(rec("s p 。", [pred("p"), noun("s")], [{ from: "p", to: "s", rel: "nsubj" }]))).intent, "tells");
  assert.equal(believeIntent(signsOf(rec("p", [pred("p", { Mood: "Imp" })]))).intent, "requests");
  const both = believeIntent(signsOf(rec("w p .", [pred("p"), { ...noun("w"), feats: f({ PronType: "Int" }) }], [{ from: "p", to: "w", rel: "nsubj" }])));
  assert.equal(both.state, "contested"); assert.equal(both.intent, null);
});
test("a finite indicative predicate with a subject tells with no stop; an asking word in it keeps it a question", () => {
  const says = believeIntent(signsOf(rec("i said my name is dave", [pred("said", { VerbForm: "Fin", Mood: "Ind" }), noun("i")], [{ from: "said", to: "i", rel: "nsubj", karaka: "kartṛ" }])));
  assert.equal(says.intent, "tells"); assert.equal(says.state, "waiting");
  const asks = believeIntent(signsOf(rec("who said it", [pred("said", { VerbForm: "Fin", Mood: "Ind" }), { ...noun("who"), feats: f({ PronType: "Int" }) }], [{ from: "said", to: "who", rel: "nsubj", karaka: "kartṛ" }])));
  assert.equal(asks.intent, "asks"); assert.equal(asks.signs.some((s) => s.sign === "declarative_predicate"), false);
  const copula = believeIntent(signsOf(rec("the sky is blue", [{ key: "blue", lemma: "blue", upos: "ADJ", feats: [] }, { key: "sky", lemma: "sky", upos: "NOUN", feats: [] }], [{ from: "blue", to: "sky", rel: "nsubj", karaka: "kartṛ" }], [{ key: "m1", lemma: "be", upos: "AUX", rel: "cop", attachedTo: "blue", feats: f({ VerbForm: "Fin", Mood: "Ind" }) }])));
  assert.equal(copula.intent, "tells"); assert.equal(copula.signs.some((s) => s.sign === "declarative_predicate"), true);
});
test("a bare name with no finite predicate tells; a fragment with no name stays about the previous saying", () => {
  const bare = believeIntent(signsOf(rec("its dave", [{ key: "dave", lemma: "dave", upos: "PROPN", feats: f({ Number: "Sing" }) }]), { follows: "obs:7" }));
  assert.equal(bare.intent, "tells"); assert.equal(bare.about, "obs:7");
  const letter = believeIntent(signsOf(rec("d", [{ key: "d", lemma: "d", upos: "PROPN", feats: f({ Number: "Sing" }) }]), { follows: "obs:7" }));
  assert.equal(letter.intent, "tells");
});
test("nothing of its own after another's saying is about that saying, and with no sign for any intent it is unread, not guessed", () => {
  const b = believeIntent(signsOf(rec("really tho", [{ key: "r", lemma: "r", upos: "ADV", feats: [] }]), { follows: "obs:7" }));
  assert.equal(b.state, "unread"); assert.equal(b.intent, null); assert.equal(b.about, "obs:7");
  const huh = believeIntent(signsOf(rec("huh?", [{ key: "h", lemma: "h", upos: "INTJ", feats: [] }]), { follows: "obs:7" }));
  assert.equal(huh.intent, "asks"); assert.equal(huh.state, "waiting"); assert.equal(huh.about, "obs:7");
});

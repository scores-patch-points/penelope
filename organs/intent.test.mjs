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
test("nothing of its own after another's saying is about that saying, and with no sign for any intent it is unread, not guessed", () => {
  const b = believeIntent(signsOf(rec("really tho", [{ key: "r", lemma: "r", upos: "ADV", feats: [] }]), { follows: "obs:7" }));
  assert.equal(b.state, "unread"); assert.equal(b.intent, null); assert.equal(b.about, "obs:7");
  const huh = believeIntent(signsOf(rec("huh?", [{ key: "h", lemma: "h", upos: "INTJ", feats: [] }]), { follows: "obs:7" }));
  assert.equal(huh.intent, "asks"); assert.equal(huh.state, "waiting"); assert.equal(huh.about, "obs:7");
});

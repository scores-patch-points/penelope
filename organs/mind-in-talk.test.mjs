import test from "node:test"; import assert from "node:assert/strict";
import { knowsOf, recordOfTalk, answerFrom } from "./mind-in-talk.mjs";
// records as the reader gives them: rows [form, lemma, upos, head, deprel, feats], and the roles it read
const rec = (rows, arcs = []) => ({ surface: { lines: rows.map((r, i) => [i + 1, r[0], r[1], r[2], "_", r[5] ?? "_", r[3], r[4]].join("\t")), keyOfId: Object.fromEntries(rows.map((_, i) => [i + 1, `n${i + 1}`])) },
  meaning: { nodes: rows.map((r, i) => ({ key: `n${i + 1}`, lemma: r[1] })), arcs: arcs.map(([from, karaka, to]) => ({ from: `n${from}`, karaka, to: `n${to}` })) } });
const put = (who, verb) => rec([[who, who, "PROPN", 2, "nsubj"], [verb, verb, "VERB", 0, "root"], ["ball", "ball", "NOUN", 2, "obj"], ["in", "in", "ADP", 5, "case"], [who === "Sally" ? "basket" : "box", who === "Sally" ? "basket" : "box", "NOUN", 2, "obl"]]);
const out = rec([["Sally", "Sally", "PROPN", 2, "nsubj"], ["goes", "go", "VERB", 0, "root"], ["room", "room", "NOUN", 2, "obl"]], [[2, "kartṛ", 1], [2, "apādāna", 3]]);
const look = rec([["where", "where", "ADV", 3, "advmod", "PronType=Int"], ["Sally", "Sally", "PROPN", 3, "nsubj"], ["look", "look", "VERB", 0, "root"], ["ball", "ball", "NOUN", 3, "obl"]]);
const logOf = (records) => { const k = knowsOf({ records, count: records.length, tells: () => true }); return [{ kind: "penelope.knows", body: { saying: "s", source: "a", events: k.events.filter((e) => e.kind !== "present"), forms: k.forms, told: records.map((_, i) => ({ observation: `o${i}`, text: `t${i}`, lemmas: [] })) } }, ...k.events.filter((e) => e.kind === "present").map((e) => ({ kind: "penelope.present", body: { saying: "s", source: "a", n: e.n, being: e.being, by: e.by, sure: e.sure } }))]; };
const ask = (records) => answerFrom({ T: recordOfTalk(logOf(records), "a"), records: [look], places: [{ at: "n1", place: "adhikaraṇa", record: 0 }] });
test("who left before it was moved is asked and holds what they last had", () => assert.deepEqual(ask([put("Sally", "puts"), out, put("Anne", "moves")]), { place: "basket", rests: ["t0"] }));
test("the control: nobody leaves, so nobody is wrong", () => assert.deepEqual(ask([put("Sally", "puts"), put("Anne", "moves")]), { place: "box", rests: ["t1"] }));
test("one asker's telling is not another's", () => assert.equal(answerFrom({ T: recordOfTalk(logOf([put("Sally", "puts")]), "b"), records: [look], places: [{ at: "n1", place: "adhikaraṇa" }] }), null));
test("a question asking another role is left alone", () => assert.equal(answerFrom({ T: recordOfTalk(logOf([put("Sally", "puts")]), "a"), records: [look], places: [{ at: "n1", place: "kāla" }] }), null));
// a ground is named by the reader's place or time word; the same one named again is the same ground, another one is not
const moved = (when, who, to) => rec([["In", "in", "ADP", 3, "case"], ["the", "the", "DET", 3, "det"], [when, when, "NOUN", 5, "obl"], [who, who, "PROPN", 5, "nsubj"], ["moves", "move", "VERB", 0, "root"], ["ball", "ball", "NOUN", 5, "obj"], ["in", "in", "ADP", 8, "case"], [to, to, "NOUN", 5, "obl"]], [[5, "kāla", 3]]);
test("a ground named again breaks nothing; another ground carries nobody into it", () => {
  assert.equal(ask([moved("morning", "Sally", "basket"), moved("morning", "Anne", "box")]).place, "box");
  assert.equal(ask([moved("morning", "Sally", "basket"), moved("evening", "Anne", "box")]).place, "basket");
});
test("leaving is written as leaving, never as being at the place left, nor as an entry of absence", () => {
  const k = knowsOf({ records: [put("Sally", "puts"), out], count: 2, tells: () => true });
  assert.deepEqual(k.events.filter((e) => e.kind === "left"), [{ n: 1, kind: "left", being: "sally", from: "room" }]); assert.ok(!k.events.some((e) => e.kind === "move" && e.being === "sally"));
});
test("a question asked with an order (who did it FIRST) is not filled from who did what: the order is janus's to answer or leave open", () => {
  const sang = (who) => rec([[who, who, "PROPN", 2, "nsubj"], ["sang", "sing", "VERB", 0, "root"]], [[2, "kartṛ", 1]]), asked = rec([["who", "who", "PRON", 2, "nsubj", "PronType=Int"], ["sang", "sing", "VERB", 0, "root"], ["first", "first", "ADV", 2, "advmod"]], [[2, "kartṛ", 1]]);
  const T = recordOfTalk(logOf([sang("Alba"), sang("Felix")]), "a"), places = [{ at: "n1", place: "kartṛ", record: 0 }], plain = answerFrom({ T, records: [asked], places });
  assert.equal(answerFrom({ T, records: [{ ...asked, time_order: [{ doing: "n2", at: "n3", way: "first", than: null, words: ["n3"] }] }], places }), null);
  assert.ok(plain === null || plain.who || plain.place || plain.told, "without the mark it is answered as ever, whatever that is");
});


// who-held-speakers.test.mjs — the weigher hands the sieves the speakers a CALLER declared on the layer's sentences, and nothing else.
// Her own first safe pass ("speaker": the I and you of one speaker are one) is run over a planted habit that weighs nothing, so a join it makes shows what it was given.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { createHash } from "node:crypto";
import { weigherFor, speakersOf } from "./who-held.mjs";

const gz = (dir, name, v) => { const bytes = zlib.gzipSync(JSON.stringify(v)); fs.writeFileSync(path.join(dir, name), bytes); return createHash("sha256").update(bytes).digest("hex"); };
function habits() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "wh-habits-")), dir = path.join(root, "X"); fs.mkdirSync(dir);
  const E = [["admission", { weights: [] }], ["ranker-khora", { reach: 1, K: { roleOf: [], pairOf: [], headOf: [], pairs: 0 }, models: { third: { weights: [], o: {} }, speech: { weights: [], o: {} }, noun: { weights: [], o: {} } } }], ["reporting", { verbs: ["say"] }], ["kinds", { types: [], genders: [] }]];
  fs.writeFileSync(path.join(dir, "MANIFEST.json"), JSON.stringify(E.map(([habit, v]) => ({ habit, code: "eng", file: `${habit}.json.gz`, treebank: "X", sha256: gz(dir, `${habit}.json.gz`, v) }))));
  return root;
}
// "I" twice, in two sentences: one being where one speaker is declared for both, and nobody's to join where none is
const i = { id: 1, form: "I", lemma: "I", upos: "PRON", feats: "Case=Nom|Number=Sing|Person=1|PronType=Prs", head: 2, deprel: "nsubj", start: 0, end: 1 }, slept = { id: 2, form: "slept", lemma: "sleep", upos: "VERB", feats: "Mood=Ind|Tense=Past|VerbForm=Fin", head: 0, deprel: "root", start: 2, end: 7 };
const layerOf = (sentences) => ({ sentences: sentences.map((s, k) => ({ order: k, id: `s${k}`, rows: [i, slept], labelled: [i, slept], ...s })), mentions: sentences.map((_, k) => ({ entry: `m${k}`, order: k, row: "1", kind: "written", person: "1", number: "Sing", gender: null })) });
const NONE = [["third", []], ["speech", []], ["noun", []]], W = await weigherFor("eng", { habitsDir: habits(), passes: [1] }), run = (sentences) => W.weigh(layerOf(sentences), [], { offered: NONE });

test("the sieves are given the speakers declared on the sentences, and the weigher says how many", () => {
  const out = run([{ speaker: "Doris", addressee: "Dan" }, {}, { speaker: "Doris" }]);
  assert.deepEqual([...out.sieved], ["m2"]); assert.equal(out.revised.pointer.get("m2"), "m0"); assert.equal(out.spoken, 2);
  assert.equal(run([{ speaker: "Doris" }, { speaker: "Dan" }]).sieved.size, 0, "two speakers are two");
});

test("with none declared the pass joins nobody, and the weigher says none were", () => {
  const out = run([{}, {}]); assert.equal(out.sieved.size, 0); assert.equal(out.spoken, 0);
});

test("the document's source is who told it: it is never taken for a speaker", () => {
  const out = run([{ source: "tape" }, { source: "tape" }]); assert.equal(out.sieved.size, 0); assert.equal(out.spoken, 0);
});

test("a layer without the reader's labels, or with nothing said of what is offered, is refused", () => {
  const L = layerOf([{}]); assert.throws(() => W.weigh(L, []), /not given/); // regex-ok: a message
  assert.throws(() => W.weigh({ ...L, sentences: L.sentences.map(({ labelled, ...s }) => s) }, [], { offered: NONE }), /label/); // regex-ok: a message
});

test("speakersOf: a speaker is a non-empty string; anything else is none, and the addressee only when it is one too", () => {
  const m = speakersOf({ sentences: [{ order: 0, speaker: "" }, { order: 1, speaker: 7 }, { order: 2, speaker: "A", addressee: "" }, { order: 3, speaker: "B", addressee: 5 }, { order: 4, speaker: "C", addressee: "D" }, { order: 5 }] });
  assert.deepEqual([...m], [[2, { speaker: "A" }], [3, { speaker: "B" }], [4, { speaker: "C", addressee: "D" }]]);
  assert.equal(speakersOf(null).size, 0); assert.equal(speakersOf({}).size, 0);
});

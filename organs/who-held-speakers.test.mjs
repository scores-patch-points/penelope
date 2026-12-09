// who-held-speakers.test.mjs — the weigher hands the sieves the speakers a CALLER declared on the layer's sentences, and nothing else.
// A fake Panini home stands in for the real one: its `sieves` records what it is given, so what is tested is the hand-off, not Panini's pass.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { weigherFor, speakersOf } from "./who-held.mjs";

const gz = (dir, name, v) => { const bytes = zlib.gzipSync(JSON.stringify(v)); fs.writeFileSync(path.join(dir, name), bytes); return createHash("sha256").update(bytes).digest("hex"); };
function habits() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "wh-habits-")), dir = path.join(root, "X"); fs.mkdirSync(dir);
  const E = [["admission", { weights: [] }], ["ranker-khora", { reach: 1, K: {}, models: { third: {}, speech: {}, noun: {} } }], ["reporting", { verbs: ["say"] }], ["kinds", { types: [], genders: [] }]];
  fs.writeFileSync(path.join(dir, "MANIFEST.json"), JSON.stringify(E.map(([habit, v]) => ({ habit, code: "eng", file: `${habit}.json.gz`, treebank: "X", sha256: gz(dir, `${habit}.json.gz`, v) }))));
  return root;
}
function fakePanini() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "wh-panini-")); for (const d of ["scripts", "tables"]) fs.mkdirSync(path.join(home, d));
  const put = (f, src) => fs.writeFileSync(path.join(home, "scripts", f), src);
  put("coref-habit.mjs", "export function habit() { return { describe: () => [], load: () => Object.assign(() => 0, {}) }; }");
  put("sieves.mjs", "export const seen = []; export function sieves(a) { seen.push(a); return { mentions: [], root: new Map() }; }");
  put("reports.mjs", "export function reports() { return { floorsFor: () => null, quoteSpeakers: () => new Map() }; }");
  put("lists.mjs", "export function quotations() { return new Map(); }");
  fs.writeFileSync(path.join(home, "tables", "who-passes.json"), JSON.stringify({ passes: [1] }));
  return home;
}
const layerOf = (sentences) => ({ sentences: sentences.map((s, i) => ({ order: i, id: `s${i}`, rows: [], ...s })), mentions: [] });
async function run(sentences) {
  const home = fakePanini(), W = await weigherFor("eng", { habitsDir: habits(), paniniHome: home, karakaRows: () => [], offersOf: () => [] });
  const out = W.weigh(layerOf(sentences), []), { seen } = await import(pathToFileURL(path.join(home, "scripts", "sieves.mjs")).href);
  return { out, seen };
}

test("the sieves are given the speakers declared on the sentences, by sentence order, and the weigher says how many", async () => {
  const { out, seen } = await run([{ speaker: "Doris", addressee: "Dan" }, {}, { speaker: "Dan" }]);
  assert.equal(seen.length, 1); assert.deepEqual(seen[0].passes, [1]);
  assert.deepEqual([...seen[0].knowledge.speakers], [[0, { speaker: "Doris", addressee: "Dan" }], [2, { speaker: "Dan" }]]);
  assert.equal(out.spoken, 2);
});

test("with none declared the sieves get an empty map, exactly as before, and the weigher says none were", async () => {
  const { out, seen } = await run([{}, {}]);
  assert.equal(seen[0].knowledge.speakers.size, 0); assert.equal(out.spoken, 0);
});

test("the document's source is who told it: it is never taken for a speaker", async () => {
  const { out, seen } = await run([{ source: "tape" }, { source: "tape" }]);
  assert.equal(seen[0].knowledge.speakers.size, 0); assert.equal(out.spoken, 0);
});

test("speakersOf: a speaker is a non-empty string; anything else is none, and the addressee only when it is one too", () => {
  const m = speakersOf({ sentences: [{ order: 0, speaker: "" }, { order: 1, speaker: 7 }, { order: 2, speaker: "A", addressee: "" }, { order: 3, speaker: "B", addressee: 5 }, { order: 4, speaker: "C", addressee: "D" }, { order: 5 }] });
  assert.deepEqual([...m], [[2, { speaker: "A" }], [3, { speaker: "B" }], [4, { speaker: "C", addressee: "D" }]]);
  assert.equal(speakersOf(null).size, 0); assert.equal(speakersOf({}).size, 0);
});

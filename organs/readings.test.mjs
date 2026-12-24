// readings.test.mjs — tries to BREAK the collapse of rival readings, on a real log through the real writer. Needs PHAROS_LIB and PENELOPE_KIT (undecided).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";

const skip = !(process.env.PHAROS_LIB && process.env.PENELOPE_KIT) && "PHAROS_LIB and PENELOPE_KIT were not given";
const R = skip ? null : await import("./readings.mjs"), W = skip ? null : await import("./weave-mark.mjs");

const reading = (of, codec, guess, ownWords, role) => ({ cell: "INS·Figure", kind: "reading", addr: `reading:${of}:${codec}`, body: { of, codec, guess, own: ownWords.length, ownWords, weight: 0.5, text: of, arcs: [{ form: "she", head: 2, karaka: role }, { form: "read", head: 0, karaka: null }] } });
const pair = (of, eng, fra, roles = ["kartṛ", "karman"]) => [reading(of, "eng", true, eng, roles[0]), reading(of, "fra", false, fra, roles[1])];
async function fresh(rows) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "readings-")), lib = fileURLToPath(process.env.PHAROS_LIB), ptr = path.join(dir, "pharos.json");
  fs.writeFileSync(ptr, JSON.stringify({ lib, sha256: crypto.createHash("sha256").update(fs.readFileSync(lib)).digest("hex") }));
  await W.openLoom({ pointer: ptr, dir });
  for (const r of rows) assert.equal(W.weaveMark({ by: "reader", log: "t", ...r, witness: { how: "test" }, declare: { why: "test" } }).ok, true);
  return () => W.entriesOf({ log: "t" });
}
const ROWS = [
  { cell: "INS·Figure", kind: "being", addr: "anna", body: { surface: "Anna Pávlovna", surfaces: [] } },
  ...pair("d:0", ["she"], []), ...pair("d:1", [], ["Pávlovna"]), ...pair("d:2", ["said"], []),
  ...pair("d:3", [], ["bien", "mon"]), ...pair("d:4", ["a"], ["b"]), ...pair("d:5", ["yes"], []), ...pair("d:6", [], [], ["kartṛ", "kartṛ"]),
];
const verdicts = (j) => Object.fromEntries(j.map((x) => [x.of, [x.verdict, x.codec, x.by]]));

test("a name is evidence for no language: the surroundings decide", { skip }, async () => {
  const e = await fresh(ROWS);
  assert.deepEqual(verdicts(R.judge(e()))["d:1"], ["chosen", "eng", "surroundings"]);
  assert.deepEqual(verdicts(R.judge(e(), { use: { names: false } }))["d:1"], ["chosen", "fra", "own-words"], "with names counted it goes wrong");
});

test("a sentence's own words override the surroundings; a tie between disagreeing neighbours stays open", { skip }, async () => {
  const v = verdicts(R.judge((await fresh(ROWS))()));
  assert.deepEqual(v["d:3"], ["chosen", "fra", "own-words"]);
  assert.deepEqual(v["d:4"], ["contested", null, "open"]);
});

test("she asserts each of her cells only when there is something to say, and nothing is removed", { skip }, async () => {
  const e = await fresh(ROWS), first = R.assertReadings({ log: "t", entries: e() });
  assert.deepEqual(first.refused, []);
  assert.deepEqual(Object.keys(first.written).sort(), ["reading-claims", "reading-collapse", "reading-evidence", "reading-expect", "reading-habit", "reading-standing", "reading-surround"]);
  assert.equal(first.written["reading-collapse"], 6, "the sentence whose rivals claim the same is not collapsed");
  assert.equal(e().filter((x) => x.kind === "reading").length, 14);
  assert.equal(R.assertReadings({ log: "t", entries: e() }).written["reading-collapse"], undefined, "running again decides nothing again");
});

test("reopened when the evidence changes; learned only when a person has said", { skip }, async () => {
  const e = await fresh(ROWS); R.assertReadings({ log: "t", entries: e() });
  assert.equal(R.askerSays({ log: "t", entries: e(), of: "d:1", codec: "eng", giver: "ana" }).ok, true);
  assert.equal(R.askerSays({ log: "t", entries: e(), of: "d:1", codec: "rus", giver: "ana" }).ok, false);
  const out = R.assertReadings({ log: "t", entries: e(), use: { names: false } });
  assert.equal(out.written["reading-reopen"], 1); assert.equal(out.written["reading-learned"], 1);
});

test("every exported function stands at a cell, and each assertion at its own", { skip }, () => {
  assert.deepEqual(Object.keys(R.CELLS).sort(), Object.keys(R).filter((k) => typeof R[k] === "function").sort());
  assert.deepEqual(Object.values(R.ASSERTS).sort(), ["DEF", "EVA", "REC"].flatMap((o) => ["Figure", "Ground", "Pattern"].map((g) => `${o}·${g}`)).sort());
});

// (ported from the terrain-induction worktree, 20ab667: the judgement and its dealt control. Needs PENELOPE_KIT; skipped with the need named without it.)
import { test } from "./given.mjs";
import assert from "node:assert/strict";
import { judgeTerrain, writeJudgement, KINDS } from "./judge.mjs";

const rows = []; let at = 0;
const SORTS = { finish: { stored: "1", window: "gone" }, dismiss: { stored: "0", window: "gone" }, open: { stored: "0", window: "open" } };
for (const [sort, f] of Object.entries(SORTS)) for (let i = 0; i < 30; i++) { at++; rows.push({ entity: `${sort}#${at}`, at: (at * 37) % 91 + 1, witness: `p:${(at * 7) % 5}`, features: { ...f } }); }
const A = { who: "someone with the form filled in", errand: "get this event saved", relevant: ["stored", "window"] };
const base = { forWhom: A, rows, split: "EXPLORATORY", stamp: "sha-of-prereg", controls: 3, seed: 5 };

test("a judgement refuses what it is not given: split, stamp, control count, seed, for-whom", () => {
  assert.throws(() => judgeTerrain({ ...base, split: "good" }), /split/);
  assert.throws(() => judgeTerrain({ ...base, stamp: null }), /stamp/);
  assert.throws(() => judgeTerrain({ ...base, controls: undefined }), /controls/);
  assert.throws(() => judgeTerrain({ ...base, seed: undefined }), /seed/);
  assert.throws(() => judgeTerrain({ ...base, forWhom: null }), /for someone/);
});

test("the judgement says kinds, for whom, on what evidence, and what the dealt control formed", () => {
  const { judgement, nullEntry } = judgeTerrain(base);
  assert.equal(judgement.forWhom.errand, A.errand);
  assert.equal(judgement.evidence.split, "EXPLORATORY"); assert.equal(judgement.evidence.units, 90);
  assert.ok(judgement.kinds.length >= 2); assert.ok(judgement.kinds.every((k) => k.admissible === false && k.control.of === 3));
  assert.equal(nullEntry.runs.length, 3); assert.equal(nullEntry.evidence.sha256, judgement.evidence.sha256);
  assert.deepEqual(judgeTerrain(base).judgement, judgement, "same evidence, same seed, same judgement");
});

test("it is written as DEF·Pattern with the null an EVA·Pattern of it, the for-whom in both, kinds declared once", () => {
  const woven = [], kinds = new Set(), P = { open: () => ({}), hasKind: (_h, k) => kinds.has(k), weave: (_h, e) => { if (e.kind === "kind") kinds.add(e.body.name); woven.push(e); return { id: `id${woven.length}`, ...e }; } };
  const r = writeJudgement({ ...base, witness: "probe consequences observed" }, { P });
  const j = woven.find((e) => e.kind === "terrain-judgement"), n = woven.find((e) => e.kind === "terrain-null");
  assert.equal(j.cell, "DEF·Pattern"); assert.equal(n.cell, "EVA·Pattern"); assert.deepEqual(n.of, [r.ids.judgement]);
  for (const e of [j, n]) { assert.equal(e.body.forWhom.errand, A.errand); assert.equal(e.basis.forWhom.who, A.who); assert.equal(e.basis.stamp, "sha-of-prereg"); }
  assert.deepEqual(woven.filter((e) => e.kind === "kind").map((e) => e.body.name).sort(), Object.keys(KINDS).sort());
  assert.throws(() => writeJudgement({ ...base }, { P }), /witness/);
});

test("without a handed log library she refuses and names it", () => {
  if (process.env.PHAROS_LIB) return;
  assert.throws(() => writeJudgement({ ...base, witness: "w" }), /PHAROS_LIB/);
});

// penelope/organs/judge-log.test.mjs — the whole work product on a real log: kinds, judgement, dealt null, each citing the one before, the for-whom in every entry.
// Needs PHAROS_LIB and PENELOPE_KIT (organs/outside.mjs); skipped with the need named without them.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { recordEvidence, candidatesIn } from "./terrain-work.mjs";
import { judgeInLog } from "./judge.mjs";
import { planted, A } from "./terrain-planted.mjs";

const P = await handed("PHAROS_LIB");
await handed("PENELOPE_KIT");

function world() {
  const h = P.open("penelope", { dir: fs.mkdtempSync(path.join(os.tmpdir(), "judge-log-")), writer: "penelope.test" });
  recordEvidence(h, planted().rows.flatMap((r) => Object.entries(r.features).map(([featureKey, featureValue]) => ({ entityRef: r.entity, featureKey, featureValue, sequencePosition: r.at, witness: r.witness }))));
  return h;
}
const args = { forWhom: A, split: "EXPLORATORY", stamp: "sha-of-prereg", controls: 3, seed: 5, witness: "planted: what pressing does, as designed" };

test("kinds, then the judgement citing them, then the dealt null citing the judgement, all on the instance's own log", () => {
  const h = world(), out = judgeInLog(h, args), byId = new Map(P.entries(h).map((e) => [e.id, e]));
  const j = byId.get(out.ids.judgement), n = byId.get(out.ids.null);
  assert.equal(j.kind, "terrain-judgement"); assert.equal(j.cell, "DEF·Pattern");
  assert.equal(n.kind, "terrain-null"); assert.equal(n.cell, "EVA·Pattern");
  assert.deepEqual([...j.of].sort(), candidatesIn(h).map((c) => c.id).sort());
  assert.deepEqual(n.of, [j.id]);
  for (const e of [j, n, ...candidatesIn(h)]) { assert.equal(e.basis.forWhom.errand, A.errand); assert.equal(e.body.forWhom.errand, A.errand); }
  assert.equal(n.body.runs.length, 3);
});

test("a kind's real unit count is beside what the dealt columns give: the finisher and the opener beat it, the dismisser does not", () => {
  const h = world(), out = judgeInLog(h, args), by = (sig) => out.judgement.kinds.find((k) => k.signatures.includes(sig));
  const fin = by('stored="1"'), open = by('window="open"'), dis = by('stored="0"') && out.judgement.kinds.find((k) => k.signatures.includes('stored="0"') && k.signatures.includes('window="gone"'));
  assert.ok(fin && open && dis, "the real run forms all three planted kinds");
  for (const k of [fin, open]) assert.ok(k.controlColumns.matchingThere.every((n) => n < k.matching), `${k.signatures.join("&")}: real ${k.matching} against dealt ${k.controlColumns.matchingThere}`);
  // FOUND BY RUNNING IT (exploratory, planted data): the dismisser's signature is a conjunction of two common features, and chance supplies more units with it (about 35 to 39) than the
  // thirty planted dismissers carry (27 once the noise is out). The module forms the kind and the control shows it is not beyond chance by count. Recorded, not decided: no line is typed.
  assert.ok(dis.controlColumns.matchingThere.every((n) => n > dis.matching), `dismisser: real ${dis.matching} against dealt ${dis.controlColumns.matchingThere}`);
  // and the control re-forms every one of these kinds from the features' spread alone, at the module's own cohesion: formed-or-not is not the comparison
  for (const k of [fin, open, dis]) assert.equal(k.controlColumns.runsWithSameSignature, k.controlColumns.of);
  assert.equal(fin.control.runsWithSameSignature, fin.control.of, "whole vectors dealt keep the signature by construction (what that control tests is position and witness)");
});

test("it refuses what it is not given: split, stamp, control count, seed, witness", () => {
  const h = world();
  for (const [k, re] of [["split", /split/], ["stamp", /stamp/], ["controls", /controls/], ["seed", /seed/], ["witness", /witness/]]) assert.throws(() => judgeInLog(h, { ...args, [k]: k === "split" ? "good" : undefined }), re, k);
});

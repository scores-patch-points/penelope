// The cube's domain rule (the owner, 2026-11-29): penelope WRITES Interpretation cells only (DEF, EVA, REC). It may READ every cell. The check is pharos's one implementation
// (pharos tools/domain-ledger.mjs, with the ledger in pharos docs/CUBE-LEDGER.md); penelope carries NO out-of-domain write (its two,
// conv-say and probe-answer, were fixed 2026-11-29), so no baseline exists. A NEW one fails here. Skips with a typed reason when pharos is not beside penelope (kernel-reach: a missing sibling is typed).
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TOOL = [process.env.PHAROS_HOME, path.join(ROOT, "..", "pharos")].filter(Boolean).map((d) => path.join(d, "tools", "domain-ledger.mjs")).find((f) => fs.existsSync(f));
const T = { skip: TOOL ? false : "pharos-absent: clone scores-patch-points/pharos beside penelope, or set PHAROS_HOME (tools/domain-ledger.mjs is the check)" };
const run = (...extra) => spawnSync(process.execPath, [TOOL, "--repo", ROOT, "--domain", "Interpretation", ...extra], { encoding: "utf8" });

test("penelope writes only Interpretation cells: no write outside DEF, EVA and REC, and none carried", T, () => {
  const r = run("--baseline", "domain-baseline.jsonl"); assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).outOfDomain, 0, "nothing is carried: penelope has no baseline of out-of-domain writes");
});
test("control built to fail: the same scan, told penelope owns Existence, finds her Interpretation writes, so the check sees what she writes", T, () => {
  const r = spawnSync(process.execPath, [TOOL, "--repo", ROOT, "--domain", "Existence", "--baseline", "/dev/null"], { encoding: "utf8" }); assert.equal(r.status, 1); assert.match(r.stderr, /NEW write\(s\) outside Existence/);
});

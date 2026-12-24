// collapse.test.mjs — the command, run as its own process on a log another writer wrote.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url"; import { spawnSync } from "node:child_process";

const skip = !(process.env.PHAROS_LIB && process.env.PENELOPE_KIT) && "PHAROS_LIB and PENELOPE_KIT were not given";
const CMD = fileURLToPath(new URL("./collapse.mjs", import.meta.url));

test("it reads a reader's rivals from the log, asserts over them, and a second run collapses nothing again", { skip }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "collapse-")), lib = fileURLToPath(process.env.PHAROS_LIB), ptr = path.join(dir, "pointer.json");
  fs.writeFileSync(ptr, JSON.stringify({ lib, sha256: crypto.createHash("sha256").update(fs.readFileSync(lib)).digest("hex") }));
  const P = await import(process.env.PHAROS_LIB), logs = path.join(dir, "log"), h = P.open("khora", { dir: logs, writer: "khora" });
  P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:reading", body: { name: "reading", cell: "INS·Figure" } });
  for (const [codec, guess, ownWords, karaka] of [["eng", true, ["she"], "kartṛ"], ["fra", false, [], "karman"]])
    P.weave(h, { cell: "INS·Figure", kind: "reading", addr: `reading:d:0:${codec}`, body: { of: "d:0", codec, guess, own: ownWords.length, ownWords, weight: 0.5, text: "she read", arcs: [{ form: "she", head: 2, karaka }, { form: "read", head: 0, karaka: null }] } });
  const run = () => spawnSync(process.execPath, [CMD], { encoding: "utf8", env: { ...process.env, PHAROS: logs, PENELOPE_PHAROS_JSON: ptr } });
  const first = run(); assert.equal(first.status, 0, first.stderr);
  const out = JSON.parse(first.stdout.trim().split("\n").at(-1));
  assert.deepEqual([out.asserted["reading-collapse"], out.refused, out.stands], [1, 0, { chosen: 1 }]);
  const again = run(); assert.equal(again.status, 0, again.stderr);
  assert.equal(JSON.parse(again.stdout.trim().split("\n").at(-1)).asserted["reading-collapse"], undefined);
  const all = P.entries(P.open("khora", { dir: logs, writer: "check" }));
  assert.equal(all.filter((e) => e.kind === "reading").length, 2); assert.equal(all.filter((e) => e.kind === "reading-collapse").length, 1);
});

test("with no log folder handed in it refuses", { skip }, () => {
  const r = spawnSync(process.execPath, [CMD], { encoding: "utf8", env: { ...process.env, PHAROS: "" } });
  assert.equal(r.status, 2); assert.match(r.stderr, /set PHAROS/);
});

// Penelope takes whatever pharos she is pointed at: the version is not a condition
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openLoom } from "./weave-mark.mjs";

const pointer = (over, src = "export const open = () => ({});") => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "penelope-loom-"));
  fs.writeFileSync(path.join(dir, "lib.mjs"), src);
  fs.writeFileSync(path.join(dir, "pharos.json"), JSON.stringify({ lib: "lib.mjs", ...over }));
  return path.join(dir, "pharos.json");
};

test("a pharos that is not the one the pointer was written for is accepted", async () => {
  const s = await openLoom({ pointer: pointer({ sha256: "0".repeat(64) }) });
  assert.equal(s.on, true, s.why);
});
test("a pointer with no hash at all is accepted", async () => {
  assert.equal((await openLoom({ pointer: pointer({}) })).on, true);
});
test("a lib that will not load still leaves the loom off, with the reason", async () => {
  const s = await openLoom({ pointer: pointer({}, "this is not javascript (") });
  assert.equal(s.on, false);
  assert.ok(s.why.startsWith("could not open pharos"), s.why);
});

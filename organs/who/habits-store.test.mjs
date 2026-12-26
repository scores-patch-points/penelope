// what is learned is kept and taken back unchanged, and a changed file is refused
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { store } from "./habits-store.mjs";

test("a kept habit names its licence and is refused when its bytes change", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "habits-")), corpus = path.join(root, "CorpusX"); fs.mkdirSync(corpus); fs.writeFileSync(path.join(corpus, "README.md"), "License: CC BY-NC-SA 4.0\n");
  const S = store(path.join(root, "kept"), corpus), e = S.save("verbs", { verbs: ["say"] }, { train: "t", heldOut: [4], from: "x" });
  assert.equal(e.status, "withheld"); assert.deepEqual(S.load("verbs").value, { verbs: ["say"] });
  fs.appendFileSync(path.join(S.dir, e.file), "x"); assert.throws(() => S.load("verbs"), /sha256/);
  fs.rmSync(root, { recursive: true });
});

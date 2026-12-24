// she asks for the linking habit, says when she has none, refuses one learned over another admission, and what she holds is read back from the log
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import zlib from "node:zlib"; import { createHash } from "node:crypto"; import { pathToFileURL } from "node:url";
import { weigherFor, depositHeld, heldOf } from "./who-held.mjs";
const panini = process.env.PANINI_HOME, pharos = process.env.PHAROS_REPO;
function kept() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "habits-")), dir = path.join(root, "X"); fs.mkdirSync(dir);
  const manifest = [["admission", { weights: [] }], ["ranker-learned", { admission: "abc", reach: 1, K: {}, models: {} }]].map(([habit, v]) => {
    const bytes = zlib.gzipSync(JSON.stringify(v)); fs.writeFileSync(path.join(dir, `${habit}.json.gz`), bytes);
    return { habit, code: "eng", file: `${habit}.json.gz`, treebank: "X", sha256: createHash("sha256").update(bytes).digest("hex") };
  });
  fs.writeFileSync(path.join(dir, "MANIFEST.json"), JSON.stringify(manifest));
  return root;
}

test("with no habits she weighs nothing and the gap is named", async () => {
  const W = await weigherFor("eng", { habitsDir: "" });
  assert.equal(W.weigh, null); assert.equal(W.gap.gap, "no_linking_habit");
});

test("a habit learned over another admission is refused", async () => {
  const root = kept();
  await assert.rejects(() => weigherFor("eng", { habitsDir: root, paniniHome: panini, admission: "zzz" }), /learn again/);
  assert.equal((await weigherFor("grc", { habitsDir: root })).habit, null);
  fs.rmSync(root, { recursive: true });
});

test("what she holds is read back; a rerun adds nothing; a change supersedes", { skip: !pharos && "PHAROS_REPO not set" }, async () => {
  const P = await import(pathToFileURL(path.join(pharos, "lib", "pharos.mjs")).href), dir = fs.mkdtempSync(path.join(os.tmpdir(), "log-"));
  const w = P.open("reading", { dir, writer: "khora" }), ids = ["a", "b"].map((n) => P.weave(w, { cell: "DEF·Figure", kind: "kind", addr: `kind:${n}`, body: { name: n, cell: "INS·Figure" } }).id);
  const at = { P, dir, doc: "d" }, habit = { sha256: "s" }, offers = [{ from: ids[1], candidates: [{ to: ids[0] }] }];
  const say = (to) => depositHeld(at, { offers, given: new Map(), revised: { pointer: new Map(to ? [[ids[1], to]] : []) } }, { habit });
  assert.deepEqual(say(ids[0]), { added: 1, withdrawn: 0, unchanged: 0 });
  assert.deepEqual(say(ids[0]), { added: 0, withdrawn: 0, unchanged: 1 });
  assert.deepEqual([...heldOf(P, P.open("reading", { dir, writer: "penelope" }), "d")], [[ids[1], ids[0]]]);
  assert.deepEqual(say(null), { added: 1, withdrawn: 0, unchanged: 0 });
  assert.equal(heldOf(P, P.open("reading", { dir, writer: "penelope" }), "d").size, 0);
  fs.rmSync(dir, { recursive: true });
});

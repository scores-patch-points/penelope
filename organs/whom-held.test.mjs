// whom a pronoun is on is held with its rivals, told otherwise by a named source, and nothing before it is erased
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process"; import { createHash } from "node:crypto"; import { fileURLToPath } from "node:url";
import { holdWhom, holdFromLog, tellWhom, whomHeld, KIND, READ } from "./whom-held.mjs";
const pharos = process.env.PHAROS_REPO, opts = { skip: !pharos && "PHAROS_REPO not set" }, W = (belief, say) => [{ word: "She", at: [40, 43], kind: "Fem", possible: [{ id: "at:0", word: "Emma", belief }, { id: "at:10", word: "Harriet", belief: 1 - belief }], say }];
const log = async (f) => { const P = await import(pathToFileURL(path.join(pharos, "lib", "pharos.mjs")).href), dir = fs.mkdtempSync(path.join(os.tmpdir(), "whom-")); try { f({ P, dir, doc: "d" }); } finally { fs.rmSync(dir, { recursive: true }); } };
test("below the line nobody is named and every rival is kept; a rerun adds nothing", opts, () => log((at) => {
  assert.deepEqual(holdWhom(at, W(0.6, null)), { added: 1, unchanged: 0, told: 0 }); assert.deepEqual(holdWhom(at, W(0.6, null)), { added: 0, unchanged: 1, told: 0 });
  const x = whomHeld(at).get(40); assert.deepEqual([x.standing, x.to, x.possible.length, x.before], ["open", null, 2, 0]);
}));
test("a later read moves the call and the earlier one stays on the log", opts, () => log((at) => { holdWhom(at, W(0.6, null)); holdWhom(at, W(0.95, "at:0")); const x = whomHeld(at).get(40); assert.deepEqual([x.standing, x.to, x.before], ["held", "at:0", 1]); }));
test("a telling names who told it, stands against a new read, gives way to a later telling, and erases nothing", opts, () => log((at) => {
  holdWhom(at, W(0.95, "at:0")); assert.throws(() => tellWhom(at, { at: [40, 43], to: "at:10" }), /who told/); tellWhom(at, { at: [40, 43], to: "at:10", by: "a reader" }); assert.equal(holdWhom(at, W(0.99, "at:0")).told, 1);
  let x = whomHeld(at).get(40); assert.deepEqual([x.standing, x.to, x.by, x.possible.length], ["told", "at:10", "a reader", 2]); tellWhom(at, { at: [40, 43], to: null, by: "another" }); x = whomHeld(at).get(40); assert.deepEqual([x.to, x.by, x.before], [null, "another", 2]);
  const h = at.P.open("reading", { dir: at.dir, writer: "penelope" }); assert.equal(at.P.entries(h).filter((e) => e.kind === KIND).length, 3);
}));
test("a word she holds nothing on cannot be corrected", opts, () => log((at) => assert.throws(() => tellWhom(at, { at: [1, 2], to: null, by: "x" }), /hold the reading first/)));
test("the reader's words are taken off the log: the call rests on the reader's entry, and with none, or one that could not read, she refuses", opts, () => log(({ P, dir }) => {
  const text = "Emma saw Harriet at the old mill today. She smiled.", file = path.join(dir, "..", `${path.basename(dir)}.txt`), doc = createHash("sha256").update(text).digest("hex"), at = { P, dir, doc }; fs.writeFileSync(file, text);
  const cmd = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL("whom-held.mjs", import.meta.url)), dir, ...a], { encoding: "utf8", env: { ...process.env, PHAROS_LIB: pathToFileURL(path.join(pharos, "lib", "pharos.mjs")).href } });
  try {
    assert.throws(() => holdFromLog(at), /has written no/); assert.equal(cmd("hold", file).status, 2);
    const h = P.open("reading", { dir, writer: "panini" }); P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${READ}`, body: { name: READ, cell: "SIG·Ground" } });
    const put = (body) => P.weave(h, { cell: "SIG·Ground", kind: READ, addr: `text_whom:${doc}`, body: { doc, ...body } }); put({ words: null, gaps: ["hyperlexicon_unanswered"] }); assert.throws(() => holdFromLog(at), /hyperlexicon_unanswered/);
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5); const read = put({ words: W(0.6, null) });
    const r = cmd("hold", file); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /"added":1/); assert.match(r.stdout, /\[She\] -> they, open/);
    assert.deepEqual(P.entries(P.open("reading", { dir, writer: "penelope" })).find((e) => e.kind === KIND).of, [read.id]);
    assert.match(cmd("tell", file, "1", "at:10", "a", "reader").stdout, /-> .* \(at:10\), told by a reader, 1 earlier kept/);
  } finally { fs.rmSync(file, { force: true }); }
}));

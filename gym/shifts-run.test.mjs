// shifts-run.test.mjs — the three shifts as a separate process over a log, through a stub pharos with the contract her door uses.
// Pins: the door off exits non-zero; candidates are read BY KIND from another writer; one pass judges (EVA), defines (DEF) and, on a changed candidate, rejudges and unweaves (REC);
// a second pass adds nothing; no candidate is a typed gap.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RUNNER = path.join(HERE, "shifts-run.mjs");
const STUB = `
import fs from "node:fs"; import path from "node:path";
class E extends Error { constructor(code, m) { super(m); this.code = code; } }
export function open(name, { writer, dir }) { dir = dir || process.env.PHAROS; fs.mkdirSync(dir, { recursive: true }); return { name, dir, writer, file: path.join(dir, writer + ".jsonl") }; }
const all = (h) => fs.readdirSync(h.dir).filter((f) => f.endsWith(".jsonl")).sort().flatMap((f) => fs.readFileSync(path.join(h.dir, f), "utf8").split("\\n").filter(Boolean).map((l) => JSON.parse(l))).sort((a, b) => a.n - b.n);
const BOOT = new Set(["kind", "retract"]);
export function ground(h) { return { kinds: all(h).filter((e) => e.kind === "kind").map((e) => e.body) }; }
export function weave(h, input) {
  const es = all(h);
  if (!BOOT.has(input.kind) && !es.some((e) => e.kind === "kind" && e.body.name === input.kind)) throw new E("UNDECLARED_KIND", "undeclared " + input.kind);
  for (const id of input.of || []) if (!es.some((e) => e.id === id)) throw new E("UNKNOWN_OF", "of references unknown entry " + id);
  const e = { id: h.writer + es.length, n: es.length, by: h.writer, ...input, of: [...(input.of || [])].sort() }; fs.appendFileSync(h.file, JSON.stringify(e) + "\\n"); return e;
}
export function fold(h, { kind } = {}) { const es = all(h), gone = new Set(es.filter((e) => e.kind === "retract").flatMap((e) => e.of)); return { entries: es.filter((e) => e.kind !== "retract" && !gone.has(e.id) && (!kind || e.kind === kind)) }; }
`;
function world() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "shifts-run-")), lib = path.join(d, "stub-pharos.mjs"); fs.writeFileSync(lib, STUB);
  const ptr = path.join(d, "pharos.json"); fs.writeFileSync(ptr, JSON.stringify({ lib: "./stub-pharos.mjs", sha256: crypto.createHash("sha256").update(fs.readFileSync(lib)).digest("hex") }));
  const logDir = path.join(d, "log"); fs.mkdirSync(logDir);
  const env = { ...process.env, PENELOPE_PHAROS_JSON: ptr, PHAROS: logDir, PHAROS_LOG: "shiftstest" };
  const run = (...args) => { const r = spawnSync(process.execPath, [RUNNER, ...args, "--json"], { env, encoding: "utf8" }); return { code: r.status, err: r.stderr, json: (() => { try { return JSON.parse(r.stdout); } catch { return null; } })() }; };
  let n = 1000; const put = (writer, e) => { const x = { id: `${writer}-${n}`, n: n++, by: writer, of: [], ...e }; fs.appendFileSync(path.join(logDir, writer + ".jsonl"), JSON.stringify(x) + "\n"); return x; };
  const read = () => fs.readdirSync(logDir).filter((f) => f.endsWith(".jsonl")).flatMap((f) => fs.readFileSync(path.join(logDir, f), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l))).sort((a, b) => a.n - b.n);
  return { run, put, read, env, d };
}
const is = { verdict4: { value: "is" } }, isNot = { verdict4: { value: "is-not" } }, unsaid = { verdict4: { unsaid: true } };
const seed = (w) => w.put("janus", { kind: "kind", cell: "DEF·Figure", addr: "kind:sameness-candidate", body: { name: "sameness-candidate", cell: "CON·Figure", why: "t" } });
const ratify = (w) => { w.put("owner", { kind: "kind", cell: "DEF·Figure", addr: "kind:equivalence-ladder", body: { name: "equivalence-ladder", cell: "DEF·Ground", why: "t" } }); return w.put("owner", { kind: "equivalence-ladder", cell: "DEF·Ground", addr: "ladder:key>agreement>token", body: { rungs: ["key", "agreement", "token"], declared_by: "penelope.shifts", why: "t", ratified: true } }); };
const cand = (w, pid, stops) => w.put("janus", { kind: "sameness-candidate", cell: "CON·Figure", addr: `candidate:${pid}`, body: { pid, key: "ref:name:aa", stops } });

test("the door off: no pointer, nothing written, exit non-zero", () => { const w = world(); const r = spawnSync(process.execPath, [RUNNER], { env: { ...w.env, PENELOPE_PHAROS_JSON: path.join(w.d, "absent.json") }, encoding: "utf8" }); assert.notEqual(r.status, 0); assert.equal(w.read().length, 0); });
test("no candidate is the typed gap no_candidates", () => { const w = world(); const r = w.run(); assert.equal(r.code, 0); assert.equal(r.json.gaps[0].why, "no_candidates"); assert.equal(w.read().filter((e) => e.by === "penelope").length, 0); });
test("one pass: every candidate judged (EVA) and defined (DEF), of what it rests on; a second pass adds nothing", () => {
  const w = world(); seed(w); ratify(w); const c1 = cand(w, "p1", { key: is, agreement: is, token: is }); cand(w, "p2", { key: is, agreement: unsaid, token: unsaid }); cand(w, "p3", { key: is, agreement: isNot, token: unsaid });
  const r = w.run(); assert.equal(r.code, 0, r.err); assert.equal(r.json.audience.judged, 3); assert.deepEqual(r.json.weaving.byVerdict, { committed: 1, held: 1, refused: 1 });
  const es = w.read(), j1 = es.find((e) => e.kind === "equivalence-judgement" && e.addr === "pair:p1"), d1 = es.find((e) => e.kind === "referent-sameness" && e.addr === "same:p1"), d2 = es.find((e) => e.addr === "same:p2");
  assert.equal(j1.cell, "EVA·Figure"); assert.deepEqual(j1.of, [c1.id]); assert.equal(d1.cell, "DEF·Figure"); assert.deepEqual(d1.of, [j1.id]); assert.equal(d1.body.verdict, "committed"); assert.deepEqual(d2.body.awaiting.map((a) => a.rung), ["agreement", "token"]);
  assert.equal(es.filter((e) => e.kind === "equivalence-ladder").length, 1, "the ratified ladder standing in the log is the one used; she writes no second one");
  const n = es.length, again = w.run(); assert.equal(again.json.audience.judged, 0); assert.equal(again.json.weaving.woven, 0); assert.equal(w.read().length, n);
});
test("the unweaving: a candidate whose evidence changed is rejudged (REC), the definition it no longer supports is retracted, and the new one is woven", () => {
  const w = world(); seed(w); ratify(w); cand(w, "p1", { key: is, agreement: is, token: is }); w.run();
  const before = w.read(), d1 = before.find((e) => e.addr === "same:p1");
  cand(w, "p1", { key: is, agreement: isNot, token: is }); const r = w.run(); assert.equal(r.code, 0, r.err);
  assert.equal(r.json.unweaving.rejudged, 1); assert.equal(r.json.unweaving.unwoven, 1);
  const es = w.read(), rec = es.find((e) => e.kind === "equivalence-rejudgement"), ret = es.find((e) => e.kind === "retract"), defs = es.filter((e) => e.addr === "same:p1");
  assert.equal(rec.cell, "REC·Figure"); assert.deepEqual(rec.body.changed, [{ rung: "agreement", was: "same", becomes: "different" }]); assert.deepEqual(ret.of, [d1.id]); assert.ok(ret.body.why.includes("committed"));
  assert.equal(defs.at(-1).body.verdict, "held", "same after different is not an order: held"); assert.equal(defs.length, 2, "the earlier definition is still in the log: retracted, not erased");
});
test("one shift at a time: the audience alone writes no definition", () => { const w = world(); seed(w); cand(w, "p1", { key: is, agreement: is, token: is }); const r = w.run("--shift", "audience"); assert.equal(r.json.audience.judged, 1); assert.equal(w.read().filter((e) => e.kind === "referent-sameness").length, 0); const r2 = w.run("--shift", "weaving"); assert.equal(r2.json.weaving.woven, 1); });
test("an unratified ladder never commits: the pair that passes is held and says so; she declares the ladder herself, unratified", () => {
  const w = world(); seed(w); cand(w, "p1", { key: is, agreement: is, token: is }); const r = w.run(); assert.equal(r.code, 0, r.err); assert.equal(r.json.ladder.ratified, false); assert.deepEqual(r.json.weaving.byVerdict, { held: 1 });
  const es = w.read(), d = es.find((e) => e.addr === "same:p1"), l = es.find((e) => e.kind === "equivalence-ladder"); assert.equal(d.body.passedUnratified, true); assert.equal(l.by, "penelope"); assert.equal(l.body.ratified, false);
});

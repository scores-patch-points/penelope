// role-decision-run.test.mjs — the runner as a separate process over a REAL pharos log. The text-roles entry is khora's frozen real body (organs/fixtures/khora-text-roles.fixture.json) woven as khora would (CON·Figure,
// roles:<sha16>); role-claims are written as a person's tool would (writer "asker-ui"). Nothing of khora or janus is imported. Skips with the typed `pharos-absent` reason when no pharos checkout is reachable.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import crypto from "node:crypto"; import { spawnSync } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url";
import { kernelFile, KernelAbsentError } from "../organs/kernel-reach.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url)), RUNNER = path.join(HERE, "role-decision-run.mjs"), FIX = JSON.parse(fs.readFileSync(path.join(HERE, "..", "organs", "fixtures", "khora-text-roles.fixture.json"), "utf8"));
let LIB = null, why = null; try { LIB = kernelFile("pharos", "lib/pharos.mjs"); } catch (e) { why = e instanceof KernelAbsentError ? e.code : String(e?.message ?? e); }
const skip = LIB ? false : `${why}: set PHAROS_HOME or place a pharos checkout beside penelope`, P = LIB ? await import(pathToFileURL(LIB).href) : null, SHA = FIX.sha;
function world() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "role-decision-run-")), logDir = path.join(d, "log"); fs.mkdirSync(logDir); const ptr = path.join(d, "pharos.json"); fs.writeFileSync(ptr, JSON.stringify({ lib: LIB, sha256: crypto.createHash("sha256").update(fs.readFileSync(LIB)).digest("hex") }));
  const env = { ...process.env, PENELOPE_PHAROS_JSON: ptr, PHAROS: logDir, PHAROS_LOG: "fold", PHAROS_HOME: path.dirname(path.dirname(LIB)) }, open = (writer) => P.open("fold", { dir: logDir, writer }), khora = open("khora"), ui = open("asker-ui");
  const decl = (h, name, cell) => P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell, why: "proposal kind, declared by its writer (test)" } }); decl(khora, "text-roles", "CON·Figure"); decl(ui, "role-claim", "INS·Figure");
  P.weave(khora, { cell: "CON·Figure", kind: "text-roles", addr: FIX.addr, body: FIX.body });
  const claim = (s, body) => P.weave(ui, { cell: "INS·Figure", kind: "role-claim", addr: `roleclaim:${SHA}#${s}`, body }), run = () => { const r = spawnSync(process.execPath, [RUNNER, "--json"], { env, encoding: "utf8" }); return { code: r.status, out: r.stdout ? JSON.parse(r.stdout) : null, err: r.stderr }; };
  const read = (kind) => P.fold(open("reader"), { kind }).entries ?? []; return { claim, run, read, env, ptr };
}
test("door off: with no pointer she reads and writes nothing and exits 1", { skip }, () => { const w = world(); const r = spawnSync(process.execPath, [RUNNER], { env: { ...w.env, PENELOPE_PHAROS_JSON: path.join(os.tmpdir(), "no-such-pointer.json") }, encoding: "utf8" }); assert.equal(r.status, 1); assert.equal(w.read("role-def").length, 0); });
test("FALSE IF frames are invented or merged: three sentences get three DEFs with no asker frame, no EVA and no REC; a second pass adds nothing", { skip }, () => {
  const w = world(), a = w.run(); assert.equal(a.code, 0, a.err); assert.equal(a.out.woven, 3); assert.equal(a.out.eva_abstained, 3); assert.equal(w.read("role-def").length, 3); assert.equal(w.read("role-eva").length, 0); assert.equal(w.read("role-rec").length, 0);
  assert.ok(w.read("role-def").every((e) => e.cell === "DEF·Figure" && e.body.frames.asker === null && e.body.frames.observer.independent === false)); const b = w.run(); assert.equal(b.out.woven, 0); assert.equal(b.out.unchanged, 3);
});
test("FALSE IF the asker is overridden: an agreeing claim orders `use` of the asker's frame; a differing claim orders `ask`; a claim naming a held candidate settles it; each entry is `of` the previous; a withdrawn-by-change claim REVISES and retracts", { skip }, () => {
  const w = world(); w.claim(1, { giver: "asker:mina", roles: [{ role: "kartṛ", id: 2 }] }); w.claim(0, { giver: "asker:mina", roles: [{ role: "karman", ref: "selection:clip-7" }] }); w.claim(2, { giver: "asker:mina", roles: [{ role: "karman", id: 3 }] });
  const a = w.run(); assert.equal(a.code, 0, a.err); assert.equal(a.out.use.length, 2); assert.equal(a.out.ask.length, 1); assert.equal(a.out.ask[0].addr, `role:${SHA}#0`);
  const at = (kind, s) => w.read(kind).filter((e) => e.addr === `role:${SHA}#${s}`).at(-1), d = at("role-def", 2), e = at("role-eva", 2), r = at("role-rec", 2); assert.equal(e.body.standing, "settled"); assert.ok(e.of.includes(d.id)); assert.ok(r.of.includes(e.id) && r.of.includes(d.id)); assert.equal(r.cell, "REC·Figure"); assert.equal(r.body.applies, false);
  w.claim(1, { giver: "asker:mina", roles: [{ role: "kartṛ", id: 5 }] }); const b = w.run(); assert.equal(b.code, 0, b.err); assert.ok(b.out.revised >= 2); assert.ok(b.out.retracted >= 2); assert.equal(at("role-rec", 1).body.act, "ask");
  const kinds = new Set(P.fold(P.open("fold", { dir: w.env.PHAROS, writer: "reader" }), {}).entries?.filter((x) => x.by !== "khora" && x.by !== "asker-ui").map((x) => x.kind) ?? []); for (const k of kinds) assert.ok(["role-def", "role-eva", "role-rec", "kind", "retract"].includes(k), k);
});

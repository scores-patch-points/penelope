// organs/reason-weave.test.mjs — the reasoning flow ON THE PHAROS, janus and Penelope each through their own door, each reading the other only from the log.
// W1 janus lays every sentence's composed path (reason-paths SYN·Figure) and every open difference (reason-slot SIG·Ground); Penelope takes the reading (EVA·Figure).
// W2 the asker decides an open slot: Penelope collapses it (EVA·Figure) and writes what it teaches (reason-credit REC·Pattern) and the standing (EVA·Pattern);
//    ONE decision does not earn: the shape stands SIG·Pattern and the next statement of that shape is still tied (a candidate yields nothing).
// W3 earning: after enough decisions a shape passes khora trail-rules M4 (the held-out third beats the best of seeded shuffles), its standing becomes EVA·Pattern,
//    and a NEW conversation over the same log takes that reading without asking.
// W4 rule 14 is executable: every janus kind was written by janus, every Penelope kind by Penelope; kinds declared at their cells; chained by `of`; no pharos -> refused.
// EXPLORATORY. Skips with the typed reason when khora, janus or pharos is absent. Run: node --test organs/reason-weave.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { kernelHas } from "./kernel-reach.mjs";

process.env.PHAROS = fs.mkdtempSync(path.join(os.tmpdir(), "reason-weave-khora-"));   // this file's READS go to their own khora log (converse V7 counts the shared one)
const lib = path.resolve(new URL(".", import.meta.url).pathname, "..", "..", "pharos", "lib", "pharos.mjs");
const absent = !kernelHas("khora", "native/reading.js") ? "khora-absent" : !kernelHas("janus", "native/organs/reason-ledger.mjs") ? "janus-absent" : !fs.existsSync(lib) ? "pharos-absent" : false;
const C = absent ? null : await import("./converse.mjs"), RW = absent ? null : await import("./reason-weave.mjs"), WM = absent ? null : await import("./weave-mark.mjs"), R = absent ? null : await import("./reason-route.mjs");

test("W1-W4: janus composes and lays, Penelope judges and teaches, competency is earned past a null, and every write is by its own holon", { skip: absent }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "reason-weave-")), pointer = path.join(tmp, "pharos.json"), dir = path.join(tmp, "logs");
  fs.writeFileSync(pointer, JSON.stringify({ lib: path.relative(tmp, lib), sha256: crypto.createHash("sha256").update(fs.readFileSync(lib)).digest("hex") }));
  const c = await C.openConversation({ weave: { pointer, dir, log: "converse" } });
  // W1
  const r1 = await c.turn("Since the war ended, the town has grown quickly.");
  const f1 = r1.reasoning[0]; assert.ok(f1.tied.some((x) => x.cue === "mark:since" && x.status === "SIG·Figure"), JSON.stringify(f1.tied));
  assert.ok(f1.woven.every((x) => x.ok), JSON.stringify(f1.woven)); assert.deepEqual([...new Set(f1.woven.map((x) => x.kind))], ["reason-paths", "reason-slot", "reason-reading"]);
  assert.equal(f1.status, "SYN·Figure"); assert.ok(RW.openSlots().some((e) => e.body.cueKind === "mark:since"));
  // W2: one decision teaches, but does not earn
  const r2 = await c.turn("Since the strike began, the harbor has emptied slowly.", { acts: [{ act: "confirm", cue: "mark:since", reading: "temporal", by: "asker" }] });
  assert.deepEqual(r2.refused.filter((x) => x.type !== "not_read_as_a_relation"), []);
  const col = WM.marks({ log: RW.LOG, kind: "reason-collapse" }); assert.equal(col.length, 1); assert.equal(col[0].body.chosen.value, "temporal"); assert.equal(col[0].cell, "EVA·Figure");
  const credits = WM.marks({ log: RW.LOG, kind: "reason-credit" }); assert.ok(credits.length >= 2 && credits.every((e) => e.cell === "REC·Pattern" && e.of.includes(col[0].id)));
  const st1 = WM.marks({ log: RW.LOG, kind: "reason-standing" }); assert.ok(st1.length >= 1 && st1.every((e) => e.body.status.cell === "SIG·Pattern"), "one decision earns nothing: " + JSON.stringify(st1.map((e) => e.body.status)));
  assert.equal(r2.trails.admitted, 0); assert.ok(r2.reasoning[0].tied.some((x) => x.cue === "mark:since"), "a candidate yields nothing: still tied: " + r2.reasoning[0].reading);
  // W3: enough decisions on statements of the same grammatical shape, each read alone through the route and decided
  const nouns = ["war", "strike", "flood", "storm", "siege", "drought", "fire", "plague", "census", "harvest", "trial", "election", "eclipse", "winter", "festival"];
  const places = ["town", "harbor", "valley", "market", "mill", "village", "school", "bridge", "garden", "road", "farm", "temple", "river", "square", "tower"];
  for (let i = 0; i < 30; i += 1) {
    await R.route(`Since the ${nouns[i % 15]} ended, the ${places[(i * 7) % 15]} has grown.`, { weave: { pointer, dir } });
    const slot = RW.openSlots().filter((e) => e.body.cueKind === "mark:since").pop(); if (!slot) continue;
    await RW.decide(slot, { reading: "temporal", forWhom: "asker" });
  }
  const st = await RW.standings(); const earned = (WM.marks({ log: RW.LOG, kind: "reason-standing" }) ?? []).filter((e) => e.body.status.cell === "EVA·Pattern");
  assert.ok(earned.some((e) => e.body.route === "temporal"), "the temporal shape passed M4: " + JSON.stringify(st.map((x) => x.kind)));
  assert.ok(earned.every((e) => e.body.heldOut.obs > e.body.heldOut.nullMax), "earned only by beating the shuffled best on the held-out third");
  const fresh = await C.openConversation({ weave: { pointer, dir, log: "converse-2" } });
  const r3 = await fresh.turn("Since the flood receded, the road has dried."); assert.ok(r3.trails.admitted > 0);
  assert.match(r3.reasoning[0].reading, /temporal\(/); assert.ok(!r3.reasoning[0].tied.some((x) => x.cue === "mark:since"), "earned competency decides; a new conversation inherits it");
  // W4: rule 14, executable
  const E = WM.entriesOf({ log: RW.LOG }), janusKinds = ["reason-paths", "reason-slot"], penelopeKinds = Object.keys(RW.KINDS);
  for (const e of E.filter((x) => janusKinds.includes(x.kind))) { assert.equal(e.by, "janus", `${e.kind} written by ${e.by}`); assert.ok(["NUL", "SIG", "INS", "SEG", "CON", "SYN"].includes(e.cell.split("·")[0])); }
  for (const e of E.filter((x) => penelopeKinds.includes(x.kind))) { assert.equal(e.by, "penelope", `${e.kind} written by ${e.by}`); assert.ok(["DEF", "EVA", "REC"].includes(e.cell.split("·")[0])); }
  for (const [k, v] of Object.entries(RW.KINDS)) { const d = E.find((e) => e.kind === "kind" && e.body?.name === k); assert.ok(d, "not declared: " + k); assert.equal(d.body.cell, v.cell); }
  const paths = E.filter((e) => e.kind === "reason-paths"), slots = E.filter((e) => e.kind === "reason-slot");
  assert.ok(slots.every((s) => paths.some((p) => s.of.includes(p.id))), "every open slot is chained to its path"); assert.ok(col[0].of.some((id) => slots.some((s) => s.id === id)));
});

test("W4 with no pharos: a decision act is refused with its reason, and the read still reports its paths", { skip: absent }, async () => {
  const c = await C.openConversation();
  const r = await c.turn("While the town slept, the river rose.", { acts: [{ act: "confirm", cue: "mark:while", reading: "temporal" }] });
  assert.ok(r.refused.some((x) => x.type === "no_pharos")); assert.equal(r.trails.fromLog, false); assert.ok(r.reasoning.length >= 1);
});

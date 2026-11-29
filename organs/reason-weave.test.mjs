// organs/reason-weave.test.mjs — the flow READS AND WRITES ALL THROUGH THE PHAROS, on the full reader, inside a conversation.
// W1 every sentence's path is written (reason-flow) and every reading it could not decide is held open in the log (reason-open, khora's undecided record).
// W2 the asker decides a held reading in a later turn: the slot is found IN THE LOG, decided (reason-collapse) and its credits written (reason-credit).
// W3 the next read is decided by competency FOLDED FROM THE LOG, on a statement with other words; a fresh conversation over the same log inherits it.
// W4 kinds are declared with their cells; every mark is chained by `of`; with no pharos the act is refused with its reason and nothing is learned.
// EXPLORATORY. Skips with the typed reason when khora, janus or pharos is absent. Run: node --test organs/reason-weave.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { kernelHas } from "./kernel-reach.mjs";

process.env.PHAROS = fs.mkdtempSync(path.join(os.tmpdir(), "reason-weave-khora-"));   // this file's READS go to their own khora log (converse V7 counts the shared test log)
const lib = path.resolve(new URL(".", import.meta.url).pathname, "..", "..", "pharos", "lib", "pharos.mjs");
const absent = !kernelHas("khora", "native/reading.js") ? "khora-absent" : !kernelHas("janus", "native/organs/reasoning-flow.js") ? "janus-absent" : !fs.existsSync(lib) ? "pharos-absent" : false;
const C = absent ? null : await import("./converse.mjs"), RW = absent ? null : await import("./reason-weave.mjs"), WM = absent ? null : await import("./weave-mark.mjs");

test("W1-W4: paths, held readings, decisions and credits all go to the pharos, and the competency the next read uses comes back from it", { skip: absent }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "reason-weave-")), pointer = path.join(tmp, "pharos.json");
  fs.writeFileSync(pointer, JSON.stringify({ lib: path.relative(tmp, lib), sha256: crypto.createHash("sha256").update(fs.readFileSync(lib)).digest("hex") }));
  const c = await C.openConversation({ weave: { pointer, dir: path.join(tmp, "logs"), log: "converse" } });
  // W1
  const r1 = await c.turn("Since the war ended, the town has grown quickly.");
  const f1 = r1.reasoning[0]; assert.ok(f1.contested.some((x) => x.cue === "mark:since"), JSON.stringify(f1.contested));
  assert.ok(f1.woven.every((x) => x.ok), JSON.stringify(f1.woven)); assert.deepEqual(f1.woven.map((x) => x.kind).slice(0, 1), ["reason-flow"]);
  assert.ok(RW.openSlots().some((e) => e.body.cueKind === "mark:since"), "the held reading is in the log");
  assert.equal(r1.trails.fromLog, true); assert.equal(r1.trails.credits, 0);
  // W2: decided by the asker, in the log
  const r2 = await c.turn("Since the strike began, the harbor has emptied slowly.", { acts: [{ act: "confirm", cue: "mark:since", reading: "temporal", by: "asker" }] });
  assert.deepEqual(r2.refused.filter((x) => x.type !== "not_read_as_a_relation"), []);
  const col = WM.marks({ log: RW.LOG, kind: "reason-collapse" }); assert.equal(col.length, 1); assert.equal(col[0].body.verdict, "chosen"); assert.equal(col[0].body.chosen.value, "temporal");
  const credits = WM.marks({ log: RW.LOG, kind: "reason-credit" }); assert.ok(credits.some((e) => e.body.ok === true) && credits.some((e) => e.body.ok === false));
  assert.ok(credits.every((e) => e.of.includes(col[0].id)), "every credit is chained to the decision that earned it");
  // W3: this same turn read with the credits folded from the log, and a statement with other words is decided
  assert.ok(r2.trails.credits > 0); const since2 = r2.reasoning[0];
  assert.ok(!since2.contested.some((x) => x.cue === "mark:since"), "decided now: " + since2.reading); assert.match(since2.reading, /temporal\(/);
  const fresh = await C.openConversation({ weave: { pointer, dir: path.join(tmp, "logs"), log: "converse-2" } });
  const r3 = await fresh.turn("Since the flood receded, the road has dried."); assert.match(r3.reasoning[0].reading, /temporal\(/, "a new conversation over the same log inherits the competency");
  // W4: kinds declared at their cells; chains by `of`
  const E = WM.entriesOf({ log: RW.LOG });
  for (const [k, v] of Object.entries(RW.KINDS)) { const d = E.find((e) => e.kind === "kind" && e.body?.name === k); assert.ok(d, "not declared: " + k); assert.equal(d.body.cell, v.cell); }
  const flows = E.filter((e) => e.kind === "reason-flow"), opens = E.filter((e) => e.kind === "reason-open");
  assert.ok(opens.every((o) => flows.some((f) => o.of.includes(f.id))), "every held reading is chained to its path"); assert.ok(col[0].of.includes(opens[0].id));
});

test("W4 with no pharos: a decision act is refused with its reason, and the read still reports its readings", { skip: absent }, async () => {
  const c = await C.openConversation();
  const r = await c.turn("While the town slept, the river rose.", { acts: [{ act: "confirm", cue: "mark:while", reading: "temporal" }] });
  assert.ok(r.refused.some((x) => x.type === "no_pharos")); assert.equal(r.trails.fromLog, false); assert.ok(r.reasoning.length >= 1);
});

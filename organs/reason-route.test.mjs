// organs/reason-route.test.mjs — the competency flow on the FULL canonical reader (khora readDocument, rows; pharos-gated), not on hand-built records.
// Pins measured behaviour: a reading that explains several cues wins cold; a one-cue reading is contested cold; trails learned on one statement decide
// the same shape in another statement with other words; a short statement pharos refuses is refused, never silently degraded.
// EXPLORATORY. With khora or janus absent the tests skip with the typed reason. Run: node --test organs/reason-route.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { kernelHas } from "./kernel-reach.mjs";

// this file's reads go to their OWN pharos log, so a sibling test that counts entries in the shared test log (converse V7) is not disturbed when files run in parallel
process.env.PHAROS = fs.mkdtempSync(path.join(os.tmpdir(), "reason-route-pharos-"));

const absent = !kernelHas("khora", "native/reading.js") ? "khora-absent" : !kernelHas("janus", "native/organs/reasoning-flow.js") ? "janus-absent" : false;
const R = absent ? null : await import("./reason-route.mjs");
// the loom gets its OWN pointer and log directory here (never the checkout's local pharos.json, which a fresh checkout does not carry)
const LIB = path.resolve(new URL(".", import.meta.url).pathname, "..", "..", "pharos", "lib", "pharos.mjs"), TMP = fs.mkdtempSync(path.join(os.tmpdir(), "reason-route-loom-"));
const WEAVE = fs.existsSync(LIB) ? (fs.writeFileSync(path.join(TMP, "pharos.json"), JSON.stringify({ lib: path.relative(TMP, LIB), sha256: crypto.createHash("sha256").update(fs.readFileSync(LIB)).digest("hex") })), { pointer: path.join(TMP, "pharos.json"), dir: path.join(TMP, "logs") }) : false;

test("COLD on the real reader: the counterfactual takes if, the arc and would together, and nests the antecedent", { skip: absent }, async () => {
  const r = await R.route("If the dam had broken, the town would have flooded before the rain stopped.", { weave: WEAVE });
  const s = r.sentences[0]; assert.ok(s.readings.some((x) => x.kind === "counterfactual"), s.reading); assert.match(s.reading, /counterfactual\(/);
  assert.match(r.door, /readDocument/);
  assert.equal(r.pharos.on, !!WEAVE, "the loom opened by the pointer it was given"); if (WEAVE) assert.ok(r.pharos.woven >= 1 && r.pharos.refused === 0, JSON.stringify(r.pharos));
});

test("COLD on the real reader: a subordinator with two senses is contested, and learning on one statement decides another of the same shape", { skip: absent }, async () => {
  const D = await R.routeDeps(), T = D.RN.makeTrails();
  const cold = (await R.route("Since the war ended, the town has grown quickly.")).sentences[0];
  assert.ok(cold.contested.some((c) => c.kind === "mark:since"), JSON.stringify(cold.contested));
  for (let i = 0; i < 6; i += 1) { const s = (await R.route("Since the war ended, the town has grown quickly.", { trails: T })).sentences[0]; T.learn(s.flow, new Set(s.flow.readings.filter((x) => x.kind === "temporal").map((x) => x.id))); }
  const warm = (await R.route("Since the strike began, the harbor has emptied slowly.", { trails: T })).sentences[0];
  const since = warm.flow.cues.find((c) => c.kind === "mark:since");
  assert.ok(since, "the reader gave a since cue"); assert.equal(warm.readings.find((x) => x.consumes.includes(since.id))?.kind, "temporal", warm.reading);
});

test("a short statement pharos refuses under FULL-CAPACITY is refused by the route, never silently degraded", { skip: absent }, async () => {
  await assert.rejects(() => R.route("Birds fly."), (e) => e.code === "FULL_CAPACITY");
  const ok = await R.route("Birds fly.", { allowDegraded: true }); assert.equal(ok.degraded, true);
});

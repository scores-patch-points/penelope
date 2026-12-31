// story.test.mjs — a story may invent, never collide; what is kept is logged as fiction resting on what was told.
import { test } from "node:test";
import assert from "node:assert/strict";
import { collides, imagined, slotsFor, tell } from "./story.mjs";

const c = (pred, roles, more = {}) => ({ pred, roles, deny: false, asserted: true, words: [pred, ...Object.values(roles)], ...more });
const told = [c("sell", { "kartṛ": "farmer", karman: "zebrafish" }), c("regret", { "kartṛ": "farmer", karman: "it" })];
const words = new Set(["farmer", "zebrafish", "sell", "regret"]);
const go = (claims, opposite = null) => collides({ claims, told, toldWords: words, opposite });

test("what may never happen, and what invention may do", async () => {
  assert.match(await go([c("sell", { "kartṛ": "farmer", karman: "zebrafish" }, { deny: true })]), /denies/);
  assert.match(await go([c("sell", { "kartṛ": "farmer", karman: "horse" })]), /horse/);
  assert.match(await go([c("walk", { "kartṛ": "farmer" }, { names: ["Boris"] })]), /name nobody told/);
  assert.match(await go([c("love", { "kartṛ": "farmer" })], async (a, b) => b === "love" && a === "regret"), /opposite/);
  assert.equal(await go([c("raise", { "kartṛ": "farmer", karman: "zebrafish" })]), null);
  assert.equal(await go([c("regret", { "kartṛ": "farmer", karman: "sell" }, { eventRoles: ["karman"] })]), null, "regretting the selling is the same regret");
  assert.match(await go([]), /no claim/);
});

test("a slot is kept only with its shape; failures leave it empty; everything is logged as fiction", async () => {
  const slots = slotsFor({ hero: "farmer", thing: "zebrafish", event: { pred: "regret", sentence: "He regretted it." } });
  const R = { "The farmer fed the fish.": [c("feed", { "kartṛ": "farmer" })], "Nothing happened.": [] };
  const woven = []; const P = { hasKind: () => true, weave: (h, e) => (woven.push(e), { id: `e${woven.length}` }) };
  const r = await tell({ slots, sources: ["He regretted it."], told, toldWords: words, read: (t) => R[t] ?? [], model: async (m) => (m[1].content.includes("because") ? "Nothing happened." : "The farmer fed the fish."), P, h: {} });
  assert.deepEqual(r.kept.map((k) => k.slot), ["before"]); assert.ok(r.empty.some((s) => s.id === "why")); assert.ok(r.empty.some((s) => s.id === "turn"), "said already");
  assert.ok(woven.every((e) => e.body.fiction)); assert.equal(woven.filter((e) => e.kind === "story_kept").length, 1);
});

test("a what-if: what falls, what may not have been, who might stand in; what stands and what collides are left out", () => {
  const T = [{ id: "stood", verdict: "stands" }, { id: "one", verdict: "may", sources: 1 }, { id: "met", verdict: "falls" }, { id: "three", verdict: "may", sources: 3 }, { id: "m", verdict: "instead", claims: [c("teach", { "kartṛ": "mästlin", karman: "kepler" }, { names: ["Mästlin"] })] }, { id: "x", verdict: "instead", claims: [c("teach", { "kartṛ": "boris", karman: "kepler" }, { names: ["Boris"] })] }];
  const R = imagined({ things: T, told: [], words: ["Mästlin", "Kepler"] }); assert.deepEqual(R.woven.map((x) => x.id), ["met", "three", "one", "m"]); assert.deepEqual(R.left.map((x) => x.id).sort(), ["stood", "x"]); assert.match(R.left.find((x) => x.id === "x").why, /nobody told/);
  assert.equal(imagined({ things: T, words: ["mästlin", "kepler"], most: 1 }).woven.filter((x) => x.verdict === "may").length, 0);
  assert.throws(() => imagined({}));
});

// mouth.test.mjs — the gate: a model may word a verdict and nominate a tie; nothing it says passes unless the mechanical side finds it told, or tied by a giver.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { speak, think, gateSpeech, gateFree, freely, gateReaction } from "./mouth.mjs";
const P = await import(process.env.PHAROS_LIB ?? "../../pharos/lib/pharos.mjs");

const told = [{ pred: "sign", roles: { "kartṛ": "clerk", karman: "budget" }, deny: true, sentence: "The clerk did not sign it." }, { pred: "sign", roles: { "kartṛ": "Maria", karman: "budget" }, deny: false, sentence: "She signed the budget." }];
const READ = { "the clerk did not sign the budget.": [{ pred: "sign", roles: { "kartṛ": "clerk", karman: "budget" }, deny: true }], "the clerk did not sell the budget.": [{ pred: "sell", roles: { "kartṛ": "clerk", karman: "budget" }, deny: true }], "the clerk signed the budget.": [{ pred: "sign", roles: { "kartṛ": "clerk", karman: "budget" }, deny: false }] };
const read = (t) => READ[t.toLowerCase()] ?? [];
const says = (text) => async () => text;
const base = { question: "Did the clerk sign the budget?", verdict: "no", sources: ["The clerk did not sign it."], fallback: "No: you told me “The clerk did not sign it.”", told, read };

test("a faithful wording passes; an invented one, a flipped one, a wrong opening and silence fall back to the system's words", async () => {
  assert.equal((await speak({ ...base, model: says("No, the clerk did not sign the budget.") })).by, "model");
  for (const bad of ["No, the clerk did not sell the budget.", "No, the clerk signed the budget.", "Yes, the clerk did not sign the budget.", "No, something else entirely.", ""]) {
    const r = await speak({ ...base, model: says(bad) }); assert.equal(r.by, "system", bad); assert.equal(r.text, base.fallback);
  }
  assert.equal((await speak({ ...base, verdict: "unsaid", model: says("No.") })).by, "system", "not told is never a model's to say");
  assert.equal(gateSpeech({ reply: "No.", verdict: "no", told, read }).passes, true);
});

test("a detail added around a true claim is held back", () => {
  const knows = told.map((t) => ({ ...t, words: [t.pred, ...Object.values(t.roles)] }));
  const extra = () => [{ pred: "sign", roles: { "kartṛ": "clerk", karman: "budget" }, deny: true, words: ["sign", "clerk", "budget", "yesterday"] }];
  const g = gateSpeech({ reply: "No, the clerk did not sign the budget yesterday.", verdict: "no", told: knows, read: extra }); assert.equal(g.passes, false); assert.match(g.why, /yesterday/);
});

test("freer speech: it may say it does not know and ask, but may not assert, answer, or bring in new words", async () => {
  const knows = told.map((t) => ({ ...t, words: [t.pred, ...Object.values(t.roles)] }));
  const R = { "I don't know that.": [{ pred: "know", deny: true, roles: {}, words: ["know"] }], "Maria signed the budget.": [{ pred: "sign", deny: false, roles: { "kartṛ": "Maria", karman: "budget" }, words: ["sign", "Maria", "budget"] }],
    "Maria approved the budget.": [{ pred: "approve", deny: false, roles: { "kartṛ": "Maria" }, words: ["approve", "Maria"] }], "Why did Maria approve the budget?": [{ pred: "approve", deny: false, roles: {}, words: ["approve", "Maria", "budget"] }] };
  const go = (reply, kind = "unsaid") => gateFree({ reply, kind, told: knows, read: (s) => R[s] ?? [], known: ["approve"] });
  assert.equal((await go("I don't know that. Maria signed the budget. Why did Maria approve the budget?")).passes, true);
  assert.match((await go("I don't know that. Did Maria approve the budget?")).why, /yes-or-no/);
  assert.equal((await go("Maria signed the budget.")).passes, false, "must say it does not know");
  assert.equal((await go("I don't know that. Maria approved the budget.")).passes, false);
  assert.equal((await go("No. I don't know that.")).passes, false);
  // a claim hung inside a frame is still held to what was told, unless the sentence says she does not know
  const hung = [{ pred: "sound", deny: false, roles: {}, words: ["sound"] }, { pred: "sell", deny: false, asserted: false, roles: { "kartṛ": "clerk" }, words: ["sell", "clerk"] }];
  const frame = (claims) => gateFree({ reply: "x.", kind: "told", told: knows, read: () => claims, known: ["sell"] });
  assert.equal((await frame(hung)).passes, false);
  assert.equal((await frame([{ pred: "know", deny: true, roles: {}, words: ["know"] }, hung[1]])).passes, true);
  // a question may ask about a new noun, never bring a new verb
  const q = (words, open) => gateFree({ reply: "x?", kind: "told", told: knows, read: () => [{ pred: "be", deny: false, roles: {}, words, open }] });
  assert.equal((await q(["budget", "reason"], ["reason"])).passes, true);
  assert.equal((await q(["budget", "steal"], [])).passes, false);
  assert.equal((await go("Maria signed the budget.", "told")).passes, true);
  const r = await freely({ kind: "unsaid", message: "Did Maria approve the budget?", fallback: "sys", told: knows, read: (s) => R[s] ?? [], known: ["approve"], model: async (_, seed) => (seed < 3 ? "Maria approved the budget." : "I don't know that.") });
  assert.deepEqual([r.by, r.tries], ["model", 3]);
});

test("a thought reaches the person only when a giver that is no model ties the two, and then as a question", async () => {
  const asked = { pred: "approve", roles: { "kartṛ": "Maria", karman: "budget" } };
  assert.equal((await think({ asked, told, model: says("yes"), tie: async () => null })).guess, null, "only the model ties them");
  assert.equal((await think({ asked, told, model: says("no"), tie: async () => "WordNet" })).guess, null);
  const g = await think({ asked, told, model: says("Maybe"), tie: async () => "WordNet" });
  assert.match(g.guess.text, /Do you count that as the same\?/);
  assert.equal((await think({ asked: { pred: "approve", roles: { "kartṛ": "clerk", karman: "budget" } }, told, model: says("yes"), tie: async () => "WordNet" })).guess, null, "a denied claim is no ground for a guess");
});

test("what was offered, found and said is in the log", async () => {
  const h = P.open("reading", { dir: mkdtempSync(join(tmpdir(), "mouth-")), writer: "penelope" });
  await speak({ ...base, model: says("No, the clerk signed the budget."), P, h });
  const mine = P.entries(h).filter((e) => e.kind.startsWith("mouth_"));
  assert.deepEqual(mine.map((e) => e.kind), ["mouth_offered", "mouth_checked", "mouth_said"]); assert.equal(mine[2].body.by, "system");
});

test("told: where no whole reply passes, only the sentences that pass are kept; not so for what was not told", async () => {
  const knows = told.map((t) => ({ ...t, words: [t.pred, ...Object.values(t.roles)] }));
  const R = { "Maria approved the budget.": [{ pred: "approve", deny: false, roles: { "kartṛ": "Maria" }, words: ["approve"] }], "What was the budget for?": [{ pred: "be", deny: false, roles: {}, words: ["budget"] }] };
  const run = (kind) => freely({ kind, message: "m", fallback: "Noted.", told: knows, read: (x) => R[x] ?? [], model: async () => "Maria approved the budget. What was the budget for?" });
  assert.equal((await run("told")).text, "What was the budget for?");
  assert.equal((await run("unsaid")).text, "Noted.");
});

test("speaking as the person, or giving their words back, is held", async () => {
  const knows = told.map((t) => ({ ...t, words: [t.pred, ...Object.values(t.roles)] }));
  const go = (reply, message) => gateFree({ reply, kind: "told", told: knows, read: () => [], message });
  assert.match((await go("My boss moved it.", "my boss moved it")).why, /speaks as/);
  assert.match((await go("The boss moved the deadline.", "The boss moved the deadline smh")).why, /gives their words back/);
  assert.equal((await go("Why did the boss move it?", "The boss moved it")).passes, true);
});

test("told: a reaction that claims nothing new, then one open question; a quality said of a told being is held", async () => {
  const knows = told.map((t) => ({ ...t, words: [t.pred, ...Object.values(t.roles)] }));
  const R = { "That's rough.": [{ pred: "rough", deny: false, asserted: true, roles: { "kartṛ": "mention:x" }, adj: ["rough"], words: ["rough"] }],
    "Maria was drunk.": [{ pred: "drunk", deny: false, asserted: true, roles: { "kartṛ": "ref:abc:1" }, adj: ["drunk"], words: ["Maria", "drunk"] }],
    "Maria stole it.": [{ pred: "steal", deny: false, asserted: true, roles: {}, words: ["steal"] }], "Why did Maria sign the budget?": [], "What was the budget for?": [] };
  const read = (x) => R[x] ?? [];
  assert.equal((await gateReaction({ reply: "That's rough.", told: knows, read })).passes, true);
  assert.equal((await gateReaction({ reply: "Maria was drunk.", told: knows, read, known: ["Maria"] })).passes, false);
  assert.equal((await gateReaction({ reply: "Maria stole it.", told: knows, read, known: ["Maria"] })).passes, false);
  const model = async (m) => (m[0].content.includes("reacts") ? "That's rough. And more." : "What was the budget for? Who else?");
  assert.equal((await freely({ kind: "told", message: "m", fallback: "Noted.", told: knows, read, model })).text, "That's rough. What was the budget for?");
});

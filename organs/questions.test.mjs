// questions.test.mjs — the system asks only what would change the answer, and keeps the reply as the asker's own saying. Ties given by hand; real pharos logs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeSameness } from "./sameness.mjs";
import { ask, reply, pending, nextQuestion } from "./questions.mjs";
import { say } from "./asker.mjs";
const P = await import(process.env.PHAROS_LIB ?? "../../pharos/lib/pharos.mjs");

const claim = (pred, doer, thing) => ({ pred, polarity: "affirm", roles: new Map([["kartṛ", { word: doer, name: false, which: "a" }], ["karman", { word: thing, name: false, which: "a" }]]) });
// physician/doctor may be tied two ways; buy/purchase one way; nurse/car never
const T = { "doctor physician": ["meaning:doctor:one:physician", "meaning:doctor:two:physician"], "buy purchase": ["meaning:buy:one:purchase"] };
const slot = (a, b) => { const ids = T[[a, b].sort().join(" ")]; return a === b ? { v: "SAME" } : ids ? { v: "SAME-IF", options: ids.map((id) => ({ ids: [id], text: id })) } : { v: "OPEN" }; };
const S = makeSameness({ slot });
const A = [claim("buy", "physician", "car")], B = [claim("purchase", "doctor", "car")];
const log = () => P.open("reading", { dir: mkdtempSync(join(tmpdir(), "ask-")), writer: "penelope" });
const talk = (h, answers, who = "W") => { const seen = []; for (;;) { const r = ask(P, h, S, A, B, who); if (!r.question) return { seen, v: r.verdict }; seen.push(r.question.body.tie); reply(P, h, who, answers(r.question.body.tie)); } };

test("yes to what is asked ends in a plain same, and one tie per slot is enough", () => {
  const h = log(), r = talk(h, () => "yes");
  assert.equal(r.v.v, "same"); assert.equal(r.v.conditions.length, 0); assert.equal(r.seen.length, 2, "the second doctor tie is never asked");
});
test("refusing one way leaves the other to be asked; refusing the only way ends the questions", () => {
  const h = log(), r = talk(h, (id) => (id === "meaning:doctor:one:physician" ? "no" : "yes"));
  assert.equal(r.v.v, "same"); assert.ok(r.seen.includes("meaning:doctor:two:physician"));
  const g = log(), s = talk(g, (id) => (id.startsWith("meaning:buy") ? "no" : "yes"));
  assert.equal(s.v.v, "cannot tell"); assert.equal(pending(P.entries(g), "W"), null);
});
test("a question waits and is written once; a reply is the asker's own saying resting on it; skip is not asked again", () => {
  const h = log(), q = ask(P, h, S, A, B, "W").question; assert.equal(ask(P, h, S, A, B, "W").question.id, q.id);
  assert.equal(P.entries(h).filter((e) => e.kind === "sameness_question").length, 1);
  reply(P, h, "W", "yes"); const saying = P.entries(h).find((e) => e.kind === "meaning_choice"); assert.deepEqual(saying.of, [q.id]); assert.equal(saying.body.source, "W");
  const g = log(), r = talk(g, () => "skip"); assert.equal(r.v.v, "same"); assert.ok(r.v.conditions.length); assert.equal(new Set(r.seen).size, r.seen.length);
});
test("nothing is asked when no answer could help, nothing is written by looking ahead, and a reply to nothing is refused", () => {
  const h = log(); say(P, h, "Z", "stance:other"); const n = P.entries(h).length;
  assert.equal(nextQuestion(S, A, [claim("purchase", "nurse", "car")], P.entries(h), "W").question, null);
  assert.ok(nextQuestion(S, A, B, P.entries(h), "W").question); assert.equal(P.entries(h).length, n);
  assert.throws(() => reply(P, h, "W", "yes"), /nothing is waiting/); assert.throws(() => reply(P, h, "W", "maybe"), /yes, no, skip/);
});

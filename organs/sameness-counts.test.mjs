// sameness-counts.test.mjs — for whom AND for what: the same two claims, askers who say which slots count for them. Each asker is folded from a pharos log.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeSameness, record } from "./sameness.mjs";
import { personOf, say } from "./asker.mjs";
const P = await import(process.env.PHAROS_LIB ?? "../../pharos/lib/pharos.mjs");

// a claim: roles given as [word, phrase-under-it]
const claim = (pred, roles, polarity = "affirm") => ({ pred, polarity, roles: new Map(Object.entries(roles).map(([r, [word, which = ""]]) => [r, { word, name: false, which }])) });
const ID = "meaning:doctor:hand:physician";
const slot = (a, b) => (a === b ? { v: "SAME" } : [a, b].sort().join(" ") === "doctor physician" ? { v: "SAME-IF", options: [{ ids: [ID], text: "doctor: physician" }] } : { v: "OPEN" });
const S = makeSameness({ slot, rests: ["ties: given by hand in this test"] });
const h = P.open("reading", { dir: mkdtempSync(join(tmpdir(), "same-counts-")), writer: "penelope" });
const COUNTS = { FACT: ["pred", "kartṛ", "karman", "kāla", "rest", "polarity"], TIMELINE: ["pred", "kāla", "polarity"], ACCOUNT: ["pred", "kartṛ", "polarity"], LIBRARIAN: ["participants"] };
for (const [who, slots] of Object.entries(COUNTS)) { for (const s of slots) say(P, h, who, `counts:${s}`); say(P, h, who, "stance:untied-differs"); say(P, h, who, "stance:takes-dictionary"); }
// a fact-checker who does not take untied words to differ: an untied word is a gap for them
for (const s of COUNTS.FACT) say(P, h, "FACT-OPEN", `counts:${s}`);
// a fact-checker who refuses the doctor/physician tie, one who has said nothing about it and takes no dictionary
for (const s of COUNTS.FACT) { say(P, h, "FACT-REFUSES", `counts:${s}`); say(P, h, "FACT-SILENT", `counts:${s}`); }
say(P, h, "FACT-REFUSES", "stance:untied-differs"); say(P, h, "FACT-REFUSES", ID, "deny"); say(P, h, "FACT-SILENT", "stance:untied-differs");
// an asker with no counts at all, as before; and one who asks "which one"
say(P, h, "AS-BEFORE", "stance:takes-dictionary");
for (const s of COUNTS.ACCOUNT) say(P, h, "ACCOUNT-WHICH", `counts:${s}`); say(P, h, "ACCOUNT-WHICH", "stance:untied-differs"); say(P, h, "ACCOUNT-WHICH", "asks:which-one");
const who = (n, upTo) => personOf(upTo ? P.entries(h).slice(0, upTo) : P.entries(h), n);
const verdicts = (A, B) => Object.fromEntries(["FACT", "TIMELINE", "ACCOUNT", "LIBRARIAN"].map((n) => [n, S.judge(A, B, who(n)).v]));
const base = (extra = {}, polarity) => [claim("welcome", { kartṛ: ["conservationist"], karman: ["announcement"], ...extra }, polarity)];

test("the same two claims, one difference, four purposes: a year", () => {
  const v = verdicts(base({ kāla: ["april", "2005"] }), base({ kāla: ["april", "1994"] }));
  assert.deepEqual(v, { FACT: "not same", TIMELINE: "not same", ACCOUNT: "same", LIBRARIAN: "same" });
});
test("a swapped doer and thing: the librarian alone says same", () => {
  const A = [claim("chase", { kartṛ: ["dog"], karman: ["cat"] })], B = [claim("chase", { kartṛ: ["cat"], karman: ["dog"] })];
  assert.deepEqual(verdicts(A, B), { FACT: "not same", TIMELINE: "same", ACCOUNT: "not same", LIBRARIAN: "same" });
});
test("a denial: the librarian alone does not count it", () => {
  assert.deepEqual(verdicts(base(), base({}, "deny")), { FACT: "not same", TIMELINE: "not same", ACCOUNT: "not same", LIBRARIAN: "same" });
});
test("a detail on one side only counts for the fact-checker alone", () => {
  assert.deepEqual(verdicts(base({ adhikaraṇa: ["tehran"] }), base()), { FACT: "not same", TIMELINE: "same", ACCOUNT: "same", LIBRARIAN: "same" });
});
test("another doer: everyone but the timeline says not same", () => {
  assert.deepEqual(verdicts(base(), [claim("welcome", { kartṛ: ["critic"], karman: ["announcement"] })]), { FACT: "not same", TIMELINE: "same", ACCOUNT: "not same", LIBRARIAN: "not same" });
});
test("a time on one side only is a difference for the timeline", () => {
  assert.equal(S.judge(base({ kāla: ["april"] }), base(), who("TIMELINE")).v, "not same");
});
test("two words nobody tied: a difference for one who takes untied words to differ, a gap for one who does not", () => {
  const A = base(), B = [claim("welcome", { kartṛ: ["hound"], karman: ["announcement"] })], dog = [claim("welcome", { kartṛ: ["dog"], karman: ["announcement"] })];
  assert.equal(S.judge(dog, B, who("FACT")).v, "not same"); assert.equal(S.judge(dog, B, who("FACT-OPEN")).v, "cannot tell"); assert.equal(S.judge(A, A, who("FACT-OPEN")).v, "same");
});
test("a tie: taken, refused, and unsaid", () => {
  const A = [claim("treat", { kartṛ: ["doctor"], karman: ["patient"] })], B = [claim("treat", { kartṛ: ["physician"], karman: ["patient"] })];
  assert.equal(S.judge(A, B, who("FACT")).v, "same");              // takes the dictionary
  assert.equal(S.judge(A, B, who("FACT-REFUSES")).v, "not same");   // refuses that meaning: a difference for them
  const s = S.judge(A, B, who("FACT-SILENT")); assert.equal(s.v, "same"); assert.equal(s.conditions.length, 1); assert.deepEqual(s.offered, [ID]); // same, if they take it
});
test("a phrase under a role counts for kāla and the rest, and for the doer only if they ask which one", () => {
  const A = [claim("welcome", { kartṛ: ["conservationist", "the"], karman: ["announcement"] })], B = [claim("welcome", { kartṛ: ["conservationist", "numerous"], karman: ["announcement"] })];
  assert.equal(S.judge(A, B, who("ACCOUNT")).v, "same"); assert.equal(S.judge(A, B, who("ACCOUNT-WHICH")).v, "not same");
});
test("with no counts the asker is as before: the year slips through and the swap is not same", () => {
  const w = who("AS-BEFORE"); assert.equal(w.counts, null);
  assert.equal(S.judge(base({ kāla: ["april", "2005"] }), base({ kāla: ["april", "1994"] }), w).v, "same");
  assert.equal(S.judge([claim("chase", { kartṛ: ["dog"], karman: ["cat"] })], [claim("chase", { kartṛ: ["cat"], karman: ["dog"] })], w).v, "not same");
});
test("the log before still answers as before, and the counted verdict is recorded", () => {
  const before = P.entries(h).length; assert.equal(who("FACT", 1).counts, null); assert.ok(who("FACT").counts.has("kāla"));
  say(P, h, "NEWCOMER", "counts:pred"); assert.equal(who("NEWCOMER", before).counts, null);
  const f = who("FACT"), v = S.judge(base({ kāla: ["april", "2005"] }), base({ kāla: ["april", "1994"] }), f);
  record(P, h, { id: "year", asker: f, verdict: v }); assert.deepEqual(P.entries(h).filter((e) => e.addr === "same:year:FACT").map((e) => e.kind), ["sameness_proposed", "sameness_test", "sameness_state"]);
});
test("sameness is still for someone", () => { assert.equal(S.judge(base(), base(), null).v, "refused"); });

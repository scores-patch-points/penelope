// sameness-when.test.mjs — the `when` slot: the dates the reader marked in a clause, compared as a set, under any role.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { claimsOf, makeSameness } from "./sameness.mjs";
import { personOf, say } from "./asker.mjs";
const P = await import(process.env.PHAROS_LIB ?? "../../pharos/lib/pharos.mjs");

const claim = (when, quantity = "", polarity = "affirm") => ({ pred: "take", polarity, when, roles: new Map([["kartṛ", { word: "dedication", name: false, which: "" }], ["karman", { word: "place", name: false, which: quantity }]]) });
const S = makeSameness({ slot: (a, b) => (a === b ? { v: "SAME" } : { v: "OPEN" }), rests: ["test"] });
const h = P.open("reading", { dir: mkdtempSync(join(tmpdir(), "same-when-")), writer: "penelope" });
const COUNTS = { TIMELINE: ["pred", "kāla", "when", "polarity"], FACT: ["pred", "kartṛ", "karman", "kāla", "rest", "polarity", "when"], ACCOUNT: ["pred", "kartṛ", "polarity"], LIBRARIAN: ["participants"], "TIMELINE-NOWHEN": ["pred", "kāla", "polarity"] };
for (const [who, slots] of Object.entries(COUNTS)) { for (const s of slots) say(P, h, who, `counts:${s}`); say(P, h, who, "stance:untied-differs"); }
const who = (n) => personOf(P.entries(h), n), verdicts = (A, B) => Object.fromEntries(Object.keys(COUNTS).map((n) => [n, S.judge([A], [B], who(n)).v]));

test("a changed year in the dates the clause names: the timeline and the fact-checker see it, the others do not, and a timeline that does not count `when` does not", () => {
  assert.deepEqual(verdicts(claim(["1955", "april"]), claim(["1944", "april"])), { TIMELINE: "not same", FACT: "not same", ACCOUNT: "same", LIBRARIAN: "same", "TIMELINE-NOWHEN": "same" });
});
test("a date on one side only is a difference; the same dates in another order are the same", () => {
  assert.equal(S.judge([claim(["1955"])], [claim([])], who("TIMELINE")).v, "not same");
  assert.equal(S.judge([claim(["1955", "april"])], [claim(["april", "1955"].sort())], who("TIMELINE")).v, "same");
});
test("a quantity that is not a date does not move the timeline (the digits slot's false positive)", () => {
  const a = claim([], "5.7 million"), b = claim([], "5.9 million");
  assert.equal(S.judge([a], [b], who("TIMELINE")).v, "same"); assert.equal(S.judge([a], [b], who("ACCOUNT")).v, "same");
});
test("an asker who says nothing about `when` is as before", () => { say(P, h, "OLD", "counts:pred"); say(P, h, "OLD", "stance:untied-differs"); assert.equal(S.judge([claim(["1955"])], [claim(["1944"])], who("OLD")).v, "same"); });
test("claimsOf: the dates marked on a node are read wherever it hangs (here under a doer), and only those", () => {
  const feat = (value) => [{ name: "Calendar", dim: "Calendar", value }], key = (k, lemma, upos, feats = []) => ({ key: k, lemma, upos, feats, markers: [] });
  const meaning = { nodes: [key("v", "take", "VERB"), key("a", "dedication", "NOUN"), key("m", "April", "PROPN", feat("Month")), key("y", "1955", "NUM", feat("Year")), key("q", "30", "NUM")], markers: [], arcs: [{ to: "v" }, { from: "v", to: "a", panini: "kartṛ" }, { from: "a", to: "q", panini: "sambandha" }, { from: "q", to: "m", panini: "sambandha" }, { from: "q", to: "y", panini: "sambandha" }] };
  const entries = [{ kind: "observation", id: "o1", addr: "o1", body: { source: "s" } }, { kind: "clause", addr: "s:c1", body: { observation: "o1", asserted: true, polarity: "affirm", meaning, key: "c1", source: "s" } }];
  const [c] = claimsOf(entries, "s"); assert.deepEqual(c.when, ["1955", "april"]);
});

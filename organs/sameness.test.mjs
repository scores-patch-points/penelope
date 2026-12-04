// sameness.test.mjs — for whom: the same two claims, different askers, each asker folded from a real pharos log. The ties are given by hand: no dictionary here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { claimsOf, makeSameness, record } from "./sameness.mjs";
import { personOf, say } from "./asker.mjs";
const P = await import(process.env.PHAROS_LIB ?? "../../pharos/lib/pharos.mjs");

const claim = (pred, doer, thing, polarity = "affirm", det = "a") => ({ pred, polarity, roles: new Map([["kartṛ", { word: doer, name: false, which: det }], ["karman", { word: thing, name: false, which: det }]]) });
const ID = "meaning:doctor:hand:physician";
const slot = (a, b) => (a === b ? { v: "SAME" } : [a, b].sort().join(" ") === "doctor physician" ? { v: "SAME-IF", options: [{ ids: [ID], text: "doctor: physician" }] } : { v: "OPEN" });
const S = makeSameness({ slot, rests: ["ties: given by hand in this test"] });
const A = [claim("buy", "physician", "car", "affirm", "the")], B = [claim("buy", "doctor", "car")];
const log = () => P.open("reading", { dir: mkdtempSync(join(tmpdir(), "same-")), writer: "penelope" });
const verdict = (h, who, upTo) => { const e = P.entries(h); return S.judge(A, B, personOf(upTo ? e.slice(0, upTo) : e, who)); };

test("sameness is for someone", () => { assert.equal(S.judge(A, B, null).v, "refused"); });

test("nobody's say gives a conditional same; accepting, refusing and trusting move it; the log before still answers as before", () => {
  const h = log();
  say(P, h, "N", "stance:other"); say(P, h, "W", ID); say(P, h, "R", ID, "deny"); say(P, h, "V", "trusts:W"); say(P, h, "X", "trusts:W"); say(P, h, "X", "trusts:R");
  const n = verdict(h, "N"); assert.equal(n.v, "same"); assert.equal(n.conditions.length, 1); assert.deepEqual(n.offered, [ID]);
  const w = verdict(h, "W"); assert.equal(w.v, "same"); assert.equal(w.conditions.length, 0);
  assert.equal(verdict(h, "R").v, "cannot tell");
  assert.equal(verdict(h, "V").v, "same");
  const x = verdict(h, "X"); assert.equal(x.v, "cannot tell"); assert.match(x.why, /disagree/);
  const before = P.entries(h).length; say(P, h, "W", ID, "deny");
  assert.equal(verdict(h, "V").v, "cannot tell", "V rests on W");
  assert.equal(verdict(h, "V", before).v, "same");
});

test("the standing 'takes dictionary' is outranked by a refusal; asking which one separates the and a", () => {
  const h = log(); say(P, h, "T", "stance:takes-dictionary"); say(P, h, "E", ID); say(P, h, "E", "asks:which-one");
  assert.equal(verdict(h, "T").v, "same"); say(P, h, "T", ID, "deny"); assert.equal(verdict(h, "T").v, "cannot tell");
  assert.equal(verdict(h, "E").v, "cannot tell");
});

test("a denial is not same; doer and thing exchanged is not same; an untied word is cannot tell", () => {
  const h = log(); say(P, h, "W", ID); const w = personOf(P.entries(h), "W");
  assert.equal(S.judge(A, [claim("buy", "doctor", "car", "deny")], w).v, "not same");
  assert.equal(S.judge([claim("chase", "dog", "cat")], [claim("chase", "cat", "dog")], w).v, "not same");
  assert.equal(S.judge(A, [claim("buy", "nurse", "car")], w).v, "cannot tell");
});

test("the verdict is recorded proposed, tested and landed; claims are read from the newest observation's meanings", () => {
  const h = log(); say(P, h, "W", ID); const who = personOf(P.entries(h), "W"), v = S.judge(A, B, who);
  record(P, h, { id: "t", asker: who, verdict: v });
  assert.deepEqual(P.entries(h).filter((e) => e.addr === "same:t:W").map((e) => e.kind), ["sameness_proposed", "sameness_test", "sameness_state"]);
  assert.deepEqual(claimsOf(P.entries(h), "source-a"), []);
});

// sameness-respects.test.mjs — what a claim commits to (force, frame, many) as slots an asker may count. The respects are given by hand: nothing here reads language.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { claimsOf, makeSameness, record } from "./sameness.mjs";
import { personOf, say } from "./asker.mjs";
const P = await handed("PHAROS_LIB");

const claim = ({ pred = "approve", polarity = "affirm", asserted = true, force = "stated", frame = "open", doers = "one", things = "one", bare = false } = {}) => ({ pred, polarity, asserted,
  roles: new Map([["kartṛ", { word: "council", name: false, which: "" }], ["karman", { word: "budget", name: false, which: "" }]]), ...(bare ? {} : { respects: { force, frame, many: { "kartṛ": doers, karman: things } } }) });
const S = makeSameness({ slot: (a, b) => (a === b ? { v: "SAME" } : { v: "OPEN" }) });
const h = P.open("reading", { dir: mkdtempSync(join(tmpdir(), "same-respects-")), writer: "penelope" }), OLD = ["pred", "kartṛ", "karman", "rest", "polarity"];
for (const [who, more] of Object.entries({ OLD: [], FULL: ["force", "frame", "many"], FRAME: ["frame"] })) for (const s of [...OLD, ...more]) say(P, h, who, `counts:${s}`);
say(P, h, "ANY", "stance:other");
const J = (a, b, who) => S.judge([].concat(a), [].concat(b), personOf(P.entries(h), who)), X = claim(), may = claim({ force: "unrealised", asserted: false }), told = claim({ frame: "framed", asserted: false }), sayer = { ...claim({ pred: "say" }), roles: new Map([["kartṛ", { word: "omar", name: true, which: "" }]]) };

test("each respect that differs is named, alone", () => {
  for (const [b, r] of [[may, "force"], [claim({ force: "asked" }), "force"], [[sayer, told], "frame"], [claim({ doers: "many" }), "many"], [claim({ things: "many" }), "many"], [claim({ polarity: "deny" }), "denied"]]) { const v = J(X, b, "FULL"); assert.equal(v.v, "not same"); assert.deepEqual(v.respects, [r]); }
  assert.deepEqual(J(X, claim({ polarity: "deny", force: "unrealised" }), "FULL").respects, ["denied", "force"]);
  assert.equal(J(X, claim(), "FULL").v, "same");
});
test("for whom: a respect the asker does not count is no difference to them", () => {
  assert.equal(J(X, may, "FRAME").v, "same"); assert.equal(J(X, claim({ things: "many" }), "FRAME").v, "same"); assert.deepEqual(J(X, told, "FRAME").respects, ["frame"]);
});
test("an asker who counts none is judged as before: an unasserted claim is not compared", () => {
  for (const who of ["OLD", "ANY"]) { assert.equal(J(X, may, who).v, "cannot tell"); assert.match(J(X, may, who).why, /no asserted claim/); assert.equal(J(X, claim({ things: "many" }), who).v, "same"); }
});
test("a counted respect nobody could read is a hole, never agreement", () => {
  assert.equal(J(X, claim({ force: null }), "FULL").v, "cannot tell"); assert.equal(J(claim({ bare: true }), claim({ bare: true }), "FULL").v, "cannot tell"); assert.equal(J(claim({ things: null }), claim({ things: null }), "FULL").v, "same", "the same word, unmarked on both sides");
});
test("claimsOf: an unasserted clause comes only when a reader offers it; our own saying never; a carrier fills no role; the verdict's respects land in the log", () => {
  const node = (key, lemma, upos) => ({ key, lemma, upos, feats: [], markers: [] }), meaning = { nodes: [node("n1", "approve", "VERB"), node("n2", "council", "NOUN"), node("n3", "say", "VERB")], markers: [], arcs: [{ from: null, to: "n1", rel: "root" }, { from: "n1", to: "n2", rel: "nsubj", panini: "kartṛ" }, { from: "n1", to: "n3", rel: "parataxis", panini: "vākya" }] };
  const c = (addr, gap) => ({ kind: "clause", addr, body: { observation: "o1", record: 0, asserted: false, polarity: "affirm", gaps: [{ gap }], meaning } });
  const E = [{ kind: "observation", id: "o1", addr: "o1", body: { source: "s", records: [{}] } }, c("c1", "embedded"), c("c2", "own_saying")], reads = () => ({ force: "stated", frame: "framed", many: {}, carriers: ["n3"] });
  assert.equal(claimsOf(E, "s").length, 0); assert.equal(claimsOf(E, "s", { respects: () => null }).length, 0);
  const got = claimsOf(E, "s", { respects: reads }); assert.equal(got.length, 1); assert.deepEqual([...got[0].roles.keys()], ["kartṛ"]);
  record(P, h, { id: "t", asker: personOf(P.entries(h), "FULL"), verdict: J(X, may, "FULL") });
  assert.deepEqual(P.entries(h).find((e) => e.kind === "sameness_test").body.respects, ["force"]);
});

// atms.test.mjs — the assumption-based TMS (de Kleer 1986): textbook cases, then "for whom" on the physician/doctor pair, then from log entries.
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeAtms, atmsFromEntries } from "./atms.mjs";

test("a conclusion holds exactly where all its supports hold", () => {
  const T = makeAtms(); T.assume("A"); T.assume("B"); T.justify("C", ["A", "B"]);
  assert.deepEqual(T.label("C"), [["A", "B"]]);
  assert.equal(T.holds("C", ["A", "B", "X"]).holds, true);
  assert.equal(T.holds("C", ["A"]).holds, false);
  assert.deepEqual(T.missing("C", ["A"]), [["B"]]);
});

test("two ways of supporting one conclusion are both kept, each minimal", () => {
  const T = makeAtms(); for (const a of ["A", "B", "C"]) T.assume(a);
  T.justify("D", ["A", "B"]); T.justify("D", ["C"]); T.justify("D", ["A", "B", "C"]);
  assert.deepEqual(T.label("D").sort(), [["A", "B"], ["C"]]);
});

test("a contradiction becomes a nogood and is removed from every label, never erased from the record of nodes", () => {
  const T = makeAtms(); for (const a of ["A", "B", "C"]) T.assume(a);
  T.justify("P", ["A", "B"]); T.justify("Q", ["B", "C"]);
  T.justify(T.FALSE, ["A", "B"], "they cannot both hold");
  assert.deepEqual(T.nogoods(), [["A", "B"]]);
  assert.deepEqual(T.label("P"), []);
  assert.deepEqual(T.label("Q"), [["B", "C"]]);
  assert.equal(T.holds("Q", ["A", "B", "C"]).holds, null, "a perspective containing a nogood is itself inconsistent, and is told so");
  assert.ok(T.nodes().includes("P"));
});

test("chains: what follows from a conclusion inherits its environments", () => {
  const T = makeAtms(); T.assume("A"); T.assume("B"); T.premise("rule");
  T.justify("C", ["A", "rule"]); T.justify("D", ["C", "B"]);
  assert.deepEqual(T.label("D"), [["A", "B"]]);
});

test("for whom: physician/doctor holds for the one who takes the meanings and told the car tie, and for nobody else", () => {
  const T = makeAtms();
  const W = ["takes:W:doctor#1", "takes:W:purchase#1", "told:W:car=automobile"].map((a) => T.assume(a));
  T.assume("takes:V:doctor#1"); T.assume("takes:V:purchase#1");
  T.justify("tie:doctor=physician", ["takes:W:doctor#1"]); T.justify("tie:doctor=physician", ["takes:V:doctor#1"]);
  T.justify("tie:buy=purchase", ["takes:W:purchase#1"]); T.justify("tie:buy=purchase", ["takes:V:purchase#1"]);
  T.justify("tie:car=automobile", ["told:W:car=automobile"]);
  T.justify("same:A,B", ["tie:doctor=physician", "tie:buy=purchase", "tie:car=automobile"]);
  const w = T.holds("same:A,B", W);
  assert.equal(w.holds, true);
  assert.deepEqual(w.under, ["takes:W:doctor#1", "takes:W:purchase#1", "told:W:car=automobile"]);
  const v = T.holds("same:A,B", ["takes:V:doctor#1", "takes:V:purchase#1"]);
  assert.equal(v.holds, false, "W's word does not bind V");
  assert.deepEqual(T.missing("same:A,B", ["takes:V:doctor#1", "takes:V:purchase#1"])[0], ["told:W:car=automobile"], "and V is told exactly what is missing");
});

test("from the log: sayings are assumptions, inferences justify, affirm and deny of one key are a nogood", () => {
  const E = [
    { id: "e1", kind: "clause", addr: "c1", body: { source: "clerk", key: "k1", polarity: "affirm", asserted: true, observation: "o1", record: 0 } },
    { id: "e2", kind: "clause", addr: "c2", body: { source: "neighbour", key: "k1", polarity: "deny", asserted: true, observation: "o2", record: 0 } },
    { id: "e3", kind: "clause", addr: "c3", body: { source: "clerk", key: "k2", polarity: "affirm", asserted: true, observation: "o1", record: 1 } },
    { id: "e4", kind: "inference", addr: "i1", body: { key: "k3", polarity: "affirm", supports: [{ premises: [{ key: "k1", polarity: "affirm" }, { key: "k2", polarity: "affirm" }] }] } },
    { id: "e5", kind: "retraction", addr: "r1", body: { observation: "o1", record: 1 } },
  ];
  const { atms: T, trustsAll } = atmsFromEntries(E);
  assert.deepEqual(T.nogoods(), [["said:clerk:e1", "said:neighbour:e2"]]);
  assert.equal(T.holds("claim:k1:affirm", trustsAll(["clerk"])).holds, true);
  assert.equal(T.holds("claim:k1:affirm", trustsAll(["neighbour"])).holds, false);
  assert.equal(T.holds("claim:k1:affirm", trustsAll(["clerk", "neighbour"])).holds, null, "trusting both sides of a contradiction is named, not resolved");
  assert.deepEqual(T.label("claim:k2:affirm"), [], "a retracted saying supports nothing");
  assert.equal(T.holds("claim:k3:affirm", trustsAll(["clerk"])).holds, false, "a conclusion resting on a retracted premise does not hold");
});

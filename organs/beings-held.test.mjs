import test from "node:test";
import assert from "node:assert/strict";
import { holdBeings } from "./beings-held.mjs";

const m = (entry, gender = null) => ({ entry, gender });

test("none is her default: a being is held only when it outweighs none", () => {
  const order = [m("k"), m("she")], offers = new Map([["she", ["k"]]]);
  const weak = holdBeings({ order, offers, score: () => ({ logs: [0], none: 0 }) });
  assert.equal(weak.revised.pointer.get("she"), undefined);
  const strong = holdBeings({ order, offers, score: () => ({ logs: [2], none: 0 }) });
  assert.equal(strong.revised.pointer.get("she"), "k");
});

test("a being's share is the sum over its mentions", () => {
  const order = [m("a"), m("a2"), m("b"), m("x")], offers = new Map([["x", ["b", "a2", "a"]]]), given = new Map([["a2", "a"]]);
  const out = holdBeings({ order, offers, given, score: () => ({ logs: [Math.log(3), Math.log(2), Math.log(2)], none: 0 }) });
  assert.equal(out.revised.pointer.get("x"), "a2", "two mentions of one being outweigh one stronger mention of another");
});

test("what is read later reopens an earlier join, and a join never supports itself", () => {
  const order = [m("kim"), m("lee"), m("it"), m("her", "Fem")], given = new Map([["her", "lee"]]);
  const offers = new Map([["it", ["lee", "kim"]]]);
  const seen = [];
  const score = (a, cands) => { seen.push(cands.map((c) => c.being.map((x) => x.entry).join("+"))); return { logs: cands.map((c) => (c.being.some((x) => x.gender === "Fem") ? -5 : c.b.entry === "lee" ? 1 : 0.5)), none: -10 }; };
  const out = holdBeings({ order, offers, given, score });
  assert.equal(out.first.pointer.get("it"), "lee");
  assert.equal(out.revised.pointer.get("it"), "kim");
  assert.ok(out.settled);
  assert.ok(seen.every((c) => c.every((being) => !being.includes("it"))));
});

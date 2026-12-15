import test from "node:test";
import assert from "node:assert/strict";
import { induceFor } from "./for-whom.mjs";

// Planted: three sorts of button, 30 of each, told apart only by what pressing them does. Under the errand "get it saved" the finishers and
// the dismissers differ (what is stored); under "see more of the form" they do not (both close it) and only the openers differ.
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const SORTS = { finish: { stored: "1", window: "gone", error: "no", opens: "no" }, dismiss: { stored: "0", window: "gone", error: "no", opens: "no" }, open: { stored: "0", window: "open", error: "no", opens: "yes" } };
function planted(seed = 3) {
  const r = rng(seed), rows = [], sortOf = new Map(); let at = 0;
  for (const [sort, base] of Object.entries(SORTS)) for (let i = 0; i < 30; i++) {
    const features = { ...base }; if (r() < 0.08) features.error = "yes";   // a little noise
    const entity = `${sort}-${["Save", "Done", "Cancel", "Close", "Next"][Math.floor(r() * 5)]}#${at}`;   // the label is only a name, never a feature
    rows.push({ entity, at: ++at, witness: `probe:${at % 7}`, features }); sortOf.set(entity, sort);
  }
  // the order the buttons were pressed in must say nothing about their sort (the module reads the position and the witness too)
  const order = rows.map((_x, i) => i + 1); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  rows.forEach((x, i) => { x.at = order[i]; x.witness = `probe:${Math.floor(r() * 7)}`; });
  return { rows, sortOf };
}
const mix = (kind, sortOf) => { const c = {}; for (const m of kind.members) c[sortOf.get(m)] = (c[sortOf.get(m)] || 0) + 1; return c; };
const share = (kind, sortOf, sort) => (mix(kind, sortOf)[sort] || 0) / kind.members.length;
const A = { who: "a person who has filled the form in", errand: "get this event saved", relevant: ["stored", "window", "error"] };
const B = { who: "a person looking round the form", errand: "see more of the form", relevant: ["window", "opens"] };

test("no induction without a for-whom, and no row without a position", () => {
  const { rows } = planted();
  assert.throws(() => induceFor(null, rows), /a kind is for someone/);
  assert.throws(() => induceFor({ who: "x", errand: "y", relevant: [] }, rows), /a kind is for someone/);
  assert.throws(() => induceFor(A, [{ entity: "a", features: { stored: "1" } }]), /no position/);
});

test("kinds are induced from what pressing does, each carrying the for-whom it is for", () => {
  const { rows, sortOf } = planted(), out = induceFor(A, rows);
  assert.ok(out.kinds.length >= 2, `kinds: ${out.kinds.length}`);
  for (const k of out.kinds) { assert.equal(k.forWhom.errand, A.errand); assert.equal(k.admissible, false); assert.equal(k.standing, "structural_kind_hypothesis"); }
  assert.ok(out.kinds.every((k) => Math.max(...Object.values(mix(k, sortOf))) / k.members.length >= 0.9), "each kind is of one sort");
  assert.ok(out.kinds.some((k) => share(k, sortOf, "finish") >= 0.9), "a finisher kind exists");
});

// a kind is its signature, the consequences its members share; the module lists only a capped sample of its members
const matches = (kind, features) => kind.signatures.every((sig) => { const at = sig.indexOf("="); return JSON.stringify(features[sig.slice(0, at)] ?? null) === sig.slice(at + 1); });
const kindsOf = (out, features) => out.kinds.filter((k) => matches(k, features)).map((k) => k.id);

test("the same buttons sort differently for another errand", () => {
  const { rows } = planted(), a = induceFor(A, rows), b = induceFor(B, rows);
  const fin = SORTS.finish, dis = SORTS.dismiss;
  assert.equal(kindsOf(a, fin).length, 1, "for A a finisher belongs to one kind");
  assert.notDeepEqual(kindsOf(a, fin), kindsOf(a, dis), "for A the finisher and the dismisser are different kinds");
  assert.deepEqual(kindsOf(b, fin), kindsOf(b, dis), "for B they are one kind: both close the form");
  assert.ok(kindsOf(b, fin).length === 1 && kindsOf(b, SORTS.open).length === 1 && kindsOf(b, fin)[0] !== kindsOf(b, SORTS.open)[0], "for B the openers are another");
});

test("a control that deals the consequences, order and witness across the instances forms no finisher kind", () => {
  const { rows, sortOf } = planted(), deal = (xs, s) => { const r = rng(s), d = [...xs]; for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
  const f = deal(rows.map((x) => x.features), 11), a = deal(rows.map((x) => x.at), 12), w = deal(rows.map((x) => x.witness), 13);
  const control = rows.map((x, i) => ({ entity: x.entity, at: a[i], witness: w[i], features: f[i] }));
  assert.ok(!induceFor(A, control).kinds.some((k) => share(k, sortOf, "finish") >= 0.9));
});

test("the same evidence gives the same kinds", () => {
  const { rows } = planted();
  assert.deepEqual(induceFor(A, rows).kinds.map((k) => [k.id, k.members.length]), induceFor(A, rows).kinds.map((k) => [k.id, k.members.length]));
});

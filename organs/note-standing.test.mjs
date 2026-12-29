// note-standing.test.mjs — Penelope's half. janus's entries are PLANTED BY HAND (she never imports him,
// rule 15): what she owes is a ruling over entries read by cell and kind. Needs PHAROS_LIB (no default).
import test from "node:test"; import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { standFrom, admitted, trustingWith, decide, whyRefused, admitBySurprise, errorRate, affirmers, STANDING_KINDS, DENIER } from "./note-standing.mjs";

const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const MEASURED = { on: "CD2CR train, 20,551 cross-document candidate pairs", split: "reused", stamp: "55fcf126bc3e844d5a76" };
function world() {
  const dir = mkdtempSync(join(tmpdir(), "note-standing-"));
  const j = P.open("beliefs", { dir, writer: "janus", members: false }), p = P.open("beliefs", { dir, writer: "penelope", members: false });
  for (const [k, c] of [["same_referent", "CON·Figure"], ["own_note", "SEG·Figure"]])
    P.weave(j, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell: c } });
  // planted, as janus writes them: a note each, then one DENY per clashing property
  const na = P.weave(j, { cell: "SEG·Figure", kind: "own_note", addr: "own_note:a", body: { ref: "a", upos: ["NOUN"], feats: { Number: ["Sing"] } } });
  const nb = P.weave(j, { cell: "SEG·Figure", kind: "own_note", addr: "own_note:b", body: { ref: "b", upos: ["VERB"], feats: { Number: ["Plur"] } } });
  const deny = (prop) => P.weave(j, { cell: "CON·Figure", kind: "same_referent", addr: `same:a~b:${DENIER}:${prop}`, of: [na.id, nb.id], body: { a: "a", b: "b", by: `${DENIER}:${prop}`, polarity: "deny" } });
  deny("Number"); deny("upos");
  P.weave(j, { cell: "CON·Figure", kind: "same_referent", addr: "same:a~b:a-proposer", body: { a: "a", b: "b", by: "a-proposer", polarity: "affirm" } });
  return { dir, j, p, entries: () => P.entries(p) };
}

function wider({ contest = true } = {}) {
  const w = world();
  for (const [x, y] of Array.from({ length: 40 }, (_, i) => [`x${i}`, `y${i}`]))
    P.weave(w.j, { cell: "CON·Figure", kind: "same_referent", addr: `same:${x}~${y}:a-proposer`, body: { a: x, b: y, by: "a-proposer", polarity: "affirm" } });
  if (!contest) for (const e of P.entries(w.j).filter((e) => e.kind === "same_referent" && e.body.by === "a-proposer" && e.body.a === "a"))
    P.weave(w.j, { cell: "CON·Figure", kind: "same_referent", addr: `same:a~b:a-proposer`, body: { a: "a", b: "b", by: "a-proposer", polarity: "deny" } });
  return w;
}

test("with NO standing, nothing is admitted and the ruling is what it would have been", needs, () => {
  const w = world();
  assert.deepEqual([...admitted(w.entries())], []);
  assert.deepEqual(trustingWith(w.entries(), ["a-proposer"]), ["a-proposer"]);
  assert.equal(decide(w.entries(), { trusting: ["a-proposer"] }).pair("a", "b").state, "held",
    "an unmeasured note must never quietly decide anything");
});

test("an admitted property rules: the same log now refuses the pair", needs, () => {
  const w = world();
  standFrom(P, w.p, { property: "Number", admitted: true, measured: MEASURED });
  const es = P.entries(w.p);   // ONE read of the shared log: it holds every writer, so concatenating handles double-counts
  assert.deepEqual([...admitted(es)], ["Number"]);
  assert.equal(decide(es, { trusting: ["a-proposer"] }).pair("a", "b").state, "contested",
    "a trusted proposer affirms and a trusted note denies: contested, never silently dropped");
  assert.equal(decide(es, { trusting: [] }).pair("a", "b").state, "refused");
});

test("a property may be admitted while another is not, so one reading of the log is not every reading", needs, () => {
  const w = world();
  standFrom(P, w.p, { property: "Number", admitted: true, measured: MEASURED });
  standFrom(P, w.p, { property: "upos", admitted: false, measured: MEASURED });
  const es = P.entries(w.p);   // ONE read of the shared log: it holds every writer, so concatenating handles double-counts
  assert.deepEqual([...admitted(es)].sort(), ["Number"]);
  assert.deepEqual(trustingWith(es).sort(), [`${DENIER}:Number`]);
});

test("the latest standing wins, and nothing earlier is erased", needs, () => {
  const w = world();
  standFrom(P, w.p, { property: "Number", admitted: true, measured: MEASURED });
  standFrom(P, w.p, { property: "Number", admitted: false, measured: { ...MEASURED, stamp: "later" } });
  const es = P.entries(w.p);   // ONE read of the shared log: it holds every writer, so concatenating handles double-counts
  assert.deepEqual([...admitted(es)], []);
  assert.equal(es.filter((e) => e.kind === "note_standing").length, 2, "a revision is a new entry, never an overwrite");
});

test("a refusal can be said aloud: which property stands against the pair, by name", needs, () => {
  const w = world();
  standFrom(P, w.p, { property: "Number", admitted: true, measured: MEASURED });
  const es = P.entries(w.p);   // ONE read of the shared log: it holds every writer, so concatenating handles double-counts
  const why = whyRefused(decide(es, {}), "a", "b");
  assert.equal(why.state, "refused");
  assert.deepEqual(why.against.map((x) => x.property), ["Number"]);
});

test("a standing with no evidence is refused, not written (rule 6)", needs, () => {
  const w = world();
  assert.throws(() => standFrom(P, w.p, { property: "Number", admitted: true }), /missing on, split, stamp/);
  assert.throws(() => standFrom(P, w.p, { property: "Number", admitted: true, measured: { on: "x" } }), /missing split, stamp/);
  assert.equal(P.entries(w.p).filter((e) => e.kind === "note_standing").length, 0);
});

test("the standing lands at EVA·Pattern", needs, () => {
  const w = world();
  const e = standFrom(P, w.p, { property: "Number", admitted: true, measured: MEASURED });
  assert.equal(e.cell, STANDING_KINDS.note_standing);
  assert.equal(STANDING_KINDS.note_standing, "EVA·Pattern");
});

test("admission needs a seed and a surprise function it is handed: Penelope does not compute surprise", needs, () => {
  const w = world();
  assert.throws(() => admitBySurprise(P, w.p, { property: "Number", entries: w.entries(), seed: "s" }), /surpriseUnder/);
  assert.throws(() => admitBySurprise(P, w.p, { property: "Number", entries: w.entries(), surpriseUnder: () => 1 }), /seed/);
});

test("a property that says nothing is not admitted, and says so", needs, () => {
  const w = world();
  const r = admitBySurprise(P, w.p, { property: "Gender", entries: w.entries(), surpriseUnder: () => 1, seed: "s" });
  assert.equal(r.admitted, false); assert.equal(r.gap, "says_nothing");
});

test("with no room to deal, the null is empty and nothing is admitted", needs, () => {
  const w = world();   // one pair in the pool, and Number denies it: a shuffle cannot differ
  const r = admitBySurprise(P, w.p, { property: "Number", entries: w.entries(), surpriseUnder: () => 1, seed: "s" });
  assert.equal(r.admitted, false); assert.equal(r.gap, "no_room_to_deal");
});

test("error is the signal: a denial the record contests is counted, not hidden", needs, () => {
  const w = world();   // a-proposer affirms a~b; the Number denier denies it
  const e = errorRate(w.entries(), { property: "Number" });
  assert.equal(e.denied, 1); assert.equal(e.contested, 1); assert.equal(e.rate, 1);
  assert.deepEqual(affirmers(w.entries()), ["a-proposer"]);
});

test("a property contested more often than not cannot be admitted, however well it predicts", needs, () => {
  const w = wider();   // enough pairs that the null is real
  const r = admitBySurprise(P, w.p, { property: "Number", entries: w.entries(), surpriseUnder: () => 0, seed: "s" });
  assert.equal(r.arguedWith, true);
  assert.equal(r.admitted, false);
  assert.equal(r.why, "contested more often than not");
});

test("admitted only by beating EVERY deal: tying the shuffles is not evidence", needs, () => {
  const w = wider({ contest: false });
  const flat = admitBySurprise(P, w.p, { property: "Number", entries: w.entries(), surpriseUnder: () => 5, seed: "s" });
  assert.equal(flat.admitted, false, "equal surprise under real and shuffled denials carries nothing");
  assert.equal(flat.why, "did not beat every deal");
  const w2 = wider({ contest: false });
  // a second pair this property denies, so a shuffle must hit BOTH to tie: ~1 in 780 a deal, 20 deals
  P.weave(w2.j, { cell: "CON·Figure", kind: "same_referent", addr: `same:x1~y1:${DENIER}:Number`,
    body: { a: "x1", b: "y1", by: `${DENIER}:Number`, polarity: "deny" } });
  const real = new Set(["a\u0000b", "x1\u0000y1"]);
  const better = admitBySurprise(P, w2.p, { property: "Number", entries: w2.entries(),
    surpriseUnder: (pairs) => pairs.length === real.size && pairs.every(([x, y]) => real.has(`${x}\u0000${y}`)) ? 1 : 9, seed: "s" });
  assert.equal(better.admitted, true);
  assert.ok(better.measured.surprise.real < better.measured.surprise.dealtBest);
  assert.match(better.measured.split, /exploratory/);
});

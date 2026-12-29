// said-calls.test.mjs — HER CALL REACHING WHAT SHE SAYS. A pair is proposed, a note on each thing alone stands against it, she calls it FOR SOMEONE
// (decide-step), and the clause whose reading uses that referent carries the call with the rule, whom she did not follow, and what would reopen it.
// janus's entries are planted by hand (she imports no other part, rule 15). Needs PHAROS_LIB (no default).
import test from "node:test"; import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { callsFor } from "./said.mjs";
import { standFrom, DENIER } from "./note-standing.mjs";

const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const MEASURED = { on: "CD2CR train, 20,551 cross-document candidate pairs", split: "reused", stamp: "55fcf126bc3e844d5a76" };

// a clause as janus writes one: referents and roles, no word in the structure (aliases.mjs split)
const clause = (...refs) => ({ kind: "clause", body: { meaning: { nodes: refs.map((r, i) => ({ key: `n${i}`, upos: "NOUN", referent: r })), markers: [], arcs: [] } } });

function world() {
  const dir = mkdtempSync(join(tmpdir(), "said-calls-"));
  const j = P.open("beliefs", { dir, writer: "janus", members: false }), p = P.open("beliefs", { dir, writer: "penelope", members: false });
  for (const [k, c] of [["same_referent", "CON·Figure"], ["own_note", "SEG·Figure"]])
    P.weave(j, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell: c } });
  const na = P.weave(j, { cell: "SEG·Figure", kind: "own_note", addr: "own_note:r1", body: { ref: "r1", upos: ["NOUN"], feats: { Number: ["Sing"] } } });
  const nb = P.weave(j, { cell: "SEG·Figure", kind: "own_note", addr: "own_note:r2", body: { ref: "r2", upos: ["NOUN"], feats: { Number: ["Plur"] } } });
  P.weave(j, { cell: "CON·Figure", kind: "same_referent", addr: `same:r1~r2:${DENIER}:Number`, of: [na.id, nb.id],
    body: { a: "r1", b: "r2", by: `${DENIER}:Number`, polarity: "deny" } });
  P.weave(j, { cell: "CON·Figure", kind: "same_referent", addr: "same:r1~r2:a-proposer", body: { a: "r1", b: "r2", by: "a-proposer", polarity: "affirm" } });
  standFrom(P, p, { property: "Number", admitted: true, measured: MEASURED, by: "penelope" });
  return { dir, j, p, entries: () => P.entries(p) };
}

// her call written as decide-step writes it. Planted here rather than imported so this test needs nothing but the log.
const call = (p, { pair, forWhom, state, called, rule, setAside = [], reopens = null }) => {
  if (!P.hasKind(p, "penelope.same_call")) P.weave(p, { cell: "DEF·Figure", kind: "kind", addr: "kind:penelope.same_call", body: { name: "penelope.same_call", cell: "EVA·Figure" } });
  return P.weave(p, { cell: "EVA·Figure", kind: "penelope.same_call", addr: `same_call:${[...pair].sort().join("~")}:${forWhom}`,
    body: { pair: [...pair].sort(), for: forWhom, state, called, rule, under: [], set_aside: setAside, reopens_if: reopens } });
};

test("the call reaches the clause that uses that referent, with its rule and what would reopen it", needs, () => {
  const w = world();
  call(w.p, { pair: ["r1", "r2"], forWhom: "ada", state: "contested", called: "other",
    rule: "a note on each thing alone stands against it (Number)", setAside: [{ by: "a-proposer", id: "x" }],
    reopens: "a standing is withdrawn from that property, or a witness names the two as one" });
  const got = callsFor({ entries: w.entries(), clause: clause("r1", "r9"), source: "ada" });
  assert.equal(got.length, 1, "a clause that uses r1 must carry the call about r1");
  assert.equal(got[0].called, "other");
  assert.equal(got[0].state, "contested");
  assert.deepEqual(got[0].pair, ["r1", "r2"]);
  assert.deepEqual(got[0].setAside, ["a-proposer"], "whom she did not follow is named in the reply, not only on the log");
  assert.match(got[0].reopensIf, /withdrawn|witness/, "a call she cannot be argued out of is not a call");
  assert.ok(got[0].rule, "the rule she called under is said");
});

test("a clause that uses neither referent carries nothing", needs, () => {
  const w = world();
  call(w.p, { pair: ["r1", "r2"], forWhom: "ada", state: "contested", called: "other", rule: "a note stands against it" });
  assert.deepEqual(callsFor({ entries: w.entries(), clause: clause("r7", "r8"), source: "ada" }), []);
});

test("THERE IS NO VIEW FROM NOWHERE: another person's call is not carried into this asker's reply", needs, () => {
  const w = world();
  call(w.p, { pair: ["r1", "r2"], forWhom: "bob", state: "contested", called: "other", rule: "bob trusts the denier" });
  assert.deepEqual(callsFor({ entries: w.entries(), clause: clause("r1"), source: "ada" }), [],
    "a call made for one perspective is not evidence in another's reply");
  assert.equal(callsFor({ entries: w.entries(), clause: clause("r1"), source: "bob" }).length, 1);
});

test("her own call, made as herself, is carried to whoever is asking", needs, () => {
  const w = world();
  call(w.p, { pair: ["r1", "r2"], forWhom: "penelope", state: "contested", called: "none", rule: "she declines rather than guess" });
  const got = callsFor({ entries: w.entries(), clause: clause("r2"), source: "ada" });
  assert.equal(got.length, 1);
  assert.equal(got[0].called, "none", "declining is a real outcome and is said, not hidden");
  assert.equal(got[0].for, "penelope");
});

test("a later call at the same address supersedes, and only the later one is said (rule 11)", needs, () => {
  const w = world();
  call(w.p, { pair: ["r1", "r2"], forWhom: "ada", state: "contested", called: "other", rule: "the note stands" });
  call(w.p, { pair: ["r1", "r2"], forWhom: "ada", state: "contested", called: "none", rule: "the standing was withdrawn, so nothing decides it" });
  const got = callsFor({ entries: w.entries(), clause: clause("r1"), source: "ada" });
  assert.equal(got.length, 1, "a revision is a new entry, not a second voice in the reply");
  assert.equal(got[0].called, "none");
});

test("a clause whose reading carries no referent asks for nothing", needs, () => {
  const w = world();
  call(w.p, { pair: ["r1", "r2"], forWhom: "ada", state: "contested", called: "other", rule: "the note stands" });
  assert.deepEqual(callsFor({ entries: w.entries(), clause: { kind: "clause", body: { meaning: { nodes: [{ key: "n0", upos: "NOUN" }], markers: [], arcs: [] } } }, source: "ada" }), []);
  assert.deepEqual(callsFor({ entries: w.entries(), clause: null, source: "ada" }), []);
});

test("a held pair never reaches a reply, because she wrote no call for it", needs, () => {
  const w = world(); // nothing calls: decide-step writes no entry where reason settled it
  assert.deepEqual(callsFor({ entries: w.entries(), clause: clause("r1", "r2"), source: "ada" }), [],
    "where reason settled it, the reply says janus's verdict and not a call of hers over the top of it");
});

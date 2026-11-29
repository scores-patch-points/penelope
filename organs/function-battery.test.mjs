// organs/function-battery.test.mjs — FUNCTION-LEVEL tests for organs that had no test that imports them (janus/khora kernel).
// Rows of the reasoning taxonomy (janus priors/reasoning-taxonomy.json): M2 obligation, N2 declared absence, M5 scoped kind, R2 contest, D2 composition.
// Each probe: seeded fixtures, a gold written here from the organ's own DOCUMENTED rule (a reimplementation, so it checks the organ against its docstring,
// not against an outside giver), and a control built to fail that shows the gold can tell a wrong organ from the right one.
// EXPLORATORY: fixtures generated here, nothing held out. Sibling checkouts are reached only through kernel-reach; with khora absent every test SKIPS.
// Run: node --test organs/function-battery.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { kernelImport, kernelHas } from "./kernel-reach.mjs";

const skip = kernelHas("khora", "native/kernel/contest.js") ? false : "khora-absent";
const T = (name, fn) => test(name, { skip }, fn);
const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const K = (rel) => kernelImport("zenodotus", "native/" + rel);

// ───────────────────────────── M2 — obligation: an injunction persists until discharged ─────────────────────────────
T("M2 obligation: carryObligations adds one to every open obligation and leaves a discharged one alone (500 seeded folds)", async () => {
  const O = await K("kernel/obligations.js");
  const r = lcg(1);
  const DONE = new Set(["resolved", "closed", "superseded"]);
  const carryGold = (f) => (f.obligations ?? []).map((o) => DONE.has(o.status) ? o : { ...o, persistence: (o.persistence ?? 0) + 1 });
  let checked = 0;
  for (let i = 0; i < 500; i += 1) {
    const n = Math.floor(r() * 8);
    const obligations = Array.from({ length: n }, (_, j) => O.obligation({ id: `o${j}`, distinction: `d${j}`, persistence: Math.floor(r() * 6), status: pick(r, ["open", "open", "resolved", "closed", "superseded"]) }));
    const fold = { obligations };
    assert.deepEqual(O.carryObligations(fold), carryGold(fold));
    const twice = O.carryObligations({ obligations: O.carryObligations(fold) });
    obligations.forEach((o, j) => assert.equal(twice[j].persistence, o.persistence + (DONE.has(o.status) ? 0 : 2)));
    checked += n;
  }
  assert.ok(checked > 1000, "enough obligations were exercised: " + checked);
  assert.deepEqual(O.carryObligations({}), [], "no fold, no obligations");
});
T("M2 control: an organ that carries a discharged obligation as well disagrees with the gold, so the gold can tell", async () => {
  const O = await K("kernel/obligations.js");
  const wrong = (f) => (f.obligations ?? []).map((o) => ({ ...o, persistence: (o.persistence ?? 0) + 1 }));
  const fold = { obligations: [O.obligation({ id: "a", distinction: "x", status: "resolved" })] };
  assert.notDeepEqual(wrong(fold), O.carryObligations(fold));
});
T("M2 open and resolve land as operations that name the obligation; an obligation without an id is refused", async () => {
  const O = await K("kernel/obligations.js");
  const ob = O.obligation({ id: "ob1", distinction: "pay", grounds: ["g1", "g2"], consequences: ["c1"] });
  const open = O.openObligation(ob, { witness: "w1" });
  assert.equal(open.payload.action, "obligation"); assert.deepEqual(open.outputs, ["ob1"]); assert.deepEqual(open.inputs, ["g1", "g2"]);
  const done = O.resolveObligation("ob1", { witness: "w2" });
  assert.equal(done.payload.action, "resolve-obligation"); assert.equal(done.payload.status, "resolved"); assert.deepEqual(done.inputs, ["ob1"]);
  assert.throws(() => O.obligation({ distinction: "x" }), TypeError);
});

// ───────────────────────────── N2 — completion: a declared absence is a value, not a gap ─────────────────────────────
T("N2 absence: every expected-but-unfilled role is a NUL, and nothing else is (500 seeded acts)", async () => {
  const C = await K("kernel/completion.js");
  const r = lcg(2); const ROLES = ["agent", "patient", "instrument", "locus", "time", "cause"];
  let nul = 0;
  for (let i = 0; i < 500; i += 1) {
    const expected = ROLES.filter(() => r() < 0.6); if (!expected.length) expected.push("agent");
    const filled = {}; for (const role of [...ROLES, "extra"]) if (r() < 0.4) filled[role] = `v${Math.floor(r() * 9)}`;
    const { act, absences } = C.declareAct({ id: `a${i}`, at: i, schema: "gift", expectedRoles: expected, filled });
    assert.deepEqual(absences.map((a) => a.role), expected.filter((x) => !(x in filled)), "exactly expected minus filled, in the schema's order");
    for (const a of absences) { assert.equal(a.op, "NUL"); assert.equal(a.actId, `a${i}`); assert.equal(a.forSchema, "gift"); assert.equal(a.at, i); }
    assert.ok(!absences.some((a) => a.role === "extra"), "a filled role outside the schema is no absence");
    assert.deepEqual(act.filled, filled); nul += absences.length;
  }
  assert.ok(nul > 300, "absences were exercised: " + nul);
  assert.equal(C.declareAct({ id: "z", at: 0, schema: "s", expectedRoles: ["a"], filled: { a: 1 } }).absences.length, 0, "nothing absent, nothing declared");
});
T("N2 candidates: only EARLIER acts of the SAME schema that filled the role; never the future, never another schema (500 seeded)", async () => {
  const C = await K("kernel/completion.js");
  const r = lcg(3); let hits = 0;
  for (let i = 0; i < 500; i += 1) {
    const at = 5 + Math.floor(r() * 10);
    const { absences } = C.declareAct({ id: "now", at, schema: "gift", expectedRoles: ["agent", "patient"], filled: { agent: "me" } });
    const abs = absences[0]; assert.equal(abs.role, "patient");
    const prior = Array.from({ length: Math.floor(r() * 9) }, (_, j) => ({ id: `p${j}`, schema: pick(r, ["gift", "gift", "sale"]), at: Math.floor(r() * 20), filled: r() < 0.7 ? { patient: `book${j}` } : { agent: "x" } }));
    const gold = prior.filter((p) => p.schema === "gift" && p.at < at && "patient" in p.filled).map((p) => p.id);
    assert.deepEqual(C.candidatesFor(abs, prior).map((c) => c.id), gold); hits += gold.length;
  }
  assert.ok(hits > 0, "candidates were exercised: " + hits); // the count is reported, not gated: no hand-set threshold
});
T("N2 resolve: a bound verdict carries the winner's value; any refusal carries null and still names what it leaned toward", async () => {
  const C = await K("kernel/completion.js");
  const { absences } = C.declareAct({ id: "now", at: 9, schema: "gift", expectedRoles: ["patient"], filled: {} });
  const cands = [{ id: "p1", at: 1, value: "book" }, { id: "p2", at: 2, value: "pen" }];
  const dial = { minActivation: 0.2, minMargin: 0.1, contestedMargin: 0.3 };
  const bound = C.resolveAbsence(absences[0], cands, { scores: new Map([["p1", 0.9], ["p2", 0.2]]), ...dial });
  assert.equal(bound.verdict, "bound"); assert.equal(bound.value, "book"); assert.equal(bound.id, "p1");
  const tie = C.resolveAbsence(absences[0], cands, { scores: new Map([["p1", 0.5], ["p2", 0.49]]), ...dial });
  assert.notEqual(tie.verdict, "bound"); assert.equal(tie.value, null); assert.equal(tie.id, null); assert.equal(tie.leaning, "book", "the refusal still discloses its lean");
  assert.throws(() => C.declareAct({ id: "x", at: NaN, schema: "s", expectedRoles: ["a"] }), TypeError);
  assert.throws(() => C.declareAct({ id: "x", at: 1, schema: "s", expectedRoles: [] }), TypeError);
});

// ───────────────────────────── M5 — scoped kind: bound within its quantifier's scope ─────────────────────────────
T("M5 scope: a pattern is a candidate only inside the scope it was minted in, however alike the key (500 seeded)", async () => {
  const S = await K("kernel/scoped-kind.js");
  const r = lcg(4); let same = 0, leaked = 0;
  for (let i = 0; i < 500; i += 1) {
    const kinds = Array.from({ length: Math.floor(r() * 9) }, (_, j) => S.mintScopedKind({ id: `k${j}`, at: j, scope: pick(r, ["every-farmer-1", "every-farmer-2", "some-donkey"]), key: pick(r, ["donkey", "donkey", "cart"]) }));
    for (const scope of ["every-farmer-1", "every-farmer-2", "some-donkey", "nowhere"]) {
      const got = S.candidatesInScope(scope, kinds).map((k) => k.id), gold = kinds.filter((k) => k.scope === scope).map((k) => k.id);
      assert.deepEqual(got, gold); same += gold.length;
      if (S.candidatesInScope(scope, kinds).some((k) => k.scope !== scope)) leaked += 1;
    }
  }
  assert.ok(same > 500 && leaked === 0);
  assert.throws(() => S.mintScopedKind({ id: "a", at: 1, scope: null, key: "x" }), TypeError, "an unscoped bound variable is not a bound variable");
  assert.throws(() => S.mintScopedKind({ id: "a", at: 1, scope: "s" }), TypeError);
});
T("M5 resolve: the winner's key is returned inside its scope; the same key in another scope is a different candidate set", async () => {
  const S = await K("kernel/scoped-kind.js");
  const a = S.mintScopedKind({ id: "a", at: 1, scope: "S1", key: "donkey" }), b = S.mintScopedKind({ id: "b", at: 2, scope: "S2", key: "donkey" });
  const dial = { minActivation: 0.2, minMargin: 0.1, contestedMargin: 0.3 };
  const res = S.resolveInScope("S1", S.candidatesInScope("S1", [a, b]), { scores: new Map([["a", 0.8]]), ...dial });
  assert.equal(res.verdict, "bound"); assert.equal(res.key, "donkey"); assert.equal(res.scope, "S1");
  assert.deepEqual(S.candidatesInScope("S1", [a, b]).map((k) => k.id), ["a"]); assert.deepEqual(S.candidatesInScope("S2", [a, b]).map((k) => k.id), ["b"]);
});

// ───────────────────────────── R2 — contest: co-presence raises the bar, never lowers it ─────────────────────────────
function contestGold({ scores, coPresent, minActivation, minMargin, contestedMargin, admissible }) {
  const keep = admissible ?? (() => true);
  const ranked = [...scores.entries()].filter(([id]) => keep(id)).sort((a, b) => b[1] - a[1]);
  const contested = [...(coPresent ?? [])].filter((id) => keep(id));
  if (!ranked.length) return { verdict: "no_candidate", id: null };
  const [topId, top] = ranked[0];
  if (top < minActivation) return { verdict: "below_floor", id: topId };
  const second = ranked[1]?.[1] ?? 0, margin = top > 0 ? (top - second) / top : 0;
  const bar = contested.length ? contestedMargin : minMargin;
  if (margin < bar) return { verdict: contested.length ? "contested_no_margin" : "no_margin", id: topId };
  return { verdict: "bound", id: topId };
}
T("R2 contest: adjudicate agrees with the rule its docstring states on 2,000 seeded frames; every verdict kind is reached", async () => {
  const { adjudicate } = await K("kernel/contest.js");
  const r = lcg(5); const seen = new Set();
  for (let i = 0; i < 2000; i += 1) {
    const ids = ["a", "b", "c", "d", "e", "f"].slice(0, Math.floor(r() * 7));
    const scores = new Map(ids.map((id) => [id, Math.round(r() * 100) / 100]));
    const minMargin = Math.round(r() * 30) / 100, contestedMargin = Math.min(1, minMargin + Math.round(r() * 40) / 100);
    const args = { scores, coPresent: ids.filter(() => r() < 0.3), minActivation: Math.round(r() * 40) / 100, minMargin, contestedMargin, admissible: r() < 0.3 ? (id) => id !== "a" : undefined };
    const got = adjudicate(args), gold = contestGold(args);
    assert.equal(got.verdict, gold.verdict, JSON.stringify({ i, got: got.verdict, gold: gold.verdict }));
    assert.equal(got.id, gold.id); seen.add(got.verdict);
  }
  assert.deepEqual([...seen].sort(), ["below_floor", "bound", "contested_no_margin", "no_candidate", "no_margin"]);
});
T("R2 contest: a competitor in the frame never turns a refusal into a binding (monotone), and the dials are never defaulted", async () => {
  const { adjudicate } = await K("kernel/contest.js");
  const r = lcg(6);
  for (let i = 0; i < 1000; i += 1) {
    const scores = new Map(["a", "b", "c"].map((id) => [id, Math.round(r() * 100) / 100]));
    const d = { minActivation: 0.1, minMargin: 0.1, contestedMargin: 0.1 + Math.round(r() * 50) / 100 };
    const alone = adjudicate({ scores, coPresent: [], ...d }), crowded = adjudicate({ scores, coPresent: ["b"], ...d });
    if (alone.verdict !== "bound") assert.notEqual(crowded.verdict, "bound", "co-presence cannot make a refusal easier");
  }
  assert.throws(() => adjudicate({ scores: new Map(), minMargin: 0.1, contestedMargin: 0.2 }), TypeError, "minActivation is declared");
  assert.throws(() => adjudicate({ scores: new Map(), minActivation: 0, minMargin: 0.3, contestedMargin: 0.1 }), RangeError, "a contested frame is never the easier case");
});
T("R2 control: the veto the organ replaced (refuse any frame with a competitor) disagrees with the gold, so the gold can tell", async () => {
  const { adjudicate } = await K("kernel/contest.js");
  const args = { scores: new Map([["a", 0.9], ["b", 0.1]]), coPresent: ["b"], minActivation: 0.2, minMargin: 0.1, contestedMargin: 0.3 };
  assert.equal(adjudicate(args).verdict, "bound", "a clear lead binds over a competitor");
  const veto = (x) => x.coPresent.length ? { verdict: "refused" } : contestGold(x);
  assert.notEqual(veto(args).verdict, adjudicate(args).verdict);
});

// ───────────────────────────── D2 — composition of different relations (the Tarski calculus of relations) ─────────────────────────────
T("D2 composition: parent then parent yields grandparent, and nothing else, on 300 seeded forests; no giver, no composition", async () => {
  const [{ createReactionSubstrate }, { hyperedge }, { createHyperlexicon, giveHyperlexiconAffordance }] = await Promise.all([K("kernel/reaction.js"), K("kernel/hypergraph.js"), K("kernel/hyperlexicon.js")]);
  const r = lcg(7);
  const edgesOf = (pairs) => pairs.map(([p, c], i) => hyperedge({ id: `e${i}`, relation: "parent", witness: `w${i}`,
    participants: [{ ref: p, standing: "referent", identity: "ledger", display: p, role: null }, { ref: c, standing: "referent", identity: "ledger", display: c, role: null }], meta: { noteId: `n${i}` } }));
  const settle = (pairs, withRule) => {
    let hl = createHyperlexicon();
    if (withRule) hl = giveHyperlexiconAffordance(hl, { left: "parent", right: "parent", giver: "owner:fixture", witnesses: [], meta: { chemistry: true, yields: "grandparent", basis: "parent then parent is grandparent" } });
    return createReactionSubstrate({ entries: edgesOf(pairs), hyperlexicon: hl, window: null }).settle({ cue: null, floor: null, maxSteps: 12 });
  };
  let products = 0;
  for (let i = 0; i < 300; i += 1) {
    const n = 3 + Math.floor(r() * 6), names = Array.from({ length: n }, (_, j) => `p${j}`);
    const pairs = []; for (let a = 0; a < n; a += 1) for (let b = a + 1; b < n; b += 1) if (r() < 0.3) pairs.push([names[a], names[b]]);
    const gold = new Set(); for (const [p, x] of pairs) for (const [y, c] of pairs) if (x === y) gold.add(`${p}|${c}`);
    const got = new Set(settle(pairs, true).derived.filter((d) => d.relation === "grandparent").map((d) => `${d.from}|${d.to}`));
    assert.deepEqual([...got].sort(), [...gold].sort(), JSON.stringify(pairs));
    assert.equal(settle(pairs, false).derived.length, 0, "no giver, no composition"); products += gold.size;
  }
  assert.ok(products > 100, "products were exercised: " + products);
  assert.throws(() => giveHyperlexiconAffordance(createHyperlexicon(), { left: "parent", right: "parent" }), TypeError, "an affordance names its giver");
});

// ───────────────────────────── R1 — refutation by consequence (kernel level; DS-1/DS-2 reached it only through the whole pipeline) ─────────────────────────────
// EXHAUSTIVE, not sampled: every digraph on 4 nodes with at least 2 edges (4,083). The CYCLE gold is an independent DFS. The UNIQUENESS rule is NOT written in
// the organ's docstring: it was INFERRED by enumerating the organ's behaviour (successors-only and predecessors-only each agree on 3,935 of 4,083; "either" on all),
// then pinned here. So the uniqueness half pins behaviour; it does not independently confirm intent.
T("R1 refutation: 'cycle' exactly when a cycle exists, 'uniqueness' exactly when a node has two successors or two predecessors, over all 4,083 digraphs on 4 nodes", async () => {
  const [R, H] = await Promise.all([K("kernel/refutation.js"), K("kernel/hypergraph.js")]);
  const names = ["a", "b", "c", "d"], slots = []; for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) if (i !== j) slots.push([i, j]);
  const edgesOf = (ps) => ps.map(([p, c], i) => H.hyperedge({ id: "e" + i, relation: "r", witness: "w" + i,
    participants: [{ ref: names[p], standing: "referent", identity: "ledger", display: names[p], role: null }, { ref: names[c], standing: "referent", identity: "ledger", display: names[c], role: null }], meta: {} }));
  const hasCycle = (ps) => { const adj = names.map(() => []); ps.forEach(([a, b]) => adj[a].push(b)); const st = names.map(() => 0);
    const dfs = (u) => { st[u] = 1; for (const v of adj[u]) { if (st[v] === 1) return true; if (st[v] === 0 && dfs(v)) return true; } st[u] = 2; return false; };
    return names.some((_, u) => st[u] === 0 && dfs(u)); };
  const maxDeg = (ps, k) => { const m = {}; ps.forEach((e) => { m[e[k]] = (m[e[k]] || 0) + 1; }); return Math.max(0, ...Object.values(m)); };
  let graphs = 0, cyc = 0, uni = 0, onlyOut = 0, onlyIn = 0;
  for (let m = 0; m < (1 << slots.length); m += 1) {
    const ps = slots.filter((_, k) => (m >> k) & 1); if (ps.length < 2) continue;
    const res = R.refuteRelation(edgesOf(ps), "r", { expectUnique: true, cycleLimit: 3 });
    const gc = hasCycle(ps), gu = maxDeg(ps, 0) >= 2 || maxDeg(ps, 1) >= 2;
    assert.equal(res.reasons.includes("cycle"), gc, "cycle: " + JSON.stringify(ps)); assert.equal(res.reasons.includes("uniqueness"), gu, "uniqueness: " + JSON.stringify(ps));
    assert.equal(res.refuted, res.reasons.length > 0);
    graphs += 1; cyc += gc ? 1 : 0; uni += gu ? 1 : 0;
    if (res.reasons.includes("uniqueness") === (maxDeg(ps, 0) >= 2)) onlyOut += 1; if (res.reasons.includes("uniqueness") === (maxDeg(ps, 1) >= 2)) onlyIn += 1;
    if (!gu) assert.ok(!R.refuteRelation(edgesOf(ps), "r", { expectUnique: false }).reasons.includes("uniqueness"));
  }
  assert.equal(graphs, 4083); assert.ok(cyc > 1000 && uni > 1000, `both reasons were exercised: cycle ${cyc}, uniqueness ${uni}`);
  assert.ok(onlyOut < graphs && onlyIn < graphs, "CONTROL: a gold keyed on successors alone, or predecessors alone, disagrees with the organ, so the gold can tell");
  assert.throws(() => R.refuteRelation([], undefined), TypeError, "the relation is declared, never inferred");
});

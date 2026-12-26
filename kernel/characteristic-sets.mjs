// penelope/kernel/characteristic-sets.mjs — which things of one population are of a kind because they show the same marks: things with the very same set of marks stand together
// (characteristic sets, Neumann and Moerkotte 2011), and a set joins the best-supported wider one that holds all of it (emergent schemas, Pham, Passing, Erling and Boncz 2015); two
// wider ones with equal support are an ambiguous join, refused and counted. MOVED to penelope from Zenodotus native/kernel/kind-functional-induction.js (its characteristicSetKinds, at
// 1707f698), the bodies unchanged, so the same marks and seed give the same kinds: forming kinds is hers. Zenodotus still holds the older file, for its own old evals only.
// THE LINE IS DEALT, AND IT KNOWS A SEARCH WAS MADE: the whole procedure is run again on redealt marks (each mark as common, each thing with as many marks as before; one dealt twice to
// a thing falls together). A kind stands only if its support, over what the deals give that same set on average plus one, beats the largest such value of nearly every deal.
import { stableHash, createSeededRng, shuffled } from "./rng.mjs";

function csRoots(sigsOf) {
  const groups = new Map();
  for (const [id, sigs] of sigsOf) {
    if (!sigs.size) continue;
    const key = [...sigs].sort().join("\u0001");
    if (!groups.has(key)) groups.set(key, { key, sigs, members: [] });
    groups.get(key).members.push(id);
  }
  const list = [...groups.values()].sort((a, b) => a.sigs.size - b.sigs.size || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const parent = new Map(list.map((g) => [g.key, g.key]));
  const find = (k) => { while (parent.get(k) !== k) k = parent.get(k); return k; };
  const support = new Map(list.map((g) => [g.key, g.members.length]));
  let refusedAmbiguous = 0;
  for (const g of list) {
    let best = null, bestSupport = -1, tied = false;
    for (const h of list) {
      if (h.sigs.size <= g.sigs.size) continue;
      let sub = true; for (const s of g.sigs) if (!h.sigs.has(s)) { sub = false; break; }
      if (!sub) continue;
      const root = find(h.key); const n = support.get(root);
      if (root === best) continue;
      if (n > bestSupport) { best = root; bestSupport = n; tied = false; } else if (n === bestSupport) tied = true;
    }
    if (best == null) continue;
    if (tied) { refusedAmbiguous += 1; continue; }
    const root = find(g.key); if (root === best) continue;
    parent.set(root, best); support.set(best, support.get(best) + support.get(root));
  }
  const roots = new Map();
  for (const g of list) { const r = find(g.key); if (!roots.has(r)) roots.set(r, { schema: groups.get(r).sigs, members: [] }); roots.get(r).members.push(...g.members); }
  return { roots: [...roots.values()], refusedAmbiguous };
}

export function characteristicSetKinds(features, { draws, alpha, seed, population = "cs" } = {}) {
  if (!Number.isInteger(draws) || draws < 1 || !(alpha > 0 && alpha < 1) || seed == null) throw new TypeError("characteristic-sets: draws, alpha and seed must be declared");
  const sigsOf = new Map([...features].map(([id, m]) => [id, new Set(m.keys())]));
  const observed = csRoots(sigsOf);
  const pairs = []; for (const [id, sigs] of sigsOf) for (const s of sigs) pairs.push([id, s]);
  const schemaKey = (r) => [...r.schema].sort().join("\u0001");
  const drawRoots = [];
  for (let d = 0; d < draws; d += 1) {
    const col = shuffled(pairs.map((p) => p[1]), createSeededRng({ seed, population, purpose: `cs-redeal-${d}` }));
    const redealt = new Map([...sigsOf.keys()].map((id) => [id, new Set()]));
    pairs.forEach(([id], i) => redealt.get(id).add(col[i]));
    drawRoots.push(csRoots(redealt).roots.map((r) => [schemaKey(r), r.members.length]));
  }
  // The null's own expected support for each schema, then each draw's LARGEST
  // support-over-expectation: a kind is surprising for how much more often its
  // relations co-occur than their frequencies alone make them, never for being
  // big because its relations are common.
  const expected = new Map();
  for (const roots of drawRoots) for (const [k, n] of roots) expected.set(k, (expected.get(k) ?? 0) + n / draws);
  const lift = (k, n) => n / ((expected.get(k) ?? 0) + 1);
  const maxima = drawRoots.map((roots) => Math.max(0, ...roots.map(([k, n]) => lift(k, n)))).sort((a, b) => a - b);
  const kinds = [], unlicensed = [];
  for (const r of observed.roots) {
    const n = r.members.length, k = schemaKey(r), l = lift(k, n);
    const p = (maxima.filter((x) => x >= l).length + 1) / (draws + 1);
    const schema = [...r.schema].sort();
    const row = { kindKey: `kind:cs:${stableHash(schema.join("|"))}`, memberRefs: r.members.sort(), structuralSignatures: schema, field: { stable: true, bindingEnergy: null }, support: n, expectedUnderNull: +(expected.get(k) ?? 0).toFixed(3), lift: +l.toFixed(3), p };
    if (n >= 2 && p <= alpha) kinds.push(row); else unlicensed.push({ support: n, lift: +l.toFixed(3), p, schemaSize: schema.length });
  }
  return { candidates: kinds, diagnostics: { method: "characteristic-sets", groups: observed.roots.length, licensed: kinds.length, refusedAmbiguous: observed.refusedAmbiguous, nullLargestLift: { median: +maxima[Math.floor(draws / 2)].toFixed(3), max: +maxima[draws - 1].toFixed(3) }, draws, alpha, unlicensedRoots: unlicensed.length } };
}

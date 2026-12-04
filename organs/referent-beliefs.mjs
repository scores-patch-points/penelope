// penelope/organs/referent-beliefs.mjs — "THESE TWO REFERENTS ARE ONE", for someone, at a cursor. janus records sayings (`same_referent`); nothing here edits a
// claim. Folding backwards: what is held NOW is applied to every claim, the earlier ones too; at an earlier cursor they read as they did then.
//   held        a trusted source affirms the pair and none trusted denies it (each source's latest saying)
//   contested   both
//   SAMENESS DOES NOT CHAIN BY ITSELF. A = B and B = C only SUGGEST A = C. Penelope may test A against C herself, with a test handed in; if it passes she says so,
//   resting on the two pairs, and her saying stands only while they do. Measured on CorefUD GUM dev (exploratory, gold): two-step pairs 33% right, those
//   passing a direct test 55%; whether the chain adds beyond that test was not settled.
//   DECLARED: her chain sayings count for those who trust "penelope"; a claim is compared by roles, parts of speech, referents and negation, not tense.
export const PENELOPE = "penelope";
export const CHAIN_KINDS = Object.freeze({ chain_test: "EVA·Figure" });
const pairKey = (a, b) => [a, b].sort().join("~");

/** sameFor(entries, { trusting, upTo }) -> { same(a, b), pair(a, b), held: [[a, b]], saidPairs } */
export function sameFor(entries, { trusting = null, upTo = null } = {}) {
  const seen = upTo == null ? entries : entries.slice(0, upTo), latest = new Map();
  for (const e of seen) if (e.kind === "same_referent" && (!trusting || trusting.includes(e.body.by))) latest.set(`${pairKey(e.body.a, e.body.b)}\u0000${e.body.by}`, { ...e.body, id: e.id });
  const says = new Map(); for (const s of latest.values()) { const k = pairKey(s.a, s.b); (says.get(k) ?? says.set(k, []).get(k)).push(s); }
  const memo = new Map();
  const pair = (k, through = new Set()) => {
    if (memo.has(k)) return memo.get(k);
    if (through.has(k)) return { state: "unsaid", under: [] };   // a saying cannot rest on itself
    // a saying with premises counts only while every pair it rests on is held
    const live = (says.get(k) ?? []).filter((s) => !s.premises || s.premises.every((p) => pair(p, new Set([...through, k])).state === "held"));
    const yes = live.filter((s) => s.polarity === "affirm"), no = live.filter((s) => s.polarity === "deny");
    const out = { state: yes.length && no.length ? "contested" : yes.length ? "held" : no.length ? "refused" : "unsaid", under: [...yes, ...no].map((s) => ({ by: s.by, id: s.id })) };
    if (!through.size) memo.set(k, out);
    return out;
  };
  const held = [...says.keys()].filter((k) => pair(k).state === "held").map((k) => k.split("~"));
  return { pair: (a, b) => pair(pairKey(a, b)), same: (a, b) => a === b || pair(pairKey(a, b)).state === "held", held };
}

/** suggestions(view) -> [{ a, c, premises }] : pairs two held steps apart about which nothing stands yet */
export function suggestions(view) {
  const next = new Map(); for (const [a, b] of view.held) { (next.get(a) ?? next.set(a, []).get(a)).push(b); (next.get(b) ?? next.set(b, []).get(b)).push(a); }
  const out = new Map();
  for (const [b, ns] of next) for (const a of ns) for (const c of ns) if (a < c && view.pair(a, c).state === "unsaid") out.set(pairKey(a, c), { a, c, premises: [pairKey(a, b), pairKey(b, c)] });
  return [...out.values()];
}

/** concludeChains(P, h, { test, trusting }) -> tries each suggestion once on the same premises. test(a, c) -> { passes, why }. Writes her test, and her saying if it passed. */
export function concludeChains(P, h, { test, trusting = null }) {
  const entries = P.entries(h), view = sameFor(entries, { trusting }), tried = new Set(entries.filter((e) => e.kind === "chain_test").map((e) => `${e.body.pair} ${e.body.premises.join(" ")}`)), done = [];
  for (const s of suggestions(view)) {
    const k = pairKey(s.a, s.c); if (tried.has(`${k} ${s.premises.join(" ")}`)) continue;
    for (const [kind, cell] of [["chain_test", CHAIN_KINDS.chain_test], ["same_referent", "CON·Figure"]]) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
    const r = test(s.a, s.c), of = s.premises.flatMap((p) => view.pair(...p.split("~")).under.map((u) => u.id));
    const t = P.weave(h, { cell: CHAIN_KINDS.chain_test, kind: "chain_test", addr: `chain:${k}`, of, body: { pair: k, premises: s.premises, passes: !!r.passes, why: r.why ?? null } });
    if (r.passes) P.weave(h, { cell: "CON·Figure", kind: "same_referent", addr: `same:${k}:${PENELOPE}`, of: [t.id ?? t], body: { a: s.a, b: s.c, by: PENELOPE, polarity: "affirm", premises: s.premises } });
    done.push({ ...s, passes: !!r.passes });
  }
  return done;
}

const negated = (c) => [...c.nodes, ...(c.markers ?? [])].some((n) => (n.feats ?? []).some((f) => f.name === "Polarity" && f.value === "Neg"));
/** sameClaim(x, y, same, { polarity }) -> do two claims say the same of the same referents, role by role? No word is read. With polarity false, a claim and
 *  its denial meet (they are about one thing, on two sides). */
export function sameClaim(x, y, same, { polarity = true } = {}) {
  const shape = (c) => { const at = new Map(c.nodes.map((n) => [n.key, n])); return { at, root: c.arcs.find((a) => !a.from)?.to, out: (k) => c.arcs.filter((a) => a.from === k) }; };
  const X = shape(x), Y = shape(y);
  const meet = (p, q) => { const n = X.at.get(p), m = Y.at.get(q); if (!n || !m || n.upos !== m.upos || !same(n.referent, m.referent)) return false;
    const left = X.out(p), right = [...Y.out(q)]; if (left.length !== right.length) return false;
    return left.every((a) => { const i = right.findIndex((b) => (a.karaka ?? a.rel) === (b.karaka ?? b.rel) && meet(a.to, b.to)); if (i < 0) return false; right.splice(i, 1); return true; }); };
  return (!polarity || negated(x) === negated(y)) && meet(X.root, Y.root);
}

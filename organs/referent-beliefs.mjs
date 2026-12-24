// penelope/organs/referent-beliefs.mjs — "THESE TWO REFERENTS ARE ONE", for someone, at a cursor. janus records sayings (`same_referent`); nothing here edits a
// claim. Folding backwards: what is held NOW is applied to every claim, the earlier ones too; at an earlier cursor they read as they did then.
//   held        a trusted source affirms the pair and none trusted denies it (each source's latest saying)
//   contested   both
//   SAMENESS DOES NOT CHAIN BY ITSELF. A = B and B = C only SUGGEST A = C. Penelope may test A against C herself, with a test handed in; if it passes she says so,
//   resting on the two pairs, and her saying stands only while they do. Measured on CorefUD GUM dev (exploratory, gold): two-step pairs 33% right, those
//   passing a direct test 55%; whether the chain adds beyond that test was not settled.
//   DECLARED: her chain sayings count for those who trust "penelope"; a claim is compared by roles, parts of speech, referents and negation, not tense.
//   LEVELS (measured, dmd-at-forwhom Rounds 20 to 22): a saying may carry `level` and `grain` (a position of the kernel's cube, respects.js: CON·<grain>@<level>). With `level`, only that
//   level's sayings count and a chain's premises are read at the same level, so sameness cannot chain across levels; with none, every saying is pooled, as before. A saying with no level
//   is never guessed into one (unless the caller reads it FLAT, below). mergeCells / mergeVerdict hand the merge to the kernel as cells a perspective cares about.
//   A FLAT "same" IS THE PERSON LEVEL: asked "are these the same?" with no level named, readers answered at the person level on 16 of 16 mixed pairs, and pooled levels read as a conflict
//   on exactly the pairs where each source was right at its own level (8 of 16; on real text, 91 pooled conflicts and none per level). So `flat: true` counts the sayings at `level` and
//   the unleveled ones, and leaves out those at any other level. With no leveled saying in the log it reads exactly as before.
export const PENELOPE = "penelope";
export const CHAIN_KINDS = Object.freeze({ chain_test: "EVA·Figure" });
/** DECLARED, typed in: the level a flat reading of sameness takes (the owner's level order is mention < person < role; the order is not ruled by the canon, so this is a declared reading, not a finding about it). */
export const FLAT_LEVEL = "person";
const pairKey = (a, b) => [a, b].sort().join("~");

/** sameFor(entries, { trusting, upTo, level, grain, flat }) -> { same(a, b), pair(a, b), held: [[a, b]], levels(a, b), unleveled(a, b) }. flat: with a `level`, unleveled sayings count too. */
export function sameFor(entries, { trusting = null, upTo = null, level = null, grain = null, flat = false } = {}) {
  const seen = upTo == null ? entries : entries.slice(0, upTo), latest = new Map(), unlevelled = new Map();
  for (const e of seen) if (e.kind === "same_referent" && (!trusting || trusting.includes(e.body.by))) {
    if (level != null && e.body.level == null && !flat) { unlevelled.set(`${pairKey(e.body.a, e.body.b)}\u0000${e.body.by}`, true); continue; }   // never guessed into a level
    if (level != null && e.body.level != null && e.body.level !== level) continue;
    if (grain != null && (e.body.grain ?? "Figure") !== grain) continue;
    latest.set(`${pairKey(e.body.a, e.body.b)}\u0000${e.body.by}`, { ...e.body, id: e.id });
  }
  const says = new Map(); for (const s of latest.values()) { const k = pairKey(s.a, s.b); (says.get(k) ?? says.set(k, []).get(k)).push(s); }
  const memo = new Map();
  const pair = (k, through = new Set()) => {
    if (memo.has(k)) return memo.get(k);
    if (through.has(k)) return { state: "unsaid", under: [] };   // a saying cannot rest on itself
    // a saying with premises counts only while every pair it rests on is held
    const live = (says.get(k) ?? []).filter((s) => !s.premises || s.premises.every((p) => pair(p, new Set([...through, k])).state === "held"));
    const yes = live.filter((s) => s.polarity === "affirm"), no = live.filter((s) => s.polarity === "deny");
    const out = { state: yes.length && no.length ? "contested" : yes.length ? "held" : no.length ? "refused" : "unsaid", under: [...yes, ...no].map((s) => ({ by: s.by, id: s.id })), levels: [...new Set((says.get(k) ?? []).map((s) => s.level ?? "(none)"))].sort() };
    if (!through.size) memo.set(k, out);
    return out;
  };
  const held = [...says.keys()].filter((k) => pair(k).state === "held").map((k) => k.split("~"));
  const unleveled = (a, b) => { const k = pairKey(a, b); return level != null && !flat ? [...unlevelled.keys()].filter((x) => x.startsWith(`${k}\u0000`)).length : (says.get(k) ?? []).filter((x) => x.level == null).length; };
  return { pair: (a, b) => pair(pairKey(a, b)), same: (a, b) => a === b || pair(pairKey(a, b)).state === "held", held, levels: (a, b) => pair(pairKey(a, b)).levels, unleveled };
}

/** mergeCells(entries, { a, b, trusting, upTo, cells: [{ level, grain }], rests: { "CON·Figure@person": [cellKeys] }, nullFor(level, grain) }) -> kernel cells (respects.js) CON·<grain>@<level> for the pair:
 *  same when that level's view holds it, other when it refuses it, gap when it is contested or nothing is said. The warrant is who said it; the null is the caller's (none: a same or other is refused by the kernel). */
export function mergeCells(entries, { a, b, trusting = null, upTo = null, cells = [], rests = {}, nullFor = () => null } = {}) {
  return cells.map(({ level, grain = "Figure" }) => {
    const p = sameFor(entries, { trusting, upTo, level, grain }).pair(a, b), key = `CON·${grain}@${level}`, outcome = p.state === "held" ? "same" : p.state === "refused" ? "other" : "gap";
    return { op: "CON", grain, level, outcome, warrant: p.under.length ? `said by ${p.under.map((u) => `${u.by} (${u.id})`).join(", ")}` : null, null: outcome === "gap" ? null : nullFor(level, grain) ?? null, because: p.state === "contested" ? `those trusted disagree at ${level}` : p.state === "unsaid" ? `nothing said at ${level}` : null, rests: rests[key] ?? [] };
  });
}

/** mergeVerdict(R, entries, asker, { a, b, cells, rests, nullFor, below, upTo }) -> R.verdictFor(profile, asker.cares): R is the kernel's makeRespects({ levels }) handed in; `below` are cells the caller holds at lower levels
 *  (a mention admitted, say). The perspective's verdict is derived from the cells it cares about (asker.cares), never stored. */
export function mergeVerdict(R, entries, asker, { a, b, cells = [], rests = {}, nullFor = () => null, below = [], upTo = null } = {}) {
  return R.verdictFor([...below, ...mergeCells(entries, { a, b, trusting: asker.trusted, upTo, cells, rests, nullFor })], asker.cares ?? []);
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
  const entries = P.entries(h), view = sameFor(entries, { trusting, level: FLAT_LEVEL, flat: true }), tried = new Set(entries.filter((e) => e.kind === "chain_test").map((e) => `${e.body.pair} ${e.body.premises.join(" ")}`)), done = [];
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

// penelope/organs/recognise.mjs — IS IT THE SAME TISSUE? Pure (no log, no clock, no file). Two tissues formed from different reading are the same when each is the
// other's best match by WHERE THEY FIRE on strands neither was formed on, and the match beats a dealt line. No name, word or feature string is compared, and no
// hash of a recipe: a recipe changes when more is read. Likeness = minus the log of the exact chance of that much overlap (organs/form.mjs `over`).
// THE LINE is the larger of: the top likeness found when every tissue's firing marks are dealt inside each text (each text keeps its count; seeded), and the log of
// the number of pairs tried. TYPED, declared (nexus rule 13): the number of deals (20 unless handed in); a tissue needs two firings to be matched at all.
import { over, dealer } from "./form.mjs";

function pairsOf(A, B, N, hit) { const inv = new Map(); B.forEach((b, j) => { for (const u of b.at) { let l = inv.get(u); if (!l) inv.set(u, (l = [])); l.push(j); } }); const cnt = new Uint32Array(B.length); let n = 0;
  A.forEach((a, i) => { const touched = []; for (const u of a.at) for (const j of inv.get(u) ?? []) if (cnt[j]++ === 0) touched.push(j); for (const j of touched) { const k = cnt[j]; cnt[j] = 0; n++; hit(i, j, k, over(N, a.at.length, B[j].at.length, k)); } }); return n; }
/**
 * recognise(A, B, { N, textOf, seed, deals, label }) -> { same: [{ a, b, k, score }], line, dealtTop, pairs, counted }
 *   A, B: [{ id, at: [strand number] }] where each tissue fires among N strands; textOf: [strand number -> its text]. Tissues firing on fewer than two strands are not counted.
 */
export function recognise(A, B, { N, textOf, seed, deals = 20, label = "" } = {}) { if (!seed) throw new TypeError("typed gap: the line is dealt: a seed is needed"); if (!textOf || textOf.length !== N) throw new TypeError("typed gap: which text each strand is of is needed (the deal is inside texts)");
  const a = A.filter((x) => x.at.length >= 2), b = B.filter((x) => x.at.length >= 2), inText = new Map(); for (let u = 0; u < N; u++) (inText.get(textOf[u]) ?? inText.set(textOf[u], []).get(textOf[u])).push(u);
  const r = dealer(`${seed}|recognise|${label}`), dealt = (x) => { const by = new Map(), at = []; for (const u of x.at) by.set(textOf[u], (by.get(textOf[u]) ?? 0) + 1); for (const [t, c] of by) { const pool = inText.get(t), got = new Set(); while (got.size < c) got.add(pool[Math.floor(r() * pool.length)]); at.push(...got); } return { id: x.id, at }; };
  let dealtTop = 0; for (let d = 0; d < deals; d++) pairsOf(a.map(dealt), b.map(dealt), N, (i, j, k, s) => { if (s > dealtTop) dealtTop = s; });
  const bestA = new Map(), bestB = new Map(), better = (s, id, had) => !had || s > had.score || (s === had.score && id < had.id);
  const pairs = pairsOf(a, b, N, (i, j, k, s) => { if (better(s, b[j].id, bestA.get(i))) bestA.set(i, { j, k, score: s, id: b[j].id }); if (better(s, a[i].id, bestB.get(j))) bestB.set(j, { i, score: s, id: a[i].id }); });
  const line = Math.max(dealtTop, Math.log(Math.max(2, pairs))), same = []; for (const [i, x] of bestA) if (x.score > line && bestB.get(x.j).i === i) same.push({ a: a[i].id, b: b[x.j].id, k: x.k, score: +x.score.toFixed(4) });
  return { same: same.sort((x, y) => (x.a < y.a ? -1 : 1)), line: +line.toFixed(4), dealtTop: +dealtTop.toFixed(4), pairs, counted: a.length }; }
/** oneBearer(same) -> true when no tissue on either side is in two pairs: one id, one tissue */
export const oneBearer = (same) => new Set(same.map((x) => x.a)).size === same.length && new Set(same.map((x) => x.b)).size === same.length;
/** sameFeatures(x, y): the comparator that goes by NAMES: every cut of each shares a feature name with a cut of the other */
export const sameFeatures = (x, y) => x.cuts.length === y.cuts.length && x.cuts.every((c) => y.cuts.some((d) => c.names.some((n) => d.names.includes(n)))) && y.cuts.every((d) => x.cuts.some((c) => c.names.some((n) => d.names.includes(n))));

// penelope/organs/form.mjs — THE FORMING PASS, pure (no log, no clock, no file).
//   STRAND  one thing met. It carries features.
//   CUT     the strands one feature lifts apart from the rest (SEG). Two features that lift the same strands are the same cut.
//   JOIN    two cuts that coincide beyond a dealt null (CON): their overlap is less likely than the most unlikely overlap found when every cut is dealt to random
//           strands (a seeded deal; score = minus the log of the exact chance). The line is never below the log of the number of pairs tried.
//   TISSUE  the strands that carry both cuts of a join (SYN): a formed group that beat the null. This is what older files call a neuron.
// A TISSUE EARNS ITS PLACE BY THE DIFFERENCE IT MAKES. Joins are taken strongest first, and one is kept only when more of what it accounts for (a strand carrying a cut)
// is new than is already accounted for by tissues kept before it. So the number kept is bounded by what was met, never by a count typed in.
// AN ID IS THE HASH OF A RECIPE (how the thing formed): a cut's id is the hash of the strand ids it lifts; a tissue's id is the hash of its cuts' ids. No feature
// name, word or label enters an id or an ordering.
// WHAT IS AND IS NOT SHOWN (three held-out rounds, 2026-12-25): what forms beats a block-dealt control and walks down to passages. Completing a hidden part from
// tissues did NOT beat plain counting, at the grain of clause features or of who fills which role. Nothing on main forms tissues or reads them; this pass is here
// because organs/reform.mjs needs it.
// THE NULL ACROSS TEXTS (`groupOf`, round four). Dealt over all strands, two words that live in one text coincide whatever they fill: a text's own vocabulary
// forms. When the caller says which text a strand was met in, each cut keeps its count IN EVERY TEXT: the score of a join is minus the log of the exact chance of
// an overlap that large when each cut falls on random strands of its own texts (per-text chances, convolved over the texts both cuts are in), the line is the
// largest score over seeded deals made inside each text, and a join is kept only if it still clears the line with its strongest text left out. So a tissue must
// hold across texts. Without `groupOf` the pass is as it was, byte for byte.
// Measured on spent text (round four, 2026-12-25; word-grain fillings of 1,080 texts): 146 content tissues form against 4,364 under the old null, every one resting
// on two or more texts; text whose fillers were dealt inside each text forms none (the old null: thousands); a pairing planted ten times in one text does not form,
// one planted once in each of eight texts does (so a pairing must be met in about eight texts to form at that size). It is the stricter null, not a better
// completer: on held text its tissues and the old null's both score as plain counting does.
import { createHash } from "node:crypto";

export const idOf = (s) => "n" + createHash("sha256").update(s).digest("hex").slice(0, 16);
/** a seeded generator (mulberry32 over the first 8 hex of sha256 of the label) */
export function dealer(seedStr) { let a = parseInt(createHash("sha256").update(seedStr).digest("hex").slice(0, 8), 16) >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const LF = [0]; const lf = (n) => { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }; const lc = (n, k) => lf(n) - lf(k) - lf(n - k);
const lse = (t) => { let m = -Infinity; for (const x of t) if (x > m) m = x; if (m === -Infinity) return -Infinity; let s = 0; for (const x of t) s += Math.exp(x - m); return m + Math.log(s); };
/** minus log of the exact chance that two sets of sizes a and b among N share k or more */
export function over(N, a, b, k) { const den = lc(N, b), t = []; for (let i = k; i <= Math.min(a, b); i++) { if (b - i > N - a) continue; t.push(lc(a, i) + lc(N - a, b - i) - den); } const v = -lse(t); return v > 0 ? v : 0; }
/** BOUND: a set covering more than this share starts no join (it is ambient: ground, not figure). HALF: a join needs half of the smaller set inside the overlap.
 *  Both are typed in: a typed gap (nexus rule 13), not derived. */
export const BOUND = 0.3, HALF = 0.5;
const dealt = (r, size, N) => { const s = new Set(); while (s.size < size) s.add(Math.floor(r() * N)); return [...s]; };

/** every pair of sets (lists of positions among N) that share 2 or more and half of the smaller: calls hit(i, j, k). Returns pairs tried */
function coincide(lists, N, hit, allow = null, bound = BOUND, half = HALF) { const maxSet = Math.floor(bound * N), inv = new Map(); lists.forEach((c, i) => { if (c.length < 2 || c.length > maxSet) return; for (const u of c) { let l = inv.get(u); if (!l) inv.set(u, (l = [])); l.push(i); } });
  const cnt = new Uint32Array(lists.length); let pairs = 0;
  for (let i = 0; i < lists.length; i++) { const a = lists[i]; if (a.length < 2 || a.length > maxSet) continue; const touched = []; for (const u of a) for (const j of inv.get(u) ?? []) { if (j <= i) continue; if (cnt[j]++ === 0) touched.push(j); }
    for (const j of touched) { const k = cnt[j]; cnt[j] = 0; if (k < 2 || k < half * Math.min(a.length, lists[j].length) || (allow && !allow(i, j))) continue; pairs++; hit(i, j, k); } }
  return pairs; }

/** DEALS: how many seeded deals inside each text set the line when the caller names the texts. Typed in (nexus rule 13). */
export const DEALS = 5;
/** the largest exponent a sum of per-text chances allows (a lower bound of the score), for a chance smaller than a double holds. terms: [n, a, b] */
function bounded(terms, k) { const at = (th) => { let d = -k, v = th * k; for (const [n, a, b] of terms) { const w = [], xs = []; for (let x = Math.max(0, a + b - n); x <= Math.min(a, b); x++) { w.push(lc(a, x) + lc(n - a, b - x) - lc(n, b) + th * x); xs.push(x); } const m = lse(w); let mean = 0; w.forEach((y, i) => { mean += xs[i] * Math.exp(y - m); }); d += mean; v -= m; } return [d, v]; };
  let lo = 0, hi = 64; if (at(hi)[0] < 0) return at(hi)[1]; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (at(mid)[0] < 0) lo = mid; else hi = mid; } return Math.max(0, at(lo)[1]); }
/** minus the log of the exact chance that sets with these per-text counts share k or more, each falling on random strands of its own text. terms: [n, a, b] for
 *  every text both are in. An overlap at or under what the counts expect scores 0. */
export function overWithin(terms, k) { if (k <= 0) return 0; let e = 0, most = 0; for (const [n, a, b] of terms) { e += (a * b) / n; most += Math.min(a, b); } if (k <= e || most < k) return most < k ? Infinity : 0;
  let P = new Float64Array(k + 1), Q = new Float64Array(k + 1), hi = 0; P[0] = 1;
  for (const [n, a, b] of terms) { Q.fill(0, 0, Math.min(k, hi + Math.min(a, b)) + 1); Q[k] = P[k]; const lo = Math.max(0, a + b - n), mx = Math.min(a, b), den = lc(n, b);
    for (let x = lo; x <= mx; x++) { const q = Math.exp(lc(a, x) + lc(n - a, b - x) - den); if (q === 0) continue; for (let s = 0; s <= hi && s < k; s++) { const p = P[s]; if (p === 0) continue; const to = s + x >= k ? k : s + x; Q[to] += p * q; } }
    hi = Math.min(k, hi + mx); const t = P; P = Q; Q = t; }
  const p = P[k]; if (p > 1e-290) { const v = -Math.log(p); return v > 0 ? v : 0; } return bounded(terms, k); }

/** the null across texts: every cut keeps its count in every text. Returns the line T and the joins kept (above the line, and still above it with the strongest text left out) */
function across(strands, cuts, lists, info, { seed, label, slots, allow, bound, half, groupOf, deals, leaveOneOut, maxCut }) { const N = strands.length, gi = new Map(), g = new Int32Array(N), byG = [];
  strands.forEach((u, i) => { const key = groupOf(u); if (typeof key !== "string" || !key) throw new TypeError("typed gap: groupOf names the text a strand was met in"); let x = gi.get(key); if (x === undefined) { x = byG.length; gi.set(key, x); byG.push([]); } g[i] = x; byG[x].push(i); });
  const size = byG.map((l) => l.length), per = lists.map((l) => { const m = new Map(); for (const u of l) m.set(g[u], (m.get(g[u]) ?? 0) + 1); const gs = [...m.keys()].sort((a, b) => a - b); return { gs, cs: gs.map((x) => m.get(x)) }; });
  const termsOf = (i, j, skip = -1) => { const A = per[i], B = per[j], out = []; let x = 0, y = 0; while (x < A.gs.length && y < B.gs.length) { if (A.gs[x] < B.gs[y]) x++; else if (A.gs[x] > B.gs[y]) y++; else { if (A.gs[x] !== skip) out.push([size[A.gs[x]], A.cs[x], B.cs[y]]); x++; y++; } } return out; };
  // the line: the largest score found when every cut is dealt inside each text (its count there kept), over `deals` seeded deals
  let T = 0; info.texts = byG.length; info.dealtPairs = 0;
  for (let d = 0; d < deals; d++) { const r = dealer(`${seed}|deal-within|${label}|${d}`), deal = per.map((p) => { const out = []; p.gs.forEach((t, x) => { const pool = byG[t], c = p.cs[x], n = pool.length, inv = c > n / 2, want = inv ? n - c : c, s = new Set(); while (s.size < want) s.add(Math.floor(r() * n)); if (inv) { for (let q = 0; q < n; q++) if (!s.has(q)) out.push(pool[q]); } else for (const q of s) out.push(pool[q]); }); return out; });
    info.dealtPairs += coincide(deal, N, (i, j, k) => { const s = overWithin(termsOf(i, j), k); if (s > T) T = s; }, allow, bound, half); }
  info.pairsTried = coincide(lists, N, () => {}, allow, bound, half); info.dealtTop = +T.toFixed(4); T = Math.max(T, Math.log(Math.max(2, info.pairsTried)));
  // the strongest text of a join: the one whose own overlap is least likely given its own counts. The join must clear the line without it.
  const stamp = new Int32Array(N).fill(-1), K = []; let clear = 0, n = 0;
  const without = (i, j) => { const a = lists[i].length <= lists[j].length ? i : j, b = a === i ? j : i, kt = new Map(); n++; for (const u of lists[b]) stamp[u] = n; let k = 0; for (const u of lists[a]) if (stamp[u] === n) { kt.set(g[u], (kt.get(g[u]) ?? 0) + 1); k++; }
    const ca = new Map(per[i].gs.map((t, x) => [t, per[i].cs[x]])), cb = new Map(per[j].gs.map((t, x) => [t, per[j].cs[x]])); let top = -1, best = -1; for (const t of [...kt.keys()].sort((x, y) => x - y)) { const s = over(size[t], ca.get(t), cb.get(t), kt.get(t)); if (s > best) { best = s; top = t; } }
    return { texts: kt.size, score: overWithin(termsOf(i, j, top), k - kt.get(top)) }; };
  coincide(lists, N, (i, j, k) => { const s = overWithin(termsOf(i, j), k); if (!(s > T)) return; clear++; if (leaveOneOut) { const w = without(i, j); if (!(w.score > T)) return; } K.push([i, j, Number.isFinite(s) ? s : 1e9]); }, allow, bound, half);
  // a cut lifted by two or more features: both fall on exactly the same strands in every text
  cuts.forEach((c, i) => { if (c.names.length < 2 || c.strands.length > maxCut || (slots && slots[i].size < 2)) return; const each = per[i].gs.map((t, x) => lc(size[t], per[i].cs[x])), s = each.reduce((a, b) => a + b, 0); if (!(s > T)) return; clear++; if (leaveOneOut && !(s - Math.max(...each) > T)) return; K.push([i, i, s]); });
  info.clearLine = clear; info.clearLeaveOneOut = leaveOneOut ? K.length : null; return { T, K }; }

/**
 * pass(strands, { seed, label }) -> { cuts, tissues, info }   ("weave" is already the word for writing an entry to the log: organs/weave-mark.mjs)
 *   strands: [{ id, features: [string] }]   (a feature string is only a key to group by; it enters nothing that is kept as identity)
 *   cuts:   [{ id, strands: [index], names: [the feature strings that lift this same cut] }]
 *   tissues:  [{ id, cuts: [cut index], members: [strand index carrying every cut], score, act: { seg, con, syn } }]   act: how many cuts, the join's score, how many joins were joined
 */
export function pass(strands, { seed, label = "", slotOf = null, bound = BOUND, half = HALF, groupOf = null, deals = DEALS, leaveOneOut = true } = {}) { if (!seed) throw new TypeError("typed gap: the null is dealt: a seed is needed"); const N = strands.length, byF = new Map(); strands.forEach((u, i) => { for (const f of new Set(u.features)) { let l = byF.get(f); if (!l) byF.set(f, (l = [])); l.push(i); } });
  const byCut = new Map(); let once = 0; for (const [f, l] of byF) { if (l.length < 2) { once++; continue; } const id = idOf(`${seed}|SEG|${l.map((i) => strands[i].id).sort().join(",")}`); let c = byCut.get(id); if (!c) byCut.set(id, (c = { id, strands: l, names: [] })); c.names.push(f); }
  const cuts = [...byCut.values()].sort((x, y) => (x.id < y.id ? -1 : 1)); for (const c of cuts) c.names.sort(); const ids = cuts.map((c) => c.id), info = { strands: N, cuts: cuts.length, featuresOnce: once, threshold: null, joins: 0, formed: 0 };
  if (cuts.length < 2 || N < 4) return { cuts, tissues: [], info };
  // the dealt null: every cut dealt to random strands, the same number of them; the largest score found there is the line
  // slotOf (when handed in) says which part of a strand a feature was read from: two cuts read from one part coincide by what that part is (given, not found), so only cuts of different parts are joined
  const slots = slotOf ? cuts.map((c) => new Set(c.names.map(slotOf))) : null, allow = slots ? (i, j) => { if (slots[i].size > 1 || slots[j].size > 1) return true; const [a] = slots[i]; return !slots[j].has(a); } : null;
  const lists = cuts.map((c) => c.strands), maxCut = Math.floor(bound * N); let T = 0, K;
  if (groupOf) ({ T, K } = across(strands, cuts, lists, info, { seed, label, slots, allow, bound, half, groupOf, deals, leaveOneOut, maxCut }));
  else { const r = dealer(`${seed}|deal|${label}`), deal = cuts.map((c) => dealt(r, c.strands.length, N)); info.dealtPairs = coincide(deal, N, (i, j, k) => { const s = over(N, deal[i].length, deal[j].length, k); if (s > T) T = s; }, allow, bound, half);
  const all = []; info.pairsTried = coincide(lists, N, (i, j, k) => { all.push([i, j, over(N, lists[i].length, lists[j].length, k)]); }, allow, bound, half);
  // the line: the largest dealt score, or the log of the number of pairs tried when that is larger (below it one dealt pair is expected to pass by chance; a deal with no pair at all sets no line)
  info.dealtTop = +T.toFixed(4); T = Math.max(T, Math.log(Math.max(2, info.pairsTried))); K = all.filter((x) => x[2] > T);
  // a cut lifted by two or more features is itself a coincidence of features, the fullest there can be: all of the one inside all of the other
  cuts.forEach((c, i) => { if (c.names.length < 2 || c.strands.length > maxCut || (slots && slots[i].size < 2)) return; const s = over(N, c.strands.length, c.strands.length, c.strands.length); if (s > T) K.push([i, i, s]); }); }
  K.sort((x, y) => y[2] - x[2] || (ids[x[0]] + ids[x[1]] < ids[y[0]] + ids[y[1]] ? -1 : 1));
  // strongest first; kept when more of what it accounts for is new than old
  const sets = new Map(), setOf = (i) => sets.get(i) ?? sets.set(i, new Set(lists[i])).get(i), told = new Map(), toldOf = (i) => told.get(i) ?? told.set(i, new Set()).get(i), byMembers = new Map();
  for (const [i, j, score] of K) { const small = lists[i].length <= lists[j].length ? i : j, big = small === i ? j : i, B = setOf(big), members = i === j ? lists[i] : lists[small].filter((u) => B.has(u)); if (members.length < 2) continue;
    const ti = toldOf(i), tj = toldOf(j); let fresh = 0; for (const u of members) { if (!ti.has(u)) fresh++; if (!tj.has(u)) fresh++; } if (fresh <= 2 * members.length - fresh) continue;
    for (const u of members) { ti.add(u); tj.add(u); } const key = members.join(","), had = byMembers.get(key); if (had) { had.cuts.push(i, j); had.joined++; } else byMembers.set(key, { cuts: [i, j], members: members.slice(), score, joined: 1 }); }
  const tissues = [...byMembers.values()].map((n) => { const cs = [...new Set(n.cuts)].sort((x, y) => (ids[x] < ids[y] ? -1 : 1)); return { id: idOf(`${seed}|SYN|${cs.map((i) => ids[i]).join(",")}`), cuts: cs, members: n.members, score: n.score, act: { seg: cs.length, con: +n.score.toFixed(4), syn: n.joined } }; }).sort((x, y) => (x.id < y.id ? -1 : 1));
  info.threshold = +T.toFixed(4); info.joins = K.length; info.formed = tissues.length; return { cuts, tissues, info }; }

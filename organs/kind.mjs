// penelope/organs/kind.mjs — KINDS OF REFERENTS, formed from links (typed Link → Kind). Pure: no log, no clock, no file. It imports organs/form.mjs and nothing else.
// A LINK (janus.link, read off the log by organs/kind-step.mjs) is one doing with its kāraka slots filled by nameless referents. Here:
//   UNIT     a referent in one work, with every CONTEXT it fills. A context is a slot of a doing: `x|<the doing's alias key>@<kāraka>` (the word-keyed family)
//            or `f|<the doing's frame>@<kāraka>` (the slot-only family: no word at all). An open pointing word's possible referents carry it by their share.
//   FIRST BAND  organs/form.mjs `pass` over the units that carry two or more contexts, against the null ACROSS WORKS: a join of two contexts must beat the largest
//            score found when every context is dealt inside each work, and clear it again with its strongest work left out. So it rests on two or more works.
//   KIND     the same statistic one level up: strongest first, two first-band groups become one kind when the units carrying two or more contexts of each
//            overlap beyond the same line, by counts in each work, strongest work left out, half of the smaller inside. A kind over BOUND of the units joins nothing.
//   TAKES    a context outside the kind that its members fill beyond the line.   NOT MET WHERE A RIVAL TAKES IT: a slot its members fill so much less than their
//            number allows that the low tail of the exact chance clears the line, while another kind of the family takes it. Stated in kāraka slots.
// IDENTITY IS FORMATION: a kind's id is the hash of how it formed (the ids of its first-band groups, each the hash of the unit ids its contexts lift). No word,
// alias key or label enters an id or an ordering: renaming every alias key one-to-one leaves ids, members and joins unchanged (organs/kind.test.mjs).
// HOW THIS KIND DIFFERS FROM THE `Kind` TERRAIN organs/typed-neurons.mjs NAMES: that one is a terrain label on evidence a caller hands in (features named
// beforehand); this one is formed from link entries on the log, and its type is { in: "Link", out: "Kind" }: a link feeds it, an entity does not.
// TYPED GAPS (nexus rule 13): a unit needs two contexts to be a strand (MIN_CONTEXTS); a context counts for forming at half a share or more (HALF_SHARE);
// BOUND, HALF and DEALS are organs/form.mjs's own. The "not met" tail is not checked with the strongest work left out (`never_not_cross_checked`).
// WHAT WAS AND WAS NOT SHOWN (one held-out scoring, 2026-12-25; a seeded random draw of the library in every language it could be read in: 317 build
// texts, 119 for choices, 72 held, of which 169, 50 and 34 English):
//   SHOWN   Kinds form, and are real against the null: 22 on the build (14 word-keyed from 18 first-band groups, 8 slot-only from 11), none when the referents
//           are dealt among the fillings of their own work. A planted pair forms from two works in the test's made-up reading and never from one. Every kind
//           walks down to link entries and passages.
//   NOT SHOWN, AND NOT TESTED   That a kind completes a role better than counting. The test hid one role-filler and asked which earlier referent of the
//           text fills it, on cases where that doing and that word were never met together in the build. The kinds told the candidates apart on 1 case in 100
//           of the choice set (5 in 100 held): under the floor set beforehand, so nothing is concluded about meaning either way. Described, on 1,185 held
//           cases: the kinds chose right 8.5% of the time, exactly as with their members dealt among other units, against 9.0% for the nearest earlier
//           mention and 12.7% for counting how often that referent took that slot in the text with how often and how lately it was mentioned. Word counts
//           from the build were at chance (2.8% against 2.0%).
//   WHAT FORMED   All 14 word-keyed kinds are English and carried by "I", "you" and "we" lines (members 81 to 100% pronouns, against 4% among all units):
//           the one who says, has, knows, goes. No kind formed in another language, and none has a slot it is cut against (`never` was empty for all 22).
// Nothing starts this step yet.
import { pass, over, overWithin, idOf, dealer, BOUND, HALF, DEALS } from "./form.mjs";

export const TYPE = Object.freeze({ in: "Link", out: "Kind" });
export const MIN_CONTEXTS = 2, HALF_SHARE = 0.5;
const LF = [0]; const lf = (n) => { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }, lc = (n, k) => lf(n) - lf(k) - lf(n - k);
/** minus the log of the exact chance that two sets of sizes a and b among N share k or FEWER (the low tail) */
export function under(N, a, b, k) { const den = lc(N, b), t = []; for (let i = Math.max(0, a + b - N); i <= Math.min(k, a, b); i++) t.push(lc(a, i) + lc(N - a, b - i) - den); if (!t.length) return Infinity; let m = -Infinity; for (const x of t) if (x > m) m = x; let s = 0; for (const x of t) s += Math.exp(x - m); const v = -(m + Math.log(s)); return v > 0 ? v : 0; }

/** the slot's key: its kāraka as the reader gave it (a subject its verb carries has none: its relation, marked); `by: "rel"` keys by the surface relation instead */
export const slotKey = (s, by = "karaka") => (by === "rel" ? String(s.rel ?? "~") : s.karaka ?? `~${s.rel}`);

/** unitsOf(links, { by, joins }) → Map(referent id → { id, work, ctx: Map(context → { w, links: [link entry id] }), fills })
 *  links: [{ id, body }] janus.link entries that stand. `joins: false` undoes every held and told join (each such mention stands alone) and drops open shares. */
export function unitsOf(links, { by = "karaka", joins = true } = {}) {
  const U = new Map(), put = (ref, work, c, w, link) => { let u = U.get(ref); if (!u) U.set(ref, (u = { id: ref, work, ctx: new Map(), fills: 0 })); let x = u.ctx.get(c); if (!x) u.ctx.set(c, (x = { w: 0, links: [] })); if (w > x.w) x.w = w; x.links.push(link); u.fills += w; };
  for (const l of links) { const b = l.body, frame = by === "rel" ? [...new Set(b.slots.map((s) => slotKey(s, by)))].sort().join("+") : b.doing.frame;
    for (const s of b.slots) { const key = slotKey(s, by), cs = [`x|${b.doing.alias_key}@${key}`, `f|${frame}@${key}`];
      const who = !joins ? (s.open ? [] : s.basis === "held" || s.basis === "told" ? [[`solo:${s.mention}`, 1]] : [[s.referent, 1]]) : s.open ? (s.possible ?? []).map((p) => [p.referent, p.share]) : [[s.referent, 1]];
      for (const [ref, w] of who) if (ref && w > 0) for (const c of cs) put(ref, b.doc, c, w, l.id); } }
  return U;
}

/** formKinds(units, { seed, family, merge, bound }) → { strands, first, kinds, info } for one family ("x" word-keyed, "f" slot-only).
 *  strands: the units of two or more contexts, in id order. first / kinds: [{ id, family, groups: [first-band id], contexts: [string], core: [strand index], score }] */
export function formKinds(units, { seed, family = "x", merge = true, bound = BOUND } = {}) {
  if (!seed) throw new TypeError("typed gap: the null is dealt: a seed is needed");
  const pre = `${family}|`, strands = [...units.values()].map((u) => ({ id: u.id, work: u.work, features: [...u.ctx].filter(([c, x]) => c.startsWith(pre) && x.w >= HALF_SHARE).map(([c]) => c).sort() })).filter((u) => u.features.length >= MIN_CONTEXTS).sort((a, b) => (a.id < b.id ? -1 : 1));
  const { cuts, tissues, info } = pass(strands, { seed, label: `kind|${family}`, groupOf: (u) => u.work, bound }), N = strands.length, carried = strands.map((u) => new Set(u.features));
  const coreOf = (contexts) => { const C = new Set(contexts), out = []; for (let i = 0; i < N; i++) { let n = 0; for (const f of carried[i]) if (C.has(f) && ++n >= 2) break; if (n >= 2) out.push(i); } return out; };
  const first = tissues.map((t) => { const contexts = [...new Set(t.cuts.flatMap((c) => cuts[c].names))].sort(); return { id: idOf(`${seed}|KIND|${t.id}`), family, groups: [t.id], contexts, core: coreOf(contexts), score: t.score }; });
  if (!merge || first.length < 2 || info.threshold == null) return { strands, first, kinds: first, info: { ...info, kinds: first.length, merges: 0 } };
  // one level up: which first-band groups share their core units beyond the same line, by counts in each work, strongest work left out
  const T = info.threshold, works = new Map(), wOf = new Int32Array(N), size = []; strands.forEach((u, i) => { let w = works.get(u.work); if (w === undefined) { w = size.length; works.set(u.work, w); size.push(0); } wOf[i] = w; size[w]++; });
  const perWork = (core) => { const m = new Map(); for (const i of core) m.set(wOf[i], (m.get(wOf[i]) ?? 0) + 1); return m; }, pw = first.map((k) => perWork(k.core)), inv = new Map(); first.forEach((k, a) => { for (const i of k.core) (inv.get(i) ?? inv.set(i, []).get(i)).push(a); });
  const maxCore = Math.floor(bound * N), pairs = []; first.forEach((A, a) => { if (A.core.length < 2 || A.core.length > maxCore) return; const cnt = new Map(); for (const i of A.core) for (const b of inv.get(i)) if (b > a) cnt.set(b, (cnt.get(b) ?? 0) + 1);
    for (const [b, k] of cnt) { const B = first[b]; if (B.core.length > maxCore || k < 2 || k < HALF * Math.min(A.core.length, B.core.length)) continue; const terms = [], shared = new Map(), inB = new Set(B.core); for (const i of A.core) if (inB.has(i)) shared.set(wOf[i], (shared.get(wOf[i]) ?? 0) + 1);
      let top = -1, best = -1; for (const [w, x] of pw[a]) { const y = pw[b].get(w); if (!y) continue; terms.push([w, size[w], x, y]); const kw = shared.get(w) ?? 0; if (kw) { const s = over(size[w], x, y, kw); if (s > best) { best = s; top = w; } } }
      const s = overWithin(terms.map((t) => t.slice(1)), k); if (!(s > T)) continue; const s2 = overWithin(terms.filter((t) => t[0] !== top).map((t) => t.slice(1)), k - (shared.get(top) ?? 0)); if (!(s2 > T)) continue; pairs.push([a, b, Number.isFinite(s) ? s : 1e9]); } });
  pairs.sort((x, y) => y[2] - x[2] || (first[x[0]].id + first[x[1]].id < first[y[0]].id + first[y[1]].id ? -1 : 1));
  const root = first.map((_, i) => i), find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }, ctxOf = first.map((k) => new Set(k.contexts)); let merges = 0;
  for (const [a, b] of pairs) { const ra = find(a), rb = find(b); if (ra === rb) continue; const both = new Set([...ctxOf[ra], ...ctxOf[rb]]); if (coreOf([...both]).length > maxCore) continue; root[rb] = ra; ctxOf[ra] = both; merges++; }
  const by = new Map(); first.forEach((k, i) => { const r = find(i); (by.get(r) ?? by.set(r, []).get(r)).push(k); });
  const kinds = [...by.values()].map((g) => { const groups = g.flatMap((k) => k.groups).sort(), contexts = [...new Set(g.flatMap((k) => k.contexts))].sort(); return { id: idOf(`${seed}|KIND|${groups.join(",")}`), family, groups, contexts, core: coreOf(contexts), score: Math.max(...g.map((k) => k.score)) }; }).sort((x, y) => (x.id < y.id ? -1 : 1));
  return { strands, first, kinds, info: { ...info, kinds: kinds.length, merges, mergePairs: pairs.length } };
}

const FILLERS = new WeakMap();
/** tableOf(units, kinds, { m }) → what the kinds take, from every unit (not only strands), by share.
 *    N, base(k): the kind's members among all units (a member carries m or more of its contexts);
 *    take(k, c, dealt, skip): log of ((members among c's fillers, by their contexts OTHER than c, by share) + ½) / (c's fillers + 1) over (members + ½) / (N + 1);
 *    fit(k, contexts): how many of the kind's contexts are among `contexts` (a candidate's own, met elsewhere) */
export function tableOf(units, kinds, { m = 1 } = {}) {
  let kept = FILLERS.get(units); if (!kept) { const list = [...units.values()], fillers = new Map(); list.forEach((u, i) => { for (const [c, x] of u.ctx) (fillers.get(c) ?? fillers.set(c, []).get(c)).push([i, x.w]); }); FILLERS.set(units, (kept = { list, fillers })); } // who fills what is the same for every set of kinds over these units: made once
  const { list, fillers } = kept, N = list.length, has = kinds.map((k) => new Set(k.contexts));
  const n = kinds.map((_, k) => { const a = new Uint16Array(N); list.forEach((u, i) => { let c = 0; for (const [f, x] of u.ctx) if (x.w >= HALF_SHARE && has[k].has(f)) c++; a[i] = c; }); return a; }), members = n.map((a) => { let c = 0; for (let i = 0; i < N; i++) if (a[i] >= m) c++; return c; }), memo = new Map();
  // `dealt` ({ member: one flag a unit, base: how many }) puts another membership in the kind's place: the control that deals a kind's members among units
  // `skip`: one unit left out of c's fillers (a held-out filling must not answer for itself)
  const take = (k, c, dealt = null, skip = -1) => { const key = dealt || skip >= 0 ? null : `${k}|${c}`; if (key && memo.has(key)) return memo.get(key); const F = fillers.get(c) ?? [], own = has[k].has(c); let all = 0, mine = 0;
    for (const [i, w] of F) { if (i === skip) continue; all += w; if (dealt ? dealt.member[i] : n[k][i] - (own && list[i].ctx.get(c).w >= HALF_SHARE ? 1 : 0) >= m) mine += w; }
    const base = dealt ? dealt.base : members[k], v = F.length ? Math.log((mine + 0.5) / (all + 1)) - Math.log((base + 0.5) / (N + 1)) : 0; if (key) memo.set(key, v); return v; };
  const fit = (k, contexts) => { let c = 0; for (const f of contexts) if (has[k].has(f)) c++; return c; };
  return { N, list, counts: n, members, fillers, take, fit };
}

/** describe(units, kinds, strands, { line }) → for each kind what it takes and what it is cut against, in kāraka slots. Members here are the CORE (two or more
 *  contexts). takes: contexts outside the kind its core fills beyond the line. never: slots its core fills so little that the low tail clears the line, with the
 *  rival kind of the family that takes that slot most. slot_share: the slot most of the core's contexts are in, as a share, against the same share among all strands. */
export function describe(kinds, strands, { line }) {
  const N = strands.length, by = new Map(), slotOf = (c) => c.slice(c.lastIndexOf("@") + 1), bySlot = new Map(); strands.forEach((u, i) => { const seen = new Set(); for (const f of u.features) { (by.get(f) ?? by.set(f, []).get(f)).push(i); const s = slotOf(f); if (!seen.has(s)) { seen.add(s); (bySlot.get(s) ?? bySlot.set(s, []).get(s)).push(i); } } });
  const allSlots = new Map(); let allTotal = 0; for (const u of strands) for (const f of u.features) { allSlots.set(slotOf(f), (allSlots.get(slotOf(f)) ?? 0) + 1); allTotal++; }
  const T = line ?? Infinity, fam = (k) => k.family + "|", overlapOf = (core, l) => { let k = 0; for (const i of l) if (core.has(i)) k++; return k; };
  const out = kinds.map((K) => { const core = new Set(K.core), own = new Set(K.contexts), takes = [], slots = [];
    for (const [c, l] of by) { if (own.has(c) || !c.startsWith(fam(K)) || l.length < 2) continue; const k = overlapOf(core, l); if (k < 2) continue; const s = over(N, core.size, l.length, k); if (s > T) takes.push({ context: c, units: k, of: l.length, score: +s.toFixed(3) }); }
    for (const [s, l] of bySlot) { const k = overlapOf(core, l); slots.push({ slot: s, met: k, of: l.length, expected: +((core.size * l.length) / N).toFixed(2), low: under(N, core.size, l.length, k), high: over(N, core.size, l.length, k) }); }
    // the slot the core's contexts are in most, as a share of all the contexts its members carry, against the same share among all strands
    const mine = new Map(); let total = 0; for (const i of core) for (const f of strands[i].features) { mine.set(slotOf(f), (mine.get(slotOf(f)) ?? 0) + 1); total++; } const top = [...mine].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0] ?? null;
    return { K, takes: takes.sort((a, b) => b.score - a.score || (a.context < b.context ? -1 : 1)).slice(0, 12), slots, slot_share: top ? { slot: top[0], share: +(top[1] / total).toFixed(3), base: +((allSlots.get(top[0]) ?? 0) / allTotal).toFixed(3) } : null }; });
  return out.map((d, i) => { const never = []; for (const s of d.slots) { if (!(s.low > T) || s.met >= s.expected) continue; let rival = null, best = T; out.forEach((o, j) => { if (j === i || o.K.family !== d.K.family) return; const r = o.slots.find((x) => x.slot === s.slot); if (r && r.high > best) { best = r.high; rival = o.K.id; } }); if (rival) never.push({ karaka: s.slot, doing: null, met: s.met, expected: s.expected, rival, score: +Math.min(s.low, 1e9).toFixed(3) }); }
    return { id: d.K.id, takes: d.takes, never: never.sort((a, b) => b.score - a.score || (a.karaka < b.karaka ? -1 : 1)), slot_share: d.slot_share }; });
}

// AT A NEED (owner, 2026-12-25: a neuron "requires a task to need to accopmlish, the for whom"). The unit there is not a referent but a WAY OF SETTLING a slot: the slot a
// pointing word stands in, with one of those it may be on. Its contexts are HOW THE ROLES RUN, read off janus.link and from nothing else; no word, doing or label is in one:
//   r|last=<kāraka>@<kāraka>     what this one was in the last doing it took part in, and what it would be now
//   r|met=<kāraka>@<kāraka>      the same for the first doing, when that is another (one doing said twice would be one thing coinciding with itself: given, not found)
//   r|with=<kāraka|new>@<kāraka> another taking part now: what that other was beside this one in that last doing, or `new` when it was not in it, and what it is now
//   r|also=<kāraka>@<kāraka>     this one already fills another slot of this same doing
//   r|just=<yes|no>@<kāraka>     whether that last doing is the last one told at all
// A LIMIT, MET ON MADE TALKS (2026-12-25): a kind is two contexts that GO TOGETHER beyond chance. A pattern whose two contexts are met together no oftener than chance, and are right only when they are, does not form
// ("done to then, and someone new is doing it now"). Counting every pair of contexts against what was shown right finds it.
/** waysOf(links, mention) → [{ id, work, mention, referent, ctx: Map(context → { w, links }) }]: every way the slot at `mention` may be settled, by what was told BEFORE that doing */
export function waysOf(links, mention) {
  const here = links.find((l) => l.body.slots.some((s) => s.mention === mention)); if (!here) return [];
  const num = (p) => { const [, a, b] = /#s(\d+)t([\d.]+)/.exec(p) ?? []; return [Number(a), Number(b)]; }, cmp = (x, y) => { const a = num(x.body.doing.place), b = num(y.body.doing.place); return a[0] - b[0] || a[1] - b[1]; };
  const slot = here.body.slots.find((s) => s.mention === mention), now = slotKey(slot), sure = (s) => !s.open, before = links.filter((l) => l.body.doc === here.body.doc && cmp(l, here) < 0).sort(cmp), others = here.body.slots.filter((s) => s !== slot && sure(s));
  return (slot.possible ?? []).map(({ referent }) => { const ctx = new Map(), put = (c, l) => { const x = ctx.get(c) ?? { w: 1, links: [] }; if (!x.links.includes(l.id)) x.links.push(l.id); ctx.set(c, x); };
    const mine = before.filter((l) => l.body.slots.some((s) => sure(s) && s.referent === referent)), last = mine.at(-1), first = mine[0], as = (l) => slotKey(l.body.slots.find((s) => sure(s) && s.referent === referent));
    for (const o of others) if (o.referent === referent) put(`r|also=${slotKey(o)}@${now}`, here);
    if (last) { put(`r|last=${as(last)}@${now}`, last); if (first !== last) put(`r|met=${as(first)}@${now}`, first); put(`r|just=${last === before.at(-1) ? "yes" : "no"}@${now}`, last);
      for (const o of others) if (o.referent !== referent) { const then = last.body.slots.find((s) => sure(s) && s.referent === o.referent); put(`r|with=${then ? slotKey(then) : "new"}@${slotKey(o)}`, last); } }
    return { id: `way:${mention}|${referent}`, work: here.body.doc, mention, referent, ctx }; });
}

/** proves(cores, strands, right, { seed, label, looks }) → { line, by: [{ score, without, works, keeps }] } — PROVED RIGHT IS A CUT. For each kind (its core, as strand numbers) how unlikely it is that so many
 *  of its members are among the ways shown right, by counts in each text; the line is the largest found when the right ways are dealt inside each text (seeded), and a kind keeps only when it clears the
 *  line (never below the one ODDS and `looks`, how many formings were made, set: whoever forms again at every need gets a lucky one in the end) with its strongest text left out and its right members come from two texts or more. This is what keeps a kind from being grammar: that its features go together is not enough. */
export const ODDS = 20;
export function proves(cores, strands, right, { seed, label = "", deals = DEALS * 4, looks = 1 } = {}) {
  if (!seed) throw new TypeError("typed gap: the line is dealt: a seed is needed"); const by = new Map(); strands.forEach((u, i) => (by.get(u.work) ?? by.set(u.work, []).get(u.work)).push(i));
  const score = (core, isRight) => { const C = new Set(core), t = []; for (const [w, l] of by) { const a = l.filter((i) => C.has(i)).length, b = l.filter((i) => isRight.has(i)).length; if (a && b) t.push({ w, n: l.length, a, b, k: l.filter((i) => C.has(i) && isRight.has(i)).length }); }
    const all = (x) => overWithin(x.map((y) => [y.n, y.a, y.b]), x.reduce((s, y) => s + y.k, 0)), top = t.filter((y) => y.k).map((y) => [over(y.n, y.a, y.b, y.k), y.w]).sort((x, y) => y[0] - x[0] || (x[1] < y[1] ? -1 : 1))[0]?.[1];
    return { score: t.length ? all(t) : 0, without: t.length ? all(t.filter((y) => y.w !== top)) : 0, works: t.filter((y) => y.k).length }; };
  const r = dealer(`${seed}|proved|${label}`); let line = Math.log(ODDS * Math.max(1, cores.length) * looks); // of all the kinds looked at in all the formings made so far, fewer than one in ODDS runs would keep one by chance
  for (let d = 0; d < deals; d++) { const dealt = new Set(); for (const l of by.values()) { const want = l.filter((i) => right.has(i)).length, got = new Set(); while (got.size < want) got.add(l[Math.floor(r() * l.length)]); for (const i of got) dealt.add(i); } for (const c of cores) { const s = score(c, dealt).score; if (s > line) line = s; } }
  return { line, by: cores.map((c) => { const s = score(c, right); return { ...s, keeps: s.works >= 2 && s.without > line }; }) };
}

// A PATTERN OF ROLES, HELD WHOLE (2026-12-26; nexus/need/PLAN-3.md). `formKinds` joins two contexts that are MET TOGETHER beyond chance, blind to what was right, so a pattern
// that is right only jointly never forms. At a need what has to coincide is the pattern, taken whole, with BEING RIGHT: one to three contexts a way carries ALL of, kept when it
// proves right beyond the dealt line (`proves`) and every context in it EARNS ITS PLACE: it is right more often than the same pattern without that context, by exact chance
// under one in EARNS (a "productive" conjunction, Webb 2007; a level is one context more than the last, as literal lookahead does where no single literal gains: Quinlan's
// FOIL). TYPED: PATTERN at most, EARNS.
export const PATTERN = 3, EARNS = 20;
export const holds = (way, contexts) => contexts.every((c) => way.ctx.has(c));
const subsets = (xs, k, from = 0, got = []) => (got.length === k ? [got] : xs.slice(from).flatMap((x, i) => subsets(xs, k, from + i + 1, [...got, x])));
/** patternsOf(ways, { seed, looks }) → [{ id, contexts, core: [way], right, line, without, works, score }]. ways: [{ id, work, right, ctx: Map }] */
export function patternsOf(ways, { seed, looks = 1, most = PATTERN } = {}) {
  if (!seed) throw new TypeError("typed gap: the line is dealt: a seed is needed");
  const strands = [...new Map(ways.map((w) => [w.id, w])).values()].sort((a, b) => (a.id < b.id ? -1 : 1)), right = new Set(strands.flatMap((w, i) => (w.right ? [i] : []))), coreOf = (cs) => strands.flatMap((w, i) => (holds(w, cs) ? [i] : []));
  const seen = new Map(); for (const i of right) { const cs = [...strands[i].ctx.keys()].sort(); for (let k = 1; k <= most; k++) for (const p of subsets(cs, k)) seen.set(p.join("\n"), p); }
  const same = new Map(); for (const p of [...seen.keys()].sort().map((k) => seen.get(k)).sort((a, b) => a.length - b.length)) { const core = coreOf(p), sig = core.join(","); if (!same.has(sig)) same.set(sig, { contexts: p, core }); } // two that hold the same ways are one: the shorter says it
  const all = [...same.values()]; if (!all.length) return [];
  const rightIn = (core) => core.filter((i) => right.has(i)).length, earns = (p) => p.contexts.every((c) => { const sub = coreOf(p.contexts.filter((x) => x !== c)), n = p.core.length, k = rightIn(p.core), r = rightIn(sub); return k * sub.length > r * n && over(sub.length, r, n, k) > Math.log(EARNS); });
  const cut = proves(all.map((p) => p.core), strands, right, { seed, looks });
  return all.map((p, i) => [p, cut.by[i]]).filter(([p, c]) => c.keeps && earns(p)).map(([p, c]) => ({ id: idOf(`${seed}|PATTERN|${p.core.map((i) => strands[i].id).join(",")}`), contexts: p.contexts, core: p.core.map((i) => strands[i]), right: rightIn(p.core), line: cut.line, without: c.without, works: c.works, score: c.score }))
    .sort((a, b) => b.contexts.length - a.contexts.length || b.without - a.without || (a.id < b.id ? -1 : 1));
}
/** fullest(found) → of those that spoke, without those whose contexts another's contain: the more particular rule sets aside the general one (Pāṇini's apavāda over utsarga) */
export const fullest = (found) => found.filter((a) => !found.some((b) => b.contexts.length > a.contexts.length && a.contexts.every((c) => b.contexts.includes(c))));

// believe.mjs: ONE WORD, WEIGHED WHEN SHE IS ASKED. (A belief here is about what a word names: reading, not a view of the world.) A belief is not kept and looked up: it is folded from the places it rests on, now, for whoever is trusted now. What is saved anywhere (places-held.mjs) is this same fold run over every word.
//   mind({ layers, swapsOf, trusting, deals }) -> { believe(w), meaning(w, clues), referentsOf(original), signOf(w) }
//     layers    [{ name, files: [{ voice, text, sources, rows }] }], the oldest first: "baseline" (the library, pinned, the same for everyone), then what was met on this device. Read as one and never mixed: nothing here writes to either, and every
//               belief says how many places it has from each (`from`). Leave a layer out and it is as if never met.
//     swapsOf   (files, voices) -> { swaps }: where two hands wrote different words for one (janus renderings-swap.mjs); handed in, because parts do not call each other
//     trusting  (source id) -> may it be heard. A file is heard only if every source it rests on is.
//   HER OWN BELIEFS ARE NOT EVIDENCE. They shape how she reads (company is named by the referent it commonly is), and they are never counted: only rows are, and a row is a place someone vouched for.
//   A voice that stands on nothing (too few places, a draw) says nothing: it neither makes a belief nor unmakes one. (Before 2026-12-29 one new text that barely had the word undid what two had made.)
//   A SIGN is met too: `sign:<hash of the text and place it was first met>`. Its spelling is its alias, used at the door only. FIRST MET is by the order things came, so what comes later never changes an id.
//   CUTS CHOSEN BY HAND, not found: NOISE (one belief in twenty may be chance's), two voices, two texts. `deals`: how often the word's passages are dealt again to learn what chance makes.
//   NOT DONE: ties named by phenomena (they go by the reader's label, small words such as "with" by their spelling); company by what it is there and not what it commonly is; layers fetched piece by piece.
import { createHash } from "node:crypto"; import { formReferents } from "./referents-held.mjs";
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0), hash = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
export const NOISE = 0.05, LEAST = 4, DEALS = 20;
// the commonest, or null where there is none or a draw
const best = (m) => { let k = null, n = 0, draw = false; for (const [x, c] of m) if (c > n) { k = x; n = c; draw = false; } else if (c === n && c) draw = true; return draw ? null : k; };
/** stands(texts) -> what one voice says whichever text is taken away, or null. texts: Map text -> Map is -> count */
export function stands(texts) { const all = new Map(); for (const m of texts.values()) for (const [k, n] of m) all.set(k, (all.get(k) ?? 0) + n); const x = best(all); if (x === null) return null; for (const m of texts.values()) { const less = new Map(all); for (const [k, n] of m) less.set(k, less.get(k) - n); if (best(less) !== x) return null; } return x; }
const lf = [0], lfact = (n) => { while (lf.length <= n) lf.push(lf.at(-1) + Math.log(lf.length)); return lf[n]; };
/** unlikely(k, n, q) -> tens of odds against k or more of n where each comes with chance q */
export function unlikely(k, n, q) { if (q >= 1) return 0; let s = 0; for (let i = k; i <= n; i++) s += Math.exp(lfact(n) - lfact(i) - lfact(n - i) + i * Math.log(q) + (n - i) * Math.log1p(-q)); return s > 0 ? Math.max(0, -Math.log10(s)) : 300; }
const NAMED = new Set(["n", "v", "vc", "f", "fc"]);   // the kinds of clue that end in a word of its company
/** nameClue(clue, base) -> the clue with its company named by the referent it commonly is. base: { get(w) } */
export const nameClue = (c, base) => { if (!NAMED.has(c.slice(0, c.indexOf(":")))) return c; const i = c.lastIndexOf(":"), r = base.get(c.slice(i + 1)); return r ? `${c.slice(0, i + 1)}${r}` : c; };
const tally = (rows, is) => { const V = new Map(); for (const r of rows) { let t = V.get(r.voice); if (!t) V.set(r.voice, (t = new Map())); let m = t.get(r.text); if (!m) t.set(r.text, (m = new Map())); const k = is(r); m.set(k, (m.get(k) ?? 0) + 1); } return V; };
const count = (t, k) => { let n = 0, all = 0; for (const m of t.values()) for (const [x, c] of m) { all += c; if (x === k) n += c; } return [n, all]; }, real = (x) => !x.startsWith("?");
/** what the voices that stand say: [[voice, is]] */
const said = (V) => [...V].map(([v, t]) => [v, stands(t)]).filter(([, x]) => x !== null), verdict = (S) => (S.length < 2 ? null : new Set(S.map((s) => s[1])).size > 1 ? "parted" : real(S[0][1]) ? S[0][1] : null);
const measure = (V, S, is) => { const c = S.map(([v]) => count(V.get(v), is)); return { places: [...V.values()].reduce((a, t) => a + count(t, is)[0], 0), share: +Math.min(...c.map(([n, all]) => n / all)).toFixed(3) }; };

/** weighWord(rows, is, base, { deals }) -> what one word is and where it is another. rows: its places; is(row) -> referent, or "?…" where none is held; base: { get(w) } -> what a word commonly is */
export function weighWord(rows, is, base, { deals = DEALS } = {}) {
  const R = rows.map((r) => ({ r, voice: r.voice, text: r.text, is: is(r) })), V = tally(R, (x) => x.is), S = said(V), v = verdict(S), out = { common: null, elsewhere: [], contested: [], same: 0, folded: 0, chance: 0, waiting: 0 }, from = (list, ref) => { const n = {}; for (const x of list) if (x.is === ref) n[x.r.layer ?? "baseline"] = (n[x.r.layer ?? "baseline"] ?? 0) + 1; return n; };
  if (v === "parted") out.contested.push([null, S.map((s) => s[1])]); else if (v) out.common = { ref: v, ...measure(V, S, v), from: from(R, v) }; const mine = out.common?.ref ?? null; if (S.length === 0 && V.size < 2) return out;
  const cl = new Map(); for (const x of R) for (const c of new Set(x.r.by.map((c) => nameClue(c, base)))) { if (!cl.has(c)) cl.set(c, []); cl.get(c).push(x); }
  const share = new Map(), odds = (T, S, k) => Math.min(...S.map(([v]) => { const [n, all] = count(T.get(v), k), key = `${v} ${k}`; if (!share.has(key)) { const [a, b] = count(V.get(v), k); share.set(key, (a + 0.5) / (b + 1)); } return unlikely(n, all, share.get(key)); })), found = [], asked = [];
  for (const c of [...cl.keys()].sort(cmp)) { const list = cl.get(c); if (list.length < LEAST) { out.waiting++; continue; } asked.push(list); const T = tally(list, (x) => x.is), s = said(T), k = verdict(s); if (k === null) out.waiting++; else if (k === "parted") out.contested.push([c, s.map((x) => x[1])]); else if (k === mine) out.same++; else found.push({ clue: c, ref: k, ...measure(T, s, k), sure: odds(T, s, k), list }); }
  if (!found.length) return out;
  // chance: what each passage's word was said to be, dealt among the passages; the voices of one passage keep together
  const P = new Map(); for (const x of R) { const p = x.r.p ?? x.r.at; if (!P.has(p)) P.set(p, new Map()); const m = P.get(p); if (!m.has(x.voice)) m.set(x.voice, []); x.i = m.get(x.voice).push(x.is) - 1; x.m = p; } const ps = [...P.keys()]; let z = 1; const dice = (n) => (z = (z * 48271) % 2147483647) % n, dealt = [];
  for (let d = 0; d < deals; d++) { const to = ps.slice(); for (let i = to.length - 1; i > 0; i--) { const j = dice(i + 1); [to[i], to[j]] = [to[j], to[i]]; } const go = new Map(ps.map((p, i) => [p, to[i]])); for (const x of R) { const m = P.get(go.get(x.m)), l = m.get(x.voice) ?? m.values().next().value; x.d = l[x.i % l.length]; }
    for (const list of asked) { let other = 0; for (const x of list) if (x.d !== mine) other++; if (other < LEAST) continue; const T = tally(list, (x) => x.d), s = said(T), k = verdict(s); if (k && k !== "parted" && k !== mine) dealt.push(odds(T, s, k)); } }
  found.sort((a, b) => b.sure - a.sure || b.places - a.places || cmp(a.clue, b.clue)); dealt.sort((a, b) => b - a); let keep = 0, j = 0; for (let i = 0; i < found.length; i++) { if (found[i + 1]?.sure === found[i].sure) continue; while (j < dealt.length && dealt[j] >= found[i].sure) j++; if (j / deals <= NOISE * (i + 1)) keep = i + 1; }
  out.chance = found.length - keep; const spoken = new Map(); for (const f of found.slice(0, keep)) { if (!spoken.has(f.ref)) spoken.set(f.ref, new Set()); const s = spoken.get(f.ref); if (f.list.every((x) => s.has(x))) { out.folded++; continue; } for (const x of f.list) s.add(x); out.elsewhere.push({ clue: f.clue, ref: f.ref, places: f.places, share: f.share, sure: +f.sure.toFixed(1), from: from(f.list, f.ref) }); }
  return out;
}

const once = (f) => { const m = new Map(); return (k) => { if (!m.has(k)) m.set(k, f(k)); return m.get(k); }; };
export function mind({ layers, swapsOf, trusting = () => true, deals = DEALS, refOf = null }) {
  const byWord = new Map(), byOriginal = new Map(), put = (m, k, r) => { const l = m.get(k); if (l) l.push(r); else m.set(k, [r]); };
  for (const { name, files } of layers) for (const f of files) if ((f.sources ?? []).every(trusting)) for (const r of f.rows) { const x = { ...r, voice: f.voice, text: f.text, layer: name }; put(byWord, r.w, x); put(byOriginal, r.is, x); }
  const referentsOf = once((o) => { const rows = byOriginal.get(o) ?? [], V = new Map(); for (const r of rows) { if (!V.has(r.voice)) V.set(r.voice, []); V.get(r.voice).push(r); } const vs = [...V.keys()], swaps = []; for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) swaps.push(...swapsOf([vs[i], vs[j]].map((v) => ({ voice: v, rows: V.get(v) })), [vs[i], vs[j]]).swaps); return formReferents([{ rows }], swaps).referents; });
  const names = once((o) => new Map(referentsOf(o).flatMap((r) => Object.keys(r.names).map((w) => [w, r.id])))), is = refOf ? (r) => refOf(r.is, r.w) ?? `?${r.is}` : (r) => names(r.is).get(r.w) ?? `?${r.is}`;
  const commonly = once((w) => { const rows = byWord.get(w); if (!rows) return null; const v = verdict(said(tally(rows, is))); return v === "parted" ? null : v; }), base = { get: commonly };
  const signOf = (w) => { const r = byWord.get(w)?.[0]; return r ? `sign:${hash([r.text, r.at])}` : null; }, believe = once((w) => ({ sign: signOf(w), word: w, ...weighWord(byWord.get(w) ?? [], is, base, { deals }) }));
  /** what a word is, met with these clues: the surest that speaks, else what it commonly is */
  const meaning = (w, by = []) => { const b = believe(w), mine = new Set(by.map((c) => nameClue(c, base))), e = b.elsewhere.filter((x) => mine.has(x.clue)).sort((x, y) => y.sure - x.sure || cmp(x.clue, y.clue))[0]; return e ?? (b.common ? { clue: null, sure: null, ...b.common } : null); };
  return { believe, meaning, referentsOf, signOf, commonly, words: () => [...byWord.keys()] };
}

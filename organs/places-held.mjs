#!/usr/bin/env node
// places-held.mjs: WHICH THING SHE BELIEVES A WORD NAMES, AND WHERE IT NAMES ANOTHER. Totals are what was met; a belief is what she could not break. Read from the log: one penelope.referents_held, one janus.place_totals, and the
// panini.word_places it rests on (she needs them text by text, to take each away). Written: one penelope.places_held (EVA·Pattern). Clues and words are ids to her; she reads no spelling.
//   1. A CLAIM: "this word names R", or "this word, met so, names R" (so: one clue of place or company). R is a referent: a place, not a word. The company in a clue is named by the referent IT commonly is, where that is held:
//      "it belongs to R7", whichever of its names stood there. Where not, by the word as it stands.
//   2. SHE TRIES TO BREAK IT, three times. Take away any one VOICE (two texts paired by one hand are one voice): somebody must still say it. Take away any one TEXT: R must still be the commonest, in every voice.
//      And CHANCE (clues only): the same words with what they were said to be dealt among the passages again. `sure` is how unlikely the count is for that word in the weaker voice (tens: 3 is one in a thousand);
//      the bar is set where dealt words would make at most NOISE as many beliefs as the real ones do (`bar`, `by_chance`).
//   3. WHAT IS WRITTEN is the difference that makes a difference: what each word is, and only those clues where it is held to be something ELSE (`same` counts the others). A clue whose every place a surer one already speaks for is
//      folded into it (`folded`).
//   4. HOW SURE: every belief has `share`, how much of its places bore it out in the weaker voice, and `sure` (null for what a word is by itself).
//   5. WHO MAY USE IT: `modes`: a voice is heard in a mode only where every source it rests on may be used there. One voice left, all of it waits.
//   body { totals, referents, voices, beliefs: <blob [[w, clue or null, R, places, share, sure]]>, contested: <blob [[w, clue or null, [what each voice says]]]>, held, elsewhere, same, folded, chance, bar, by_chance, contests, waiting, modes }
//   meaningOf(beliefs) reads them back: a word and its clues in, a referent out, with the belief it stands on.
//   NOT DONE: clues together (the surest one speaks); a third text to settle a contested one.
//   node organs/places-held.mjs <logdir>       env PHAROS_LIB
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "penelope", KIND = "penelope.places_held", CELL = "EVA·Pattern";
const MODES = { commercial: ["open"], noncommercial: ["open", "noncommercial"] }, cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// the commonest, or null where there is none or a draw
const best = (m) => { let k = null, n = 0, draw = false; for (const [x, c] of m) if (c > n) { k = x; n = c; draw = false; } else if (c === n && c) draw = true; return draw ? null : k; };
/** stands(texts) -> what one voice says whichever text is taken away, or null. texts: Map text -> Map is -> count */
export function stands(texts) { const all = new Map(); for (const m of texts.values()) for (const [k, n] of m) all.set(k, (all.get(k) ?? 0) + n); const x = best(all); if (x === null) return null; for (const m of texts.values()) { const less = new Map(all); for (const [k, n] of m) less.set(k, less.get(k) - n); if (best(less) !== x) return null; } return x; }

const lf = [0]; const lfact = (n) => { while (lf.length <= n) lf.push(lf.at(-1) + Math.log(lf.length)); return lf[n]; };
/** unlikely(k, n, q) -> tens of odds against k or more of n where each comes with chance q */
export function unlikely(k, n, q) { if (q >= 1) return 0; let s = 0; for (let i = k; i <= n; i++) s += Math.exp(lfact(n) - lfact(i) - lfact(n - i) + i * Math.log(q) + (n - i) * Math.log1p(-q)); return s > 0 ? Math.max(0, -Math.log10(s)) : 300; }
const NAMED = new Set(["n", "v", "vc", "f", "fc"]);   // the kinds of clue that end in a word of its company
/** nameClue(clue, base) -> the clue with its company named by the referent it commonly is */
export const nameClue = (c, base) => { if (!NAMED.has(c.slice(0, c.indexOf(":")))) return c; const i = c.lastIndexOf(":"), r = base.get(c.slice(i + 1)); return r ? `${c.slice(0, i + 1)}${r}` : c; };
const NOISE = 0.05, LEAST = 4;   // two voices, two texts each: fewer cannot stand

/** weighPlaces(files, refOf, { seed }) -> { beliefs, contested, ... }: pure. files: [{ voice, text, rows }]; refOf(original, w) -> referent or null */
export function weighPlaces(files, refOf = (is) => is, { seed = 1 } = {}) {
  const R = files.flatMap((f) => f.rows.map((r) => ({ w: r.w, p: r.p ?? r.at, at: r.at, by: r.by, voice: f.voice, text: f.text, is: refOf(r.is, r.w) ?? `?${r.is}` }))), voices = [...new Set(files.map((f) => f.voice))].sort(cmp);
  const words = new Map(); for (const r of R) { if (!words.has(r.w)) words.set(r.w, []); words.get(r.w).push(r); } const names = [...words.keys()].sort(cmp);
  const tally = (rows, is) => { const V = new Map(); rows.forEach((r) => { let t = V.get(r.voice); if (!t) V.set(r.voice, (t = new Map())); let m = t.get(r.text); if (!m) t.set(r.text, (m = new Map())); const k = is(r); m.set(k, (m.get(k) ?? 0) + 1); }); return V; }, count = (t, k) => { let n = 0, all = 0; for (const m of t.values()) for (const [x, c] of m) { all += c; if (x === k) n += c; } return [n, all]; };
  const judge = (V) => (V.size < 2 ? null : voices.map((v) => (V.has(v) ? stands(V.get(v)) : null))), real = (x) => !x.startsWith("?"), out = { held: 0, elsewhere: 0, same: 0, folded: 0, chance: 0, contests: 0, waiting: 0 }, beliefs = [], contested = [], base = new Map(), whole = new Map();
  for (const w of names) { const V = tally(words.get(w), (r) => r.is), said = judge(V); whole.set(w, V); if (!said || said.includes(null)) { out.waiting++; continue; } if (new Set(said).size > 1) { out.contests++; contested.push([w, null, said]); continue; } if (!real(said[0])) { out.waiting++; continue; }
    const c = [...V.values()].map((t) => count(t, said[0])); base.set(w, said[0]); out.held++; beliefs.push([w, null, said[0], c.reduce((a, x) => a + x[0], 0), +Math.min(...c.map(([n, all]) => n / all)).toFixed(3), null]); }
  let z = seed; const dice = (n) => (z = (z * 48271) % 2147483647) % n, dealt = [], found = [];
  for (const w of names) { const rows = words.get(w), V = whole.get(w), cl = new Map(); if (V.size < 2 || rows.length < LEAST) continue;
    for (const r of rows) for (const c of new Set(r.by.map((c) => nameClue(c, base)))) { if (!cl.has(c)) cl.set(c, []); cl.get(c).push(r); }
    // what each passage's word was said to be, dealt among the passages: the two voices of a passage keep together
    const P = new Map(); for (const r of rows) { if (!P.has(r.p)) P.set(r.p, new Map()); const m = P.get(r.p); if (!m.has(r.voice)) m.set(r.voice, []); r.i = m.get(r.voice).push(r.is) - 1; } const ps = [...P.keys()].sort(cmp), to = ps.slice(); for (let i = to.length - 1; i > 0; i--) { const j = dice(i + 1); [to[i], to[j]] = [to[j], to[i]]; } const go = new Map(ps.map((p, i) => [p, to[i]]));
    for (const r of rows) { const m = P.get(go.get(r.p)), l = m.get(r.voice) ?? [...m.values()][0]; r.d = l[r.i % l.length]; }
    const share = new Map(); const odds = (T, k) => Math.min(...voices.map((v) => { const [n, all] = count(T.get(v), k), key = `${v} ${k}`; if (!share.has(key)) { const [a, b] = count(V.get(v), k); share.set(key, (a + 0.5) / (b + 1)); } return unlikely(n, all, share.get(key)); }));
    for (const c of [...cl.keys()].sort(cmp)) { const list = cl.get(c); if (list.length < LEAST) { out.waiting++; continue; }
      const T = tally(list, (r) => r.is), said = judge(T); if (!said || said.includes(null)) out.waiting++; else if (new Set(said).size > 1) { out.contests++; contested.push([w, c, said]); } else if (!real(said[0])) out.waiting++; else if (said[0] === base.get(w)) out.same++; else { const n = [...T.values()].map((t) => count(t, said[0])); found.push({ w, c, is: said[0], n: n.reduce((a, x) => a + x[0], 0), share: Math.min(...n.map(([a, b]) => a / b)), sure: odds(T, said[0]), list }); }
      const D = tally(list, (r) => r.d), lot = judge(D); if (lot && !lot.includes(null) && new Set(lot).size === 1 && real(lot[0]) && lot[0] !== base.get(w)) dealt.push(odds(D, lot[0])); } }
  // the lowest bar over which dealt words make no more than NOISE of what the real ones do
  const S = found.map((f) => f.sure).sort((a, b) => b - a); dealt.sort((a, b) => b - a); let bar = Infinity, j = 0; for (let i = 0; i < S.length; i++) { if (i + 1 < S.length && S[i + 1] === S[i]) continue; while (j < dealt.length && dealt[j] >= S[i]) j++; if (j <= NOISE * (i + 1)) bar = S[i]; } const over = dealt.filter((x) => x >= bar).length;
  const groups = new Map(); for (const f of found) { if (f.sure < bar) { out.chance++; continue; } const k = `${f.w} ${f.is}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(f); }
  for (const g of groups.values()) { const spoken = new Set(); g.sort((a, b) => b.sure - a.sure || b.n - a.n || cmp(a.c, b.c)); for (const f of g) { const mine = f.list.map((r) => `${r.voice} ${r.at}`); if (mine.every((x) => spoken.has(x))) { out.folded++; continue; } for (const x of mine) spoken.add(x); out.elsewhere++; beliefs.push([f.w, f.c, f.is, f.n, +f.share.toFixed(3), +f.sure.toFixed(1)]); } }
  beliefs.sort((a, b) => (a[1] !== null) - (b[1] !== null) || cmp(a[0], b[0]) || (b[5] ?? 0) - (a[5] ?? 0) || cmp(a[1], b[1])); return { beliefs, contested, ...out, bar: bar === Infinity ? null : +bar.toFixed(2), by_chance: over };
}
/** meaningOf(beliefs) -> (w, clues) => { ref, share, sure, clue } or null: the surest clue that speaks, else what the word commonly is */
export function meaningOf(beliefs) { const base = new Map(), own = new Map(), at = new Map(); for (const b of beliefs) if (b[1] === null) { base.set(b[0], b[2]); own.set(b[0], b); } else at.set(`${b[0]} ${b[1]}`, b);
  return (w, by = []) => { let best = null; for (const c of by) { const b = at.get(`${w} ${nameClue(c, base)}`); if (b && (!best || b[5] > best[5] || (b[5] === best[5] && cmp(b[1], best[1]) < 0))) best = b; } const b = best ?? own.get(w); return b ? { ref: b[2], share: b[4], sure: b[5], clue: b[1] } : null; }; }

/** holdPlaces({ P, dir }) -> the body written; asked again with nothing changed it adds nothing */
export function holdPlaces({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), t = all.findLast((e) => e.kind === "janus.place_totals" && !gone.has(e.id)); if (!t) throw new Error("nothing was counted on this log yet"); const g = all.findLast((e) => e.kind === "penelope.referents_held" && !gone.has(e.id)); if (!g) throw new Error("no referents are held on this log yet: form them first");
  const live = new Map(all.map((e) => [e.id, e])), from = t.of.map((id) => live.get(id)).filter((e) => e?.kind === "panini.word_places"); if (from.some((e) => gone.has(e.id))) throw new Error("a text these totals rest on was taken back: count again first");
  const files = from.map((e) => ({ voice: e.body.voice, text: e.body.text, sources: e.body.sources, rows: JSON.parse(P.getBlob(h, e.body.rows).toString("utf8")) })), status = (id) => all.findLast((e) => e.kind === "panini.marks_source" && !gone.has(e.id) && e.body.id === id)?.body.status ?? "check";
  const to = new Map(JSON.parse(P.getBlob(h, g.body.referents).toString("utf8")).flatMap((r) => Object.keys(r.names).map((n) => [JSON.stringify([r.original, n]), r.id]))), refOf = (is, w) => to.get(JSON.stringify([is, w])) ?? null, say = ({ beliefs, contested, ...n }) => n, w = weighPlaces(files, refOf), done = new Map([[files.length, say(w)]]), modes = Object.fromEntries(Object.entries(MODES).map(([mode, ok]) => { const may = files.filter((f) => f.sources.every((s) => ok.includes(status(s)))); return [mode, { voices: [...new Set(may.map((f) => f.voice))].sort(cmp), ...(done.get(may.length) ?? say(weighPlaces(may, refOf))) }]; }));
  const blob = (x) => P.putBlob(h, Buffer.from(JSON.stringify(x))), body = { totals: t.id, referents: g.id, voices: [...new Set(files.map((f) => f.voice))].sort(cmp), beliefs: blob(w.beliefs), contested: blob(w.contested), ...say(w), modes }, addr = "places_held:all";
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const prior = all.findLast((e) => e.kind === KIND && e.addr === addr && !gone.has(e.id)); if (prior && P.canonical(prior.body) === P.canonical(body)) return { ...body, added: 0 };
  P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [t.id, g.id, ...(prior ? [prior.id] : [])] }); return { ...body, added: 1 };
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: PHAROS_LIB=<module> node organs/places-held.mjs <logdir>"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify(holdPlaces({ P, dir: path.resolve(dir) })));
}

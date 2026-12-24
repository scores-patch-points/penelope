// TRIED AND NOT USED (PREREG.md): reopening whom a pronoun is on, on the whole text or after a telling.
// reasoned out (owner, 2026-12-23), so it is a belief of hers: kept with its rivals, reopened by what comes after and by being told, never erased.
//   reopened    a being goes by what the whole text calls them, not only what came before the word. Each word is judged on every OTHER word, so a call never supports itself
//   told        a source says whom a word is on: that counts as 1, is not weighed again, and the rest are judged again with it. A typed gap: tellings are not yet weighed against each other
//   nobody      below the line `say` is null: "they". Someone told to be on nobody offered is a call too
// Pure: words in, words out. The log is whomLog's.
const L0 = Math.log(0.5), goes = (by, all, K) => Math.log(((by ?? 0) + 0.5) / ((all ?? 0) + 1)) - L0;
/** holdWhom(words, { weight, line, told, wide, most }) -> { words: [{ ...word, possible, say, first, moved, told }], passes, settled }
 *    words   the reader's w.whom.words, in reading order: { at, kind, possible: [{ id, belief }], say }
 *    weight  what the reader learned an alias already gone by to be worth (its table's "goes")
 *    told    Map word index -> { to: id | null, by }     wide  reopen on the whole text (false: only what a telling touches) */
export function holdWhom(words, { weight, line, told = new Map(), wide = true, most = 10 } = {}) {
  const P = words.map((w, i) => { const t = told.get(i); return new Map(t ? (t.to ? [[t.to, 1]] : []) : w.possible.map((p) => [p.id, p.belief])); }), first = words.map((w) => new Map(w.possible.map((p) => [p.id, p.belief])));
  const add = (m, id, K, v) => { const x = m.get(id) ?? { all: 0, by: {} }; x.all += v; x.by[K] = (x.by[K] ?? 0) + v; m.set(id, x); };
  // what each word was judged on at first: what stood before it, as first believed
  const run = new Map(), then = words.map((w, i) => { const g = new Map([...first[i].keys()].map((id) => { const x = run.get(id); return [id, goes(x?.by[w.kind], x?.all)]; })); for (const [id, v] of first[i]) add(run, id, w.kind, v); return g; });
  const topOf = (m) => [...m].reduce((a, b) => (b[1] > (a?.[1] ?? 0) ? b : a), null)?.[0] ?? null; let passes = 0, settled = !wide && !told.size;
  while (!settled && passes < most) {
    passes++; const now = new Map(); P.forEach((m, i) => { for (const [id, v] of m) add(now, id, words[i].kind, v); }); let moved = 0;
    // told only: the first calls stand but for the difference the tellings make
    const base = wide ? null : (() => { const b = new Map(); first.forEach((m, i) => { for (const [id, v] of m) add(b, id, words[i].kind, v); }); return b; })();
    const next = words.map((w, i) => { if (told.has(i) || first[i].size < 2) return P[i]; const less = (m, id, own) => { const x = m.get(id), v = own.get(id) ?? 0; return goes((x?.by[w.kind] ?? 0) - v, (x?.all ?? 0) - v); };
      const z = [...first[i]].map(([id, b]) => [id, Math.log(b + 1e-6) + weight * (less(now, id, P[i]) - (wide ? then[i].get(id) : less(base, id, first[i])))]), top = Math.max(...z.map((x) => x[1])), e = z.map(([id, v]) => [id, Math.exp(v - top)]), all = e.reduce((a, x) => a + x[1], 0), m = new Map(e.map(([id, v]) => [id, v / all])); if (topOf(m) !== topOf(P[i])) moved++; return m; });
    next.forEach((m, i) => { P[i] = m; }); settled = !moved;
  }
  return { passes, settled, words: words.map((w, i) => { const possible = [...P[i]].map(([id, belief]) => ({ ...w.possible.find((p) => p.id === id), id, belief: +belief.toFixed(4) })).sort((a, b) => b.belief - a.belief), t = told.get(i), top = possible[0]; return { ...w, possible, say: t ? t.to : top && top.belief >= line ? top.id : null, first: w.possible, moved: topOf(P[i]) !== topOf(first[i]), told: t ? t.by : null }; }) };
}

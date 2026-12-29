// penelope/organs/language-held.mjs — WHICH LANGUAGE A STARTLING PASSAGE HOLDS, ONCE LATER WORDS SAY SO (owner, 2026-12-27). Khôra's startle keeps every language with its
// weight; nothing is thrown away. What the same person says before and after is more evidence, and the whole talk is weighed as one (2026-12-29): what each saying's own words said
// (khôra's `ends` over `met`), how readily this talk changes (her newest chance of a change), and where it goes when it does (to a language it has been in, as often as it has been in
// it, or to any at all, that counting as one saying). So a talk in one language settles a doubtful passage, and a talk that goes back and forth does not drag a sentence into its
// neighbour's language. It is held for a language only when that has at least SETTLED of the weight. Otherwise it stays open, and a later saying may settle it.
//   penelope.languages_together (CON·Figure) { saying, pairs: [{ startle, other, language, weight }] }   when a saying leaves more than one passage in doubt
//   penelope.language_held (EVA·Figure) { saying, startle, standing: "chosen" | "open", chosen, weights, over }   a new entry only when what she holds changes
export const SETTLED = 0.95;
const KIND = "penelope.language_held", CELL = "EVA·Figure", TOGETHER = "penelope.languages_together", TOGETHER_CELL = "CON·Figure";

const norm = (v) => { const all = v.reduce((x, y) => x + y, 0); return v.map((x) => x / all); }, LEAST = 5e-5; // a weight khôra rounded away

/** besides(heard) → for each saying, a function language → how much more or less likely the rest of the talk makes it than it was when the saying was met. heard: bodies of
 *  `khora.language_heard` of one person's talk, in order. given: { at, language } takes one of them to be in that language, whatever its words said. A saying heard before khôra kept what it was met with (`met`) says nothing of its own. */
export function besides(heard, given = null) {
  const names = [...new Set(heard.flatMap((x) => (x.ends ?? []).map((y) => y.language)))]; if (heard.length < 2 || !names.length) return heard.map(() => () => 1);
  const said = heard.map((x) => { if (!x.ends?.length || !x.met?.length) return names.map(() => 1); const e = new Map(x.ends.map((y) => [y.language, y.weight])), m = new Map(x.met.map((y) => [y.language, y.weight])); return names.map((l) => Math.max(e.get(l) ?? 0, LEAST) / Math.max(m.get(l) ?? 0, LEAST)); });
  if (given) said[given.at] = names.map((l) => (l === given.language ? 1 : 0));
  const change = heard.at(-1).change;
  /** where a change goes, told by every saying but this one: a passage is no witness for itself */
  const been = heard.map((x, t) => names.map((l) => given?.at === t ? +(l === given.language) : x.ends?.find((y) => y.language === l)?.weight ?? 0)), goes = (t) => norm(names.map((_, i) => been.reduce((a, b, j) => a + (j === t ? 0 : b[i]), 0) + 1 / names.length));
  return heard.map((x, t) => {
    if (!x.met?.length) return () => 1;
    const to = goes(t), step = (v) => { const all = v.reduce((a, b) => a + b, 0); return v.map((y, i) => y * (1 - change) + all * change * to[i]); }, back = (v) => { const all = v.reduce((a, y, i) => a + y * to[i], 0); return v.map((y) => y * (1 - change) + change * all); };
    let before = norm(heard[0].met?.length ? names.map((l) => Math.max(heard[0].met.find((y) => y.language === l)?.weight ?? 0, LEAST)) : names.map(() => 1)); for (let i = 0; i < t; i++) before = norm(step(before.map((y, k) => y * said[i][k])));
    let after = names.map(() => 1); for (let i = heard.length - 1; i > t; i--) after = norm(back(after.map((y, k) => y * said[i][k])));
    const met = new Map(x.met.map((y) => [y.language, y.weight])), by = new Map(names.map((l, i) => [l, before[i] * after[i] / Math.max(met.get(l) ?? 0, LEAST)]));
    return (l) => by.get(l) ?? 0;
  });
}

/** held(startles, heard) → for each, { startle, weights, standing, chosen, over }. startles: entries `khora.startle` of one person's talk; heard: her entries
 *  `khora.language_heard` of it, in order. */
export function held(startles, heard = []) {
  const rest = besides(heard.map((e) => e.body)), place = new Map(heard.map((e, i) => [e.body.saying, i])), real = startles.filter((e) => !e.body.back);
  return real.map((e) => {
    const more = rest[place.get(e.body.saying)] ?? (() => 1), raw = e.body.to.map((r) => ({ language: r.language, weight: r.weight * more(r.language) })), all = raw.reduce((a, r) => a + r.weight, 0);
    const weights = (all ? raw.map((r) => ({ language: r.language, weight: +(r.weight / all).toFixed(4) })) : e.body.to).toSorted((a, b) => b.weight - a.weight || a.language.localeCompare(b.language)), yes = weights[0].weight >= SETTLED;
    return { startle: e.id, weights, standing: yes ? "chosen" : "open", chosen: yes ? weights[0].language : null, over: heard.filter((x) => x.body.saying !== e.body.saying && x.id).map((x) => x.id) };
  });
}

/** WHAT ONE PASSAGE BEING IN A LANGUAGE SAYS OF ANOTHER (2026-12-29). Two doubtful passages are not two doubts when they share a word: "Klaus singt." and "Singt Klaus?" are both German
 *  or neither is. A word said again in the same language is a word being said again, as often as this talk says a word again; in another language it had to be come by a second time, unless
 *  it is a name.   together(startles, heard, words) → [{ startle, other, language, weight }]   how likely `other` is in the language, `startle` being in it.
 *  words(startle) → { languages, words: [{ form, name, lp }] }, the reader's weights for that passage's words, or null */
export function together(startles, heard, words) {
  const real = startles.filter((e) => !e.body.back), place = new Map(heard.map((e, i) => [e.body.saying, i])), bodies = heard.map((e) => e.body), W = new Map(real.map((e) => [e.id, words(e)])), out = [];
  let again = 0, n = 0; const met = new Set(); for (const e of real) for (const w of W.get(e.id)?.words ?? []) { const f = w.form.toLowerCase(); n++; again += met.has(f); met.add(f); }
  const often = (again + 1) / (n + 2);
  for (const e of real) for (const { language, weight } of e.body.to) { if (weight < LINKED || !place.has(e.body.saying)) continue; const rest = besides(bodies, { at: place.get(e.body.saying), language }), mine = W.get(e.id);
    for (const o of real) { const its = W.get(o.id); if (o.id === e.id || o.body.saying === e.body.saying || !place.has(o.body.saying) || !its || !mine) continue; const more = rest[place.get(o.body.saying)], forms = new Set(mine.words.map((w) => w.form.toLowerCase()));
      const shared = its.words.filter((w) => forms.has(w.form.toLowerCase()));
      const worth = (l) => shared.reduce((a, w) => { const i = its.languages.indexOf(l); if (i < 0) return a; const said = often / Math.max(mine.words.length, 1) / Math.exp(w.lp[i]); return a * (1 - often + (l === language ? said : w.name * said)); }, 1);
      const raw = o.body.to.map((r) => [r.language, r.weight * more(r.language) * worth(r.language)]), all = raw.reduce((a, r) => a + r[1], 0); if (all) out.push({ startle: e.id, other: o.id, language, weight: +((raw.find((r) => r[0] === language)?.[1] ?? 0) / all).toFixed(4) }); } }
  return out;
}
const LINKED = 0.01; // a language with less than this of a passage is not followed from there

export function holdLanguages({ P, h, saying }) {
  const all = P.entries(h), s = all.find((e) => e.id === saying && e.kind === "instance.saying"); if (!s) throw new Error("no such saying on the log (instance.saying)");
  const startles = all.filter((e) => e.kind === "khora.startle" && e.body.source === s.body.source); if (!startles.length) return 0;
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  let n = 0; const heard = all.filter((e) => e.kind === "khora.language_heard" && e.body.source === s.body.source);
  /** the reader's weights for the words of one passage */
  const words = (e) => { const w = all.find((x) => x.kind === "panini.word_weights" && x.body.saying === e.body.saying), bytes = w && P.getBlob(h, w.body.weights); if (!bytes) return null; const r = JSON.parse(bytes.toString("utf8"));
    return { languages: r.languages, words: r.words.filter((x) => x.at[0] >= e.body.at[0] && x.at[1] <= e.body.at[1]).map((x) => ({ form: x.form, name: x.name ?? 0, lp: x.lp })) }; };
  const pairs = together(startles, heard, words);
  if (pairs.length) { if (!P.hasKind(h, TOGETHER)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${TOGETHER}`, body: { name: TOGETHER, cell: TOGETHER_CELL } }); P.weave(h, { cell: TOGETHER_CELL, kind: TOGETHER, addr: `languages_together:${saying}`, of: [saying, ...startles.map((e) => e.id)], body: { saying, pairs } }); }
  for (const x of held(startles, heard)) {
    const was = all.findLast((e) => e.kind === KIND && e.body.startle === x.startle);
    if (was && was.body.standing === x.standing && was.body.chosen === x.chosen) continue;
    P.weave(h, { cell: CELL, kind: KIND, addr: `language_held:${x.startle}:${saying}`, of: [x.startle, ...x.over, ...(was ? [was.id] : [])], body: { saying, ...x } }); n++;
  }
  return n;
}

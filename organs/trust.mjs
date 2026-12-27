// penelope/organs/trust.mjs: weigh.mjs WITHOUT ITS BOXES (owner, 2026-12-23: "no hard slots, it all needs to be continuous with DMDs and penelope making calls").
// weigh.mjs files a saying as taken, lie, mistaken or doubted, and one lie takes a teller's word from all to nothing. Here every happening reaches someone with a weight w in 0..1, what they
// hold about a thing is a share for each place, and a story of weighted happenings is again such a story, so it folds as folds.mjs does. Nothing here decides: `call` names the leading place and
// how far ahead it is; whether that lead matters is asked by the caller (does another choice change what happens?).
// TWO TRAITS, of a person, handed in: trusting (how likely they take a stranger to be honest) and forgiving (how often they think an honest teller is wrong or lies all the same).
// Between them a teller is honest or carries no signal (Zenodotus embedded-query.js): right as often as chance over the places in play. Each saying proved right or wrong by one's own eyes moves the odds.
// SETTLED, the third trait: how many people's worth of life stands behind her trusting. What one teller turns out to be is also evidence about people, so it moves how she hears everyone else:
// little if she is settled, much if not. Three levels (owner: a difference that makes a difference; startle, a DMD of a DMD; shock, a DMD of a startle): what she believes; how far his word can
// change it; how far anyone's can. `levels` says how much each happening moved each. Trust is never stored: it is worked out from what passed between them, every time.
// TYPED GAPS: a teller is trusted alike about everything; a saying is proved wrong only against what cannot change (final), and right only when the thing is next seen there; the traits are one pair for every being unless given per being.
const when = (e) => e.was ?? e.n, W = (e) => e.w ?? 1, TRAITS = { trusting: 0.9, forgiving: 0.05, settled: 10 };
const unfold = (e, n, w) => [{ ...e, n, was: when(e), w: w * W(e) }, ...(e.of && !e.by ? unfold(e.of, n, w * W(e)) : [])];
/** shares(story, thing) -> Map place -> share; "" is the share of not knowing */
export function shares(story, thing) {
  let d = new Map([["", 1]]), fixed = 0;
  for (const e of story.filter((x) => x.says?.thing === thing).sort((a, b) => when(a) - when(b) || a.n - b.n)) { const w = W(e) * (1 - fixed); if (w <= 0) continue; d = new Map([...d].map(([k, v]) => [k, v * (1 - w)])); d.set(e.says.place, (d.get(e.says.place) ?? 0) + w); if (e.says.final) fixed += w; }
  return d;
}
/** call(story, thing) -> { place | null, share, lead } */
export function call(story, thing) { const s = [...shares(story, thing)].sort((a, b) => b[1] - a[1]); return { place: s[0][0] || null, share: s[0][1], lead: s[0][1] - (s[1]?.[1] ?? 0) }; }
const traitsOf = (t, b) => ({ ...TRAITS, ...(t?.trusting !== undefined || t?.forgiving !== undefined || t?.settled !== undefined ? t : t?.[b] ?? {}) });
/** has(story, being, traits) -> { story, tellers: Map teller -> { honest, word } }: honest = how likely they are taken to be, word = how much their next word weighs */
export function has(story, being, traits = null) {
  const { trusting, forgiving, settled } = traitsOf(traits, being), own = [], tells = [];
  for (const e of story) { if (!e.with.includes(being)) continue; if (e.of && e.by) { if (e.by === being) { own.push(e); if (e.meant) own.push(...unfold(e.of, e.n, e.meant * W(e))); } else tells.push(e); } else own.push(e, ...(e.of ? unfold(e.of, e.n, W(e)) : [])); }
  const seen = own.filter((e) => e.says && !(e.of && e.by)), places = new Set([...seen, ...tells.map((t) => t.of)].map((e) => e.says?.place).filter(Boolean)), chance = 1 / Math.max(2, places.size), odds = new Map(), blame = new Map();
  const move = (by, k) => odds.set(by, (odds.get(by) ?? 1) * k);
  for (const e of tells) { const s = e.of.says; if (!s) continue;
    const fixed = seen.filter((c) => c.says.final && c.says.thing === s.thing && when(c) < when(e)).reduce((a, c) => Math.max(a, W(c)), 0), sure = seen.find((c) => c.says.final && c.says.thing === s.thing && when(c) < when(e));
    if (sure && sure.says.place !== s.place) { const before = [...seen, ...tells.filter((t) => t !== e)].filter((x) => when(x) < when(e)), knew = shares(has(before, e.by, traits).story, s.thing).get(sure.says.place) ?? 0; blame.set(e, fixed * knew); move(e.by, 1 - blame.get(e) + blame.get(e) * (forgiving / (1 - chance))); }   // he may not have known: only so far as he did is it held against him
    else { const next = seen.filter((c) => c.says.thing === s.thing && when(c) > when(e)).sort((a, b) => when(a) - when(b))[0]; if (next && next.says.place === s.place && !seen.some((c) => c.says.thing === s.thing && when(c) < when(e) && c.says.place === s.place)) move(e.by, 1 + W(next) * ((1 - forgiving) / chance - 1)); } }
  // odds: what passed between them, apart from where she started. A teller nothing has been learned of says nothing about people
  const post = (p, k) => { const o = (p / (1 - p)) * k; return o === Infinity ? 1 : o / (1 + o); }, people = (but) => { const o = [...odds].filter(([b, k]) => b !== but && k !== 1); return settled === Infinity ? trusting : (trusting * settled + o.reduce((t, [, k]) => t + post(trusting, k), 0)) / (settled + o.length); };
  const honest = (by) => post(people(by), odds.get(by) ?? 1), word = (by) => { const h = honest(by); return h * (1 - forgiving); }, out = [...own];   // what a no-signal teller says moves nothing: right by chance is not evidence
  for (const e of tells) { out.push({ ...e, meant: (1 - (blame.get(e) ?? 0)) * honest(e.by) }); if (e.of.says) out.push(...unfold(e.of, e.n, W(e) * word(e.by))); else if (e.of.of) out.push(...unfold(e.of, e.n, W(e) * word(e.by))); }
  return { story: out.sort((a, b) => a.n - b.n), tellers: new Map([...new Set(tells.map((t) => t.by))].map((b) => [b, { honest: honest(b), word: word(b) }])), stranger: people(null) * (1 - forgiving) };
}
/** what the last of the path holds, as the ones before take it */
export const thinks = (story, path, thing, traits = null) => call(path.reduce((s, b) => has(s, b, traits).story, story), thing);
/** levels(story, being, things, traits) -> per happening that reached them: how far it moved what they hold (1), how far one teller's word can move them (2), how far a stranger's can (3). 0..1 each */
export function levels(story, being, things, traits = null) {
  const at = (s) => { const h = has(s, being, traits); return { d: things.map((t) => shares(h.story, t)), t: h.tellers, x: h.stranger }; }, out = []; let was = at([]);
  for (let i = 0; i < story.length; i++) { if (!story[i].with.includes(being)) continue; const now = at(story.slice(0, i + 1)), gap = (a, b) => { let g = 0; for (const k of new Set([...a.keys(), ...b.keys()])) g += Math.abs((a.get(k) ?? 0) - (b.get(k) ?? 0)); return g / 2; };
    out.push({ n: story[i].n, belief: Math.max(...now.d.map((d, j) => gap(d, was.d[j]))), teller: Math.max(0, ...[...now.t].map(([b, v]) => Math.abs(v.word - (was.t.get(b)?.word ?? was.x)))), anyone: Math.abs(now.x - was.x) }); was = now; }
  return out;
}

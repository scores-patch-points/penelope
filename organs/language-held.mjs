// penelope/organs/language-held.mjs — WHICH LANGUAGE A STARTLING PASSAGE HOLDS, ONCE LATER WORDS SAY SO (owner, 2026-12-27). Khôra's startle keeps every language with its
// weight; nothing is thrown away. What the same person is heard in afterwards, or was before, is more evidence: a passage's rivals are weighed again with the weight each
// language has in that person's other passages (one and that weight, times the passage's own). It is held for a language only when that leaves at least SETTLED of the
// weight there; otherwise it stays open, and a later saying may settle it.
//   penelope.language_held (EVA·Figure) { saying, startle, standing: "chosen" | "open", chosen, weights, over }   a new entry only when what she holds changes
export const SETTLED = 0.95;
const KIND = "penelope.language_held", CELL = "EVA·Figure";

/** held(startles) → for each, { startle, weights, standing, chosen, over }. startles: entries `khora.startle` of one person's talk. */
export function held(startles) {
  const real = startles.filter((e) => !e.body.back);
  return real.map((e) => {
    const others = real.filter((x) => x.id !== e.id), mass = new Map();
    for (const x of others) for (const r of x.body.to) mass.set(r.language, (mass.get(r.language) ?? 0) + r.weight);
    const raw = e.body.to.map((r) => ({ language: r.language, weight: r.weight * (1 + (mass.get(r.language) ?? 0)) })), all = raw.reduce((a, r) => a + r.weight, 0);
    const weights = raw.map((r) => ({ language: r.language, weight: +(r.weight / all).toFixed(4) })).sort((a, b) => b.weight - a.weight || a.language.localeCompare(b.language)), yes = weights[0].weight >= SETTLED;
    return { startle: e.id, weights, standing: yes ? "chosen" : "open", chosen: yes ? weights[0].language : null, over: others.map((x) => x.id) };
  });
}

export function holdLanguages({ P, h, saying }) {
  const all = P.entries(h), s = all.find((e) => e.id === saying && e.kind === "instance.saying"); if (!s) throw new Error("no such saying on the log (instance.saying)");
  const startles = all.filter((e) => e.kind === "khora.startle" && e.body.source === s.body.source); if (!startles.length) return 0;
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  let n = 0;
  for (const x of held(startles)) {
    const was = all.findLast((e) => e.kind === KIND && e.body.startle === x.startle);
    if (was && was.body.standing === x.standing && was.body.chosen === x.chosen) continue;
    P.weave(h, { cell: CELL, kind: KIND, addr: `language_held:${x.startle}:${saying}`, of: [x.startle, ...x.over, ...(was ? [was.id] : [])], body: { saying, ...x } }); n++;
  }
  return n;
}

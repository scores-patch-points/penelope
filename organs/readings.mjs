// penelope/organs/readings.mjs — THE READINGS STILL OPEN. A reader that cannot tell logs every reading of a sentence as rivals, and marks its guess (owner, 2026-12-22:
// "keep all until Penelope decides but our guessing stays on record"). Nothing here picks one. A choice is made by whoever has the evidence, and is one more entry:
// the guess and the rivals stay. Rivals that claim the same things need no choice: the difference makes no difference.
const claimsOf = (arcs) => JSON.stringify((arcs ?? []).filter((a) => a.karaka).map((a) => `${arcs[a.head - 1]?.form ?? ""}|${a.karaka}|${a.form}`).sort());

/** openReadings(entries) -> [{ of, text, guess, codecs, chosen, by, why, differ, standing: "decided" | "open" | "no_difference" }] */
export function openReadings(entries) {
  const at = new Map(), chosen = new Map();
  for (const e of entries) {
    if (e.kind === "reading") (at.get(e.body.of) ?? at.set(e.body.of, new Map()).get(e.body.of)).set(e.body.codec, e.body);
    if (e.kind === "reading_choice") chosen.set(e.body.of, e.body);   // the latest stands; earlier ones stay in the log
  }
  return [...at].map(([of, rivals]) => {
    const all = [...rivals.values()], c = chosen.get(of), differ = new Set(all.map((x) => claimsOf(x.arcs))).size > 1;
    return { of, text: all[0].text, guess: all.find((x) => x.guess)?.codec ?? null, codecs: all.map((x) => x.codec), chosen: c?.codec ?? null, by: c?.source ?? null, why: c?.why ?? null,
      differ, standing: c ? "decided" : differ ? "open" : "no_difference" };
  });
}

/** choose(P, h, { of, codec, source, why }): record which reading somebody took, and on what evidence */
export function choose(P, h, { of, codec, source, why }) {
  if (!of || !codec || !source || !why) throw new TypeError("choose: of, codec, source and why are needed");
  if (!openReadings(P.entries(h)).some((r) => r.of === of && r.codecs.includes(codec))) throw new Error(`choose: the log holds no ${codec} reading of ${of}`);
  if (!P.hasKind(h, "reading_choice")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:reading_choice", body: { name: "reading_choice", cell: "DEF·Figure" } });
  return P.weave(h, { cell: "DEF·Figure", kind: "reading_choice", addr: `reading_choice:${of}`, body: { of, codec, source, why } });
}

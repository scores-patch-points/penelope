// penelope/organs/terrain-planted.mjs — FOR TESTS ONLY. The planted data the terrain tests share (from the terrain-induction worktree, 28c66e2): three sorts of button, told apart only
// by what pressing them does, with order and witness shuffled so they say nothing about the sort.
// Planted: three sorts of button, 30 of each, told apart only by what pressing them does. Under the errand "get it saved" the finishers and
// the dismissers differ (what is stored); under "see more of the form" they do not (both close it) and only the openers differ.
export const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const SORTS = { finish: { stored: "1", window: "gone", error: "no", opens: "no" }, dismiss: { stored: "0", window: "gone", error: "no", opens: "no" }, open: { stored: "0", window: "open", error: "no", opens: "yes" } };
export function planted(seed = 3) {
  const r = rng(seed), rows = [], sortOf = new Map(); let at = 0;
  for (const [sort, base] of Object.entries(SORTS)) for (let i = 0; i < 30; i++) {
    const features = { ...base }; if (r() < 0.08) features.error = "yes";   // a little noise
    const entity = `${sort}-${["Save", "Done", "Cancel", "Close", "Next"][Math.floor(r() * 5)]}#${at}`;   // the label is only a name, never a feature
    rows.push({ entity, at: ++at, witness: `probe:${at % 7}`, features }); sortOf.set(entity, sort);
  }
  // the order the buttons were pressed in must say nothing about their sort (the module reads the position and the witness too)
  const order = rows.map((_x, i) => i + 1); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  rows.forEach((x, i) => { x.at = order[i]; x.witness = `probe:${Math.floor(r() * 7)}`; });
  return { rows, sortOf };
}
export const A = { who: "a person who has filled the form in", errand: "get this event saved", relevant: ["stored", "window", "error"] };
export const B = { who: "a person looking round the form", errand: "see more of the form", relevant: ["window", "opens"] };

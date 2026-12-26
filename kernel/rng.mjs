// penelope/kernel/rng.mjs — the seeded generator the dealt control of organs/judge.mjs uses. Hers: the two published methods she was handed (a linear congruential generator;
// Fisher and Yates's shuffle), with the same numbers, so a judgement made before comes out the same.

/** Deterministic LCG; the seed is declared so a run can be reproduced. */
export function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Fisher-Yates, in place on a copy — never mutates `values`. */
export function shuffled(values, rng) {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

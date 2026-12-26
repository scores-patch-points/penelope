// penelope/kernel/rng.mjs — the seeded generator the dealt control of organs/judge.mjs uses. Hers: the two published methods she was handed (a linear congruential generator;
// Fisher and Yates's shuffle), with the same numbers, so a judgement made before comes out the same.
// Below them, the generator the kind induction seeds from any value (entity-kind-induction.mjs): kept apart from lcg, because joining the two would move numbers already measured.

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

const fnv1a = (text) => {
  let h = 2166136261;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/** a short name worked out from a text, never a seed */
export const stableHash = (value) => fnv1a(value).toString(36);

/** any value as text with its keys in order, so the same value reads the same however it was put together */
export function stableValue(value) {
  if (value === undefined) return "true";
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableValue).join(",")}]`;
  return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableValue(value[key])}`).join(",")}}`;
}

/** a generator seeded by any value (xorshift, 32 bits) */
export function createSeededRng(seedValue) {
  let state = fnv1a(stableValue(seedValue)) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0x100000000;
  };
}

/** Tommy Ettinger's mulberry32, public domain: a generator seeded by a whole number. The one organs/form.mjs deals with, which keeps its own because it must run alone */
export const mulberry32 = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

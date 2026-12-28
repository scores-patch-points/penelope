// penelope/organs/trace.mjs — A SCENT THAT FADES (owner, 2026-12-27: presence and aversion are traces like an ant's pheromone; "keep smelling it until it's faded out of
// sensation"). Pure sums over marks laid on the log. Time is counted in sentences of the talk, never a clock, so a replay reads the same.
//   fade      a mark n sentences old weighs 2^(-n/h): exponential decay, as measured in Pharaoh's ants (Jeanson, Ratnieks & Deneubourg 2003)
//   contrast  two rivals are compared relatively, (L-R)/(L+R) (Perna et al. 2012)
// NOTHING HERE IS A TYPED RATE OR THRESHOLD. A half-life is the median gap this watcher's own log shows (none yet: nothing fades). How long a scent can still be sensed is
// the longest silence this log has ever seen something come back from (none yet: it does not fade out). For ONE trace against that floor the half-life cancels:
// 2^(-e/h) >= 2^(-G/h) is e <= G. The half-life decides only between rivals that fade at different rates.
export const fade = (n, h) => (h === Infinity ? 1 : 2 ** (-n / h));
export const scent = (marks, now, h) => marks.reduce((s, m) => s + (m.weight ?? 1) * fade(Math.max(0, now - m.n), h), 0);
export const contrast = (L, R) => (L + R > 0 ? (L - R) / (L + R) : 0);
/** the gaps between one subject and its next mark, over marks laid before `now`: [{ subject, n }] -> [number] */
export function gapsOf(marks, now) {
  const last = new Map(), gaps = [];
  for (const m of marks) { if (m.n >= now) continue; const p = last.get(m.subject); if (p !== undefined && m.n > p) gaps.push(m.n - p); last.set(m.subject, m.n); }
  return gaps;
}
export const halfLife = (gaps) => { if (!gaps.length) return Infinity; const s = [...gaps].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
export const reach = (gaps) => (gaps.length ? Math.max(...gaps) : Infinity);

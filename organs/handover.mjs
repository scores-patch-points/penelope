// penelope/organs/handover.mjs: WHERE REASON STOPS (owner, 2026-12-23: "janus is firm, penelope is when reason is not enough, where virgil leaves dante").
// firm(story, being, thing): what must be so for them, whomever they believe. What their own eyes gave is given; each saying may be so or not; what cannot change rules out what is said against it.
//   -> { settled: place | null } when only one place is left, else { open: [places], over: [the sayings it turns on] }. No weights, no traits: anyone standing where they stand gets the same answer.
// answer(...): the settled place, by "janus"; else Penelope's call (trust.mjs) among the open ones only, by "penelope", with its lead and who she trusts how far.
// The firm half is Janus's work and belongs in his repo; it stands here until it is moved. TYPED GAP: a thing not said to be final may have moved unseen, and that is not counted as open.
import { shares, has } from "./trust.mjs";
const when = (e) => e.was ?? e.n;
export function firm(story, being, thing) {
  const { story: s } = has(story, being), about = s.filter((e) => e.says?.thing === thing), said = s.filter((e) => e.of?.says?.thing === thing && e.by && e.by !== being && e.with.includes(being));
  const words = new Set(said.map((e) => e.of.says)), eyes = about.filter((e) => !words.has(e.says)).sort((a, b) => when(a) - when(b)), last = eyes.at(-1), fixed = eyes.find((e) => e.says.final);
  if (fixed) return { settled: fixed.says.place, open: [fixed.says.place], over: [] };
  const live = said.filter((e) => !last || when(e) > when(last)), open = [...new Set([last?.says.place ?? null, ...live.map((e) => e.of.says.place)])];
  return open.length === 1 ? { settled: open[0], open, over: [] } : { settled: null, open, over: live.map((e) => ({ n: e.n, by: e.by, place: e.of.says.place })) };
}
export function answer(story, being, thing, traits = null) {
  const f = firm(story, being, thing); if (f.open.length === 1) return { place: f.settled, by: "janus" };
  const h = has(story, being, traits), d = shares(h.story, thing), r = f.open.map((p) => [p, d.get(p ?? "") ?? 0]).sort((a, b) => b[1] - a[1]);
  return { place: r[0][0], by: "penelope", lead: r[0][1] - r[1][1], among: r, over: f.over, trust: Object.fromEntries([...h.tellers].map(([b, t]) => [b, t.word])) };
}

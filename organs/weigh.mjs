// penelope/organs/weigh.mjs: THE STORY AS SOMEONE HAS IT, WHEN NOT EVERYTHING SAID IS TAKEN. folds.mjs lets the last word win. Here what is said is weighed against what the hearer's own
// eyes make certain, and the result is a story again, so it folds as before: asHeldBy(asHeldBy(story, "r4"), "r1").
// WHAT IT STANDS ON (not new here): Zenodotus native/organs/embedded-query.js: a teller may be true, false, or carry no signal; penelope organs/atms.mjs: a saying is an assumption and a
// contradiction takes it out. Those start from who lies being asked of everyone alike; here each hearer has seen something else, so each comes to an own answer.
//   says: { thing, place, final? }   final: nothing after it can make it otherwise (burned). Handed in by the caller, who knows what the act does. TYPED GAP: not learned here.
// A telling against something final that came before it cannot be so. Then, by what the hearer takes the TELLER to hold: he held it and said otherwise: a lie. He did not: mistaken.
// Without a final fact nothing is judged: the thing may have been moved since. That stays open and the word is taken, as in folds.mjs.
// AFTER A LIE that teller's word alone carries no signal for this hearer, earlier or later (REC: what was already heard is understood anew; ask an earlier prefix of the story and the old belief is there).
import { asSeenBy, holds } from "./folds.mjs";
const at = (e) => e.was ?? e.n, telling = (e, being) => e.of && e.by && e.by !== being;
/** weigh(story, being) -> { story, told: [{ n, by, thing, place, took: "taken"|"lie"|"mistaken"|"doubted" }] } */
export function weigh(story, being) {
  const own = [];   // everything that reached them, what was only said kept closed
  for (const e of story) { if (telling(e, being)) { if (e.with.includes(being)) own.push(e); } else own.push(...asSeenBy([e], being)); }
  const certain = own.filter((e) => e.says?.final && !telling(e, being)), marks = new Map();
  for (const e of own) if (telling(e, being) && e.of.says) {
    const s = e.of.says, f = certain.find((c) => c.says.thing === s.thing && c.says.place !== s.place && at(c) < at(e)); if (!f) continue;
    const before = own.filter((x) => x !== e && at(x) < at(e)).sort((a, b) => at(a) - at(b));
    marks.set(e, holds(asHeldBy(before, e.by), s.thing) === f.says.place ? "lie" : "mistaken");
  }
  const liars = new Set([...marks].filter(([, m]) => m === "lie").map(([e]) => e.by)), out = [], told = [];
  for (const e of own) {
    if (!telling(e, being)) { out.push(e); continue; }
    const took = marks.get(e) ?? (liars.has(e.by) ? "doubted" : "taken"); told.push({ n: e.n, by: e.by, ...(e.of.says ?? {}), took });
    if (took === "taken") out.push(...asSeenBy([e], being)); else out.push({ ...e, meant: took === "mistaken" });
  }
  return { story: out, told };
}
export const asHeldBy = (story, being) => weigh(story, being).story;
/** what the last of the path holds, as the ones before take it */
export const held = (story, path, thing) => holds(path.reduce(asHeldBy, story), thing);

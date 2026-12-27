// penelope/organs/regard.mjs: WHAT SOMEONE MAKES OF SOMEONE, IN REASONS AND NOT IN NUMBERS (owner, 2026-12-23: "penelope should be making this judgements about all for whoms, ideally not with just like %s
// but this is how she can gauge sources, characters, etc"). The judge is any for-whom; the judged is any teller: a character, a source, the judge's own self.
//   regard(story, judge, person) -> { acts, against, answers, says }   acts: what passed, each with what it rests on. against: what still counts against their word. answers: what has made it good
//   decide(story, judge, thing, lean) -> { place, by, because }        by "janus" when reason settles it; by "reasons" when the reasons do; by "her" when they stand against each other and only who she is decides
// A word stands until something counts against it; that counts until it is answered (after Dung 1995, arguments and what defeats them; firm half: handover.mjs). No share, no threshold, no score.
//   counts against: they said what they knew was not so (knew: as the judge takes them to have held it then). Being wrong without knowing is written down and counts for nothing against them
//   answers it: a later word of theirs that the judge's own eyes bore out. Then both stand: it was done, and it was made good. Which weighs more is the judge's own (lean: "forgives" | "wary"), and is said to be
// TYPED GAPS: every lie bears alike on whatever they say next, whatever it is about; a borne-out word needs the thing seen there next; the lean is one of two words, handed in.
import { firm } from "./handover.mjs"; import { weigh, held } from "./weigh.mjs"; import { holds } from "./folds.mjs";
const when = (e) => e.was ?? e.n;
export function regard(story, judge, person) {
  const w = weigh(story, judge), acts = [];
  if (person === judge) { for (const e of story) if (e.by === judge && e.of?.says) { const own = held(story.filter((x) => x.n < e.n), [judge], e.of.says.thing); acts.push({ n: e.n, did: own === e.of.says.place ? "said what they held" : "said what they knew was not so", ...e.of.says, held: own, to: e.with.filter((b) => b !== judge) }); } }
  else { const eyes = w.story.filter((e) => e.says && !e.by), said = new Set(w.story.filter((e) => e.by && e.by !== judge).map((e) => e.of?.says)), seen = eyes.filter((e) => !said.has(e.says));
    for (const t of w.told.filter((t) => t.by === person)) { const next = seen.filter((e) => e.says.thing === t.thing && when(e) > t.n).sort((a, b) => when(a) - when(b))[0], knew = seen.some((e) => e.says.thing === t.thing && when(e) < t.n && e.says.place === t.place);
      acts.push({ n: t.n, did: t.took === "lie" ? "said what they knew was not so" : t.took === "mistaken" ? "was wrong and did not know" : next?.says.place === t.place && !knew ? "said what proved so" : "said what was not checked", thing: t.thing, place: t.place, ...(next?.says.place === t.place && !knew ? { proved: when(next) } : {}) }); } }
  const lies = acts.filter((a) => a.did === "said what they knew was not so"), last = lies.at(-1), answers = last ? acts.filter((a) => a.did === "said what proved so" && a.n > last.n) : [], against = answers.length ? [] : lies;
  return { of: person, for: judge, acts, against, answers, lies, says: !acts.length ? "nothing has passed between them" : !lies.length ? (acts.some((a) => a.proved !== undefined) ? "their word has proved good" : "nothing against them") : answers.length ? "they lied, and have made it good since" : "they lied, and nothing has answered it" };
}
export function decide(story, judge, thing, lean = "wary") {
  const f = firm(story, judge, thing); if (f.open.length === 1) return { place: f.settled, by: "janus", because: ["nothing else is left"] };
  const own = f.open.find((p) => !f.over.some((o) => o.place === p)) ?? f.open[0], words = f.over.map((o) => ({ ...o, r: regard(story, judge, o.by) }));
  const say = (o) => `${o.by} says ${o.place}: ${o.r.says}`, because = words.map(say), good = words.filter((o) => !o.r.lies.length), mixed = words.filter((o) => o.r.lies.length && o.r.answers.length);
  const lastGood = good.at(-1), lastMixed = mixed.at(-1);
  if (lastMixed && (!lastGood || lastMixed.n > lastGood.n) && lastMixed.place !== (lastGood?.place ?? own)) return { place: lean === "forgives" ? lastMixed.place : lastGood?.place ?? own, by: "her", because: [...because, `it was done and it was made good; she ${lean === "forgives" ? "forgives" : "is wary"}`] };
  return { place: lastGood?.place ?? own, by: "reasons", because: lastGood ? because : [...because, `so what she last had herself stands: ${own ?? "nothing"}`] };
}

// penelope/organs/reckon.mjs: (1) WHAT A LOOK CAN DO, on each of the nine terrains; (2) WHAT TO EXPECT OF SOMEONE, on each of six kinds of choice (HEXACO), from what they did before. In reasons, no scores.
// (1) From two rules, not from a list of nine. The domain says WHO can look: what exists, anyone who is there; what hangs together, anyone who sees both ends; what it means, only the one whose it is.
//     The grain says WHAT a look does: a figure is proved or refuted by one look; a pattern ("all", "always") and a ground ("nothing here", "the mood of it") are refuted by one look against and never proved by one for.
export const TERRAINS = Object.freeze({ Void: ["Existence", "Ground"], Entity: ["Existence", "Figure"], Kind: ["Existence", "Pattern"], Field: ["Structure", "Ground"], Link: ["Structure", "Figure"], Network: ["Structure", "Pattern"], Atmosphere: ["Interpretation", "Ground"], Lens: ["Interpretation", "Figure"], Paradigm: ["Interpretation", "Pattern"] });
/** look({ terrain, by, whose, ends, sees, agrees }) -> "proves" | "refutes" | "fits" | "cannot". ends: the two ends of a tie; sees: what `by` has before them; whose: the one whose meaning it is */
export function look({ terrain, by, whose = null, ends = [], sees = [], agrees }) {
  const [domain, grain] = TERRAINS[terrain]; if (domain === "Interpretation" && by !== whose) return "cannot"; if (domain === "Structure" && !ends.every((e) => sees.includes(e))) return "cannot";
  return agrees ? (grain === "Figure" ? "proves" : "fits") : "refutes";
}
// (2) The six are six choices reason leaves open. An act: { by, to, choice, kept, what }. kept: true when they did the fairer, more patient, warmer, more outgoing, more careful or more curious thing.
export const CHOICES = Object.freeze({ H: "could take advantage", E: "someone they care for was in danger or need", X: "could go toward people or stay back", A: "was wronged", C: "had a task to see through", O: "met something new" });
// which kind of choice says something about another, when nothing of its own kind is known. Only H-A and X-O go together with any strength (r .44 and .31, self-reports, ~/nexus/hexaco); E and C stand alone. TYPED GAP: my cut
const NEAR = { H: "A", A: "H", X: "O", O: "X" };
const known = (story, judge) => { const out = [], open = (e) => { if (e.act && !out.includes(e)) out.push(e); if (e.of) open(e.of); }; for (const e of story) if (e.with.includes(judge)) open(e); return out; };
/** expect(story, judge, person, choice) -> { will: true | false | null, by: "their own" | "a near kind" | "nothing" | "both ways", because } : null leaves it to who the judge is */
export function expect(story, judge, person, choice) {
  const acts = known(story, judge).filter((e) => e.act.by === person), of = (c) => acts.filter((e) => e.act.choice === c), own = of(choice), near = own.length || !NEAR[choice] ? [] : of(NEAR[choice]), use = own.length ? own : near;
  if (!use.length) return { will: null, by: "nothing", because: [`nothing ${judge} knows of ${person} bears on when they ${CHOICES[choice].replace(/^someone.*/, "see someone in need")}`] };
  const yes = use.filter((e) => e.act.kept), no = use.filter((e) => !e.act.kept), because = use.map((e) => `${person} ${e.act.what}`);
  return yes.length && no.length ? { will: null, by: "both ways", because } : { will: yes.length > 0, by: own.length ? "their own" : "a near kind", because };
}

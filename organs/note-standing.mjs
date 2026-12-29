// penelope/organs/note-standing.mjs — EVA·Pattern: WHICH NOTE PROPERTIES MAY RULE, and the deciding that follows.
//
// janus writes a note about each referent alone (`own_note`, SEG·Figure) and, where two notes disagree, a
// `same_referent` DENY by `janus-own-note:<property>` whose premises name the clashing values. janus may not
// say whether that denial stands: holding and refusing are Interpretation. This is that half.
//
// A property RULES only while a `note_standing` admits it. With no standing, nothing is admitted, nothing is
// denied, and the ruling is exactly what it would have been — the safe degrade, not a silent default.
//
// What was measured, and on what (CD2CR train, prereg 55fcf126bc3e844d5a76, 3,636 referents, 20,551
// cross-document candidate pairs, 419 identities, base rate 0.0204; denial correctness against a base of
// 0.9796):
//     Number    6,646 denials,  59 wrong, 0.9911   | upos 7,324 / 63, 0.9914 | Degree 5 / 0, 1.0000
//     Person       12 denials,   2 wrong, 0.8333   | PronType 10 / 2, 0.8000   <- BELOW the base rate
//
// HELD DATA KILLED ONE OF THOSE (prereg 5037af6fea80900cf873: CorefUD 1.4's Dutch-OpenBoek,
// English-FantasyCoref, French-LitBankFr and Latin-CorefLat, none opened before, notes unchanged, nothing
// retuned). `Degree` reads **0.8667 on FantasyCoref against that corpus's base of 0.9820 — BELOW it**: 45
// denials, 6 wrong. Its CD2CR 1.0000 rested on FIVE denials, too few to judge, and it is asserted for 0-5%
// of referents. **Degree does not earn its place.** Number (coverage 0.886-0.992) and upos (1.000) hold on
// all four, and upos stayed ABOVE the base rate on every one — the exposure named in that prereg did not
// materialise. Identities lost beat the dealt null on three of four (Latin has 4 identities and carries
// nothing). Only FantasyCoref is comparable to CD2CR by base rate (0.0180 vs 0.0204); its lift on base is
// 1.36x against CD2CR's 1.80x.
//
// So a property that scored perfectly on a handful of denials is exactly the one held data refused. Whoever
// hands in a standing should count the DENIALS behind a number, not read the number alone. Those four
// collections are spent for this question: they are no longer unseen, so the next check needs new data.
//   Number+Degree+upos together denied 12,180 of 20,551, losing 111 of 419 identities, against a dealt null
//   (20 deals, seed `notes-2026-12-28`) of 248 lost (232-271) and survivor precision 0.0205 (0.0177-0.0223)
//   against its own 0.0368: fewer identities lost than every deal, precision above every deal.
//   On an embedding's nominations (prereg 8e1063e4, 40-subtopic subset) it denied 443 of 951 keeping 67 of
//   77 — precision 0.081 -> 0.132, above the highest of twenty deals at k = 1, 3 and 5.
//
// READ THAT LAST FIGURE WITH THIS, which a peer session was right to ask for (FINDINGS Amendment 8c). The
// dealt null shuffles WHICH pairs are denied, and an embedding's RANKING is itself informative, so the
// harder baseline is keeping its own nearest N at the same survivor count:
//     k=1  notes 508 holding 67, 0.1319    vs  top-508 by cosine holding 60, 0.1181   notes beat, NARROWLY
//     k=3  notes 1,290 holding 88, 0.0682  vs  top-1,290 holding 88, 0.0682            AN EXACT TIE
//     k=5  notes 1,765 holding 95, 0.0538  vs  top-1,765 holding 94, 0.0533            a tie in effect
// So the notes are NOT better than a tighter nearness cut on their own. What IS better is the two together,
// because they are independent sources: ranked AND noted gives 275 pairs holding 54, precision 0.1964 at
// k=1 (0.1104 at k=3, 0.0931 at k=5) — about half again what either reaches alone. The composition is the
// result worth carrying; the dealt-null figure alone overstates the notes.
//
// AND ALL OF IT IS ONE CORPUS. A peer landed a same-meaning organ scoring 70.2% on 1,000 held-back MCL-WiC
// pairs and 53.4% on 1,593 SemCor pairs, its 87%-confidence band running at 60%: one collection flattered
// it. `upos` is this result's same exposure. The notes have NOT been run on a second corpus.
//
// Those numbers were all scored AGAINST GOLD, which a running instance has none of. So admission here is
// gold-free and works the other way about — by predictive processing, with error as the positive signal:
//   `admitBySurprise` admits a property only while holding its denials in force leaves what comes NEXT less
//   surprising than denying the same number of pairs at random (surprise is janus's own currency, handed in,
//   never computed here: rule 15), and only while the record does not contest it more often than not.
//   `errorRate` is that second signal: a denial the record later argues with is not a failure, it is the
//   information that lowers the standing.
// `standFrom` still takes a measurement handed in, for whoever HAS gold; with neither, nothing is admitted
// and the ruling is exactly what it would have been.
import { sameFor } from "./referent-beliefs.mjs";

export const STANDING_KINDS = Object.freeze({ note_standing: "EVA·Pattern" });
export const DENIER = "janus-own-note";

const declare = (P, h) => { for (const [kind, cell] of Object.entries(STANDING_KINDS))
  if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } }); };

/** standFrom(P, h, { property, admitted, measured }) -> one note_standing. `measured` must name what it was
 *  measured on, its split and its stamp; a standing with no evidence is refused, not written. */
export function standFrom(P, h, { property, admitted, measured, by = "penelope" }) {
  if (!property) throw new TypeError("standFrom: which property");
  if (typeof admitted !== "boolean") throw new TypeError("standFrom: admitted must be true or false");
  const need = ["on", "split", "stamp"].filter((k) => !measured?.[k]);
  if (need.length) throw new TypeError(`standFrom: a standing needs its evidence — missing ${need.join(", ")} (rule 6)`);
  declare(P, h);
  return P.weave(h, { cell: STANDING_KINDS.note_standing, kind: "note_standing", addr: `note_standing:${property}`,
    body: { property, admitted, measured, by } });
}

/** admitted(entries) -> the properties a standing currently admits (the latest standing per property wins). */
export function admitted(entries) {
  const latest = new Map();
  for (const e of entries ?? []) if (e?.kind === "note_standing" && e.body?.property) latest.set(e.body.property, e.body);
  return new Set([...latest.values()].filter((b) => b.admitted).map((b) => b.property));
}

/** trustingWith(entries, sources) -> `sources` plus exactly the note deniers the log admits. A property with
 *  no standing is not trusted, so an unmeasured note can never quietly decide anything. */
export function trustingWith(entries, sources = []) {
  return [...sources, ...[...admitted(entries)].map((p) => `${DENIER}:${p}`)];
}

/** decide(entries, { trusting }) -> her ruling, with the admitted deniers in force. Everything else is sameFor's:
 *  held when a trusted source affirms and none trusted denies, contested when both, refused when only denied. */
export function decide(entries, { trusting = [], ...rest } = {}) {
  return sameFor(entries, { trusting: trustingWith(entries, trusting), ...rest });
}

/** whyRefused(view, a, b) -> what is standing against this pair, by name, so a refusal can be said aloud. */
export function whyRefused(view, a, b) {
  const p = view.pair(a, b);
  return { state: p.state, against: p.under.filter((u) => String(u.by).startsWith(`${DENIER}:`)).map((u) => ({ property: String(u.by).slice(DENIER.length + 1), id: u.id })) };
}

/** errorRate(entries, property) -> how often this property's denials are CONTESTED by someone trusted.
 *  Error is the signal, not a failure: a denial the record later argues with is what lowers a standing.
 *  Returns { denied, contested, rate } — rate null when the property has said nothing yet. */
export function errorRate(entries, { property, trusting = null } = {}) {
  const by = `${DENIER}:${property}`;
  const mine = (entries ?? []).filter((e) => e?.kind === "same_referent" && e.body?.by === by && e.body?.polarity === "deny");
  if (!mine.length) return { denied: 0, contested: 0, rate: null };
  // the property UNDER TEST is trusted for this measurement whatever its standing: trusting only admitted
  // deniers would make the error rate zero until admission, while admission depends on the error rate.
  const view = sameFor(entries, { trusting: trusting ?? [...affirmers(entries), by] });
  let contested = 0;
  for (const e of mine) if (view.pair(e.body.a, e.body.b).state === "contested") contested++;
  return { denied: mine.length, contested, rate: contested / mine.length };
}

/** affirmers(entries) -> every source that has affirmed some pair. A denial is only testable against
 *  someone who says otherwise; with no affirmer, nothing can contest it and the rate is uninformative. */
export function affirmers(entries) {
  return [...new Set((entries ?? []).filter((e) => e?.kind === "same_referent" && e.body?.polarity !== "deny" && e.body?.by && !String(e.body.by).startsWith(`${DENIER}:`)).map((e) => e.body.by))];
}

/** admitBySurprise(P, h, { property, entries, surpriseUnder, deals, seed, measured }) -> a standing earned
 *  WITHOUT GOLD, by predictive processing: a property is admitted when holding its denials in force leaves
 *  what comes next LESS surprising than denying the same number of pairs drawn at random.
 *
 *  `surpriseUnder(deniedPairs) -> bits` is handed in, not computed here: surprise is the reasoning flow's
 *  own currency (janus reasoning-flow.js, the path of least surprise under the cue prior), and Penelope
 *  judges with it rather than owning it. She never imports it (rule 15); whoever runs them both wires it.
 *
 *  The null is the point (rule 13): any denial changes something, so "it changed an answer" is no evidence.
 *  Only beating shuffled denials OF THE SAME COUNT is. A property that ties the shuffles is not admitted.
 *  The error rate is recorded alongside and a property contested more often than it is not cannot be
 *  admitted however well it scores: being argued with by the record outranks predicting it. */
export function admitBySurprise(P, h, { property, entries, surpriseUnder, deals = 20, seed = null, by = "penelope" }) {
  if (!property) throw new TypeError("admitBySurprise: which property");
  if (typeof surpriseUnder !== "function") throw new TypeError("admitBySurprise: surpriseUnder(deniedPairs) -> bits must be handed in; Penelope does not compute surprise (rule 15)");
  if (!seed) throw new TypeError("admitBySurprise: a seed, so the deal can be run again and get the same answer");
  const dBy = `${DENIER}:${property}`;
  const mine = (entries ?? []).filter((e) => e?.kind === "same_referent" && e.body?.by === dBy && e.body?.polarity === "deny");
  const pool = [...new Set((entries ?? []).filter((e) => e?.kind === "same_referent").map((e) => `${e.body.a}\u0000${e.body.b}`))].map((k) => k.split("\u0000"));
  if (!mine.length) return { property, admitted: false, gap: "says_nothing", scope: "this property has denied no pair, so there is nothing to test" };
  if (pool.length <= mine.length) return { property, admitted: false, gap: "no_room_to_deal", scope: `${mine.length} denials in a pool of ${pool.length}: a shuffle cannot differ from the real set, so the null is empty` };
  const real = surpriseUnder(mine.map((e) => [e.body.a, e.body.b]));
  let x = 1; for (const c of String(seed)) x = (x * 31 + c.charCodeAt(0)) >>> 0; x = x || 1;
  const next = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const dealt = [];
  for (let d = 0; d < deals; d++) {
    const idx = pool.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    dealt.push(surpriseUnder(idx.slice(0, mine.length).map((i) => pool[i])));
  }
  dealt.sort((a, b) => a - b);
  const err = errorRate(entries, { property });
  const beatsAll = real < dealt[0];                                   // LESS surprise is better
  const arguedWith = err.rate != null && err.rate > 0.5;
  const admitted = beatsAll && !arguedWith;
  const measured = { on: `this instance's own log: ${mine.length} denials in a pool of ${pool.length} pairs`,
    split: "exploratory (an instance's own record, no held-out set)", stamp: `surprise|${seed}|deals=${deals}`,
    surprise: { real, dealtBest: dealt[0], dealtMedian: dealt[Math.floor(deals / 2)], dealtWorst: dealt[deals - 1] },
    error: err, how: "predictive processing: admitted only when its denials leave what follows less surprising than every shuffle of the same count, and it is not contested more often than not" };
  const entry = standFrom(P, h, { property, admitted, measured, by });
  return { property, admitted, beatsAll, arguedWith, measured, entry,
    ...(admitted ? {} : { why: arguedWith ? "contested more often than not" : "did not beat every deal" }) };
}

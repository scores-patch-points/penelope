// organs/shifts.mjs — PENELOPE'S THREE SHIFTS over a pair of referents that may be one (2026-11-28).
// The owner: "instead of day and night we have 3 shifts. Penelope did do things besides weaving and unweaving"; "Penelope is the repo where these all happen."
// The bodies are the ROWS of the nine operators: khora is Existence (NUL, SIG, INS), janus is Structure (SEG, CON, SYN), penelope is Interpretation (DEF, EVA, REC).
// So her three shifts are her three operators, and each is one thing she did:
//   THE AUDIENCE   EVA   she questions the stranger, sets the bow, tests the bed: a candidate is weighed under a declared ladder of grounds (organs/equivalence.mjs judge).
//                        Never "same" bare: "same up to <rung>", with the rungs still undecided named.
//   THE WEAVING    DEF   by day she lays a thread down: from a judgement she DEFINES what the pair is taken to be: committed (no rung says different, the strictest rung, the trial, says same, AND the ladder is ratified), refused
//                        (a rung says different), or HELD, and a hold names the trials that would settle it (the rungs awaited). Holding is her work, not a failure.
//   THE UNWEAVING  REC   by night she takes back what no longer holds: when a pair is judged again and the verdict moved, the change is recorded (rejudge) and a definition
//                        that the new judgement does not support is to be unwoven (her door's unweave: a retraction, nothing erased).
// She reads CANDIDATES janus nominated (kind `sameness-candidate`: the pair, its key, the finder's stop under each ground) and nothing else: no text, no reader, no model.
// PURE: imports only her own judge; no clock, no randomness, no log. The runner is gym/shifts-run.mjs.
// NO NUMBER here is a threshold. The commit rule is "no rung different and the strictest rung same", a rule about the ladder, not a count.
import { declareLadder, judge, rejudge, marksFor } from "./equivalence.mjs";

export const SHIFTS_SCHEMA = "Shifts@1";
export const SHIFTS = Object.freeze({ audience: Object.freeze({ operator: "EVA", kind: "equivalence-judgement", cell: "EVA·Figure" }), weaving: Object.freeze({ operator: "DEF", kind: "referent-sameness", cell: "DEF·Figure" }), unweaving: Object.freeze({ operator: "REC", kind: "equivalence-rejudgement", cell: "REC·Figure" }) });
export const CANDIDATE_KIND = "sameness-candidate";
/** the ladder for referents, loosest to strictest; the grounds are the ones janus builds stops for (janus native/organs/referent-stops.mjs GROUNDS) */
export const REFERENT_LADDER = Object.freeze({ rungs: Object.freeze(["key", "agreement", "token"]), by: "penelope.shifts",
  why: "loosest to strictest: one key is the weakest claim that two referents are one; agreement can only refuse it; the token is the bed, a fact rare in the record that the two share and no rival in either text shares as much. NOT on the ladder, and why: kind (no kind giver exists, so the rung could never be decided) and corroboration (measured 2026-11-28 on the cut-document control: any shared fact is the same by gold LESS often than none)" });
export const referentLadder = ({ ratified = false } = {}) => declareLadder({ ...REFERENT_LADDER, ratified });

/** audience(candidateBody, { ladder }) -> the EVA: her judgement of one nominated pair, or a refusal (no pair, no stops) */
export function audience(candidate, { ladder = referentLadder() } = {}) {
  return judge({ pid: candidate?.pid, ladder, stops: candidate?.stops });
}

/** weaving(judgement) -> the DEF body: { pid, verdict: committed | held | refused, sameUpTo, refusedAt, awaiting: [{ rung, why }], ladder } */
export function weaving(j) {
  if (!j || j.ok !== true) return { schema: SHIFTS_SCHEMA, pid: j?.pid ?? null, verdict: "held", sameUpTo: null, refusedAt: null, awaiting: [{ rung: null, why: `no judgement: ${j?.reason ?? "absent"}` }], ladder: null };
  const awaiting = j.range.incompleteOver, strictest = j.rungs[j.rungs.length - 1], passed = j.monotone && !j.differentFrom && strictest.verdict === "same";   // the strictest rung is the trial; a looser rung left undecided is a hole, not a refusal
  // AN UNRATIFIED LADDER NEVER COMMITS (2026-11-28): a pair that passes the trial under a ladder whose strictest ground has not itself passed a control is HELD, and says so (`passedUnratified`). On the cut-document control
  // (khora identity/novels/NOTE-ROUND38-THREE-SHIFTS.md, DEV) the token ground did not separate same from not same, so the ladder ships unratified. Ratification is an entry in the log, never a flag.
  const ratified = j.ladder.ratified === true, verdict = !j.monotone ? "held" : j.differentFrom ? "refused" : passed && ratified ? "committed" : "held", unratified = passed && !ratified;
  return { schema: SHIFTS_SCHEMA, pid: j.pid, verdict, sameUpTo: j.sameUpTo, refusedAt: verdict === "refused" ? j.differentFrom : null,
    awaiting: verdict === "held" ? (!j.monotone ? [{ rung: null, why: "the ladder is not an order for this pair" }] : unratified ? [...awaiting, { rung: null, why: "the pair passes the trial, and the ladder is not ratified: its strictest ground has not passed a control" }] : awaiting) : [], ...(unratified ? { passedUnratified: true } : {}), ladder: j.ladder.rungs };
}

/** unweaving(prevJudgementBody, nextJudgement, prevDefBody) -> { rec, moved, unweave, why }: what changed when the pair was judged again, and whether the standing definition must come out */
export function unweaving(prev, next, prevDef = null) {
  const before = prev && Array.isArray(prev.rungs) ? { ok: true, ...prev } : null; if (!before || !next || next.ok !== true) return { rec: null, moved: false, unweave: false, why: "nothing earlier to compare" };
  const rec = rejudge(before, next); if (!rec.ok) return { rec: null, moved: false, unweave: false, why: rec.reason };
  const now = weaving(next), unweave = !!prevDef && prevDef.verdict !== now.verdict;
  return { rec, moved: !rec.sticks, unweave, why: unweave ? `the pair was ${prevDef.verdict} and is now ${now.verdict}: ${rec.changed.map((c) => `${c.rung} ${c.was} -> ${c.becomes}`).join("; ") || "the ladder changed"}` : "the definition still stands" };
}

/** marksOf: the marks for her door (organs/weave-mark.mjs), one per shift's result */
export const ladderMark = (log) => marksFor({ ladder: referentLadder(), log, by: "penelope.shifts" })[0];
export const audienceMark = (j, { log, of = [] }) => ({ ...marksFor({ judgement: j, log, by: "penelope.shifts" })[0], of });
export const unweavingMark = (rec, { log, of = [] }) => ({ ...marksFor({ rec, log, by: "penelope.shifts", ofPrev: of })[0], of });
export const weavingMark = (def, { log, of = [] }) => ({ by: "penelope.shifts", log, kind: SHIFTS.weaving.kind, cell: SHIFTS.weaving.cell, addr: `same:${def.pid}`, body: def, of,
  witness: { how: "defined from her own judgement of the pair, named in `of`: committed only when no rung says different and the strictest rung says same, refused when a rung says different, otherwise held with the rungs awaited" },
  declare: { why: "what a pair of referents from two texts is taken to be: one (committed), not one (refused), or held with the trials that would settle it" } });

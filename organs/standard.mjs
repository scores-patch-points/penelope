// penelope/organs/standard.mjs — A STANDARD THAT CAN FAIL AND BE REVISED: DEF holds it (for someone, from a named giver), EVA judges a rendering against it,
// REC rewrites it when it judged wrong. The old one stays on record. MANIFESTO-DEF-EVA-REC.md is the intent; this is its first mechanism, unmeasured.
//
// THE STANDARD is the questions the asker counts. A rendering is "same" for them when no counted question gets a different answer from it than from the source.
//   DEF  std_def     { standard, version, for, giver, questions }
//   EVA  std_eva     the case as answered on both sides, the verdict, and what was lost, added or unanswered
//        std_strain  the asker or the giver says a verdict was wrong
//   REC  std_rec     the next version, resting on the one it replaces and on the strain that moved it; the earlier cases are judged again under it
//
// THREE QUESTIONS OF EVERY ANSWER: does the source hold it, does the rendering hold it, does the context hold it (the asker counts its question)?
//   lost = source yes, rendering no, context yes.   added = source no, rendering yes, context yes.   "same" shows both empty.
// An answer list is what was found; [] says it was looked for and there is none; null (or absent) says it could not be answered, and that is never agreement.
// Answers are the caller's marks (ids, addresses), compared by identity: nothing here reads text. Consequences ("what follows from it") are questions like any
// other, answered by whoever holds the reasoner. THIS ORGAN CANNOT CHECK THAT A CLOSURE IS COMPLETE.
//
// DECLARED, not measured: the three refusals (a maker judging their own rendering, a REC by anyone but the giver, a REC with no strain) and that ONE
// overruled case is enough for the giver to revise. No count decides it (rule 13): how much strain is enough is the giver's to say.
// The log library P and the handle h are handed in.

export const STANDARD_KINDS = Object.freeze({ std_def: "DEF·Figure", std_eva: "EVA·Figure", std_strain: "EVA·Pattern", std_rec: "REC·Figure" });

const gap = (name, why) => ({ gap: { gap: name, why } });
const set = (a) => (Array.isArray(a) ? new Set(a.map(String)) : null);
const name = (s) => typeof s === "string" && s.trim() !== "";

/** judgeAgainst(questions, source, rendering) -> { verdict, lost, added, unanswered, uncounted }. Pure. source and rendering: { question: [answers] | null } */
export function judgeAgainst(questions, source = {}, rendering = {}) {
  const counted = new Set(questions), lost = [], added = [], unanswered = [], uncounted = [];
  for (const q of new Set([...counted, ...Object.keys(source), ...Object.keys(rendering)])) {
    const s = set(source[q]), r = set(rendering[q]);
    if (!s || !r) { if (counted.has(q)) unanswered.push({ question: q, side: !s && !r ? "both" : s ? "rendering" : "source" }); continue; }
    for (const [from, other, out, way] of [[s, r, lost, "lost"], [r, s, added, "added"]]) for (const answer of from) if (!other.has(answer)) (counted.has(q) ? out : uncounted).push(counted.has(q) ? { question: q, answer } : { question: q, answer, way });
  }
  const verdict = lost.length || added.length ? "not same" : unanswered.length || !counted.size ? "cannot tell" : "same";
  return { verdict, lost, added, unanswered, uncounted };
}

function declare(P, h) {
  for (const [kind, cell] of Object.entries(STANDARD_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
}
const ofKind = (P, h, kinds) => P.entries(h).filter((e) => kinds.includes(e.kind));

/** versions(P, h, id) -> every version of the standard, oldest first: [{ entry, ...body }] */
export function versions(P, h, id) {
  return ofKind(P, h, ["std_def", "std_rec"]).filter((e) => e.body.standard === id).map((e) => ({ entry: e.id, ...e.body })).sort((a, b) => a.version - b.version);
}

/** standing(P, h, id) -> the version in force, or a gap. Two revisions of one version (two writers) are a fork: none is picked. */
export function standing(P, h, id) {
  const all = versions(P, h, id), top = all.at(-1);
  if (!top) return gap("no_standard", `no standard ${id} is held: DEF it first`);
  const tied = all.filter((v) => v.version === top.version);
  return tied.length > 1 ? gap("forked_standard", `${id} has ${tied.length} versions ${top.version}: the giver must settle which stands`) : top;
}

/** holdStandard(P, h, { id, for, giver, questions }) -> the standard held, or a gap. DEF. A held one is changed only by revise. */
export function holdStandard(P, h, { id, for: whom, giver, questions, why = null } = {}) {
  if (!name(id)) return gap("no_id", "a standard is named");
  if (!name(whom)) return gap("no_for", "a standard is for someone");
  if (!name(giver)) return gap("no_giver", "a standard has a named giver");
  if (!Array.isArray(questions) || !questions.length || !questions.every(name)) return gap("no_questions", "a standard says which questions count: with none, nothing could fail it");
  declare(P, h);
  if (versions(P, h, id).length) return gap("already_held", `${id} is held: it is changed by REC (revise), which keeps the old one`);
  const body = { standard: id, version: 1, for: whom, giver, questions: [...new Set(questions)].sort(), why };
  const e = P.weave(h, { cell: STANDARD_KINDS.std_def, kind: "std_def", addr: `std:${id}`, body });
  return { entry: e.id, ...body };
}

function weaveEva(P, h, std, { caseId, maker, judge, source, rendering }, of) {
  const v = judgeAgainst(std.questions, source, rendering);
  const body = { standard: std.standard, version: std.version, for: std.for, case: caseId, maker, judge, source, rendering, ...v };
  const e = P.weave(h, { cell: STANDARD_KINDS.std_eva, kind: "std_eva", addr: `std:${std.standard}:case:${caseId}`, of, body });
  return { entry: e.id, ...body };
}

/** judge(P, h, { id, caseId, maker, judge, source, rendering }) -> the verdict as recorded, or a gap. EVA. */
export function judge(P, h, { id, caseId, maker, judge: by, source, rendering } = {}) {
  const std = standing(P, h, id);
  if (std.gap) return std;
  if (!name(caseId)) return gap("no_case", "a case is named");
  if (!name(maker) || !name(by)) return gap("no_byline", "who made the rendering and who judges it are both named");
  if (maker === by) return gap("self_certified", `${maker} made the rendering and cannot judge it`);
  declare(P, h);
  return weaveEva(P, h, std, { caseId, maker, judge: by, source, rendering }, [std.entry]);
}

/** overrule(P, h, { verdict: the std_eva entry id, by, says, why }) -> the strain recorded, or a gap. The asker or the giver says the standard judged wrong. */
export function overrule(P, h, { verdict, by, says, why } = {}) {
  const eva = ofKind(P, h, ["std_eva"]).find((e) => e.id === verdict);
  if (!eva) return gap("no_verdict", "strain rests on a recorded verdict");
  const std = standing(P, h, eva.body.standard);
  if (std.gap) return std;
  if (by !== std.for && by !== std.giver) return gap("not_theirs", `only ${std.for} (whom it is for) or ${std.giver} (its giver) says it judged wrong`);
  if (by === eva.body.maker) return gap("self_certified", `${by} made the rendering and cannot overrule the verdict on it`);
  if (!["same", "not same"].includes(says)) return gap("no_answer", "says what the verdict should have been: same or not same");
  if (says === eva.body.verdict) return gap("not_wrong", "the verdict already says that");
  if (!name(why)) return gap("no_why", "strain states why the verdict did not hold");
  declare(P, h);
  const body = { standard: std.standard, version: eva.body.version, case: eva.body.case, was: eva.body.verdict, says, by, why };
  const e = P.weave(h, { cell: STANDARD_KINDS.std_strain, kind: "std_strain", addr: `std:${std.standard}:case:${eva.body.case}`, of: [eva.id], body });
  return { entry: e.id, ...body };
}

/** revise(P, h, { id, giver, add, drop, because: [strain ids], why }) -> { standard, rejudged } or a gap. REC.
 *  rejudged: every case judged before, judged again: { case, was, now, wanted: what strain said it should be, or null }. Reported, never hidden:
 *  a revision that leaves a strained case wrong, or turns a case nobody complained of, is still recorded as it is. */
export function revise(P, h, { id, giver, add = [], drop = [], because = [], why } = {}) {
  const std = standing(P, h, id);
  if (std.gap) return std;
  if (giver !== std.giver) return gap("not_the_giver", `${id} is ${std.giver}'s to revise`);
  const strain = new Map(ofKind(P, h, ["std_strain"]).filter((e) => e.body.standard === id).map((e) => [e.id, e.body]));
  if (!because.length || !because.every((x) => strain.has(x))) return gap("no_strain", "REC rests on verdicts of this standard that were said to be wrong");
  if (!because.every((x) => strain.get(x).version === std.version)) return gap("stale_strain", "that strain was against an earlier version: judge the case again under the one in force");
  if (!name(why)) return gap("no_why", "a revision states why");
  const dropped = new Set(drop), questions = [...new Set([...std.questions, ...add])].filter((q) => !dropped.has(q)).sort();
  if (!questions.length || !questions.every(name)) return gap("no_questions", "with no question counted, nothing could fail it");
  if (questions.join("\n") === std.questions.join("\n")) return gap("unchanged", "a REC changes what counts");
  const body = { standard: id, version: std.version + 1, for: std.for, giver, questions, why };
  const e = P.weave(h, { cell: STANDARD_KINDS.std_rec, kind: "std_rec", addr: `std:${id}`, of: [std.entry, ...because], body });
  const next = { entry: e.id, ...body };

  const latest = new Map(ofKind(P, h, ["std_eva"]).filter((x) => x.body.standard === id).map((x) => [x.body.case, x]));
  const wanted = new Map([...strain.values()].map((s) => [s.case, s.says]));
  const rejudged = [...latest.values()].map((x) => {
    const b = x.body, v = weaveEva(P, h, next, { caseId: b.case, maker: b.maker, judge: b.judge, source: b.source, rendering: b.rendering }, [next.entry, x.id]);
    return { case: b.case, was: b.verdict, now: v.verdict, wanted: wanted.get(b.case) ?? null };
  });
  return { standard: next, rejudged };
}

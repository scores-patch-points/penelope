// penelope/organs/beliefs.mjs — THE FIRST BELIEF PATH. Penelope holds nothing she was merely told. A told claim is PROPOSED (DEF·Figure), TESTED (EVA·Figure), and its
// state LANDED (REC·Figure), each an entry of her own in the pharos; nothing is edited or erased, so what she held at any earlier point is the fold of the log up to it.
//
// THE TEST (a candidate: what should count as a test is the owner's open question). The verdict must SURVIVE REMOVING ANY ONE SOURCE: no single source may be the
// difference that makes the difference. It could fail, because the next source may say otherwise. No count line is typed in, though it works out to at least two
// agreeing sources. A source counts once, by its latest saying; names that gave one text word for word, or were
// told to be one work (`same_work`), are one teller. Another edition nobody told her of is not detected: a typed gap, said in every answer. A saying with no source counts for nothing: nobody said it.
//   Input is only the EOT meaning janus marked off (kind `clause`); this organ never reads a word or a parser row.
//   unheard    nobody has said it            waiting    one side only, and removing a source changes the verdict ("you told me", never "I hold")
//   held       affirmed, and survives        refused    denied, and survives          contested  sources on both sides, kept as they are
//
// WHAT MOVES. Per claim a belief over {affirm, deny} (a Dirichlet, one pseudo-count each: DECLARED, typed in). Each saying records how unexpected it was (Shannon surprisal,
// bits) and how far it moved the belief (KL of after from before, bits: kernel/bayes-surprise.js klDirichlet). The possible answers are fixed, so a new saying never looks
// big merely for being new. Movement is recorded; only the test decides the state.
//
// NOT DONE: sameness beyond identical roles (it is itself a belief to be tested, and its definition is not finalised); what an attitude verb means.
// INFERENCES come from janus with the premises they rest on (weigh, below). Penelope never holds one: she says only how its premises stand, and whether anyone told against it.
import { need, pharos as P } from "./outside.mjs";
import { makeAtms } from "./atms.mjs";
import { worded } from "./worded.mjs";
import { sameFor, sameClaim, FLAT_LEVEL } from "./referent-beliefs.mjs";
const klDirichlet = (...a) => need("bayesSurprise").klDirichlet(...a);

export const PENELOPE = "holder:penelope";
export const KINDS = Object.freeze({ belief_proposed: "DEF·Figure", belief_test: "EVA·Figure", belief_state: "REC·Figure" });

export function openPenelope(dir, name = "beliefs") {
  const h = P.open(name, { dir, writer: "penelope" });
  for (const [kind, cell] of Object.entries(KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  return h;
}

// a claim is what janus marked off in EOT and found asserted; its key is that meaning, written canonically. Nothing here reads words.
// a chosen meaning is testimony too: a source saying what a word means here (kind `meaning_choice`), weighed exactly as a told claim is
const speaks = (e) => (e.kind === "clause" && e.body.asserted) || e.kind === "meaning_choice";
const named = (e) => typeof e.body.source === "string" && e.body.source.trim() !== "";
const testifies = (e) => speaks(e) && named(e);
/** what still stands in these entries: not what the log took back (pharos `retract`), nor a clause cut from a saying that was */
export function unretracted(entries) {
  if (!entries.some((e) => e.kind === "retract")) return entries;
  const gone = P.takenBack(entries); return entries.filter((e) => !gone.has(e.id) && !(e.kind === "clause" && gone.has(e.body.observation)));
}
/** who is really speaking: sources are one teller when told to be copies of one work (kind `same_work`, body { sources }), or when they gave the same text word for word (khora names a
 *  document by its text) and that text is more than one sentence: two people may each say one sentence alike, and that is agreement, not copying. Another edition is not caught. */
export function tellers(entries) {
  const up = new Map(), root = (s) => { while (up.has(s)) s = up.get(s); return s; }, one = (x, y) => { const a = root(x), b = root(y); if (a !== b) up.set(b, a); }, gave = new Map();
  for (const e of entries) {
    if (e.kind === "same_work" && Array.isArray(e.body?.sources)) for (const s of e.body.sources.slice(1)) one(e.body.sources[0], s);
    if (e.kind === "clause" && e.body.doc && e.body.sentences > 1 && named(e)) { if (gave.has(e.body.doc)) one(gave.get(e.body.doc), e.body.source); else gave.set(e.body.doc, e.body.source); }
  }
  return root;
}
const said = (e, key) => testifies(e) && e.body.key === key;
// a sentence its source took back (khora's `retraction`) is no longer testimony; the saying and the taking back both stay in the record
// A clause cut again at the same address (who is who changed under it) is superseded: only the newest cutting is that saying.
const takenBack = (entries) => {
  const kept = new Set(unretracted(entries)); entries = [...kept];
  const gone = new Set(entries.filter((e) => e.kind === "retraction").map((e) => `${e.body.observation}:${e.body.record}`)), newest = new Map(entries.filter((e) => e.kind === "clause").map((e) => [e.addr, e]));
  return (e) => !kept.has(e) || e.kind === "clause" && (newest.get(e.addr) !== e || gone.has(`${e.body.observation}:${e.body.record}`));
};
const standingEntries = (entries) => { const gone = takenBack(entries); return entries.filter((e) => !gone(e)); };
// the sayings that bear on one claim. A split clause has a key of its own; another saying bears on it when their referents are held one, role by role, under
// the same-referent sayings standing in these entries (so a merge told later reaches back). Clauses written whole, and meanings, still meet on their key.
// FOR WHOM, AT WHAT LEVEL: the merge is read FLAT, the way a plain "same" is meant, at the person level: a saying about two roles or two mentions does not pool into it and
// cannot contest it, and a saying with no level counts, as it always did (referent-beliefs.mjs FLAT_LEVEL; measured, Rounds 20 to 22). A log with no leveled saying reads as before.
/** remembered(entries) -> what stands in these entries, worked out ONCE and kept: asked about one claim after another, nothing is read or built again.
 *  Claims that can meet share their root referent or one held one with it (sameness does not chain), so only those are compared. It holds for as long as no
 *  saying, sentence or merge is added to the entries; her own judgements are none of these. */
export function remembered(entries) {
  const standing = standingEntries(entries), tellerOf = tellers(standing), at = new Map(standing.map((e, i) => [e, i])), byKey = new Map(), byRoot = new Map(), partners = new Map();
  const add = (m, k, v) => (m.get(k) ?? m.set(k, []).get(k)).push(v);
  const rootOf = (c) => { const to = c.arcs.find((a) => !a.from)?.to; return c.nodes.find((n) => n.key === to)?.referent; };
  for (const e of standing) { if (testifies(e)) add(byKey, e.body.key, e); if (e.kind === "clause" && e.body.asserted && e.body.claim) add(byRoot, rootOf(e.body.claim), e); }
  let view = null;
  const one = () => { if (!view) { view = sameFor(standing, { level: FLAT_LEVEL, flat: true }); for (const [a, b] of view.held) { add(partners, a, b); add(partners, b, a); } } return view; };
  const heard = (key) => {
    const own = byKey.get(key) ?? [], anchor = own.filter((e) => e.kind === "clause" && e.body.claim).at(-1);
    if (!anchor) return [...own];
    const { same } = one(), root = rootOf(anchor.body.claim), found = new Set(own);
    for (const r of [root, ...(partners.get(root) ?? [])]) for (const e of byRoot.get(r) ?? []) if (!found.has(e) && sameClaim(anchor.body.claim, e.body.claim, same, { polarity: false })) found.add(e);
    return [...found].sort((x, y) => at.get(x) - at.get(y));
  };
  return { standing, heard, tellerOf };
}
const heard = (entries, key) => remembered(entries).heard(key);
/** the latest saying of each source, in first-heard order */
export function testimony(clauses, tellerOf = null) {
  const by = new Map();
  for (const c of clauses) by.set(c.body.source, { source: c.body.source, polarity: c.body.polarity, observation: c.body.observation, clause: c.id, ...(tellerOf && tellerOf(c.body.source) !== c.body.source ? { teller: tellerOf(c.body.source) } : {}) });
  return [...by.values()];
}
const voice = (t) => t.teller ?? t.source;
/** one voice per teller and side, so a copy adds nothing */
const oneEach = (list) => [...new Map(list.map((t) => [`${t.polarity}|${voice(t)}`, t])).values()];
const direction = (list) => (!list.length ? null : list.every((t) => t.polarity === list[0].polarity) ? list[0].polarity : "mixed");
/** judge(testimony) -> { state, direction, without[], under } — the test: drop each source in turn and ask again. Now read from an assumption-based
 *  TMS (organs/atms.mjs, after de Kleer 1986): each source's latest saying is an assumption; affirm and deny of one key are a nogood. "Removing a
 *  source" is a perspective that trusts every other source; the verdict survives if the claim holds under each such perspective. `under` is the
 *  claim's label: every minimal set of sources it holds under. */
export function judge(list) {
  const T = makeAtms(), claim = (p) => `claim:${p}`;
  for (const t of list) T.justify(claim(t.polarity), [T.assume(`said:${t.source}`)], "saying");
  if (list.some((t) => t.polarity === "affirm") && list.some((t) => t.polarity === "deny")) T.justify(T.FALSE, [claim("affirm"), claim("deny")], "contradiction");
  const d = direction(list), everyone = list.map((t) => `said:${t.source}`);
  const without = list.map((t) => { const drop = new Set(list.filter((x) => voice(x) === voice(t)).map((x) => `said:${x.source}`)), P = everyone.filter((a) => !drop.has(a)), aff = T.holds(claim("affirm"), P).holds, den = T.holds(claim("deny"), P).holds; return { dropped: t.source, direction: aff && den ? "mixed" : aff ? "affirm" : den ? "deny" : aff === null || den === null ? "mixed" : null }; });
  const state = d === null ? "unheard" : d === "mixed" ? "contested" : without.every((w) => w.direction === d) ? (d === "affirm" ? "held" : "refused") : "waiting";
  const under = d && d !== "mixed" ? T.label(claim(d)).map((e) => e.map((a) => a.slice("said:".length))) : [];
  return { state, direction: d, without, under, nogoods: T.nogoods().map((e) => e.map((a) => a.slice("said:".length))) };
}
/** holdsFor(entries, key, sources) -> does the claim hold FOR someone who trusts exactly these sources, and on whom it rests (no view from nowhere) */
export function holdsFor(entries, key, sources) {
  const list = testimony(heard(entries, key)), T = makeAtms(), claim = (p) => `claim:${p}`;
  for (const t of list) T.justify(claim(t.polarity), [T.assume(`said:${t.source}`)], "saying");
  if (list.some((t) => t.polarity === "affirm") && list.some((t) => t.polarity === "deny")) T.justify(T.FALSE, [claim("affirm"), claim("deny")], "contradiction");
  const P = sources.map((s) => `said:${s}`), strip = (e) => e && e.map((a) => a.slice("said:".length));
  const aff = T.holds(claim("affirm"), P), den = T.holds(claim("deny"), P);
  return { key, for: sources, affirm: { holds: aff.holds, under: strip(aff.under) }, deny: { holds: den.holds, under: strip(den.under) }, missing: { affirm: T.missing(claim("affirm"), P).map(strip), deny: T.missing(claim("deny"), P).map(strip) } };
}
const isMeaning = (key) => key.startsWith("meaning:");
/** whose words are at issue: the sources of the asserted clauses (all of them, or those named in `among`) whose EOT meaning holds that noun */
function speakers(standing, key, among = null) {
  const word = key.split(":")[1];
  return [...new Set(standing.filter((e) => e.kind === "clause" && e.body.asserted && (!among || among.has(e.id)) && e.body.meaning?.nodes?.some((n) => n.lemma === word && n.upos === "NOUN")).map((e) => e.body.source))];
}
/** judgeKey(entries, key, among) -> judge's verdict, with one thing more for what a word MEANS (the owner, 2026-12-01: your own pick is enough for your own words):
 *  when everyone whose words are at issue has said the same and nobody has said otherwise, it stands (`own: true`). Anyone may still dispute it (that is contested). */
export function judgeKey(entries, key, among = null) { return judged(remembered(entries), key, among); }
function judged(memory, key, among = null) {
  const list = testimony(memory.heard(key), memory.tellerOf), j = judge(list);
  if (!isMeaning(key) || j.state !== "waiting") return j;
  const who = speakers(memory.standing, key, among), own = who.length > 0 && who.every((s) => list.some((t) => t.source === s && t.polarity === j.direction));
  return own ? { ...j, state: j.direction === "affirm" ? "held" : "refused", own: true } : j;
}
const counts = (all, list = oneEach(all)) => [1 + list.filter((t) => t.polarity === "affirm").length, 1 + list.filter((t) => t.polarity === "deny").length];
/** movement(before, after, polarity) -> { surprisal, moved } in bits */
export function movement(before, after, polarity) {
  const a = counts(before), b = counts(after);
  return { surprisal: -Math.log2(a[polarity === "affirm" ? 0 : 1] / (a[0] + a[1])), moved: klDirichlet(b, a) / Math.LN2, belief: b[0] / (b[0] + b[1]) };
}

/** consider(h, { read }) -> the entries written. Every observation not yet tested is proposed, tested and landed, in the order heard. Safe to call again: it writes nothing twice. */
export function consider(h, { read = null } = {}) {
  // ONE PASS READS ONCE AND REMEMBERS. The entries (the whole log, or only what bears on what changed: salient.mjs) are read at the start; what stands in
  // them is worked out once; what she herself writes during the pass is kept as she writes it. Another writer's entries are for the next pass.
  const all = worded((read ?? (() => P.entries(h)))()), memory = remembered(all), wrote = [], standingAt = new Map();
  for (const e of all) if (e.kind === "belief_state") standingAt.set(e.body.key, e);
  const keep = (entry) => { const e = P.weave(h, entry); wrote.push(e); if (e.kind === "belief_state") standingAt.set(e.body.key, e); return e; };
  const land = (key, of, body) => keep({ cell: KINDS.belief_state, kind: "belief_state", addr: `claim:${key}`, of, body: { key, holder: PENELOPE, ...body } });
  const said_by = (list) => list.map((t) => ({ source: t.source, polarity: t.polarity }));
  const tested = new Set(all.filter((e) => e.kind === "belief_test").map((e) => e.body.clause));
  for (const obs of memory.standing.filter((e) => testifies(e) && !tested.has(e.id))) {
    const key = obs.body.key;
    const upto = memory.heard(key), at = upto.findIndex((o) => o.id === obs.id);
    const before = testimony(upto.slice(0, at), memory.tellerOf), after = testimony(upto.slice(0, at + 1), memory.tellerOf);
    // how it stood is what the record said last: whose words are at issue, or which cutting of a sentence stands, may have changed since
    const previous = standingAt.get(key), last = previous?.body.to ?? null;
    const was = { ...judge(before), state: last ?? "unheard" }, now = isMeaning(key) ? judged(memory, key) : judge(after), m = movement(before.filter((t) => voice(t) !== memory.tellerOf(obs.body.source)), after, obs.body.polarity);
    const repeat = before.some((t) => voice(t) === memory.tellerOf(obs.body.source) && t.polarity === obs.body.polarity);
    if (!before.length) keep({ cell: KINDS.belief_proposed, kind: "belief_proposed", addr: `claim:${key}`, body: { key, giver: obs.body.source }, of: [obs.id] });
    const test = keep({ cell: KINDS.belief_test, kind: "belief_test", addr: `claim:${key}`, of: [obs.id], body: {
      key, clause: obs.id, observation: obs.body.observation, source: obs.body.source, polarity: obs.body.polarity, repeat,
      surprisalBits: repeat ? 0 : m.surprisal, movedBits: repeat ? 0 : movement(before, after, obs.body.polarity).moved, belief: m.belief,
      rule: "the verdict survives removing any one source", without: now.without, state: now.state } });
    if (now.state !== was.state) land(key, [test.id, ...(previous ? [previous.id] : [])], { from: was.state, to: now.state, direction: now.direction, sources: said_by(after), because: obs.id });
  }
  // a sentence taken back, or cut again, changes how its claim stands with no new saying about it
  const gone = takenBack(all), why = all.some((e) => e.kind === "retraction" || e.kind === "retract") ? "a saying was taken back" : "a saying was cut again";
  for (const key of new Set(all.filter(gone).filter(testifies).map((e) => e.body.key))) {
    const previous = standingAt.get(key), verdict = judged(memory, key);
    if (!previous || previous.body.to === verdict.state) continue;
    land(key, [previous.id], { from: previous.body.to, to: verdict.state, direction: verdict.direction, sources: said_by(testimony(memory.heard(key))), because: why });
  }
  // referents told to be one, or no longer one, change how a claim stands with no new saying about it: every claim that has a standing is weighed again
  for (const key of [...standingAt.keys()].filter((k) => String(k).startsWith("ref:"))) {
    const previous = standingAt.get(key), verdict = judged(memory, key);
    if (previous.body.to === verdict.state) continue;
    land(key, [previous.id], { from: previous.body.to, to: verdict.state, direction: verdict.direction, sources: testimony(memory.heard(key)).map((t) => t.source), because: "referents held one changed" });
  }
  // two sources told to be one work are one teller from then on, so what stood on both is weighed again
  if (memory.standing.some((e) => e.kind === "same_work")) for (const [key, previous] of [...standingAt]) {
    const verdict = judged(memory, key);
    if (verdict.state !== "unheard" && previous.body.to !== verdict.state) land(key, [previous.id], { from: previous.body.to, to: verdict.state, direction: verdict.direction, sources: said_by(testimony(memory.heard(key), memory.tellerOf)), because: "two sources are one work" });
  }
  // what a word means is judged against whose words are at issue, so someone new using the word can change how it stands with no new saying about it
  for (const key of new Set(all.filter((e) => e.kind === "meaning_choice").map((e) => e.body.key))) {
    const previous = standingAt.get(key), now = judged(memory, key);
    if (!previous || previous.body.to === now.state) continue;
    land(key, [previous.id], { from: previous.body.to, to: now.state, direction: now.direction, sources: said_by(testimony(memory.heard(key))), because: "whose words are at issue changed" });
  }
  return wrote;
}

/** belief(h, key, { upTo }) -> the state of one claim as the fold of the log up to a cursor (number of entries). */
export function belief(h, key, { upTo = null } = {}) {
  if (typeof key !== "string" || !key) throw new TypeError("belief: a claim key is needed; an unread saying has none");
  const entries = upTo == null ? worded(P.entries(h)) : worded(P.entries(h)).slice(0, upTo);
  const memory = remembered(entries), list = testimony(memory.heard(key), memory.tellerOf), unattributed = memory.standing.filter((e) => speaks(e) && !named(e) && e.body.key === key).length;
  const history = entries.filter((e) => e.kind === "belief_state" && e.body.key === key).map((e) => e.body.to);
  const c = counts(list);
  return { key, ...judgeKey(entries, key), sources: list, unattributed, history, belief: c[0] / (c[0] + c[1]) };
}

/** content(h, key, polarity) -> the stored EOT meaning of the latest clause said that way */
export function content(h, key, polarity = null) {
  const c = heard(worded(P.entries(h)), key).filter((e) => !polarity || e.body.polarity === polarity).at(-1);
  return c ? { meaning: c.body.meaning, language: c.body.language, clause: c.id } : null;
}

/** answer(h, key, { write }) -> { state, grounds, eot, text }. What is said back is WRITTEN FROM EOT by the caller's codec (write: meaning -> sentence); no source text is
 *  copied. The few words around it that name the stance are fixed English and not yet in EOT: a declared gap. Never claims more than the state allows. */
export function answer(h, key, { write }) {
  const b = belief(h, key);
  if (b.state === "unheard") return { state: b.state, grounds: [], eot: null, text: "Nobody has told me that.", gaps: [] };
  const names = (p) => b.sources.filter((t) => t.polarity === p).map((t) => t.source).join(" and ");
  const eot = content(h, key, b.state === "contested" ? "affirm" : b.direction);
  const sentence = write(eot.meaning);
  const frame = b.state === "waiting" ? `Not held yet; ${names(b.direction)} told me` : b.state === "held" ? `I hold, on ${names("affirm")}` : b.state === "refused" ? `I hold, on ${names("deny")}` : `Contested between ${names("affirm")} (for) and ${names("deny")} (against)`;
  return { state: b.state, grounds: b.sources.map((t) => t.clause), eot, text: `${frame}: ${sentence}`, gaps: [{ gap: "stance_words_not_from_eot" }, ...(new Set(b.sources.map(voice)).size > 1 ? [{ gap: "tellers_distinct_by_name_only" }] : []), ...(b.unattributed ? [{ gap: "sayings_with_no_teller", count: b.unattributed }] : [])] };
}

/** who(h, key) -> every holder's stance, through the engine's own perspective projection (sources assert; Penelope holds only what passed) */
export function who(h, key) {
  const b = belief(h, key);
  const lens = (holder, stance, basis) => ({ schema: "EOOperation@1", operator: "EVA", terrain: "Lens", payload: { holder, claim: key, stance, basis } });
  const { projectPerspectives, STANCE, BASIS } = need("perspective");
  const ops = b.sources.map((t) => lens(`source:${t.source}`, t.polarity === "affirm" ? STANCE.HOLDS : STANCE.REFUSES, BASIS.ASSERTED));
  if (b.state === "held" || b.state === "refused") ops.push(lens(PENELOPE, b.state === "held" ? STANCE.HOLDS : STANCE.REFUSES, BASIS.WITNESSED));
  else if (b.history.some((s) => s === "held" || s === "refused")) ops.push({ schema: "EOOperation@1", operator: "REC", terrain: "Lens", payload: { holder: PENELOPE, claim: key, stance: STANCE.CONCEDED } });
  const view = projectPerspectives(ops);
  return Object.fromEntries(view.holders.map((x) => [x, view.perspectives[x].beliefs[0]?.stance ?? null]));
}

export const STANDING_KINDS = Object.freeze({ standing_test: "EVA·Figure", standing: "REC·Figure" });

/** everyone who said a premise: the told clauses under any of its keys, and what janus borrowed for it from a lexicon (its giver is one source like any other) */
function voices(entries, p, among = null) {
  const keys = p.keys ?? (p.key ? [p.key] : []), borrowed = new Set(p.borrowed ?? []);
  // a link that needs a meaning counts beside a told statement only while Penelope HOLDS that meaning
  for (const u of p.under ?? []) if (judgeKey(entries, u.key, among ?? clausesUnder(entries, [p])).state === "held") borrowed.add(u.borrowed);
  const standing = standingEntries(entries);
  return testimony(standing.filter((e) => borrowed.has(e.id) || keys.some((k) => said(e, k))), tellers(standing));
}
/** the told clauses a set of premises rests on (a premise about a meaning is not one of them) */
const clausesUnder = (entries, premises) => { const keys = new Set(premises.filter((p) => !isMeaning(p.key ?? "")).flatMap((p) => p.keys ?? (p.key ? [p.key] : []))); return new Set(entries.filter((e) => e.kind === "clause" && e.body.asserted && keys.has(e.body.key)).map((e) => e.id)); };
/** a conflict janus recorded still stands while every premise in it still has someone saying it */
function conflicted(entries) {
  const latest = new Map(entries.filter((e) => e.kind === "conflict").map((e) => [e.addr, e]));
  const out = new Set();
  for (const c of latest.values()) if (c.body.premises.every((p) => voices(entries, p).some((t) => t.polarity === p.polarity))) for (const p of c.body.premises) out.add(p.statement ?? `${p.polarity}|${p.key}`);
  return out;
}
/** how one premise of an inference stands: on its testimony, and on whether janus found it cannot be true together with others that are also said */
function premiseStanding(entries, p, against, support) {
  // what a word means is judged against whose words THIS support rests on
  const j = isMeaning(p.key ?? "") ? judgeKey(entries, p.key, clausesUnder(entries, support)) : judge(voices(entries, p));
  return j.state === "contested" || against.has(p.statement ?? `${p.polarity}|${p.key}`) ? "contested" : j.direction !== p.polarity ? "against" : j.state === "waiting" ? "waiting" : "held";
}
const canonical = (x) => JSON.stringify(x, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));
/** weigh(h) -> entries written. Each of janus's inferences is weighed against the testimony; a standing is written only when it changes. */
export function weigh(h) {
  for (const [kind, cell] of Object.entries(STANDING_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const entries = worded(P.entries(h)), wrote = [];
  const against = conflicted(entries);
  const latest = new Map(entries.filter((e) => e.kind === "inference").map((e) => [e.addr, e]));
  for (const [addr, inf] of latest) {
    const supports = inf.body.supports.map((s) => {
      const premises = s.premises.map((p) => ({ key: p.key, polarity: p.polarity, standing: premiseStanding(entries, p, against, s.premises) }));
      const standing = premises.some((p) => p.standing === "contested" || p.standing === "against") ? "broken" : premises.every((p) => p.standing === "held") ? "held" : "waiting";
      return { standing, premises };
    });
    const standing = supports.some((s) => s.standing === "held") ? "follows_from_held" : supports.some((s) => s.standing === "waiting") ? "rests_on_waiting" : "undermined";
    const toldAgainst = testimony(heard(entries, inf.body.key)).filter((t) => t.polarity !== inf.body.polarity).map((t) => t.source);
    const previous = entries.filter((e) => e.kind === "standing" && e.addr === addr).at(-1);
    // the test is written again whenever how a premise stands has changed; the standing itself only when it has changed
    const moved = !previous || previous.body.standing !== standing || JSON.stringify(previous.body.toldAgainst) !== JSON.stringify(toldAgainst);
    const tested = entries.filter((e) => e.kind === "standing_test" && e.addr === addr).at(-1);
    // compared whatever order the record keeps their fields in
    if (!moved && tested && canonical(tested.body.supports) === canonical(supports)) continue;
    const test = P.weave(h, { cell: STANDING_KINDS.standing_test, kind: "standing_test", addr, of: [inf.id], body: { key: inf.body.key, polarity: inf.body.polarity, inference: inf.id, supports, toldAgainst } });
    wrote.push(test);
    if (moved) wrote.push(P.weave(h, { cell: STANDING_KINDS.standing, kind: "standing", addr, of: [test.id, ...(previous ? [previous.id] : [])], body: { key: inf.body.key, polarity: inf.body.polarity, holder: PENELOPE, from: previous?.body.standing ?? null, standing, toldAgainst } }));
  }
  return wrote;
}
/** standingOf(h, key, polarity, { upTo }) -> { standing, toldAgainst, history } | null — the fold of the log up to a cursor */
export function standingOf(h, key, polarity, { upTo = null } = {}) {
  const entries = upTo == null ? worded(P.entries(h)) : worded(P.entries(h)).slice(0, upTo);
  const list = entries.filter((e) => e.kind === "standing" && e.addr === `inference:${polarity}|${key}`);
  if (!list.length) return null;
  const last = list.at(-1).body;
  return { standing: last.standing, toldAgainst: last.toldAgainst, history: list.map((e) => e.body.standing) };
}

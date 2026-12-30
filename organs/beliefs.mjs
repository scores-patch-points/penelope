// penelope/organs/beliefs.mjs — THE FIRST BELIEF PATH. Penelope holds nothing she was merely told. A told claim is PROPOSED (DEF·Figure), TESTED (EVA·Figure), and its
// state LANDED (REC·Figure), each an entry of her own in the pharos; nothing is edited or erased, so what she held at any earlier point is the fold of the log up to it.
//
// THE TEST (a candidate: what should count as a test is the owner's open question). The verdict must SURVIVE REMOVING ANY ONE SOURCE: no single source may be the
// difference that makes the difference. It could fail, because the next source may say otherwise. No count line is typed in, though it works out to at least two
// agreeing sources. A source counts once, by its latest saying; names that gave one text word for word, or were
// told to be one work (`same_work`), are one teller. Another edition nobody told her of is not detected: a typed gap, said in every answer. A saying with no source counts for nothing: nobody said it.
// HER EXPERIENCE IS THE ENCOUNTER (the owner, 2026-12-24): she does not have the experiences in a book. What happens to her is meeting data and coming to believe something about it, and that is
// already on her log, one belief_test for each saying met: who said it, how unexpected it was, how far it moved her, where it left her. experience() reads it back. Whatever a text says was lived, in
// the first person or not, is told by that text and judged like anything told; no mark on a saying makes it hers.
//   Input is only the EOT meaning janus marked off (kind `clause`); this organ never reads a word or a parser row.
//   unheard    nobody has said it            waiting    one side only, and removing a source changes the verdict ("you told me", never "I hold")
//   held       affirmed, and survives        refused    denied, and survives          contested  sources on both sides, kept as they are
//
// WHAT MOVES. Per claim a belief over {affirm, deny} (a Dirichlet, one pseudo-count each: DECLARED, typed in). Each saying records how unexpected it was (Shannon surprisal,
// bits) and how far it moved the belief (KL of after from before, bits: kernel/belief-movement.mjs klDirichlet). The possible answers are fixed, so a new saying never looks
// big merely for being new. Movement is recorded; only the test decides the state.
//
// NOT DONE: sameness beyond identical roles (it is itself a belief to be tested, and its definition is not finalised); what an attitude verb means.
// INFERENCES come from janus with the premises they rest on (weigh, below). Penelope never holds one: she says only how its premises stand, and whether anyone told against it.
import { pharos as P } from "./outside.mjs";
import { klDirichlet } from "../kernel/belief-movement.mjs";
import { projectPerspectives, STANCE, BASIS } from "../kernel/perspective.mjs";
import { makeAtms } from "./atms.mjs";
import { worded } from "./worded.mjs";
import { sameFor, sameClaim, FLAT_LEVEL } from "./referent-beliefs.mjs";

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
// SHE IS NO WITNESS FOR HERSELF: what is given as said by her is nobody's telling
const named = (e) => typeof e.body.source === "string" && e.body.source.trim() !== "" && e.body.source !== PENELOPE;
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
/** AN ECHO: she answered this asker that something follows, and they say it back. It came from her, so it is no voice for it; it stays on the log as their saying. The same thing
 *  told before she said it, or the opposite told after, is their own. Matched on the claim's key and polarity, never on words. TYPED GAP: what she said as a filled place
 *  ("Ann.") and got back as a whole sentence has another key, and is not caught. -> the ids of the clauses that echo */
export function echoes(entries) {
  const out = new Set(); if (!entries.some((e) => e.kind === "penelope.said")) return out;
  const byId = new Map(entries.map((e) => [e.id, e])), sayingOf = (c) => { for (const id of byId.get(byId.get(c?.body.observation)?.body.held)?.of ?? []) { const r = byId.get(id); if (r?.kind === "panini.sentence_read") return r.body.saying; } return null; };
  const found = new Map(), own = new Set(), hers = new Set(), k = (s, key, polarity) => `${s}\n${polarity}\n${key}`;
  for (const e of entries) {
    if (e.kind === "inference" && e.body.asked && e.body.source && ["affirm", "deny"].includes(e.body.polarity)) { const s = sayingOf(byId.get(e.body.asked)); if (s) (found.get(s) ?? found.set(s, []).get(s)).push(k(e.body.source, e.body.key, e.body.polarity)); }
    else if (e.kind === "penelope.said") for (const x of found.get(e.body.saying) ?? []) { if (!own.has(x)) hers.add(x); }
    else if (e.kind === "clause" && e.body.asserted && e.body.source) { const x = k(e.body.source, e.body.key, e.body.polarity); if (hers.has(x)) out.add(e.id); else own.add(x); }
  }
  return out;
}
const standingEntries = (entries) => { const gone = takenBack(entries), echo = echoes(entries); return entries.filter((e) => !gone(e) && !echo.has(e.id)); };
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
  return { standing, heard, tellerOf, ...ofSomeone(standing, one) };
}
/** WHOM IT IS SAID OF. A claim's own referents, but for the doer's part: the doer of a verb is never waited for (silence would then stall whatever is told against them).
 *  With no verb ("X is Y") X is the one spoken of. Whatever is spoken of is waited for; nobody has to be shown to be a someone. */
export function saidOf(claim) {
  const root = claim?.arcs?.find((a) => !a.from)?.to, node = new Map((claim?.nodes ?? []).map((n) => [n.key, n])), out = new Set(); if (!root) return [];
  const verb = node.get(root)?.upos === "VERB", role = (a) => a.panini ?? a.karaka ?? a.rel, take = (k) => { const r = node.get(k)?.referent; if (r) out.add(r); for (const a of claim.arcs) if (a.from === k) take(a.to); };
  for (const a of claim.arcs) if (a.from === root && !(verb && role(a) === "kartṛ")) take(a.to);
  return [...out];
}
function ofSomeone(standing, one) {
  const mute = standing.filter((e) => e.kind === "cannot_be_heard" && e.body?.referent && e.body.told_by), as = standing.filter((e) => e.kind === "speaks_as" && e.body?.source && e.body?.referent && e.body?.told_by);
  // both are claims, so both must survive losing any one voice (two tellers)
  const is = (a, b) => a === b || one().same?.(a, b) === true, who = tellers(standing), two = (list) => new Set(list.map((e) => who(e.body.told_by))).size > 1;
  const voicesOf = (r, not = new Set()) => { const by = new Map(); for (const e of as) if (is(e.body.referent, r) && who(e.body.told_by) !== who(e.body.source) && !not.has(who(e.body.told_by))) (by.get(who(e.body.source)) ?? by.set(who(e.body.source), []).get(who(e.body.source))).push(e); return [...by].filter(([, l]) => two(l)).map(([s]) => s); };
  // NOT HEARING IS OURS: nothing is asked or kept about what anyone is. That we cannot hear them takes two tellers with no part in the claim and no known tie to its doers; one voice against it, or anyone said to speak as them, ends it
  const beyondHearing = (r, not, doers = []) => { const tied = new Set(as.filter((e) => doers.some((d) => is(e.body.referent, d))).map((e) => who(e.body.source))), of = mute.filter((e) => is(e.body.referent, r));
    return two(of.filter((e) => e.body.polarity !== "deny" && !not.has(who(e.body.told_by)) && !tied.has(who(e.body.told_by)))) && !of.some((e) => e.body.polarity === "deny") && !as.some((e) => is(e.body.referent, r)); };
  return { any: as.length + mute.length > 0, voicesOf, beyondHearing };
}
/** WHAT IS SAID OF ANYONE WAITS UNTIL THEY ARE HEARD (law 8). Only a verdict that would stand is held back; hearing them is needed, never enough.
 *  Where we cannot hear them, what was done to them or how they are may be held, marked as held without them; what they ARE, and a denial that it was done, still waits. */
function awaited(memory, key, list, j) {
  if (j.state !== "held" && j.state !== "refused") return j;
  const body = memory.heard(key).filter((e) => e.body.claim ?? e.body.meaning?.arcs).at(-1)?.body, claim = body?.claim ?? body?.meaning, of = saidOf(claim); if (!of.length) return j;
  const said = new Set(list.map(voice)), missing = of.filter((r) => !memory.voicesOf(r, said).some((s) => said.has(s))); if (!missing.length) return j;
  const root = claim.arcs.find((a) => !a.from)?.to, node = new Map(claim.nodes.map((n) => [n.key, n])), pos = node.get(root)?.upos;
  const doers = pos === "VERB" ? claim.arcs.filter((a) => a.from === root && (a.panini ?? a.karaka ?? a.rel) === "kartṛ").map((a) => node.get(a.to)?.referent).filter(Boolean) : [];
  const may = j.state === "held" && (pos === "VERB" || pos === "ADJ"), unheard_of = missing.filter((r) => !(may && memory.beyondHearing(r, said, doers)));
  return unheard_of.length ? { ...j, state: "waiting", would_be: j.state, unheard_of } : { ...j, without_them: missing };
}
const heard = (entries, key) => (entries.heard ? entries : remembered(entries)).heard(key); // entries, or what `remembered` made of them, for whoever asks more than one thing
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
  if (!isMeaning(key)) return awaited(memory, key, list, j);
  if (j.state !== "waiting") return j;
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
// every reading of the log in this file goes through this: in commercial mode what is non-commercial is not there, whenever it was written (a log made in non-commercial mode and read in
// commercial mode gives only what may be used); in non-commercial mode, the default, the list is as it is
const usableNow = (list) => { const m = typeof P.mode === "function" ? P.mode() : process.env.PHAROS_MODE === "commercial" ? "commercial" : "noncommercial"; if (m !== "commercial") return list; if (typeof P.usable !== "function") throw new Error("commercial mode: this log library cannot tell what is non-commercial (no usable()); nothing is weighed"); return P.usable(list, "commercial"); };
export function consider(h, { read = null } = {}) {
  // ONE PASS READS ONCE AND REMEMBERS. The entries (the whole log, or only what bears on what changed: salient.mjs) are read at the start; what stands in
  // them is worked out once; what she herself writes during the pass is kept as she writes it. Another writer's entries are for the next pass.
  // THE FRUIT OF THE POISON TREE (pharos taint; the owner, 2026-12-29): in commercial mode she weighs nothing that is non-commercial, by its own word or by what it rests on; in non-commercial
  // mode (the default) she weighs everything, and each belief rests on what it was made of, so the log itself says which of her beliefs are non-commercial. A log library that cannot tell is refused.
  const all = worded(usableNow((read ?? (() => P.entries(h)))())), memory = remembered(all), wrote = [], standingAt = new Map();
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
    const was = { ...judge(before), state: last ?? "unheard" }, now = isMeaning(key) ? judged(memory, key) : awaited(memory, key, after, judge(after)), m = movement(before.filter((t) => voice(t) !== memory.tellerOf(obs.body.source)), after, obs.body.polarity);
    const repeat = before.some((t) => voice(t) === memory.tellerOf(obs.body.source) && t.polarity === obs.body.polarity);
    if (!before.length) keep({ cell: KINDS.belief_proposed, kind: "belief_proposed", addr: `claim:${key}`, body: { key, giver: obs.body.source }, of: [obs.id] });
    const test = keep({ cell: KINDS.belief_test, kind: "belief_test", addr: `claim:${key}`, of: [obs.id], body: {
      key, clause: obs.id, observation: obs.body.observation, source: obs.body.source, polarity: obs.body.polarity, repeat,
      surprisalBits: repeat ? 0 : m.surprisal, movedBits: repeat ? 0 : movement(before, after, obs.body.polarity).moved, belief: m.belief,
      rule: "the verdict survives removing any one source", without: now.without, state: now.state, ...(now.unheard_of ? { unheard_of: now.unheard_of } : {}), ...(now.without_them ? { without_them: now.without_them } : {}) } });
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
  for (const key of [...standingAt.keys()].filter((k) => memory.any ? !isMeaning(String(k)) : String(k).startsWith("ref:"))) {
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

/** experience(h, { key, upTo }) -> what has happened to her, in order: each saying she met and what it did to what she believed, and each event of anything else she met (organs/meets.mjs). Of one claim, or of all. Nothing a text tells of is in here as hers. */
export function experience(h, { key = null, upTo = null } = {}) {
  const entries = usableNow(upTo == null ? P.entries(h) : P.entries(h).slice(0, upTo)), was = new Map(), heard = new Map(), of = (e) => e.body.of;
  // the events of one hearing are written at once, so the log keeps no order among them: they are given in their own
  for (const e of entries) if (e.kind === "met") (heard.get(of(e)) ?? heard.set(of(e), []).get(of(e))).push(e); for (const l of heard.values()) l.sort((a, b) => b.body.i - a.body.i);
  return entries.map((e) => (e.kind === "met" ? heard.get(of(e)).pop() : e)).filter((e) => (e.kind === "belief_test" && (key == null || e.body.key === key)) || (e.kind === "met" && key == null)).map((e) => {
    if (e.kind === "met") return { met: e.id, medium: e.body.medium, source: e.body.source, at: e.body.at, surprisalBits: e.body.surprisalBits, movedBits: e.body.movedBits, awake: e.body.awake, entry: e.id };   // not a saying (organs/meets.mjs)
    const b = e.body, before = was.get(b.key) ?? "unheard"; was.set(b.key, b.state);
    return { met: b.clause, key: b.key, source: b.source, polarity: b.polarity, again: b.repeat, surprisalBits: b.surprisalBits, movedBits: b.movedBits, before, after: b.state, entry: e.id };
  });
}

/** belief(h, key, { upTo }) -> the state of one claim as the fold of the log up to a cursor (number of entries). */
export function belief(h, key, { upTo = null } = {}) {
  if (typeof key !== "string" || !key) throw new TypeError("belief: a claim key is needed; an unread saying has none");
  const entries = usableNow(upTo == null ? worded(P.entries(h)) : worded(P.entries(h)).slice(0, upTo));
  const memory = remembered(entries), list = testimony(memory.heard(key), memory.tellerOf), unattributed = memory.standing.filter((e) => speaks(e) && !named(e) && e.body.key === key).length;
  const history = entries.filter((e) => e.kind === "belief_state" && e.body.key === key).map((e) => e.body.to);
  const c = counts(list);
  return { key, ...judgeKey(entries, key), sources: list, unattributed, history, belief: c[0] / (c[0] + c[1]) };
}

/** content(h, key, polarity) -> the stored EOT meaning of the latest clause said that way */
export function content(h, key, polarity = null) {
  const c = heard(usableNow(worded(P.entries(h))), key).filter((e) => !polarity || e.body.polarity === polarity).at(-1);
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
  const frame = b.unheard_of ? `Told by ${names(b.direction)}, but not by the one it is said of` : b.state === "waiting" ? `Not held yet; ${names(b.direction)} told me` : b.state === "held" ? `I hold, on ${names("affirm")}${b.without_them ? ", without hearing the one it is said of" : ""}` : b.state === "refused" ? `I hold, on ${names("deny")}` : `Contested between ${names("affirm")} (for) and ${names("deny")} (against)`;
  return { state: b.state, grounds: b.sources.map((t) => t.clause), eot, text: `${frame}: ${sentence}`, gaps: [{ gap: "stance_words_not_from_eot" }, ...(b.unheard_of ?? b.without_them ? [{ gap: "we_have_not_heard_them", of: b.unheard_of ?? b.without_them }] : []), ...(new Set(b.sources.map(voice)).size > 1 ? [{ gap: "tellers_distinct_by_name_only" }] : []), ...(b.unattributed ? [{ gap: "sayings_with_no_teller", count: b.unattributed }] : [])] };
}

/** who(h, key) -> every holder's stance, through her perspective projection, kernel/perspective.mjs (sources assert; Penelope holds only what passed) */
export function who(h, key) {
  const b = belief(h, key);
  const lens = (holder, stance, basis) => ({ schema: "EOOperation@1", operator: "EVA", terrain: "Lens", payload: { holder, claim: key, stance, basis } });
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
const gated = (entries, p) => { const memory = remembered(entries), list = voices(entries, p), key = (p.keys ?? [p.key]).find((k) => k && memory.heard(k).length); return key ? awaited(memory, key, list, judge(list)) : judge(list); };
/** how one premise of an inference stands: on its testimony, and on whether janus found it cannot be true together with others that are also said */
function premiseStanding(entries, p, against, support) {
  // what a word means is judged against whose words THIS support rests on
  const j = isMeaning(p.key ?? "") ? judgeKey(entries, p.key, clausesUnder(entries, support)) : gated(entries, p);
  return j.state === "contested" || against.has(p.statement ?? `${p.polarity}|${p.key}`) ? "contested" : j.direction !== p.polarity ? "against" : j.state === "waiting" ? "waiting" : "held";
}
const canonical = (x) => JSON.stringify(x, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));
/** weigh(h) -> entries written. Each of janus's inferences is weighed against the testimony; a standing is written only when it changes. */
export function weigh(h) {
  for (const [kind, cell] of Object.entries(STANDING_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const entries = usableNow(worded(P.entries(h))), wrote = [];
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
  const entries = usableNow(upTo == null ? worded(P.entries(h)) : worded(P.entries(h)).slice(0, upTo));
  const list = entries.filter((e) => e.kind === "standing" && e.addr === `inference:${polarity}|${key}`);
  if (!list.length) return null;
  const last = list.at(-1).body;
  return { standing: last.standing, toldAgainst: last.toldAgainst, history: list.map((e) => e.body.standing) };
}

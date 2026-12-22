// penelope/organs/readings.mjs — THE READINGS STILL OPEN, AND WHAT COLLAPSES ONE. A reader that cannot tell logs every reading of a sentence as rivals, and marks its
// guess (owner, 2026-12-22: "keep all until Penelope decides but our guessing stays on record"). An open sentence is an undecided slot and a choice is its collapse FOR
// somebody under a NAMED rule (khora kernel/undecided.js, the one reason-weave.mjs uses): appended through her one writer (weave-mark.mjs), never a change. Two
// for-whoms may collapse one slot differently; both stand. Rivals that claim the same things need no choice: the difference makes no difference.
import { need } from "./outside.mjs";
import { weaveMark } from "./weave-mark.mjs";

export const KIND = "reading-collapse";
const WHY = "an open reading of a sentence collapsed for someone under a named rule: chosen, contested or none (khora undecided.js collapse)";
const claimsOf = (arcs) => JSON.stringify((arcs ?? []).filter((a) => a.karaka).map((a) => `${arcs[a.head - 1]?.form ?? ""}|${a.karaka}|${a.form}`).sort());

/** slots(entries) -> [{ of, text, guess, differ, at, slot }] — every sentence with rivals, `slot` an EOUndecided@1 */
export function slots(entries) {
  const at = new Map();
  for (const e of entries) if (e.kind === "reading") (at.get(e.body.of) ?? at.set(e.body.of, new Map()).get(e.body.of)).set(e.body.codec, e);
  return [...at].map(([of, rivals]) => {
    const all = [...rivals.values()].sort((a, b) => a.body.codec.localeCompare(b.body.codec));
    return { of, text: all[0].body.text, guess: all.find((e) => e.body.guess)?.body.codec ?? null, differ: new Set(all.map((e) => claimsOf(e.body.arcs))).size > 1, at: all.map((e) => e.id),
      slot: need("undecided").undecided({ question: "which codec reads this sentence", slot: of, candidates: all.map((e) => ({ value: e.body.codec, via: e.id, features: { own: e.body.own, weight: e.body.weight } })), giver: "panini.reader" }) };
  });
}

/** openReadings(entries, { forWhom }) -> [{ of, text, guess, codecs, differ, standing, chosen, rule }]. standing: "chosen" | "contested" | "none" | "open" | "no_difference" */
export function openReadings(entries, { forWhom = null } = {}) {
  const U = need("undecided"), collapses = entries.filter((e) => e.kind === KIND).map((e) => e.body);
  return slots(entries).map((s) => {
    const st = U.standingOf(s.slot, collapses, forWhom ? { id: forWhom } : null);
    return { of: s.of, text: s.text, guess: s.guess, codecs: s.slot.candidates.map((c) => c.value), differ: s.differ,
      standing: st.collapse ? st.standing : s.differ ? "open" : "no_difference", chosen: st.collapse?.chosen?.value ?? null, rule: st.collapse?.rule?.name ?? null };
  });
}

// ── HER NINE ASSERTIONS. The interpreting row of the cube is hers (DEF state, EVA judge, REC revise, each at Ground, Figure, Pattern). Each is written only when
// there is something to say; an empty cell is not filled for the sake of the grid.
export const ASSERTS = Object.freeze({
  "reading-evidence": "DEF·Ground", "reading-claims": "DEF·Figure", "reading-habit": "DEF·Pattern",
  "reading-surround": "EVA·Ground", "reading-collapse": "EVA·Figure", "reading-standing": "EVA·Pattern",
  "reading-expect": "REC·Ground", "reading-reopen": "REC·Figure", "reading-learned": "REC·Pattern",
});
const fold = (w) => String(w).normalize("NFC").toLowerCase();
const docOf = (of) => of.slice(0, of.lastIndexOf(":")), orderOf = (of) => Number(of.slice(of.lastIndexOf(":") + 1));
/** A NAME TRAVELS BETWEEN LANGUAGES: a word of a referent already in the story is evidence for none of them */
export const namesIn = (entries) => new Set(entries.filter((e) => e.kind === "being").flatMap((e) => [e.body.surface, ...(e.body.surfaces ?? [])]).flatMap((x) => String(x ?? "").split(/[^\p{L}\p{M}]+/u)).filter(Boolean).map(fold));

/** judge(entries, { use }) -> [{ of, verdict, codec, by, evidence, around }] in text order. Two passes, no threshold: a sentence's own words first; one with none,
 *  or a tie, takes its cue from the nearest sentence before and after that its own words settled, when they agree. use: { names, around } turns a part off (ablation). */
export function judge(entries, { use = {} } = {}) {
  const { names = true, around = true } = use, named = names ? namesIn(entries) : new Set(), newest = new Map();
  for (const e of entries) if (e.kind === "reading") newest.set(e.addr, e);
  const list = slots([...newest.values()]).map((s) => {
    const evidence = Object.fromEntries([...newest.values()].filter((e) => e.body.of === s.of).map((e) => [e.body.codec, (e.body.ownWords ?? []).filter((w) => !named.has(fold(w))).length]));
    const top = Math.max(0, ...Object.values(evidence)), lead = Object.keys(evidence).filter((c) => evidence[c] === top);
    return { of: s.of, doc: docOf(s.of), order: orderOf(s.of), s, evidence, own: top > 0 && lead.length === 1 ? lead[0] : null, tied: top > 0 && lead.length > 1 };
  }).sort((x, y) => x.doc.localeCompare(y.doc) || x.order - y.order);
  return list.map((x, i) => {
    if (x.own) return { ...x, verdict: "chosen", codec: x.own, by: "own-words", around: null };
    const near = (step) => { for (let j = i + step; j >= 0 && j < list.length && list[j].doc === x.doc; j += step) if (list[j].own) return list[j].own; return null; };
    const sides = around ? [near(-1), near(1)].filter(Boolean) : [], one = sides.length && sides.every((c) => c === sides[0]) ? sides[0] : null;
    const fits = one && x.s.slot.candidates.some((c) => c.value === one) && (!x.tied || x.evidence[one] === Math.max(...Object.values(x.evidence)));
    return fits ? { ...x, verdict: "chosen", codec: one, by: "surroundings", around: sides } : { ...x, verdict: x.tied ? "contested" : "none", codec: null, by: "open", around: sides };
  });
}

/** assertReadings({ log, entries, forWhom, by, use }) -> { written: { kind: n }, refused }. Everything is appended; nothing is changed or removed. */
export function assertReadings({ log, entries, forWhom = "penelope", by = "penelope.readings", use = {} }) {
  const U = need("undecided"), written = {}, refused = [];
  const say = (kind, addr, body, of = []) => {
    const r = weaveMark({ by, log, kind, cell: ASSERTS[kind], addr: `${addr}#by:${forWhom}`, body: { ...body, forWhom }, of, witness: { how: `asserted by penelope for ${forWhom} from the log's readings` }, declare: { why: `penelope's ${ASSERTS[kind]} assertion about rival readings` } });
    if (r.ok) written[kind] = (written[kind] ?? 0) + 1; else refused.push(`${kind}: ${r.reason}`);
  };
  const prior = new Map(); for (const e of entries) if (e.kind === "reading-collapse" && e.body.forWhom === forWhom) prior.set(e.body.sentence, e);
  const judged = judge(entries, { use }), docs = new Map(); for (const j of judged) (docs.get(j.doc) ?? docs.set(j.doc, []).get(j.doc)).push(j);
  for (const [doc, list] of docs) {
    say("reading-evidence", `doc:${doc}`, { counts: "words only one codec holds, names in the story left out", ties: "the settled sentences before and after, when they agree", use });
    for (const j of list) {
      if (j.s.differ) say("reading-claims", `sentence:${j.of}`, { of: j.of, codecs: j.s.slot.candidates.map((c) => c.value), differ: true }, j.s.at);
      if (j.by !== "own-words" && j.s.differ) say("reading-surround", `sentence:${j.of}`, { of: j.of, around: j.around, favours: j.codec }, j.s.at);
      if (!j.s.differ) continue;
      const c = U.collapse(j.s.slot, { forWhom: { id: forWhom }, rule: { name: j.by, giver: "penelope", decide: (cs) => (j.codec ? { chosen: cs.find((x) => x.value === j.codec).index } : j.verdict === "contested" ? { contested: cs.map((x) => x.index) } : {}) }, cursor: j.of });
      const was = prior.get(j.of), codec = c.chosen?.value ?? null;
      if (was && (was.body.chosen?.value ?? null) === codec && was.body.verdict === c.verdict) continue;
      if (was) say("reading-reopen", `sentence:${j.of}`, { of: j.of, was: was.body.chosen?.value ?? null, now: codec }, [was.id]);
      say("reading-collapse", `reading:${j.of}`, { ...c, sentence: j.of }, j.s.at);
    }
    const settled = list.filter((j) => j.codec), switches = settled.filter((j, i) => i && j.codec !== settled[i - 1].codec).length;
    if (settled.length) {
      say("reading-habit", `doc:${doc}`, { settled: settled.length, switches, codecs: [...new Set(settled.map((j) => j.codec))] });
      say("reading-expect", `doc:${doc}`, { after: list.at(-1).of, expects: settled.at(-1).codec });
    }
    say("reading-standing", `doc:${doc}`, { sentences: list.length, chosen: settled.length, contested: list.filter((j) => j.verdict === "contested").length, none: list.filter((j) => j.verdict === "none").length });
  }
  // what proved right: only where a person has said which reading they meant is there anything to learn from
  for (const e of entries.filter((x) => x.kind === "reading-collapse" && x.body.rule.name === "asker-said" && x.body.chosen)) {
    const j = judged.find((x) => x.of === e.body.sentence); if (j?.codec) say("reading-learned", `sentence:${j.of}:${e.body.forWhom}`, { of: j.of, evidence: j.by, right: j.codec === e.body.chosen.value, against: e.body.forWhom }, [e.id]);
  }
  return { written, refused };
}

/** a person says which reading of one sentence they meant: a collapse for them */
export function askerSays({ log, entries, of, codec, giver }) {
  const U = need("undecided"), s = slots(entries).find((x) => x.of === of);
  if (!s || !s.slot.candidates.some((c) => c.value === codec)) return { ok: false, reason: "the log holds no such reading" };
  const c = U.collapse(s.slot, { forWhom: { id: giver }, rule: byAsker(codec, giver), cursor: of });
  return weaveMark({ by: "penelope.readings", log, kind: "reading-collapse", cell: ASSERTS["reading-collapse"], addr: `reading:${of}#by:${giver}`, body: { ...c, sentence: of }, of: s.at, witness: { how: `${giver} said which reading` }, declare: { why: WHY } });
}

/** byAsker(codec) -> the rule of a for-whom who says which reading they mean */
export const byAsker = (codec, giver) => Object.freeze({ name: "asker-said", giver, decide: (candidates) => { const c = candidates.find((x) => x.value === codec); return c ? { chosen: c.index } : {}; } });

// WHERE EACH STANDS IN THE CUBE (operator·grain, janus eo.js / khora cube). Declared, never derived; the test holds it.
export const CELLS = Object.freeze({
  slots: "SIG·Ground",          // marks that something is open
  openReadings: "EVA·Pattern",  // where every slot stands, for someone
  namesIn: "CON·Pattern",       // ties words to referents already in the story
  judge: "EVA·Figure",          // one judgement per sentence
  assertReadings: "DEF·Pattern", // states her nine
  askerSays: "DEF·Figure",      // a person's saying
  byAsker: "DEF·Figure",
});

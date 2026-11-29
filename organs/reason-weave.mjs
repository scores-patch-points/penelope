// organs/reason-weave.mjs — THE FLOW ON THE PHAROS: every reading written, every held reading written, every decision and every act of learning written, and the
// competency the next read uses READ BACK from the log (the owner, 2026-11-29: "be sure it reads and writes all to the pharos"). Nothing the flow learns lives only
// in a session's memory: the trails a reader uses are a fold of the shared record (janus reasoning-flow.js::trailsFromCredits over the credits, in log order).
//
// Written through Penelope's one door (organs/weave-mark.mjs: bylined, witnessed, kinds declared with their cell before the first mark), into the log `reason`:
//   reason-flow     EVA·Figure  the path that made the most sense of one statement: its readings (kind, organ, row, the cues they took, the shape), its surprise, the
//                               margin to the runner-up, what stayed unexplained; `addr` is the read's sentence address
//   reason-open     SIG·Ground  a reading the flow could not decide, held open as khora kernel/undecided.js holds a slot (the cell khora's undecidedOperation lands
//                               at): the cue, its candidate readings with their shapes; `of` the reason-flow
//   reason-collapse EVA·Figure  the slot decided FOR someone under a named rule (khora collapseOperation's cell): chosen, contested or none; `of` the reason-open
//   reason-credit   SIG·Pattern a trail deposit: one shape confirmed or not, or one cue idle or not; `of` the collapse (or the flow it came from). SIG, like a trail:
//                               local traffic that never crosses a merge (weave-mark.mjs, the 2026-11-14 ruling)
// With the loom OFF (no pharos pointer) every write is refused with the reason and counted, and the trails are empty: the session then knows it learned nothing.
import { kernelImport } from "./kernel-reach.mjs";
import { weaveMark, marks } from "./weave-mark.mjs";

export const LOG = "reason";
export const KINDS = Object.freeze({
  "reason-flow": { cell: "EVA·Figure", why: "the reading path that made the most sense of one statement (competency: least unexplained, through organs measured on that shape), with its surprise, margin and what stayed unexplained" },
  "reason-open": { cell: "SIG·Ground", why: "a reading the flow could not decide, held open as a slot with its candidate readings (khora kernel/undecided.js); the cell khora's undecidedOperation uses" },
  "reason-collapse": { cell: "EVA·Figure", why: "a held reading decided for someone under a named rule: chosen, contested or none (khora undecided.js collapse; the cell khora's collapseOperation uses)" },
  "reason-credit": { cell: "SIG·Pattern", why: "a trail deposit: one reading shape confirmed or not, or one cue idle or not; the competency the flow reads back; local traffic like every trail" },
});
let U = null; const undecidedKit = async () => (U ??= await kernelImport("khora", "native/kernel/undecided.js"));
const write = (kind, { addr, body, of = [], how, by }) => {
  const r = weaveMark({ by, log: LOG, kind, cell: KINDS[kind].cell, addr, body, of, witness: { how }, declare: { why: KINDS[kind].why } });
  return { kind, addr, ok: !!r.ok, id: r.id ?? null, refused: r.ok ? null : (r.reason ?? r.code ?? r.error ?? "refused") };
};

/** trailsFromPharos(RN) -> trails folded from every reason-credit in the log (empty trails, and `fromLog: false`, when the loom is off) */
export function trailsFromPharos(RN, opts = {}) {
  const credits = marks({ log: LOG, kind: "reason-credit" });
  const T = RN.trailsFromCredits((credits ?? []).map((e) => e.body), opts); T.fromLog = credits !== null; T.credits = credits?.length ?? 0; return T;
}

/** weaveFlow(sentence, { by, addr }) -> written marks: the reason-flow, then one reason-open per contested cue (an EOUndecided@1 record as its body) */
export async function weaveFlow(s, { by = "penelope.reason", addr }) {
  const UK = await undecidedKit(), out = [];
  const f = write("reason-flow", { by, addr, how: "read through khora readDocument (rows), toEot, and janus reasoning-flow.js",
    body: { text: s.text, reading: s.reading, surprise: s.surprise, margin: s.margin, tiedPaths: s.tiedPaths, unexplained: s.unexplained, cues: s.cues ?? null,
      readings: s.readings.map((r) => ({ id: r.id, kind: r.kind, row: r.row, organ: r.organ, shape: r.shape, consumes: r.consumes, holes: r.holes })) } });
  out.push(f);
  for (const c of s.contested ?? []) {
    const cands = (s.flow?.readings ?? []).filter((r) => r.consumes.includes(c.cue));
    const rec = UK.undecided({ question: "which reading makes the most sense of this cue", slot: `${addr}#${c.cue}`, candidates: [...cands.map((r) => ({ value: r.kind, via: r.id, features: { shape: r.shape } })), { value: "idle", via: null, features: { cueKind: c.kind } }],
      cursor: addr, giver: "janus reasoning-flow.js (a tie in bits under the trails folded from the log)" });
    out.push(write("reason-open", { by, addr: rec.slot, of: f.ok ? [f.id] : [], how: "the flow's paths tied on this cue; nothing was picked", body: { record: rec, cueKind: c.kind, statement: addr } }));
  }
  return out;
}

/** openSlots() -> every reason-open in the log with no reason-collapse of it yet */
export function openSlots() {
  const open = marks({ log: LOG, kind: "reason-open" }) ?? [], done = new Set((marks({ log: LOG, kind: "reason-collapse" }) ?? []).flatMap((e) => e.of ?? []));
  return open.filter((e) => !done.has(e.id));
}

/** decide(slotEntry, { reading, forWhom, by, rule }) -> written marks: the collapse (khora collapse), then the credits it earns: the chosen shape confirmed, every other
 *  candidate shape not confirmed; "idle" chosen credits the cue as idle. `reading: null` denies every candidate (verdict none: each shape not confirmed). */
export async function decide(slot, { reading, forWhom, by = "penelope.reason", rule = "the asker said which reading they meant" }) {
  const UK = await undecidedKit(), rec = slot.body.record, statement = slot.body.statement;
  const idx = reading == null ? null : rec.candidates.findIndex((c) => c.value === reading);
  if (reading != null && idx < 0) return [{ kind: "reason-collapse", ok: false, refused: "not_a_candidate", candidates: rec.candidates.map((c) => c.value) }];
  const col = UK.collapse(rec, { forWhom: { id: forWhom }, rule: { name: rule, giver: forWhom, decide: () => (idx == null ? {} : { chosen: idx }) }, cursor: statement });
  const out = [write("reason-collapse", { by, addr: `${slot.addr}#by:${forWhom}`, of: [slot.id], how: `decided by ${forWhom}: ${rule}`, body: col })];
  const of = out[0].ok ? [out[0].id] : [];
  rec.candidates.forEach((c, i) => {
    if (c.value === "idle") out.push(write("reason-credit", { by, addr: `${slot.addr}#idle`, of, how: "a collapse of a held reading", body: { statement, cue: slot.body.cueKind, idle: i === idx } }));
    else out.push(write("reason-credit", { by, addr: `${slot.addr}#${c.value}`, of, how: "a collapse of a held reading", body: { statement, shape: c.features.shape, ok: i === idx } }));
  });
  return out;
}

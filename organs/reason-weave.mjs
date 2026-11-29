// organs/reason-weave.mjs — PENELOPE'S HALF OF THE REASONING FLOW ON THE PHAROS: she judges, janus composes, and each reads the other only from the log.
// (janus REFERENT-FIRST.md rule 14: janus writes Existence and Structure entries; Penelope writes DEF, EVA and REC. Every status is an EO concept: janus eo.js.)
//
// janus writes (janus native/organs/reason-ledger.mjs, through janus's door): reason-paths SYN·Figure (a composed path and its bits), reason-slot SIG·Ground
// (an open difference). Penelope writes, through her one door (organs/weave-mark.mjs), into the same log `reason`:
//   reason-reading   EVA·Figure   the reading she takes for a statement from janus's path, leaving out every cue that is still an open slot; `of` the paths
//   reason-collapse  EVA·Figure   an open slot decided FOR someone under a named rule (khora kernel/undecided.js collapse); `of` the slot
//   reason-credit    REC·Pattern  what a decision teaches: one reading shape confirmed or not, one cue idle or not. REC, because it restructures the frame the next
//                                 read counts competency by (janus folds these into its trails); `of` the collapse
//   reason-standing  EVA·Pattern  a shape tested against every credit the log holds by khora trail-rules M4 (it must beat the best of seeded shuffles on the
//                                 nomination AND on the held-out third). status EVA·Pattern when it passed (janus may then count that shape's trails),
//                                 SIG·Pattern when it is registered but has not passed; written only when the status changes; `of` the credits it read
// With her loom off, every write is refused with its reason and counted, and nothing is learned.
import { kernelImport } from "../../pharos/lib/reach.mjs";
import { weaveMark, marks } from "./weave-mark.mjs";

export const LOG = "reason";
export const KINDS = Object.freeze({
  "reason-reading": { cell: "EVA·Figure", why: "the reading Penelope takes for a statement from janus's composed path, leaving out every cue that is still an open slot" },
  "reason-collapse": { cell: "EVA·Figure", why: "an open slot decided for someone under a named rule: chosen, contested or none (khora undecided.js collapse)" },
  "reason-credit": { cell: "REC·Pattern", why: "what a decision teaches: a reading shape confirmed or not, a cue idle or not; it restructures the frame the next read counts competency by" },
  "reason-standing": { cell: "EVA·Pattern", why: "a reading shape tested against every credit in the log by khora trail-rules M4 (nomination and held-out third against seeded shuffles); EVA·Pattern when it passed" },
});
let U = null, TR = null, EO = null;
const kit = async () => { U ??= await kernelImport("zenodotus", "native/kernel/undecided.js"); TR ??= await kernelImport("zenodotus", "native/kernel/trail-rules.js"); EO ??= await kernelImport("janus", "native/organs/eo.js"); return { U, TR, EO }; };
const write = (kind, { addr, body, of = [], how, by }) => {
  const r = weaveMark({ by, log: LOG, kind, cell: KINDS[kind].cell, addr, body, of, witness: { how }, declare: { why: KINDS[kind].why } });
  return { kind, addr, ok: !!r.ok, id: r.id ?? null, refused: r.ok ? null : (r.reason ?? r.code ?? r.error ?? "refused") };
};

/** takeReading(pathsEntryId, s, { addr, by }) -> the reason-reading: the readings of janus's path whose cues are not an open slot */
export async function takeReading(pathsId, s, { addr, by = "penelope.reason" }) {
  const { EO } = await kit(), open = new Set((s.flow?.tied ?? s.tied ?? []).map((c) => c.cue));
  const taken = (s.flow?.least?.readings ?? s.readings ?? []).filter((r) => !r.consumes.some((m) => open.has(m)));
  return write("reason-reading", { by, addr: `${addr}#reading`, of: pathsId ? [pathsId] : [], how: "taken from janus's reason-paths, open slots left open",
    body: { statement: addr, status: EO.STATUS.tested, readings: taken.map((r) => ({ kind: r.kind, row: r.row, organ: r.organ, shape: r.shape })), open: [...open] } });
}

/** decide(slotEntry, { reading, forWhom, by, rule }) -> the collapse, then its credits (REC·Pattern). reading null denies every candidate. */
export async function decide(slot, { reading, forWhom, by = "penelope.reason", rule = "the asker said which reading they meant" }) {
  const { U, EO } = await kit(), b = slot.body, rec = U.undecided({ question: b.question, slot: b.slot, candidates: b.candidates, cursor: b.cursor, giver: b.giver });
  const idx = reading == null ? null : rec.candidates.findIndex((c) => c.value === reading);
  if (reading != null && idx < 0) return [{ kind: "reason-collapse", ok: false, refused: "not_a_candidate", candidates: rec.candidates.map((c) => c.value) }];
  const col = U.collapse(rec, { forWhom: { id: forWhom }, rule: { name: rule, giver: forWhom, decide: () => (idx == null ? {} : { chosen: idx }) }, cursor: b.statement });
  const out = [write("reason-collapse", { by, addr: `${slot.addr}#by:${forWhom}`, of: [slot.id], how: `decided by ${forWhom}: ${rule}`, body: { ...col, status: EO.STATUS.tested } })];
  const of = out[0].ok ? [out[0].id] : [];
  rec.candidates.forEach((c, i) => {
    const body = c.value === "idle" ? { statement: b.statement, cue: b.cueKind, idle: i === idx } : { statement: b.statement, shape: c.features.shape, ok: i === idx };
    out.push(write("reason-credit", { by, addr: `${slot.addr}#${c.value}`, of, how: "what a decision of a held reading teaches", body: { ...body, status: EO.STATUS.learned } }));
  });
  return out;
}

/** standings({ by, nullN }) -> written reason-standing entries: every (head, route) the credits name, judged by khora trail-rules M4, written when its status changed */
export async function standings({ by = "penelope.reason", nullN } = {}) {
  const { TR, EO } = await kit(), credits = (marks({ log: LOG, kind: "reason-credit" }) ?? []).filter((e) => typeof e.body?.shape === "string");
  const deposits = credits.map((e, at) => { const s = e.body.shape, i = s.indexOf("|"); return { head: s.slice(i + 1), route: s.slice(0, i), ok: !!e.body.ok, at, id: e.id }; });
  const last = new Map(); for (const e of marks({ log: LOG, kind: "reason-standing" }) ?? []) last.set(`${e.body.head}|${e.body.route}`, e.body.status?.cell);
  const out = [];
  for (const head of [...new Set(deposits.map((d) => d.head))]) for (const r of TR.promoteHead(deposits, head, nullN ? { nullN } : {})) {
    const status = r.state === "promoted" ? EO.STATUS.testedAll : EO.mark("SIG", "Pattern");
    if (last.get(`${head}|${r.route}`) === status.cell) continue;
    out.push(write("reason-standing", { by, addr: `standing:${r.route}|${head}`, of: deposits.filter((d) => d.head === head).map((d) => d.id), how: "khora kernel/trail-rules.js M4 over every credit in the log",
      body: { head, route: r.route, status, heldOut: { obs: r.obs, nullMax: r.nullMax }, nullN: r.nullN, train: r.train, test: r.test, rule: "trail-rules M4" } }));
  }
  return out;
}

/** openSlots() -> janus's reason-slot entries no reason-collapse has taken yet, read through Penelope's own reader (marks) */
export function openSlots() {
  const slots = marks({ log: LOG, kind: "reason-slot" }) ?? [], done = new Set((marks({ log: LOG, kind: "reason-collapse" }) ?? []).flatMap((e) => e.of ?? []));
  return slots.filter((e) => !done.has(e.id));
}

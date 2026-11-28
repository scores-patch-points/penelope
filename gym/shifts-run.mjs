#!/usr/bin/env node
// gym/shifts-run.mjs [--shift audience|unweaving|weaving|all] [--json]     Penelope's three shifts over the candidates in the log (organs/shifts.mjs)
//
// By the same door as her other runners (organs/weave-mark.mjs; env PHAROS, PHAROS_LOG, pointer PENELOPE_PHAROS_JSON). She reads `sameness-candidate` entries BY KIND (janus
// nominated them; she never reads a text and never imports khora or janus) and her own earlier marks. One pass, then exit; a second pass over an unchanged log adds nothing.
//   THE AUDIENCE (EVA)   every candidate is judged under her ladder: one `equivalence-judgement` at pair:<pid>, `of` the candidate. A pair already judged with the same body is left.
//   THE UNWEAVING (REC)  a pair whose new judgement differs from the one standing: one `equivalence-rejudgement` (what held, what changed), `of` both; and a standing
//                        `referent-sameness` definition the new judgement does not support is UNWOVEN through her door (a retraction; nothing is erased).
//   THE WEAVING (DEF)    every judged pair gets its definition: `referent-sameness` at same:<pid>: committed | held (with the rungs awaited) | refused, `of` the judgement.
// A log with no candidate is the typed gap no_candidates, never silence.
import { openLoom, weaveMark, unweave, marks, loomStatus } from "../organs/weave-mark.mjs";
import { SHIFTS, CANDIDATE_KIND, audience, weaving, unweaving, referentLadder, ladderMark, audienceMark, unweavingMark, weavingMark } from "../organs/shifts.mjs";

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const asJson = process.argv.includes("--json"), only = arg("--shift") ?? "all", log = process.env.PHAROS_LOG;
if (!log || !process.env.PHAROS || !["all", "audience", "unweaving", "weaving"].includes(only)) { console.error("usage: PHAROS=<log dir> PHAROS_LOG=<name> node gym/shifts-run.mjs [--shift audience|unweaving|weaving|all] [--json]"); process.exit(2); }
const st = await openLoom({}); if (!st.on) { console.error(`penelope's pharos door is off: ${st.why}`); process.exit(1); }
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(",")}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}` : JSON.stringify(v));
const lastAt = (kind) => { const m = new Map(); for (const e of marks({ log, kind }) ?? []) m.set(e.addr, e); return m; };
const tally = { log, shift: only, candidates: 0, audience: { judged: 0, already: 0 }, unweaving: { rejudged: 0, unwoven: 0 }, weaving: { woven: 0, already: 0, byVerdict: {} }, gaps: [], refused: [] };
const put = (mark) => { const r = weaveMark(mark); if (!r.ok) tally.refused.push({ addr: mark.addr, reason: r.reason, detail: r.detail }); return r.ok ? r : null; };
const run = (s) => only === "all" || only === s;

const cands = [...lastAt(CANDIDATE_KIND).values()]; tally.candidates = cands.length;
if (!cands.length) tally.gaps.push({ why: "no_candidates", note: `no ${CANDIDATE_KIND} entry in this log` });
const judgements = lastAt(SHIFTS.audience.kind), defs = lastAt(SHIFTS.weaving.kind);
// THE LADDER SHE JUDGES UNDER is the one standing in the log for her rungs: ratified only if a live `equivalence-ladder` entry with exactly her rungs says `ratified: true` (the owner's act, or a control's; never a flag here).
const rungsKey = (b) => (Array.isArray(b?.rungs) ? b.rungs.join(">") : null), mine = referentLadder(), standingLadder = [...lastAt("equivalence-ladder").values()].filter((e) => rungsKey(e.body) === mine.rungs.join(">")).at(-1) ?? null;
const ladder = referentLadder({ ratified: standingLadder?.body?.ratified === true }); tally.ladder = { rungs: ladder.rungs, ratified: ladder.ratified, entry: standingLadder?.id ?? null };
if (cands.length && run("audience") && !standingLadder) put(ladderMark(log));
for (const c of cands) {
  const pid = c.body?.pid, j = audience(c.body, { ladder }); if (!j.ok) { tally.gaps.push({ addr: c.addr, why: j.reason }); continue; }
  const jm = audienceMark(j, { log, of: [c.id] }), standing = judgements.get(jm.addr) ?? null, same = standing && canon(standing.body) === canon(jm.body);
  let jid = standing?.id ?? null;
  if (run("audience")) { if (same) tally.audience.already += 1; else { const r = put(jm); if (!r) continue; jid = r.id; tally.audience.judged += 1; } }
  const def = defs.get(`same:${pid}`) ?? null; let defLive = def;
  if (run("unweaving") && standing && !same && jid) {
    const u = unweaving(standing.body, j, def?.body ?? null);
    if (u.rec) { if (put(unweavingMark(u.rec, { log, of: [standing.id, jid].sort() }))) tally.unweaving.rejudged += 1; }
    if (u.unweave && def) { const r = unweave({ by: "penelope.shifts", log, ids: [def.id], why: u.why }); if (r.ok) { tally.unweaving.unwoven += 1; defLive = null; } else tally.refused.push({ addr: def.addr, reason: r.reason, detail: r.detail }); }
  }
  if (run("weaving") && jid) {
    const d = weaving(j); if (defLive && canon(defLive.body) === canon(d)) { tally.weaving.already += 1; continue; }
    if (put(weavingMark(d, { log, of: [jid] }))) { tally.weaving.woven += 1; tally.weaving.byVerdict[d.verdict] = (tally.weaving.byVerdict[d.verdict] ?? 0) + 1; }
  }
}
const out = { ...tally, door: loomStatus().why };
if (asJson) console.log(JSON.stringify(out, null, 2));
else { console.log(`shifts over pharos log "${log}": ${tally.candidates} candidate(s); audience judged ${tally.audience.judged} (${tally.audience.already} standing); unweaving rejudged ${tally.unweaving.rejudged}, unwove ${tally.unweaving.unwoven}; weaving ${tally.weaving.woven} (${tally.weaving.already} standing)`);
  for (const [k, n] of Object.entries(tally.weaving.byVerdict).sort()) console.log(`  ${k}: ${n}`); for (const g of tally.gaps.slice(0, 6)) console.log(`  gap ${g.why}: ${g.note ?? ""}`); for (const r of tally.refused.slice(0, 5)) console.log(`  refused ${r.addr}: ${r.reason} ${r.detail ?? ""}`); }
process.exit(tally.refused.length ? 1 : 0);

#!/usr/bin/env node
// gym/role-decision-run.mjs [--json]     hold every sentence's roles in three frames and decide for the asker: role-def -> role-eva -> role-rec at role:<sha16>#<s>
//
// Penelope's part of the owner's ruling (2026-11-28): she decides roles as the observer, may hold a theory of what the speaker intended, and the asker may have different roles in mind. organs/role-decision.mjs holds
// the rules RF1-RF3. The log is named by env PHAROS_LOG and lives in env PHAROS; she opens it only by her pointer (env PENELOPE_PHAROS_JSON, else <checkout>/pharos.json) through organs/weave-mark.mjs, the one door.
// One pass, then exit; a rerun over an unchanged log adds nothing. She reads text-roles and role-claim BY KIND (the latest live at each address, never by author). For each sentence of each roles entry:
//   DEF always (unless RF1 refuses: reported, not woven); EVA only with an asker frame; REC only with an EVA. Each is `of` the previous. A changed body or chain is a NEWER entry naming the one it replaces, and the
//   earlier live ones at the address are retracted; an entry the rules no longer give (the claim withdrawn) is retracted, never erased.
// She writes only role-def, role-eva, role-rec (+ pharos' own `kind` and `retract`); she reads no text and calls neither khora nor janus.
import { openLoom, weaveMark, unweave, marks, loomStatus, WEAVER } from "../organs/weave-mark.mjs";
import { READS, DEF_KIND, EVA_KIND, REC_KIND, parseAddr, roleAddr, claimAddr, defOf, evaOf, recOf, marksFor, sameBody, sameSet } from "../organs/role-decision.mjs";

const asJson = process.argv.includes("--json"), log = process.env.PHAROS_LOG;
if (!log || !process.env.PHAROS) { console.error("usage: PHAROS=<log dir> PHAROS_LOG=<name> node gym/role-decision-run.mjs [--json]"); process.exit(2); }
const st = await openLoom({}); if (!st.on) { console.error(`penelope's pharos door is off: ${st.why}`); process.exit(1); }
const tally = { log, woven: 0, revised: 0, retracted: 0, unchanged: 0, use: [], ask: [], no_def: [], eva_abstained: 0, refused: [], door: loomStatus().why };
const live = (kind) => marks({ log, kind }) ?? [], latestByAddr = (es) => { const m = new Map(); for (const e of es) m.set(e.addr, e); return m; };
const rolesBy = latestByAddr(live(READS.roles)), claims = latestByAddr(live(READS.claim)), mine = {}; for (const k of [DEF_KIND, EVA_KIND, REC_KIND]) mine[k] = live(k).filter((e) => e.by === WEAVER);
const retract = (es, why) => { if (!es.length) return; const r = unweave({ by: "penelope.roles", log, ids: es.map((e) => e.id), why }); if (r.ok) tally.retracted += es.length; else tally.refused.push({ reason: r.reason, detail: r.detail, why }); };
function ensure(kind, sha, s, want) {
  const addr = roleAddr(sha, s), here = mine[kind].filter((e) => e.addr === addr), latest = here.at(-1) ?? null;
  if (!want) { retract(here, `rule ${kind} no longer gives an entry at ${addr}`); return null; }
  if (latest && sameSet(latest.of, want.of) && sameBody(latest.body, want.body)) { tally.unchanged += 1; retract(here.slice(0, -1), `superseded entries of ${kind} at ${addr}`); return latest.id; }
  const [m] = marksFor({ kind, sha, s, body: want.body, prev: want.prev, of: want.of, log, revises: latest?.id ?? null }); if (!m) { tally.refused.push({ kind, addr, reason: "chain_not_whole" }); return undefined; }
  const r = weaveMark(m); if (!r.ok) { tally.refused.push({ kind, addr, reason: r.reason, detail: r.detail }); return undefined; }
  if (latest) tally.revised += 1; else tally.woven += 1; retract(here, `${kind} at ${addr} replaced by ${r.id}`); return r.id;
}
for (const [addr, roles] of [...rolesBy].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const p = parseAddr(addr, "roles"); if (!p) { tally.refused.push({ kind: READS.roles, addr, reason: "bad_address" }); continue; }
  for (const sent of roles.body?.sentences ?? []) { const s = sent?.s; if (!Number.isInteger(s)) continue; const claim = claims.get(claimAddr(p.sha, s)) ?? null, d = defOf({ roles, claim, s });
    if (!d.body) tally.no_def.push({ addr: roleAddr(p.sha, s), gap: d.gap, why: d.why });
    const used = d.body?.frames.asker ? [roles.id, claim.id] : [roles.id], defId = ensure(DEF_KIND, p.sha, s, d.body ? { body: d.body, prev: roles.id, of: used } : null); if (defId === undefined) continue;
    const e = defId ? evaOf({ def: d.body }) : { body: null }; if (defId && !e.body) tally.eva_abstained += 1;
    const evaId = ensure(EVA_KIND, p.sha, s, e.body ? { body: e.body, prev: defId, of: [defId, ...used] } : null); if (evaId === undefined) continue;
    const r = evaId ? recOf({ def: d.body, eva: e.body, defId, evaId }) : { body: null }, recId = ensure(REC_KIND, p.sha, s, r.body ? { body: r.body, prev: evaId, of: [evaId, defId, ...used] } : null);
    if (recId) tally[r.body.act].push({ addr: roleAddr(p.sha, s), rec: recId, for_whom: r.body.for_whom }); }
}
if (asJson) console.log(JSON.stringify(tally, null, 2));
else { console.log(`role decisions over pharos log "${log}": ${tally.woven} woven, ${tally.revised} revised, ${tally.retracted} retracted, ${tally.unchanged} unchanged; orders: ${tally.use.length} use the asker's roles, ${tally.ask.length} ask the asker; ${tally.eva_abstained} sentence(s) with no asker frame`);
  for (const g of tally.no_def) console.log(`  ${g.addr}: ${g.gap} ${g.why}`); for (const r of tally.refused.slice(0, 5)) console.log(`  refused ${r.kind ?? ""} ${r.addr ?? ""}: ${r.reason} ${r.detail ?? ""}`); }
process.exit(tally.refused.length ? 1 : 0);

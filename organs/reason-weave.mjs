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
// WHO MAY TEACH. A decision teaches (reason-credit) when a PERSON gave the rule. When a kind of hers settled the slot (`kind`), what she chose is not thereby right: only the collapse is written, and
// credit waits for an entry that shows it and does not rest on it (creditShown). These, and settleNeed, are handed the log they write on: no loom, no eo, a kit of kernel files.
import { need } from "./outside.mjs";
import { weaveMark, marks } from "./weave-mark.mjs";

export const LOG = "reason";
export const KINDS = Object.freeze({
  "reason-reading": { cell: "EVA·Figure", why: "the reading Penelope takes for a statement from janus's composed path, leaving out every cue that is still an open slot" },
  "reason-collapse": { cell: "EVA·Figure", why: "an open slot decided for someone under a named rule: chosen, contested or none (khora undecided.js collapse)" },
  "reason-credit": { cell: "REC·Pattern", why: "what a decision teaches: a reading shape confirmed or not, a cue idle or not; it restructures the frame the next read counts competency by" },
  "reason-standing": { cell: "EVA·Pattern", why: "a reading shape tested against every credit in the log by khora trail-rules M4 (nomination and held-out third against seeded shuffles); EVA·Pattern when it passed" },
});
let U = null, TR = null, EO = null;
const kit = async () => { U ??= await need("undecided"); TR ??= await need("trailRules"); EO ??= await need("eo"); return { U, TR, EO }; };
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
export async function decide(slot, { reading, forWhom, by = "penelope.reason", kind = null, rule = kind ? `kind:${kind}` : "the asker said which reading they meant" }) {
  const { U, EO } = await kit(), b = slot.body, rec = U.undecided({ question: b.question, slot: b.slot, candidates: b.candidates, cursor: b.cursor, giver: b.giver });
  const idx = reading == null ? null : rec.candidates.findIndex((c) => c.value === reading);
  if (reading != null && idx < 0) return [{ kind: "reason-collapse", ok: false, refused: "not_a_candidate", candidates: rec.candidates.map((c) => c.value) }];
  const col = U.collapse(rec, { forWhom: { id: forWhom }, rule: { name: rule, giver: kind ? "penelope" : forWhom, decide: () => (idx == null ? {} : { chosen: idx }) }, cursor: b.statement });
  const out = [write("reason-collapse", { by, addr: `${slot.addr}#by:${forWhom}`, of: [slot.id], how: `decided by ${kind ? "penelope, for " : ""}${forWhom}: ${rule}`, body: { ...col, status: EO.STATUS.tested } })];
  if (kind) return out; // her own guess is not its own proof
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

/** openSlots() -> janus's reason-slot entries that stand open: no reason-collapse has taken them, or the newest that did was shown to be wrong. Read through Penelope's own reader (marks) */
export function openSlots() {
  const slots = marks({ log: LOG, kind: "reason-slot" }) ?? [], failed = new Set((marks({ log: LOG, kind: "reason-credit" }) ?? []).filter((e) => e.body?.outcome === "failed").map((e) => e.body.collapse)), done = new Set((marks({ log: LOG, kind: "reason-collapse" }) ?? []).filter((e) => !failed.has(e.id)).flatMap((e) => e.of ?? []));
  return slots.filter((e) => !done.has(e.id));
}

// ── AT A NEED, on the log handed in (organs/kind-step.mjs `at`) ─────────────────────────────────────────────────────────────────────────────────────────────────────────
export const NEED_KINDS = Object.freeze({ "reason-collapse": KINDS["reason-collapse"].cell, "reason-credit": KINDS["reason-credit"].cell, "reason-standing": KINDS["reason-standing"].cell });
export const NO_KIND = "no kind";
const declareOn = (P, h) => { for (const [name, cell] of Object.entries(NEED_KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); };

/** settleNeed(P, h, need, { chosen, kind, ...said }) → the collapse. `need`: { sort, belief (entry), mention, waits: { who, id }, stake: [entry ids], candidates: [{ referent, share }], prior }.
 *  chosen null: she tried and nothing settled it (`none`), which is an entry too. `said` is what else goes on the entry: tried, expects, without, changed, cases. */
export async function settleNeed(P, h, need, { chosen = null, kind = null, kindEntry = null, ...said }) {
  U ??= await need_("undecided"); declareOn(P, h);
  const rec = U.undecided({ question: need.sort, slot: need.mention, candidates: need.candidates.map((c) => ({ value: c.referent, via: need.sort, features: { share: c.share } })), giver: "penelope" }), idx = chosen == null ? null : rec.candidates.findIndex((c) => c.value === chosen);
  if (idx === -1) throw new Error("what was chosen is not one of the candidates");
  const col = U.collapse(rec, { forWhom: { id: need.waits.id }, rule: { name: kind ? `kind:${kind}` : NO_KIND, giver: "penelope", decide: () => (idx == null ? {} : { chosen: idx }) } });
  return P.weave(h, { cell: NEED_KINDS["reason-collapse"], kind: "reason-collapse", addr: `need:${need.mention}`, of: [need.belief, ...need.stake, ...(kindEntry ? [kindEntry] : []), ...(need.prior ? [need.prior] : [])],
    body: { ...JSON.parse(JSON.stringify(col)), need: { sort: need.sort, slot: need.mention, waits: need.waits, stake: need.stake.length, outcomes: need.candidates.length + 1 }, kind, ...said } });
}
const need_ = need;

/** restsOn(byId, from, on) → whether the entry `from` reaches `on` through what it rests on, at any remove */
export function restsOn(byId, from, on) { const seen = new Set(), next = [from]; while (next.length) { const id = next.pop(); if (id === on) return true; if (seen.has(id)) continue; seen.add(id); next.push(...(byId.get(id)?.of ?? [])); } return false; }

/** creditShown(P, h, { collapse, shown, by, person }) → { outcome, entries } | { refused }. `by`: the entry that shows it; `shown`: the referent it shows (null: none of them). It is refused when that entry
 *  rests on the collapse: she may not bear herself out. ONE exception, `person`: someone's own telling that names ANOTHER one. It rests on the call it corrects; what it says is that person's. One that
 *  only agrees is silence (they may be going along with her), unless `agrees` is switched on (nexus/need/PLAN-3.md: decided by an arm, not here). Where an asker waits, only that asker's telling counts. Deposits (`shape`, `ok`, what standings read) are made only when the kind changed the choice, two of
 *  them: for the kind, and for having had no kind, which is right only if what was shown is what she leaned to without it. */
export function creditShown(P, h, { collapse, shown, by, person = null, agrees = false }) {
  if (!by) return { refused: "no entry shows it" }; const byId = new Map(P.entries(h).map((e) => [e.id, e])), c = byId.get(collapse), b = c?.body; if (!b || b.verdict !== "chosen" || !byId.has(by)) return { refused: "no such call, or no such entry" };
  const mine = b.chosen.value, outcome = shown === mine ? "borne" : "failed";
  if (restsOn(byId, by, collapse) && !(person && (outcome === "failed" || agrees))) return { refused: "what shows it rests on it" };
  if (b.need.waits.who === "asker" && person && person !== b.need.waits.id) return { refused: "another than the one who waits" };
  declareOn(P, h); const head = `${b.need.sort}>${b.need.waits.who}`, base = { collapse, kind: b.kind, outcome, by, changed: b.changed, shown }, put = (route, ok) => P.weave(h, { cell: NEED_KINDS["reason-credit"], kind: "reason-credit", addr: `credit:${b.need.slot}#${route ?? "same"}`, of: [collapse, by], body: { ...base, ...(route ? { shape: `${route}|${head}`, ok } : {}) } });
  return { outcome, entries: b.changed ? [put(`kind:${b.kind}`, shown === mine), put(NO_KIND, shown === b.without.leaning)] : [put(null)] };
}

/** standingsOn(P, h, { nullN }) → the standings written: every kind tried for a sort of need and who waits, against having had none, by khora trail-rules M4. The deposits are numbered by the address of the
 *  slot they are of, never by when they were written. */
export async function standingsOn(P, h, { nullN } = {}) {
  TR ??= await need("trailRules"); const all = P.entries(h), gone = P.takenBack(all), credits = all.filter((e) => e.kind === "reason-credit" && typeof e.body?.shape === "string" && !gone.has(e.id)).sort((a, b) => (a.addr < b.addr ? -1 : a.addr > b.addr ? 1 : 0)); if (!credits.length) return [];
  const slots = [...new Set(credits.map((e) => e.addr.slice(0, e.addr.lastIndexOf("#"))))], no = new Map(slots.map((s, i) => [s, i])), deposits = credits.map((e) => { const s = e.body.shape, i = s.indexOf("|"); return { head: s.slice(i + 1), route: s.slice(0, i), ok: !!e.body.ok, at: no.get(e.addr.slice(0, e.addr.lastIndexOf("#"))), id: e.id }; });
  const last = new Map(); for (const e of all) if (e.kind === "reason-standing" && !gone.has(e.id)) last.set(e.addr, e); const out = []; declareOn(P, h);
  for (const head of [...new Set(deposits.map((d) => d.head))].sort()) for (const r of TR.promoteHead(deposits, head, nullN ? { nullN } : {})) { const addr = `standing:${r.route}|${head}`, prior = last.get(addr), mine = deposits.filter((d) => d.head === head && d.route === r.route), body = { head, route: r.route, state: r.state, right: mine.filter((d) => d.ok).length, wrong: mine.filter((d) => !d.ok).length };
    if (prior && P.canonical(prior.body) === P.canonical(body)) continue; out.push(P.weave(h, { cell: NEED_KINDS["reason-standing"], kind: "reason-standing", addr, of: [...mine.map((d) => d.id), ...(prior ? [prior.id] : [])], body })); }
  return out;
}

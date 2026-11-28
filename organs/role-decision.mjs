// organs/role-decision.mjs — WHO HOLDS WHICH ROLES: Penelope's triad role-def (DEF) -> role-eva (EVA) -> role-rec (REC) at one address per sentence, over the roles khora NOMINATES.
// Handle: Penelope. The owner's ruling (2026-11-28): "Penelope decides what role things are as the observer, and she may have a theory of mind of what roles it thinks were intended, but the asker may have
// different roles in mind." So a role is never a fact of the text. khora writes candidates (`text-roles`, CON·Figure: each row's Pāṇinian relation, with the sentences whose roles its own check found contested).
// She holds THREE FRAMES of one sentence, each with its holder, and never merges them:
//   observer   hers: what she defines the roles to be. With no declared role standard she adopts the grammar's marking and SAYS it is not independent of `intended` (`independent: false`).
//   intended   her THEORY OF MIND of the speaker: the grammar's marking read as what the speaker wished to express (the grammarians' vivakṣā: the speaker's wish decides the kāraka). A model she holds, not an
//              observation of the speaker; a role khora's check found contested is HELD with its candidates, never picked.
//   asker      what the person asking has in mind, known ONLY from an observation of them (`role-claim`, INS·Figure, written by a person's tool with a named giver). Absent: not observed; never guessed from the others.
//
//   kind      cell        addr              body                                                                    of
//   role-def  DEF·Figure  role:<sha16>#<s>  { frames: { observer, intended, asker|null }, sentence }                [text-roles, + role-claim]
//   role-eva  EVA·Figure  role:<sha16>#<s>  { standing: agree|settled|differ, per role: agree|settles|differs|unlinked|unstated }   [the role-def, ...]
//   role-rec  REC·Figure  role:<sha16>#<s>  { act: "use", frame: "asker", roles } or { act: "ask", about }; applies false   [the role-eva, ...]
//
// THE RULES (stated so they can be falsified; no number, no model, no text read: only fields of the entries):
//   RF1 (DEF)  written for a sentence khora's roles entry holds, unless its root is unknown (`no_def:root_unknown`: there is no action to hold roles on). `intended` lists each participant role (a row with a kāraka)
//              khora did not contest; a contested role is `held` with its candidate ids. `observer` is the same under no standard, marked `independent: false`. `asker` is a live role-claim at roleclaim:<sha16>#<s>
//              with a named giver and well-formed roles ({ role, id } a token of the sentence, or { role, ref } something outside the text such as a selection), else null with the typed reason.
//   RF2 (EVA)  only when an asker frame exists (one frame, or two that are not independent, are never called agreement: `eva_abstains:no_asker`). Per role the asker states: `agree` (the same token),
//              `settles` (the observer HELD that role and the asker's token is one of the candidates: the asker's frame collapses what the reading could not, and the held set is kept), `differs` (another token,
//              or a token outside the held set), `unlinked` (the asker points outside the text: a selection is not a token, and nothing here says they are the same thing). Roles the observer has and the asker
//              did not state are `unstated`. standing: `differ` if any differs or is unlinked, else `settled` if any settles, else `agree`.
//   RF3 (REC)  the order for whoever acts FOR THE ASKER: `use` the asker's frame when the standing is agree or settled; `ask` the asker, naming each role where the frames part and both readings, when it is differ.
//              She never orders the observer's reading over the asker's. applies stays false.
// NOT MEASURED: whether any real asker exists (none does); whether khora's nominations are right (khora eval/falsify-shape: they often are not); a role standard for the observer (none is declared, so observer
// and intended coincide and say so). PURE: no imports, no clock, no log access.

export const ROLE_SCHEMA = "RoleDecision@1";
export const DEF_KIND = "role-def", EVA_KIND = "role-eva", REC_KIND = "role-rec";
export const KINDS = Object.freeze({
  [DEF_KIND]: { cell: "DEF·Figure", why: "the roles of one sentence as three frames with their holders: hers as observer, her theory of what the speaker intended, and the asker's as observed; a contested role is held, not picked; under rule RF1" },
  [EVA_KIND]: { cell: "EVA·Figure", why: "whether the asker's frame and hers agree, role by role (agree, settles, differs, unlinked, unstated); abstains with no asker frame; under rule RF2" },
  [REC_KIND]: { cell: "REC·Figure", why: "the order for whoever acts for the asker: use the asker's roles, or ask the asker where the frames part; never the observer's reading over the asker's; applies false; under rule RF3" },
});
export const READS = Object.freeze({ roles: "text-roles", claim: "role-claim" });
export const RULES = Object.freeze({ [DEF_KIND]: "RF1", [EVA_KIND]: "RF2", [REC_KIND]: "RF3" });

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const canon = (v) => JSON.stringify(v, (_, x) => (isObj(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
export const sameBody = (a, b) => canon(a) === canon(b);
export const sameSet = (a, b) => { const x = [...new Set(a ?? [])].sort(), y = [...new Set(b ?? [])].sort(); return x.length === y.length && x.every((v, i) => v === y[i]); };
const isIdx = (s) => typeof s === "string" && s !== "" && String(Number(s)) === s && Number(s) >= 0;
/** parseAddr("roles:<sha16>", "roles") -> { sha } ; parseAddr("roleclaim:<sha16>#<s>", "roleclaim") or ("role:...", "role") -> { sha, s }. Null for any other shape (an address is an id, never text). */
export function parseAddr(addr, prefix) {
  if (typeof addr !== "string" || !addr.startsWith(`${prefix}:`)) return null; const rest = addr.slice(prefix.length + 1), h = rest.indexOf("#");
  if (prefix === "roles") return h < 0 && rest ? { sha: rest } : null; if (h < 1) return null; const s = rest.slice(h + 1); return isIdx(s) ? { sha: rest.slice(0, h), s: Number(s) } : null;
}
export const roleAddr = (sha, s) => `role:${sha}#${s}`, claimAddr = (sha, s) => `roleclaim:${sha}#${s}`;
const none = (gap, why, extra = {}) => ({ body: null, gap, why, ...extra });

/** framesOfNomination(rolesBody, s) -> { roles: [{ role, id }], held: [{ role, ids }], action: id|null } | null : the participants khora nominated in sentence s; a role its own check contested is held with its candidates */
export function framesOfNomination(rolesBody, s) {
  const sent = (rolesBody?.sentences ?? []).find((x) => x?.s === s); if (!sent) return null;
  const rows = (rolesBody.rows ?? []).filter((r) => r?.s === s), contested = new Map();
  for (const g of sent.gaps ?? []) if (g?.scope === "roles" && Array.isArray(g.ids) && g.ids.length > 1) { const role = rows.find((r) => r.id === g.ids[0])?.karaka ?? null; if (role) contested.set(role, [...new Set([...(contested.get(role) ?? []), ...g.ids])].sort((a, b) => a - b)); }
  const roles = rows.filter((r) => typeof r.karaka === "string" && r.karaka && !contested.has(r.karaka)).map((r) => ({ role: r.karaka, id: r.id }));
  return { roles, held: [...contested].map(([role, ids]) => ({ role, ids })), action: rows.find((r) => r.panini === "kriyā")?.id ?? null, rootUnknown: sent.unknown?.root === true, tokens: rows.map((r) => r.id) };
}
function askerOf(claim, sha, s, tokens) {
  if (!isObj(claim) || !isObj(claim.body)) return { frame: null, reason: "not_observed" };
  const a = parseAddr(claim.addr, "roleclaim"); if (!a || a.sha !== sha || a.s !== s) return { frame: null, reason: "claim_address_mismatch" };
  const giver = claim.body.giver; if (typeof giver !== "string" || !giver.trim()) return { frame: null, reason: "claim_no_giver" };
  const rs = claim.body.roles; if (!Array.isArray(rs) || !rs.length) return { frame: null, reason: "claim_no_roles" };
  const out = []; for (const r of rs) { if (!isObj(r) || typeof r.role !== "string" || !r.role) return { frame: null, reason: "claim_roles_malformed" };
    if (Number.isInteger(r.id)) { if (!tokens.includes(r.id)) return { frame: null, reason: "claim_token_not_in_sentence" }; out.push({ role: r.role, id: r.id }); }
    else if (typeof r.ref === "string" && r.ref) out.push({ role: r.role, ref: r.ref }); else return { frame: null, reason: "claim_roles_malformed" }; }
  return { frame: { holder: giver.trim(), roles: out, basis: "an observation of the asker (role-claim), written by a person's tool: what the asker has in mind, as they declared it" }, reason: null };
}
/** defOf({ roles, claim, s }) -> { body, gap, why }. roles: the text-roles ENTRY; claim: the role-claim ENTRY at roleclaim:<sha16>#<s> or null; s: the sentence index. */
export function defOf({ roles, claim = null, s } = {}) {
  const no = (reason, why) => none(`no_def:${reason}`, why);
  if (!isObj(roles) || !isObj(roles.body)) return no("no_roles", "no live text-roles entry: with nothing nominated there is nothing to hold in frames");
  const a = parseAddr(roles.addr, "roles"); if (!a) return no("bad_address", `text-roles address ${String(roles.addr)} is not roles:<sha16>`);
  const n = framesOfNomination(roles.body, s); if (!n) return no("no_sentence", `the roles entry holds no sentence ${String(s)}`);
  if (n.rootUnknown || n.action === null) return no("root_unknown", "the reading found no action in this sentence: there is nothing for a role to be a role of");
  const ask = askerOf(claim, a.sha, s, n.tokens);
  const intended = { holder: "speaker", by: "penelope", roles: n.roles, held: n.held, basis: "her theory of the speaker's mind: the grammar's marking read as what the speaker wished to express; a model she holds, not an observation of the speaker" };
  const observer = { holder: "penelope", roles: n.roles, held: n.held, independent: false, basis: "adopted from the grammar's marking: no role standard is declared, so this frame is not independent of `intended`" };
  return { body: { schema: ROLE_SCHEMA, rule: RULES[DEF_KIND], sentence: s, action: n.action, frames: { observer, intended, asker: ask.frame }, asker_absent: ask.frame ? null : ask.reason }, gap: null, why: null };
}
/** evaOf({ def }) -> { body, gap, why }. def: the role-def BODY. Abstains (no entry) with no asker frame. */
export function evaOf({ def } = {}) {
  if (!isObj(def) || def.schema !== ROLE_SCHEMA || def.rule !== RULES[DEF_KIND] || !isObj(def.frames)) return none("no_eva:no_def", "an EVA compares frames a DEF holds: there is none");
  const ask = def.frames.asker, obs = def.frames.observer; if (!isObj(ask)) return none("eva_abstains:no_asker", `no asker frame (${String(def.asker_absent)}): her own frames are not independent of each other, and one frame is never called agreement`);
  const per = [];
  for (const r of ask.roles) { const mine = obs.roles.find((x) => x.role === r.role) ?? null, held = obs.held.find((x) => x.role === r.role) ?? null;
    if (r.ref !== undefined) per.push({ role: r.role, verdict: "unlinked", asker: { ref: r.ref }, observer: mine ? { id: mine.id } : held ? { held: held.ids } : null });
    else if (held) per.push({ role: r.role, verdict: held.ids.includes(r.id) ? "settles" : "differs", asker: { id: r.id }, observer: { held: held.ids } });
    else if (mine) per.push({ role: r.role, verdict: mine.id === r.id ? "agree" : "differs", asker: { id: r.id }, observer: { id: mine.id } });
    else per.push({ role: r.role, verdict: "differs", asker: { id: r.id }, observer: null }); }
  for (const x of [...obs.roles.map((r) => r.role), ...obs.held.map((r) => r.role)]) if (!ask.roles.some((r) => r.role === x)) per.push({ role: x, verdict: "unstated" });
  const v = per.map((p) => p.verdict), standing = v.includes("differs") || v.includes("unlinked") ? "differ" : v.includes("settles") ? "settled" : "agree";
  return { body: { schema: ROLE_SCHEMA, rule: RULES[EVA_KIND], standing, asker: ask.holder, roles: per, frames_compared: ["asker", "observer"], note: "the observer frame is not independent of the intended frame; this compares the asker with her" }, gap: null, why: null };
}
/** recOf({ def, eva, defId, evaId }) -> { body, gap, why }: use the asker's frame, or ask the asker where the frames part. */
export function recOf({ def, eva, defId, evaId } = {}) {
  if (!isObj(def) || def.rule !== RULES[DEF_KIND]) return none("no_rec:no_def", "an order rests on a DEF"); if (!isObj(eva) || eva.rule !== RULES[EVA_KIND]) return none("no_rec:no_eva", "an order rests on an EVA");
  if (typeof defId !== "string" || typeof evaId !== "string") return none("no_rec:no_ids", "the order names the entries it rests on");
  const base = { schema: ROLE_SCHEMA, rule: RULES[REC_KIND], for_whom: eva.asker, sentence: def.sentence, def: defId, eva: evaId, applies: false };
  if (eva.standing === "differ") return { body: { ...base, act: "ask", about: eva.roles.filter((p) => p.verdict === "differs" || p.verdict === "unlinked").map((p) => ({ role: p.role, asker: p.asker, observer: p.observer, why: p.verdict })) }, gap: null, why: null };
  return { body: { ...base, act: "use", frame: "asker", roles: def.frames.asker.roles, settled: eva.roles.filter((p) => p.verdict === "settles").map((p) => p.role) }, gap: null, why: null };
}
/** marksFor({ kind, sha, s, body, prev, of, log, by, revises }) -> [WeaveMark@1] for organs/weave-mark.mjs, or [] when the body is missing or the chain is not whole (prev must be in `of`). */
export function marksFor({ kind, sha, s, body, prev, of, log, by = "penelope.roles", revises = null } = {}) {
  const spec = KINDS[kind]; if (!spec || !sha || !Number.isInteger(s) || !isObj(body) || body.rule !== RULES[kind] || typeof prev !== "string" || !Array.isArray(of) || !of.includes(prev) || !log) return [];
  if (kind === REC_KIND && !(body.applies === false && body.eva === prev && of.includes(body.def))) return [];
  const how = "computed from the fields of the entries named in `of` (text-roles and role-claim read from the log by kind); no text read, no model called";
  return [{ by, log, kind, cell: spec.cell, addr: roleAddr(sha, s), body, of, basis: { schema: ROLE_SCHEMA, rule: RULES[kind], ...(revises ? { revises } : {}) }, witness: { how }, declare: { why: spec.why } }];
}

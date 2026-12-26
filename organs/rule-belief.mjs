#!/usr/bin/env node
// penelope/organs/rule-belief.mjs — WHICH RULES SHE HOLDS FOR A THING NOBODY EXPLAINED, WHAT SHE TRIES NEXT, AND WHEN SHE SAYS SHE CANNOT TELL. One process, given the log's folder; it loads no other part.
// Janus says what fits, what it is worth against luck, and what each try would tell. She decides:
//   penelope.asks        EVA·Ground   wants "outcome": do this and tell me what comes of it. The try that tells most
//   penelope.tries_done  EVA·Ground   why she stopped: nothing left would tell her anything, no tries left, or nobody to try it with
//   penelope.rule_belief DEF·Pattern  for each thing at issue: held (paid for against luck, and nothing worth naming still disagrees), open (rules fit; more than one is left, or
//                                     not yet paid for), not found yet (nothing fits better than luck so far). With its nearest rivals and a case on which they part
//   penelope.answers     DEF·Figure   what she says to what was asked, or that she cannot tell and why
//   node organs/rule-belief.mjs <logdir>     env: PHAROS_LIB. Run again it adds nothing.
import path from "node:path"; import { existsSync, realpathSync } from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url";
export const KINDS = Object.freeze({ "penelope.asks": "EVA·Ground", "penelope.tries_done": "EVA·Ground", "penelope.rule_belief": "DEF·Pattern", "penelope.answers": "DEF·Figure" });
/** held at 5.6 bits over luck; a thing said only when the rules that fit give it at least `sure`; a rule held only when the rules left disagree about at most `slack` of cases */
export const LINES = Object.freeze({ held: 5.6, none: 0, sure: 0.95, slack: 0.004, tells: 0.02 });
// Where nothing was ever refused she may use what she worked out, and says it is supposed: it may be only a habit of whoever laid the cases out.
export function standingOf(chk, split, L = LINES) {
  const at = chk.at_issue.filter((t) => t.varies || t.strict || (t.about === "answer" && chk.at_issue.every((x) => !x.varies))), each = at.map((t) => { const doubt = !split ? 1 : t.about === "answer" ? split.mean.answer : t.about === "after" ? split.mean.after : split.mean.outcomes; return { about: t.about, ...(t.mark ? { mark: t.mark, value: t.value } : {}), standing: t.worth >= L.held && t.fits ? (doubt <= L.slack && t.varies ? "held" : "open") : t.fits && t.worth >= L.none ? "open" : "not found yet", worth: t.worth, luck: t.luck, doubt, best: t.best }; });
  const s = each.map((e) => e.standing); return { each, standing: s.every((x) => x === "not found yet") ? "not found yet" : s.every((x) => x === "held") ? "held" : "open" };
}
const paidOf = (chk, L) => ({ of: (about, o) => { const t = chk.at_issue.find((x) => x.about === about && (!o || (x.mark === o.mark && x.value === o.value))); return !t || (!t.varies && !t.strict) || (t.worth >= L.held && t.fits > 0); } });
/** what would come of a case, said only as far as she can: null where she cannot tell */
export function resultOf(says, chk, yesWord, L = LINES, sureOf = L.sure) {
  const paid = paidOf(chk, L), p = says.answer; if (p == null || !paid.of("answer")) return null; if (1 - p >= sureOf) return { answer: "not allowed" }; if (p < sureOf) return null; let sure = p; const r = { answer: yesWord };
  if (says.after !== undefined) { if (!says.after || !paid.of("after")) return null; sure *= says.after.share; r.after = { things: says.after.things }; }
  if (says.outcomes.length || chk.outcomes_told) { r.outcomes = []; for (const o of says.outcomes) { if (o.share == null || !paid.of("outcome", o)) return null; sure *= Math.max(o.share, 1 - o.share); if (o.share >= 0.5) r.outcomes.push({ mark: o.mark, value: o.value }); } }
  return sure >= sureOf ? r : null;
}
export function answerTo(f, chk, yesWord, L = LINES) {
  const paid = paidOf(chk, L), need = ["answer", ...(f.wants?.after ? ["after"] : [])]; if (!need.every((k) => paid.of(k)) || !(f.wants?.outcomes ?? []).every((o) => paid.of("outcome", o))) return { value: null, because: "no rule for it is paid for" };
  if (f.ask === "outcome") { const v = f.cases.map((c) => (c.sure >= L.sure ? resultOf(c.says, chk, yesWord, L) : null)); return v.every(Boolean) ? { value: v } : { value: null, because: "rules that fit say different things of it" }; }
  const [a, b] = f.ways ?? []; if (!a || a.share < L.sure) return { value: null, because: a && a.share > 0.05 ? "rules that fit say different things of it" : "nothing she can find brings it about" }; if (f.ask === "fill" && b && b.share >= 0.5) return { value: null, because: "several would do", several: f.ways.filter((x) => x.share >= 0.5).length }; return { value: a.value };
}
export function step({ P, h, L = LINES, choose = null }) {
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const all = P.entries(h), had = new Map(all.map((e) => [e.addr, e])); let added = 0; const put = (kind, addr, body, of) => { if (had.has(addr)) return had.get(addr); added++; const e = P.weave(h, { cell: KINDS[kind], kind, addr, body, of }); had.set(addr, e); return e; };
  for (const f of all.filter((e) => e.kind === "khora.frame" && e.body.marks)) { const doc = f.body.doc, n = all.filter((e) => e.kind === "khora.shown" && e.body.doc === doc).length, c = had.get(`rule_checked:${doc}:${n}`), s = had.get(`rule_split:${doc}:${n}`), tries = all.filter((e) => e.kind === "khora.shown" && e.body.doc === doc && e.body.by_trying).length, door = f.body.door, asks = all.filter((e) => e.kind === "penelope.asks" && e.body.doc === doc).length; let done = had.get(`tries_done:${doc}`);
    if (!done && c && s && !had.has(`asks:${doc}:${n}:${asks}`)) { const open = door?.open && tries < door.tries && asks < door.tries * 3, untaken = s.body.tries.filter((t) => !all.some((e) => e.kind === "penelope.asks" && P.canonical(e.body.try) === P.canonical(t.try))), t = choose ? choose(untaken, n) : untaken[0], at = c.body.at_issue.filter((x) => x.varies || x.strict), paid = at.length > 0 && at.every((x) => x.worth >= L.held);
      if (open && t && (t.tells >= L.tells || !paid)) put("penelope.asks", `asks:${doc}:${n}:${asks}`, { doc, wants: "outcome", try: t.try, tells: t.tells, because: "the rules that fit part here" }, [s.id]);
      else { done = put("penelope.tries_done", `tries_done:${doc}`, { doc, tries, why: !door?.open ? "nobody to try it with" : tries >= door.tries ? "no tries left" : asks >= door.tries * 3 ? "asked as often as she may" : t ? "no try she made would tell her much" : "she has asked every try she kept", unread: all.filter((e) => e.kind === "khora.unread" && e.body.doc === doc).length }, [s.id]); const st = standingOf(c.body, s.body, L), top = s.body.tries.slice().sort((a, b) => b.tells - a.tells)[0]; put("penelope.rule_belief", `rule_belief:${doc}`, { doc, standing: st.standing, each: st.each, told: [], over: n, tries, by: "price against luck", parts_on: st.standing === "open" ? top?.try ?? null : null }, [c.id, s.id]); } }
    if (done) for (const q of all.filter((e) => e.kind === "janus.foretold" && e.body.doc === doc)) { const yes = all.find((e) => e.kind === "khora.outcome" && e.body.doc === doc && e.body.answer !== "not allowed")?.body.answer ?? "allowed", chk = { ...c.body, outcomes_told: all.some((e) => e.kind === "khora.outcome" && e.body.doc === doc && !e.body.case.startsWith("try") && e.body.answer === "happened" && e.body.outcomes.length) }; const a = had.get(`rule_belief:${doc}`).body.standing === "not found yet" ? { value: null, because: "no rule found yet" } : answerTo(q.body, chk, yes, L); put("penelope.answers", `answers:${doc}:${q.body.id}`, { doc, id: q.body.id, ...a }, [q.id, had.get(`rule_belief:${doc}`).id]); } }
  return { added };
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { const dir = process.argv[2], lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: usage: PHAROS_LIB=<log library> node organs/rule-belief.mjs <logdir>"); process.exit(2); } const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), h = P.open("reading", { dir: path.resolve(dir), writer: "penelope" }); console.log(JSON.stringify({ penelope: "decided", ...step({ P, h }) })); }

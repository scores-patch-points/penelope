// penelope/organs/rivals-called.mjs — SHE CALLS AMONG THE READINGS JANUS REASONED OVER (owner, 2026-12-27; "Janus firm, Penelope beyond reason"). Janus wrote what follows
// under each reading of a startling passage (`janus.rivals`). Where the readings that lead anywhere answer alike, there is nothing to call. Where they differ, each answer
// carries the weight of the readings that give it — the weight she holds for that language where she has weighed the passage (`penelope.language_held`), else the reader's —
// and she takes an answer only when it has at least SETTLED of it. Otherwise it stays open, and what is said is that it depends on how the passage is read.
// What came of each reading weighs with it (CAME, below).
//   penelope.rivals_called (EVA·Figure) { saying, rivals, asked, call: language | null, weights: [{ languages, weight }] }
import { SETTLED } from "./language-held.mjs";
const KIND = "penelope.rivals_called", CELL = "EVA·Figure";
/** WHAT CAME OF A READING IS EVIDENCE FOR IT (2026-12-29). Read in its own language a question makes sense, whether or not its answer was ever told; read in another it hardly ever does. So each reading's weight is
 *  taken as many times over as its outcome is commoner under the right language than under a wrong one: `finds` an answer; `open`, understood and nothing found; `unread`, no sense made of it. "Found nothing" is then no
 *  contrary answer that can silence one, and a reading that made nothing of the question is not left out of the weighing: that is what tells most against it.
 *  Counted, not chosen (one added to each): questions put in one of four languages after a talk in another (German, English, Spanish, French), 36 talks made by seed, each reading of the question janus tried */
export const CAME = { right: { finds: 17, open: 19, unread: 0 }, wrong: { finds: 0, open: 8, unread: 32 } };
const outcome = (b, a) => (a?.kind === "inference" ? "finds" : b.stops === "not_read" || a?.body?.verdict === "unread" ? "unread" : "open");
export function telling(o, came = CAME) { const p = (x) => (x[o] + 1) / (x.finds + x.open + x.unread + 3); return p(came.right) / p(came.wrong); }
const gist = (a) => JSON.stringify(!a ? null : a.kind === "inference" ? [a.body.polarity, a.body.value ?? null, (a.body.fillers ?? []).map((f) => f.words ?? f.who)] : [a.body.verdict]);

/** worth(branch, startle, pairs) → the share of its language's weight a theory has: taking other passages along is worth the least likely of them, this one being in that language
 *  (penelope.languages_together); leaving them is worth the rest */
export function worth(b, startle, pairs) {
  const ids = b.along ?? b.without; if (!ids?.length) return 1;
  const least = Math.min(...ids.map((id) => pairs.find((p) => p.startle === startle && p.other === id && p.language === b.language)?.weight ?? 0)); return b.along ? least : 1 - least;
}

/** left(branch, startle, pairs, ask) → what the passage that asks leaves of a theory. ask: { startle, language }, that passage and the language it is held to be in. Were it so, a passage that is then as good
 *  as surely in the same language cannot be in another: "Diego duerme." is no German once "¿Duerme Diego?" is Spanish, and a theory that has it so is worth what is left */
export function left(b, startle, pairs, ask) {
  if (!ask || ask.language === b.language || ask.startle === startle) return 1;
  return Math.min(...[startle, ...(b.along ?? [])].filter((id) => id !== ask.startle).map((id) => 1 - (pairs.find((p) => p.startle === ask.startle && p.other === id && p.language === ask.language)?.weight ?? 0)), 1);
}

/** call({ branches, read_as }, asked, held) → null when the readings answer alike, else { call, answer, weights } */
export function call({ branches, read_as, startle }, asked, held = null, pairs = [], ask = null) {
  const open = branches.filter((b) => !b.stops || b.stops === "not_read").map((b) => ({ stops: b.stops, language: b.language, weight: (held?.find((x) => x.language === b.language)?.weight ?? b.weight) * worth(b, startle, pairs) * left(b, startle, pairs, ask), answer: b.answers.find((a) => a.asked === asked) ?? null })).map((b) => ({ ...b, weight: b.weight * telling(outcome(b, b.answer)) }));
  const groups = new Map(); for (const b of open) { const k = gist(b.answer); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(b); }
  if (groups.size < 2) return null;
  const all = open.reduce((a, b) => a + b.weight, 0), ranked = [...groups.values()].map((g) => ({ g, weight: all ? g.reduce((a, b) => a + b.weight, 0) / all : 0 })).sort((a, b) => b.weight - a.weight), top = ranked[0];
  const yes = top.weight >= SETTLED && !!top.g[0].answer;
  return { call: yes ? (top.g.find((b) => b.language === read_as) ?? top.g[0]).language : null, answer: yes ? top.g[0].answer : null, weights: ranked.map((x) => ({ languages: [...new Set(x.g.map((b) => b.language))], weight: +x.weight.toFixed(4) })) };
}

/** underCall(P, h, saying) → the entries of the log as she answers from them: where she called another reading's answer, that one stands for the question; where the
 *  readings differ and she cannot call, the question stands unanswered for that reason. Nothing janus wrote is changed on the log; her call is written. */
export function underCall(P, h, saying) {
  let all = P.entries(h); const rivals = all.filter((e) => e.kind === "janus.rivals" && e.body.saying === saying && e.body.branches.some((b) => b.answers.length)); if (!rivals.length) return all;
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const pairs = all.findLast((e) => e.kind === "penelope.languages_together" && e.body.saying === saying)?.body.pairs ?? [];
  const stands = new Map(); // question -> the entry that answers it now
  // the passage that asks, and what it is: held for one language, or called
  const heldOf = (id) => all.findLast((e) => e.kind === "penelope.language_held" && e.body.startle === id)?.body ?? null, own = all.filter((e) => e.kind === "khora.startle" && e.body.saying === saying && !e.body.back), asks = own.length === 1 ? own[0] : null;
  const calledIn = asks && (heldOf(asks.id)?.chosen ?? rivals.filter((r) => r.body.startle === asks.id).flatMap((r) => r.body.branches.flatMap((b) => b.answers.map((a) => call(r.body, a.asked, heldOf(asks.id)?.weights ?? null, pairs)?.call))).find(Boolean)), ask = calledIn ? { startle: asks.id, language: calledIn } : null;
  for (const r of rivals) {
    const held = all.findLast((e) => e.kind === "penelope.language_held" && e.body.startle === r.body.startle)?.body.weights ?? null;
    for (const asked of new Set(r.body.branches.flatMap((b) => b.answers.map((a) => a.asked)))) {
      const c = call(r.body, asked, held, pairs, ask); if (!c) continue;
      const { answer, ...said } = c, e = all.find((x) => x.kind === KIND && x.body.rivals === r.id && x.body.asked === asked) ?? P.weave(h, { cell: CELL, kind: KIND, addr: `rivals_called:${r.id}:${asked}`, of: [r.id], body: { saying, rivals: r.id, asked, ...said } });
      const was = all.findLast((x) => (x.kind === "inference" || x.kind === "unanswered") && x.body.asked === asked);
      if (c.call && gist(answer) === gist(was ?? null)) continue; // what is on the log already says it; the same language with another passage taken along may not
      // an open call is not overridden by a later passage's settled one
      if (stands.get(asked)?.open && c.call) continue;
      stands.set(asked, { open: !c.call, entry: c.call ? { ...was, id: e.id, of: [r.id], kind: answer.kind, body: answer.body }
        : { ...was, id: e.id, of: [r.id], kind: "unanswered", body: { asked, source: r.body.source, key: was?.body.key, verdict: "open", gaps: [{ gap: "readings_differ", word: c.weights.map((w) => w.languages.join("+")).join(" / ") }], heard: was?.body.heard ?? 0 } } });
    }
  }
  if (!stands.size) return all;
  all = P.entries(h);
  return [...all.filter((e) => !((e.kind === "inference" || e.kind === "unanswered") && stands.has(e.body.asked))), ...[...stands.values()].map((x) => x.entry)];
}

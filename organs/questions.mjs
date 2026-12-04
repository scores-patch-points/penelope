// penelope/organs/questions.mjs — ASK ONLY WHAT WOULD CHANGE THE ANSWER. A "same (if ...)" is already a question. For each tie offered that the asker has
// neither accepted nor refused, Penelope asks herself what the verdict would be after a yes and after a no (nothing is written for that); only a tie where
// the two differ is put to them. The question and the reply are entries in the log; a yes or no becomes the asker's own saying, resting on the question.
// DECLARED, typed in: the replies are the three words yes, no, skip (a protocol, not read as language); ties are asked in the order the judge met them;
// "skip" leaves the tie unsaid and it is not asked of that person again.
import { personOf, say } from "./asker.mjs";

export const QUESTION_KINDS = Object.freeze({ sameness_question: "DEF·Figure", sameness_reply: "REC·Figure" });
export const REPLIES = Object.freeze(["yes", "no", "skip"]);

const shown = (v) => JSON.stringify([v.v, v.conditions ?? []]);
const asked = (entries, who) => entries.filter((e) => e.kind === "sameness_question" && e.body.for === who);
/** pending(entries, who): the newest question to them that has no reply, or null */
export function pending(entries, who) {
  const done = new Set(entries.filter((e) => e.kind === "sameness_reply").map((e) => e.body.question));
  return asked(entries, who).filter((e) => !done.has(e.id)).at(-1) ?? null;
}

/** nextQuestion(sameness, A, B, entries, who) -> { verdict, question: { id, slot, text, ifYes, ifNo } | null }. Writes nothing. */
export function nextQuestion(S, A, B, entries, who) {
  const judged = (e) => S.judge(A, B, personOf(e, who)), verdict = judged(entries);
  if (!verdict.conditions?.length) return { verdict, question: null };
  const already = new Set(asked(entries, who).map((e) => e.body.tie)), asker = personOf(entries, who);
  for (const id of verdict.offered) {
    if (already.has(id) || asker.accepts(id).v !== "unsaid") continue;
    const after = (polarity) => judged([...entries, { id: `supposed:${polarity}`, kind: "meaning_choice", addr: `supposed:${id}`, body: { source: who, key: id, polarity } }]);
    const y = after("affirm"), n = after("deny");
    if (shown(y) === shown(n)) continue;
    const said = (v) => v.v + (v.conditions?.length ? " (if)" : "");
    return { verdict, question: { id, ...verdict.ties[id], ifYes: said(y), ifNo: said(n) } };
  }
  return { verdict, question: null };
}

const kinds = (P, h) => { for (const [kind, cell] of Object.entries(QUESTION_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } }); };

/** ask(P, h, S, A, B, who) -> { verdict, question: entry | null }. A question still waiting is returned again, never written twice. */
export function ask(P, h, S, A, B, who) {
  const entries = P.entries(h), waiting = pending(entries, who), next = nextQuestion(S, A, B, entries, who);
  if (waiting) return { verdict: next.verdict, question: waiting };
  if (!next.question) return { verdict: next.verdict, question: null };
  kinds(P, h);
  const q = next.question;
  P.weave(h, { cell: QUESTION_KINDS.sameness_question, kind: "sameness_question", addr: `ask:${who}:${q.id}`, body: { for: who, tie: q.id, slot: q.slot, text: q.text, ask: q.ask, ifYes: q.ifYes, ifNo: q.ifNo, stood: next.verdict.v } });
  return { verdict: next.verdict, question: pending(P.entries(h), who) };
}

/** reply(P, h, who, word) -> the question answered. Refused when nothing is waiting. */
export function reply(P, h, who, word) {
  if (!REPLIES.includes(word)) throw new TypeError(`reply: say one of ${REPLIES.join(", ")}`);
  const q = pending(P.entries(h), who);
  if (!q) throw new Error(`reply: nothing is waiting for ${who}`);
  kinds(P, h);
  P.weave(h, { cell: QUESTION_KINDS.sameness_reply, kind: "sameness_reply", addr: q.addr, of: [q.id], body: { for: who, question: q.id, tie: q.body.tie, reply: word } });
  if (word !== "skip") say(P, h, who, q.body.tie, word === "yes" ? "affirm" : "deny", [q.id]);
  return q;
}

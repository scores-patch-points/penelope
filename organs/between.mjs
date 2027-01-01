// penelope/organs/between.mjs — A TALK BETWEEN OTHERS, THAT SHE ONLY HEARS (owner, 2026-12-31). Until now every saying was taken as said to her: "you" was always her (mind-in-talk.mjs), and each speaker's sayings were a
// talk of their own, so two people speaking with each other never stood in one record. A saying may now carry, as whoever handed it over knows it and never as guessed from its words:
//   talk   which talk it belongs to: the sayings that name the same one are one talk, whoever spoke
//   to     [name]: who it was said to, named as they are named when they speak (`who`)
// A saying with no `talk` is said to the chatbot she is: the same view is had of that talk (mindsOf), and how she answers it is as it was.
// IN EVERY TALK, with her or between others: "I" is the one speaking and "you" the one spoken to, when that is one; what is told is something the one told the other, so the other has been told it and holds it from them.
// Between others, nothing is said to her, asked of her or answered by her.
// TYPED GAPS: with several spoken to, or none named, "you" is nobody in particular; that one has read what was sent is not known, only that it was sent; whether a later saying answers a question is not decided here, only that the
// one asked has spoken since; what somebody tells of a third one's belief stays that one's, and that the listener now knows of it is not written; someone who calls themselves by the name a story gives one of its people is taken for that one.
/** the parties of a talk whose names are not given */
export const SPEAKER = "·speaker", SELF = "·self";
export const between = (saying) => (saying?.body?.talk ?? null) !== null;
/** sayingsWith(entries, saying) → Set of the ids of the sayings that are one talk with it: those that name the same talk, or, where it names none, the same asker's that name none */
export function sayingsWith(entries, saying) {
  const talk = saying.body.talk ?? null;
  return new Set(entries.filter((e) => e.kind === "instance.saying" && (e.body.talk ?? null) === talk && (talk !== null || e.body.source === saying.body.source)).map((e) => e.id));
}
/** observationsWith(entries, saying) → khôra's observations of its talk, in order. Of a talk between others, those resting (held text, the reader's read of a sentence) on a saying that names it; of the asker's own, every one from
 *  them as ever, but for what they said between others */
export function observationsWith(entries, saying) {
  const talk = saying.body.talk ?? null, said = new Map(entries.filter((e) => e.kind === "instance.saying" && between(e)).map((e) => [e.id, e.body.talk])), held = new Map();
  const read = new Map(entries.filter((e) => e.kind === "panini.sentence_read" && said.has(e.body.saying)).map((e) => [e.id, said.get(e.body.saying)])); for (const e of entries) if (e.kind === "held_text") for (const id of e.of ?? []) if (read.has(id)) held.set(e.id, read.get(id));
  return entries.filter((e) => e.kind === "observation" && (talk === null ? e.body.source === saying.body.source && !held.has(e.body.held) : held.get(e.body.held) === talk));
}
/** partiesOf(saying, own) → { me, you, to }: who "I" and "you" are in it, as beings of her record, by their own names. Said to the chatbot, "you" is the chatbot (`own`: the instance's record, which names it) and no special self */
export function partiesOf(saying, own = null) {
  const name = (x) => String(x).toLowerCase(), to = between(saying) ? (saying.body.to ?? []).map(name) : [name(own?.name ?? SELF)];
  return { me: saying.body.who == null ? SPEAKER : name(saying.body.who), you: to.length === 1 ? to[0] : null, to };
}
/** withTold(events, parties) → the events as they stand, and after each place they give, what the telling of it leaves between the two parties: the one speaking is said to hold it, and the one spoken to has it from them.
 *  A story told in a talk keeps its own beings and what each of them saw; that it was told is another fact, about the two who talk, and is marked `party` */
export const withTold = (events, { me, to }) => events.flatMap((e) => (e.kind === "at" || e.kind === "move" ? [e, ...[[], to.filter((x) => x !== me)].filter((x, i) => i === 0 || x.length).map((x) => ({ n: e.n, kind: "claim", party: true, by: me, to: x, thing: e.thing ?? e.being, place: e.place }))] : [e]));

// EVERY TALK HAS PARTIES, AND SHE IS NO EXCEPTION (owner, 2026-12-31: "it shouldn't really be about 'her' when the convo is with her, it's with a chat bot that a human is talking to who believe she has access to the
// information that she has access to"). In a talk with her the other party is a chatbot, named and described by the instance's own record (`instance.record`: its name, what it can do), and modelled like anybody.
// WHAT ONE TAKES THE OTHER TO HAVE is what decides what need not be said and what may be asked. It is read from three things, each with what it rests on, and never from what the other really has:
//   told    the one told them so          heard   they said it themselves, to the one          asked   the one asked them it: nobody asks where they think there is no answer to be had
// and, of a chatbot, `offered`: what its own record says it can do. That the human has read that, or believes it, is a guess until they ask for it: it is marked so.
const CHATBOT = "chatbot";
/** mindsOf(entries, which, at) → Map(name → { kind, said, told, asked, takes }) as of the first `at` sayings (all, if not given). which: the name of a talk between others, or { source } for one asker's talk with the chatbot.
 *  Projected from the log; nothing is stored.
 *   kind   "chatbot" for the instance itself, else null: that the others are people is not read
 *   said   [{ text, act, saying }]          what they said, and as what it is taken (`penelope.before`)
 *   told   [{ by, text, observation }]      what others told them: each rests on the observation it was heard in
 *   asked  [{ of: [name], text, since }]    what they asked, and whom; `since`: those asked who have spoken after it
 *   takes  Map(other → [{ by: "told" | "heard" | "asked" | "offered", text, sure }])   what they take the other to have, or to be able to find; sure: false where it is only offered
 *  TYPED GAP: of the chatbot's replies only her own words on this log (`penelope.said`, own) are seen here; what a page showed besides is the page's to hand over. */
export function mindsOf(entries, which, at = Infinity) {
  const hers = typeof which === "object", S = entries.filter((e) => e.kind === "instance.saying" && (hers ? e.body.source === which.source && !between(e) : e.body.talk === which)).slice(0, at), ids = new Set(S.map((s) => s.id)), minds = new Map();
  const own = hers ? entries.findLast((e) => e.kind === "instance.record")?.body ?? {} : null, bot = hers ? own.name ?? CHATBOT : null;
  const of = (n) => minds.get(n) ?? minds.set(n, { kind: n === bot ? CHATBOT : null, said: [], told: [], asked: [], takes: new Map() }).get(n);
  const take = (one, other, x) => { const m = of(one).takes; (m.get(other) ?? m.set(other, []).get(other)).push({ sure: true, ...x }); };
  const acts = Map.groupBy(entries.filter((e) => e.kind === "penelope.before" && ids.has(e.body.saying)), (e) => e.body.saying), knows = new Map(entries.filter((e) => e.kind === "penelope.knows" && ids.has(e.body.saying)).map((e) => [e.body.saying, e.body.told]));
  const replies = new Map(hers ? entries.filter((e) => e.kind === "penelope.said" && ids.has(e.body.saying)).map((e) => [e.body.saying, e.body.said.map((x) => x.own?.text).filter(Boolean)]) : []);
  const tell = (who, to, text, observation) => { for (const x of to) { of(x).told.push({ by: who, text, observation }); take(who, x, { by: "told", text }); take(x, who, { by: "heard", text }); } };
  for (const [i, s] of S.entries()) {
    const who = s.body.who, to = hers ? [bot] : (s.body.to ?? []).filter((x) => x !== who), later = new Set(S.slice(i + 1).map((x) => x.body.who)), mine = (acts.get(s.id) ?? []).toSorted((a, b) => a.body.n - b.body.n), back = replies.get(s.id) ?? []; of(who); for (const x of to) of(x);
    for (const b of mine) {
      of(who).said.push({ text: b.body.text, act: b.body.act, saying: s.id });
      if (b.body.act === "statement") tell(who, to, b.body.text, knows.get(s.id)?.[b.body.n]?.observation ?? null);
      else { of(who).asked.push({ of: to, text: b.body.text, since: to.filter((x) => later.has(x) || (x === bot && back.length)) }); for (const x of to) take(who, x, { by: "asked", text: b.body.text }); }
    }
    for (const text of back) { of(bot).said.push({ text, act: null, saying: s.id }); tell(bot, [who], text, null); }
  }
  if (hers && own.can) for (const [n] of [...minds].filter(([n]) => n !== bot)) for (const text of String(own.can).split("\n").filter(Boolean)) take(n, bot, { by: "offered", text: text.startsWith("- ") ? text.slice(2) : text, sure: false });
  return minds;
}

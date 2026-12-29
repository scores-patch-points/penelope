// penelope/organs/intent.mjs — WHAT A SAYING IS FOR IS A BELIEF OF HERS, NOT A RULE AT THE DOOR (the owner, 2026-12-24: "it's a Penelope belief about intent", and it
// "needs to function omnilingually"). Whether someone asks, tells or requests is never read off one mark: people ask with "Why", with "Huh?", with "Really tho".
//
// SIGNS. Each is read from the meaning record the one reader made (features and structure in EOT, and the closing character of the written saying); none is a word of any
// language, so the same signs serve every language that is read. A sign speaks for one intent, or only says what the saying is about:
//   closing_mark         the saying ends with a mark that closes a question in some script          -> asks
//   asking_feature       a word in it carries the reader's PronType=Int or PartType=Int             -> asks
//   asking_order         the finite word of its main clause stands before the subject, and the reader's count says that order asks more often than not in this language
//                        (record.asking { order, asks, of }, from trees; a language it was not counted in has none, and one that tells by that order never gives this sign) -> asks
//   commanding_mood      its predicate carries Mood=Imp                                             -> requests
//   bare_sum             it holds a number (or a sign with a figure in it, "12+5") and nothing finite -> requests
//   closing_stop         the saying ends with a mark that closes a statement                        -> tells
//   declarative_predicate a finite indicative predicate with a subject, and nothing in the saying asks or commands -> tells
//   bare_name            a name said with no finite predicate (a fragment), and nothing in the saying asks or commands -> tells
//   nothing_of_its_own   it has no predicate with anything said of it, and follows another's saying -> about that saying (speaks for no intent)
// THE BELIEF. Over {asks, tells, requests}, one pseudo-count each (DECLARED, typed in, as beliefs.mjs declares its own), one count for each sign. Its STATE is decided by the
// test her other beliefs pass (beliefs.mjs): the verdict must SURVIVE REMOVING ANY ONE SIGN.
//   held       one intent leads and still leads with any one sign removed
//   waiting    one intent leads, on a single sign: she acts on it and says it rests on one sign
//   contested  signs for two intents, none leading
//   unread     no sign speaks for any intent: she does not know what the saying is for, and says so
// Asking and requesting are alike in this: she is wanted to give something back. Where the two tie and telling trails ("12 + 5 = ?"), the belief is that she is asked, not a contest.
// It is REVISABLE: what the other does next (answers, or goes on) is evidence too. NOT DONE: that later evidence (it needs turns of talk on the log); a sign's weight is one
// count, not measured, so an asking order closed by a full stop is CONTESTED, and is still taken in as told; a question written as a statement with nothing on it ("Really tho") stays unread until that later evidence exists.
export const INTENTS = Object.freeze(["asks", "tells", "requests"]);
export const INTENT_KINDS = Object.freeze({ intent_test: "EVA·Figure", intent: "REC·Figure" });
const ASK_MARKS = new Set(["?", "？", "؟", "՞", "⸮"]), STOP_MARKS = new Set([".", "。", "।", "۔", "።", "։", "෴"]); // closing characters across scripts: characters, not words of a language
const feat = (x, name) => x?.feats?.find((f) => f.name === name)?.value ?? null;

/** signsOf(record, { follows }) -> [{ sign, for | about }]. `follows`: the id of the other party's saying this one comes after, if any. */
export function signsOf(record, { follows = null } = {}) {
  const m = record?.meaning ?? { nodes: [], arcs: [], markers: [] }, all = [...m.nodes, ...(m.markers ?? [])], signs = [];
  const written = String(record?.surface?.text ?? "").trim(), last = [...written].at(-1) ?? null;
  const headKey = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && a.from != null && m.nodes.some((x) => x.key === a.from)))?.key ?? null, head = m.nodes.find((n) => n.key === headKey) ?? null;
  if (last && ASK_MARKS.has(last)) signs.push({ sign: "closing_mark", for: "asks" });
  if (all.some((x) => feat(x, "PronType") === "Int" || feat(x, "PartType") === "Int")) signs.push({ sign: "asking_feature", for: "asks" });
  const order = record?.asking; if (order && order.asks * 2 > order.of) signs.push({ sign: "asking_order", for: "asks" });
  if (head && feat(head, "Mood") === "Imp") signs.push({ sign: "commanding_mood", for: "requests" });
  if (all.some((x) => x.upos === "NUM" || (x.upos === "SYM" && /\p{Nd}/u.test(x.lemma ?? ""))) && !all.some((x) => feat(x, "VerbForm") === "Fin")) signs.push({ sign: "bare_sum", for: "requests" });
  if (last && STOP_MARKS.has(last)) signs.push({ sign: "closing_stop", for: "tells" });
  const hasSubject = (k) => m.arcs.some((a) => a.from === k && a.to != null && (a.karaka === "kartṛ" || String(a.rel ?? "").split(":")[0] === "nsubj"));
  const declares = all.some((n) => feat(n, "VerbForm") === "Fin" && feat(n, "Mood") === "Ind" && (hasSubject(n.key) || (n.attachedTo != null && hasSubject(n.attachedTo))));
  if (declares && !signs.some((s) => s.for === "asks" || s.for === "requests")) signs.push({ sign: "declarative_predicate", for: "tells" });
  const hasFinite = all.some((n) => feat(n, "VerbForm") === "Fin");
  if (!hasFinite && !signs.some((s) => s.for === "asks" || s.for === "requests") && m.nodes.some((n) => n.upos === "PROPN")) signs.push({ sign: "bare_name", for: "tells" });
  const saidOfSomething = m.arcs.some((a) => a.from === headKey && (a.karaka === "kartṛ" || String(a.rel ?? "").split(":")[0] === "nsubj"));
  if (follows != null && !saidOfSomething && !signs.some((s) => s.sign === "bare_sum" || s.sign === "commanding_mood")) signs.push({ sign: "nothing_of_its_own", about: follows });
  return signs;
}

/** believeIntent(signs) -> { intent, state, counts, signs, about }: the belief and whether it survives removing any one sign. */
export function believeIntent(signs) {
  const voting = signs.filter((s) => s.for), tally = (list) => { const c = Object.fromEntries(INTENTS.map((i) => [i, 1])); for (const s of list) c[s.for] += 1; return c; };
  const lead = (c) => { const top = Math.max(...Object.values(c)), who = INTENTS.filter((i) => c[i] === top); return who.length === 1 ? who[0] : who.includes("tells") ? null : "asks"; }, wanted = (i) => (i === "requests" ? "asks" : i);
  const counts = tally(voting), intent = lead(counts), about = signs.find((s) => s.about != null)?.about ?? null;
  let state;
  if (!voting.length) state = "unread";
  else if (!intent) state = "contested";
  else { const tied = counts.asks === counts.requests && intent === "asks", as = tied ? wanted : (i) => i; state = voting.every((_, i) => as(lead(tally(voting.filter((__, j) => j !== i)))) === as(intent)) ? "held" : "waiting"; }
  return { intent, state, counts, signs, about };
}

/** noteIntent(P, h, { observation, belief }) -> the two entries woven on her log: the test (the signs) and where it left her. */
export function noteIntent(P, h, { observation, belief }) {
  for (const [kind, cell] of Object.entries(INTENT_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } }); // her own kinds, declared on the log before the first entry of each
  const test = P.weave(h, { cell: INTENT_KINDS.intent_test, kind: "intent_test", addr: `intent_test:${observation}`, of: [observation], body: { observation, signs: belief.signs, counts: belief.counts } });
  const state = P.weave(h, { cell: INTENT_KINDS.intent, kind: "intent", addr: `intent:${observation}`, of: [observation, test.id], body: { observation, intent: belief.intent, state: belief.state, about: belief.about } });
  return [test, state];
}

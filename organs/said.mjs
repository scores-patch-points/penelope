// penelope/organs/said.mjs — WHAT SHE HAS TO SAY TO A SAYING, READ OFF THE LOG AND WRITTEN ON IT. For each clause of the saying: janus's verdict with what it rests on, how
// she holds those, what she took the saying for, and where an answer can be said as a sentence, that sentence, written by her own way back (say-eot.mjs). This is what the
// instance's door did in its own process until 2026-12-25 (the hub's ask.mjs, lines 125 to 154, moved here and not rewritten): the door shaped the reply with janus's code
// and called her functions with records off the log, and her sentences went straight into the reply without ever being on the log. Now the reply is ONE ENTRY of hers
// (`penelope.said`), and the door only reads it and puts its typed frames round it.
// She loads no other part. A clause is read with its words from janus's `janus.worded` entry (worded.mjs); which clauses stand is read by the log's own rule (the newest at
// an address, none taken back). What this turn's sayings were taken for comes from her own `penelope.before` entries; an earlier turn's from her `intent` entries.
// By the log she may have to stop and wait for the reader (say-eot.mjs Pending): every sentence she needs is asked for before she stops, and nothing is written until all are answered.
import { worded } from "./worded.mjs"; import { heldAt, heldSaid } from "./demands.mjs";
import { sayHerself } from "./herself.mjs";
import * as SAY from "./say-eot.mjs";
import { answerFrom, recordOfTalk } from "./mind-in-talk.mjs"; import { partiesOf } from "./between.mjs";
import { meaningAsked, meaningOf, placesFor, purposeOf, sayIn, weighCall } from "./called-for.mjs"; import { heldFor } from "./stands-against.mjs";
import { greets, meantBy, moveOf, notKnown, sayMeant, voidsOf, wantsReasons } from "./meant.mjs";

const ACT = { asks: "question", tells: "statement", requests: "request" };

// HER CALL, CARRIED INTO WHAT SHE SAYS (decide-step.mjs `penelope.same_call`). janus settles what follows and says where it stops; where his ruling came back contested she
// calls among what is left, FOR SOMEONE. Until now that call stayed on the log and never reached a reply, so nothing she decided beyond reason could be argued with. A clause
// carries the calls that bear on a referent ITS OWN READING USES: the pair, whose view it is, the state reason left it in, what she called, the rule she called under, whom
// she did not follow, and what would reopen it. Newest at an address wins and nothing is overwritten (rule 11).
//
// WHOSE CALL GOES IN. Hers (`penelope`) and this asker's. A third person's view of the same pair is not carried into an answer to someone else: there is no view from nowhere
// (decide-step.mjs), so a call made for one perspective is not evidence in another's reply.
//
// A TYPED GAP SITS UPSTREAM OF THIS, and this does not hide it: nothing on a turn's path yet proposes that two mentions are one referent, so on a live turn `calls` is empty.
// Checked, not reasoned: in a real read (`read-suite/last-read.json`) the reader's cast holds 43 referents over 109 mentions, 25 of them with more than one mention, while the
// EOT nodes handed on carry no `referent` at all — so janus's writeClause finds nothing to link and writes no `same_referent`. The earliest stage that goes wrong is the
// reader's: the cast knows which mentions are one and the node it hands on does not say so. That is Panini's to fix (rule 9), not a patch here.
/** callsFor({ entries, clause, source }) -> the calls a clause carries, as the reply states them. Reads only; no entry is made. */
/** groundSaid(ground, named) -> [{ said, article?, heading?, title? }]: what an answer rests on of the first thing laid (janus inference `ground`: the sentence as written there, and where its doing stands in the pinned
 *  text), each with the held demand's place as its own edition names it, where that place holds one. An answer that rests on it says so unasked: it is hers to hold, not hers to have found out. `named`: a place -> that */
export const groundSaid = (ground, named = heldSaid) => ground.map((g) => { const d = g.at != null ? named(g.at) : null; return { said: g.said, ...(d ? { demand: d.demand, article: d.article, ...(d.heading ? { heading: d.heading, title: d.title } : {}) } : {}) }; });
/** onceEach(demands, ids, ground) -> the demands she names beside a saying, without those an answer already rests on and names (`ground`, by the demand's id): one thing is said once. A demand the saying is told
 *  AGAINST is always named: that is another thing to say than what an answer rests on. `ids`: for each of `demands`, its id */
export const onceEach = (demands, ids, ground) => { const named = new Set((ground ?? []).map((g) => g.demand).filter(Boolean)); return named.size ? demands.filter((d, i) => d.told || !named.has(ids[i])) : demands; };
/** brokeBy(entries, source, clause, text, { heldAt, hers }) -> [{ demand, by }]: what this telling did against something told as what must be, in words (janus told_together `broke`). A demand of the first thing
 *  laid (the Declaration, as the reader read it on the instance's log) is no entry of this log: janus gives its sentence as it is written there (`said`) and where its doing stands in that text (`at`).
 *  THE SAME WRONG IS SAID ONCE: where she has herself noticed this telling crossing the demand that holds that place (`hers`: the ids of those demands; `heldAt`: a place -> the demand's id), it is hers to
 *  say, with its Article, and janus's finding of it is not said beside it. Two ways of knowing one thing, one line. `text`: an entry's id -> its words */
export const brokeBy = (entries, source, clause, text, { heldAt = () => null, hers = new Set() } = {}) => entries.filter((e) => e.kind === "told_together" && e.body.source === source).flatMap((e) => e.body.broke ?? []).filter((f) => f.completed === clause && !(f.first && f.at != null && hers.size && hers.has(heldAt(f.at)))).map((f) => ({ demand: f.said ?? text(f.demand), by: f.by.map(text) }));

export function callsFor({ entries, clause, source }) {
  const refs = new Set([...(clause?.body?.meaning?.nodes ?? []), ...(clause?.body?.meaning?.markers ?? [])].map((n) => n?.referent).filter(Boolean));
  if (!refs.size) return [];
  const by = new Map(); for (const e of entries ?? []) if (e?.kind === "penelope.same_call") by.set(e.addr, e); // newest at an address supersedes
  return [...by.values()]
    .filter((e) => (e.body?.pair ?? []).some((r) => refs.has(r)) && (e.body?.for === source || e.body?.for === "penelope"))
    .map((e) => ({ pair: e.body.pair, for: e.body.for, state: e.body.state, called: e.body.called, rule: e.body.rule,
      setAside: (e.body.set_aside ?? []).map((x) => x?.by).filter(Boolean), reopensIf: e.body.reopens_if ?? null }));
}
const feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null;

// WHAT STOOD IN THE WAY OF AN ANSWER (`unanswered.laid`, janus open-place.mjs). "I don't know" by itself leaves the one who asked nothing to do. Where a telling of theirs came near and one thing in it stopped an
// answer (somebody only said it, it hangs on a condition, whom "he" is on is open, two were told of), that telling is given back in their own words, with the ones it may be: they can settle it, or see what is missing.
// Only this asker's tellings are in it: janus lays a question on what its own asker told, and on nothing else.
// NOT GIVEN: a telling that came near only because the same was said of someone else ("Is Rex loyal?", "Ana is loyal"). It bears on nothing asked. DECLARED: these names of janus's are the ones that say so.
const OF_ANOTHER = new Set(["another_doing", "a_place_with_no_fellow", "not_shown_to_be_one"]);
/** stoppedBy(laid, textOf) → { gap, near: [texts], may: [words] } | null. textOf(clause id) → the words it was told in, or null */
export function stoppedBy(laid, textOf) {
  if (!laid?.near?.length || OF_ANOTHER.has(laid.gap)) return null; const near = [...new Set(laid.near.map(textOf).filter(Boolean))];
  return near.length ? { gap: laid.gap, near, may: [...new Set((laid.rivals ?? []).filter(Boolean))] } : null;
}

/** replyTo({ P, entries, saying, language }) → { said, read, gaps }: what `hear` gives back for that saying. `entries`: the log as it stands. Throws Pending (say-eot.mjs) while an ask waits. */
export async function replyTo({ P, entries, saying, language = "eng" }) {
  const at = entries.findIndex((e) => e.id === saying && e.kind === "instance.saying"); if (at < 0) throw new Error("no such saying on the log (instance.saying)");
  const s = entries[at], source = s.body.source, then = entries.slice(0, at); // the log as it stood before this saying
  const whole = entries.find((e) => e.kind === "panini.saying_read" && e.body.saying === saying); if (!whole) throw new Error("the reader's read of this saying is not on the log");
  const befores = entries.filter((e) => e.kind === "penelope.before" && e.body.saying === saying).sort((a, b) => a.body.n - b.body.n);
  const heldOf = new Map(); for (const e of entries) if (e.kind === "held_text") for (const id of e.of ?? []) heldOf.set(id, e.id);
  const obsOf = new Map(entries.filter((e) => e.kind === "observation").map((e) => [e.body.held, e.id]));
  const mine = new Set(), believed = new Map();
  for (const b of befores) { const o = obsOf.get(heldOf.get(b.body.read)); if (!o) throw new Error(`sentence ${b.body.n} of the saying was not perceived: no observation rests on its read`); mine.add(o); believed.set(o, { ...b.body.intent, text: b.body.text }); }
  let waiting = null; const tryFor = async (f) => { try { return await f(); } catch (e) { if (!e?.pending) throw e; waiting = e; return null; } }; // every ask is made before she stops
  let writer = null;
  // THE CONCLUSION SAID AS A SENTENCE, in the language it was asked in: written from the meaning of what it rests on. Without that, the answer is only yes or no and what it rests on.
  const conclude = async (premises, asked, about = null, deny = false) => { try { writer = writer ?? await SAY.loadWriter(language); const r = await SAY.concludeOf({ premises: premises.filter(Boolean), asked, about, language, W: writer });
    // said only when the sentence written denies exactly when the answer does (read from the features of what was written, never from a word)
    const denies = (r.record?.surface?.lines ?? []).filter((l) => /(^|\|)(Polarity|PronType)=Neg(\||$)/.test(String(l).split("\t")[5] ?? "")).length % 2 === 1; if (r.text && denies !== deny) return null; // regex-ok: a feature column of the reader's own rows, not language
    return r.text ? { text: r.text, gaps: [...new Set(r.gaps.map((g) => g.gap))] } : null; } catch (e) { if (e?.pending) throw e; return null; } };
  const standing = (all) => { const by = new Map(), gone = P.takenBack(all); for (const e of all) if (e.kind === "clause" && !gone.has(e.id) && !gone.has(e.body.observation)) by.set(e.addr, e); return [...by.values()]; };
  // the reply, read off the log. off(entries) says what a clause's reply is from those entries alone: the log as it stands now, for this turn; the log as it stood before this turn (`then`), for what she last answered
  const off = (list) => { const all = worded(list), byId = new Map(all.map((e) => [e.id, e])), textOf = (c) => byId.get(c?.body.observation)?.body.records?.[c.body.record]?.surface.text ?? null;
    const recOf = (c) => byId.get(c?.body.observation)?.body.records?.[c.body.record] ?? null;
    const callsOn = (c) => callsFor({ entries: all, clause: c, source });
    // what she believed a saying was for: this turn's belief as she formed it (penelope.before), an earlier turn's as she wrote it on the log (kinds intent and intent_test)
    const beliefOf = (o) => { if (believed.has(o)) return believed.get(o); const i = all.findLast((e) => e.kind === "intent" && e.body.observation === o)?.body; return i ? { intent: i.intent, state: i.state, about: i.about ?? null, signs: all.findLast((e) => e.kind === "intent_test" && e.body.observation === o)?.body.signs ?? [] } : null; };
    const intentOf = (o) => { const b = beliefOf(o); return b ? { intent: b.intent, state: b.state, signs: b.signs.map((x) => x.sign), about: b.about ? byId.get(b.about)?.body.records?.[0]?.surface.text ?? null : null } : null; }, toHerOf = (o) => all.findLast((e) => e.kind === "said_to_her" && e.body.observation === o)?.body.signs ?? null;
    // what was open, as janus wrote it (meant.mjs voidsOf), for the doing this clause itself says
    const voidsAt = (c) => { const doc = byId.get(c.body.observation)?.body.doc, rec = recOf(c), key = rec?.meaning?.arcs?.find((a) => !a.from)?.to, t = Object.entries(rec?.surface?.keyOfId ?? {}).find(([, k]) => k === key)?.[0]; return voidsOf({ entries: all, doc, observation: c.body.observation, root: t ? `${doc}#s${c.body.record}t${t}` : null }); };
    const sayOf = async (c) => {
      const said = { text: textOf(c), act: c.body.act ?? "statement", intent: intentOf(c.body.observation), toHer: toHerOf(c.body.observation), voids: voidsAt(c) }, tk = recOf(c)?.taken; if (tk) said.took = tk.took.map(({ from, to, state }) => ({ from, to, state }));
      const calls = callsOn(c); if (calls.length) said.calls = calls;
      // a demand of hers this saying touches (demands.mjs notice): what is told, asked for or asked about, with the Article and its words. It stands beside the answer and changes nothing in it
      const touched = all.filter((e) => ["demand_crossed", "demand_asked", "demand_near"].includes(e.kind) && e.body.observation === c.body.observation).sort((a, b) => (a.kind === "demand_crossed") - (b.kind === "demand_crossed")), articles = new Map(touched.map((e) => [e.body.demand, { article: e.body.article, words: e.body.words, ...(e.body.heading ? { heading: e.body.heading, title: e.body.title, ...(e.body.text ? { text: e.body.text } : {}) } : {}), ...(e.kind === "demand_asked" ? { asked: e.body.how } : e.kind === "demand_near" ? { asked: "near", open: e.body.open, ...(e.body.aim?.call === "unclear" ? { unclear: true } : {}) } : { told: e.body.told }) }])); const core = new Map(touched.map((e) => [e.body.demand, e.body.text ?? null])), told = [...articles].filter(([, d]) => d.told), sure = told.some(([id]) => core.get(id)), once = new Set(), list = [...told, ...[...articles].filter(([id, d]) => !d.told && !(told.length && (sure || core.get(id))))].filter(([id]) => !core.get(id) || (!once.has(core.get(id)) && once.add(core.get(id)))); if (articles.size) said.demands = (touched.some((e) => e.body.text) ? list : [...articles]).map(([, d]) => d); /* with the other texts she holds: what was told against first, what is only near one never named beside it as if it were, and one place of each; all are on the log */
      // heard while she could not yet recognise what crosses a demand (demands.mjs notice, demands_unread): that it was not held against them is part of what she says, and is never passed over
      if (!articles.size) { const un = all.findLast((e) => e.kind === "demands_unread" && e.body.observation === c.body.observation); if (un) said.unheld = { gap: un.body.gap }; }
      const ofHer = all.findLast((e) => e.kind === "of_herself" && e.body.observation === c.body.observation)?.body ?? null; // she takes it as asked of her, whatever its purpose was taken to be ("tell me about yourself" has an order's mood and a statement's stop)
      const herWords = ofHer && ofHer.asks === "being" && !ofHer.gives?.gap ? await sayHerself(ofHer.gives, { language }).catch((e) => { if (e?.pending) throw e; return null; }) : null; // her record, said from its meaning (herself.mjs sayHerself)
      if (said.act === "statement" && ofHer && !c.body.asserted) { return { ...said, herself: ofHer, herWords }; }
      if (said.act === "statement") { const b = all.filter((e) => e.kind === "belief_state" && e.body.key === c.body.key).at(-1);
        // what janus found when this telling came (told_together: the tellings that cannot all be true, new with this one), and what she took it to take back (took_back)
        const cannot = all.filter((e) => e.kind === "told_together" && e.body.source === source).flatMap((e) => e.body.found ?? []).filter((f) => f.completed === c.id).map((f) => f.clash.map((id) => textOf(byId.get(id))));
        // and what this telling did against something told as what must be (janus told_together `broke`: a wrong, not a contradiction; the demand and the telling both stand)
        const broke = brokeBy(all, source, c.id, (id) => textOf(byId.get(id)), { heldAt, hers: new Set([...articles].filter(([, d]) => d.told).map(([id]) => id)) });
        const tookBack = (all.findLast((e) => e.kind === "took_back" && e.body.observation === c.body.observation)?.body.takes ?? []).map((t) => byId.get(t.observation)?.body.records?.[0]?.surface.text ?? null).filter(Boolean);
        return { ...said, before: then.find((e) => e.kind === "clause" && (e.body.filed ?? e.body.key) === (c.body.filed ?? c.body.key) && (e.body.polarity ?? null) === (c.body.polarity ?? null) && e.body.asserted && e.body.source === source)?.id ?? null /* the same teller telling the same again: the filed key finds it. It is not a call that the two are one claim, which is beliefs.mjs's and needs their referents held one */, asserted: c.body.asserted, ...(c.body.gaps?.some((g) => g.hedge) ? { hedged: true } : {}) /* told, as something that may be so */, holds: b?.body.to ?? null, gaps: c.body.gaps?.map((g) => g.gap) ?? [], cannot, ...(broke.length ? { broke } : {}), tookBack }; }
      const inf = all.findLast((e) => e.kind === "inference" && e.body.asked === c.id), no = all.findLast((e) => e.kind === "unanswered" && e.body.asked === c.id); said.whom = (inf ?? no)?.body.whom ?? null;
      if (inf?.body.method === "clock") return { ...said, clock: { value: inf.body.value, gives: inf.body.gives, ...inf.body.heard } };
      if (inf?.body.method === "quantity") { return { ...said, count: { value: inf.body.value, thing: inf.body.thing, expression: inf.body.expression, by: inf.body.by, each: inf.body.each, reading: inf.body.reading, ...(inf.body.asked_of ? { askedOf: inf.body.asked_of } : {}), ...(inf.body.supposes ? { supposes: { moved: inf.body.supposes.moved.map((id) => textOf(byId.get(id))), otherwise: inf.body.supposes.otherwise } } : {}), rests: inf.body.rests.map((id) => textOf(byId.get(id))) } }; }
      if (inf?.body.method === "search") { const filled = []; let wait = null; for (const f of inf.body.fillers) { let sentence = null; try { sentence = await conclude(f.rests.map((id) => recOf(byId.get(id))), recOf(c), f.who); } catch (e) { if (!e?.pending) throw e; wait = e; } filled.push({ who: f.who, words: f.words ?? inf.body.whom?.find((w) => w.as === f.who)?.said ?? null /* the one a pronoun is on, as it was named and not as it is filed */, rests: f.rests.map((id) => textOf(byId.get(id))), said: sentence }); } if (wait) throw wait; return { ...said, filled, tried: inf.body.tried, place: inf.body.place ?? null }; }
      if (inf) { const st = all.filter((e) => e.kind === "standing" && e.addr === inf.addr).at(-1); if (!["computation", "counterfactual"].includes(inf.body.method) && ["affirm", "deny"].includes(inf.body.polarity)) said.concluded = await conclude((inf.body.rests ?? []).map((id) => recOf(byId.get(id))), recOf(c), null, inf.body.polarity === "deny");
        return { ...said, answer: inf.body.method === "computation" ? { value: inf.body.value, expression: inf.body.expression, by: inf.body.by, givers: inf.body.givers, worked: inf.body.worked ?? [], tried: inf.body.tried ?? [] } : { follows: inf.body.polarity === "affirm", rests: (inf.body.rests ?? []).map((id) => textOf(byId.get(id))), proof: inf.body.proof, by: inf.body.by, method: inf.body.method, path: inf.body.path ?? null, sign: inf.body.sign ?? null, overridden: (inf.body.overridden ?? []).map((id) => textOf(byId.get(id))), asRule: !!inf.body.asRule, setAside: (inf.body.setAside ?? []).map((id) => textOf(byId.get(id))), computed: inf.body.computed ?? [], ...(inf.body.dictionary ? { dictionary: inf.body.dictionary } : {}), ...(inf.body.ground?.length ? { ground: groundSaid(inf.body.ground) } : {}) }, ...(said.demands && inf.body.ground?.length ? (() => { const byD = new Map([...articles].map(([id, d]) => [d, id])), left = onceEach(said.demands, said.demands.map((d) => byD.get(d)), groundSaid(inf.body.ground)); return { demands: left.length ? left : undefined }; })() : {}), row: inf.body.row, standing: st?.body.standing ?? null, toldAgainst: st?.body.toldAgainst ?? [] }; }
      // STILL OPEN BY JANUS'S OWN RULING: a telling may be tied to the place the question asks for ("Ana says Leo took it", "Leo might have") and so meet the void, and yet not answer it. Whether it is answered is follows.mjs's to say, and it wrote that it is not
      if (no && ["open", "unread"].includes(no.body.verdict) && !said.voids.open) said.voids = { ...said.voids, open: no.id };
      return { ...said, herself: ofHer, herWords, alone: (c.body.meaning?.nodes ?? []).length === 1, about: no?.body.about ?? null, asksWho: [...(c.body.meaning?.nodes ?? [])].some((x) => String(feat(x, "PronType") ?? "").split(",").some((v) => v === "Int" || v === "Rel")), unanswered: no ? { verdict: no.body.verdict, method: no.body.method ?? null, gaps: no.body.gaps ?? [], heard: no.body.heard ?? 0, ...(no.body.why ? { why: { ...no.body.why, rests: (no.body.why.rests ?? no.body.why.with ?? []).map((id) => textOf(byId.get(id))) } } : {}), because: (no.body.because ?? []).map((id) => textOf(byId.get(id))), unread: (no.body.unread ?? []).map((u) => ({ text: textOf(byId.get(u.clause)), gap: u.gap, word: u.word })), clash: (no.body.clash ?? []).map((id) => textOf(byId.get(id))), bears: no.body.bears ?? null, ...((stopped) => (stopped ? { stopped } : {}))(stoppedBy(no.body.laid, (id) => textOf(byId.get(id)))) } : { verdict: "janus wrote nothing" } };
    }; return { all, byId, intentOf, toHerOf, sayOf, callsOn }; };
  const now = off(entries), { all, intentOf, toHerOf } = now, answered = new Set(), out = [];
  for (const c of standing(all).filter((e) => mine.has(e.body.observation) && e.body.relation === "root")) { answered.add(c.body.observation); const x = await tryFor(() => now.sayOf(c)); if (x) Object.defineProperty(x, "clause", { value: c.id }); out.push(x); }
  for (const o of mine) if (!answered.has(o) && believed.has(o)) out.push({ text: believed.get(o).text, act: ACT[believed.get(o).intent] ?? null, intent: intentOf(o), toHer: toHerOf(o), nothingRead: true }); // a saying with no clause of its own ("Huh?")
  if (waiting) throw waiting;
  // A QUESTION JANUS COULD NOT ANSWER FROM WHAT FOLLOWS may still be answered from who saw, did and was told what (mind-in-talk.mjs over `penelope.knows`), by the kāraka
  // janus says it asks (`janus.owed`). It goes out in the shapes the reply already has: a place said, the ones it is true of, or the tellings themselves. Nothing answered is unchanged.
  // ASKED IN FORM, A GREETING BY DEFINITION ("How are you?", "how are yo"): said to her, and neither asked of her record nor of a library (meant.mjs greets)
  for (const x of out) if (x && x.act !== "statement" && !x.toHer) { const W = await tryFor(async () => SAY.wordFor(language, x.text)); if (W && greets(x, W)) Object.assign(x, { toHer: ["defined_greeting"], herself: null, herWords: null, ...(W.hears.near ? { near: W.hears.near } : {}) }); }
  if (waiting) throw waiting;
  const T = recordOfTalk(entries, source, { parties: partiesOf(s, entries.findLast((e) => e.kind === "instance.record")?.body) }), mindful = [];
  for (const x of out) {
    const o = [...mine].find((id) => believed.get(id)?.text === x.text), owed = entries.findLast((e) => e.kind === "janus.owed" && e.body.observation === o)?.body.places;
    const open = o && !x.nothingRead && x.act !== "statement" && !x.answer && !x.filled && !x.count && !x.clock && !x.unanswered?.gaps?.some((g) => g.gap === "readings_differ"); // an answer that hangs on how a passage is read is not filled from one reading of it
    const a = open ? answerFrom({ T, records: entries.find((e) => e.id === o).body.records, places: owed }) : null;
    if (!a || (x.herself && !x.herself.gives?.gap && (!a.told || x.herself.asks === "told"))) { mindful.push(x); continue; } // asked of herself and her record answers: only "what was I told" is the talk's to give
    if (a.told) { for (const text of a.told) mindful.push({ text, act: "statement", asserted: true, recalled: true, holds: null, gaps: [], cannot: [], tookBack: [] }); continue; }
    const base = { text: x.text, act: x.act, intent: x.intent, toHer: x.toHer, whom: x.whom };
    mindful.push(a.who ? { ...base, filled: a.who.map((w) => ({ who: a.say(w), words: null, rests: a.rests, said: null })), tried: a.tried.map(a.say), place: null } : { ...base, filled: [{ who: a.place, words: a.place, rests: a.rests, said: null }], tried: [], place: "said" });
  }
  // A QUESTION WITH NOTHING OF ITS OWN ("Why", "Huh?"): she believes it asks, and there is no clause in it to answer, or only the asking word. It is about what she last answered
  // this asker; what she has to give is that answer again with everything it rests on, read from the log as it stood before this saying (her last question of this asker that
  // janus answered). Decided by the belief and by what was read, never by the word.
  const wants = out.filter((x) => (x.nothingRead || (x.unanswered && x.alone)) && x.intent?.intent === "asks" && x.intent.state !== "unread");
  if (wants.length) { const T = off(then), place = new Map(T.all.map((e, i) => [e.id, i])), last = standing(T.all).map((c, i) => [c, i]).filter(([c]) => c.body.relation === "root" && (c.body.act ?? "statement") !== "statement" && T.byId.get(c.body.observation)?.body.source === source && T.all.some((e) => e.kind === "inference" && e.body.asked === c.id))
      .sort((x, y) => place.get(x[0].body.observation) - place.get(y[0].body.observation) || x[1] - y[1]).at(-1)?.[0], prior = last ? await T.sayOf(last) : null; if (prior) for (const x of wants) x.again = prior; }
  // WHAT SHE MEANS where nothing of its own answers (meant.mjs): the thing meant is read off the reply, and her writer finds how this language says it. No line is typed for it.
  // AN EARLIER QUESTION THIS SAYING ANSWERS: janus asked it again of all that is now told, and found an answer resting on what was just told. What was told outright is not said back; what follows is her answer, given late
  { const before = new Set(then.map((e) => e.id)), byClause = new Map(mindful.filter((x) => x.clause && x.act === "statement").map((x) => [x.clause, x]));
    for (const inf of all.filter((e) => e.kind === "inference" && !before.has(e.id) && now.byId.get(e.body.asked)?.body.source === source && !mine.has(now.byId.get(e.body.asked).body.observation))) {
      const x = byClause.get((inf.body.rests ?? []).findLast((id) => byClause.has(id))), no = then.findLast((e) => e.kind === "unanswered" && e.body.asked === inf.body.asked); if (!x || !no || x.before) continue;
      if (inf.body.rests.length === 1) { if (x.voids && !x.voids.met) x.voids.met = { met: inf.id, void: no.id }; } else if (!x.voids?.met) { const a = await tryFor(() => now.sayOf(now.byId.get(inf.body.asked))); if (a?.answer || a?.filled || a?.count) x.now = a; } } }
  if (waiting) throw waiting;
  // ASKED WHAT SOMETHING MEANS: the dictionary's first explanation of it, given as the dictionary's (called-for.mjs meaningAsked)
  for (const x of mindful) { if (x.act !== "question" || x.answer || x.filled || x.count || x.clock || x.herself) continue; const o = [...mine].find((id) => believed.get(id)?.text === x.text), q = meaningAsked(now.byId.get(o)?.body.records?.[0], x.text); if (!q) continue; const S = await tryFor(async () => SAY.sensesOf(language, [...new Set([q.of, q.of.toLowerCase(), q.by])])), m = S && meaningOf(q, S, language); if (m) x.own = { meant: { explained: m.word }, text: `«${m.gloss}» (Wiktionary)`, gaps: [] }; }
  const SAYS = new Set(["declined", "open", "shared"]); // where she says what is held
  // WHAT A SAYING STANDS FOR (called-for.mjs): where the dictionary explains it, the way from there to what the texts she holds stand against, and what this one is saying it for. Looked for where nothing else of hers answers
  { const can = mindful.filter((x) => !x.demands?.length && !x.answer && !x.filled && !x.count && !x.clock && !x.recalled), held = can.length ? heldFor(all) : null, marks = (text) => { const o = [...mine].find((id) => believed.get(id)?.text === text); const C = (now.byId.get(o)?.body.records ?? []).flatMap((r) => (r.surface?.lines ?? []).map((l) => String(l).split("\t"))), as = (re) => C.filter((c) => re.test(c[5] ?? "")).map((c) => c[1].toLowerCase()); return { own: C.some((c) => /(^|\|)Person=[12](\||$)/.test(c[5] ?? "") && !/(^|\|)Mood=Imp(\||$)/.test(c[5])), doing: C.some((c) => ["VERB", "AUX"].includes(c[3])), dative: as(/(^|\|)Case=Dat(\||$)/), wished: as(/(^|\|)Mood=(Sub|Imp|Opt|Jus|Des)(\||$)/) }; }, /* regex-ok: a feature column of the reader's own rows */ found = new Map(); for (const x of mindful) x.walked = false; if (held?.against.length) for (const x of can) { const f = await tryFor(async () => { const how = marks(x.text), r = await SAY.standsFor(language, x.text, held, how); x.walked = true;
      // WHAT SHE CANNOT MAKE SENSE OF SHE LOOKS UP (the owner, 2026-12-30): something said by itself that the dictionary does not follow to anything, and that is no greeting, thanks or leaving. Nothing of the one speaking is sent: not what has an "I" or a "you" in it, in its verbs too; and what is no call is sent only where it stands alone and tells of no doing ("translating a witness statement" is somebody's own day)
      const odd = x.toHer?.some((s) => s === "nothing_predicated" || s === "bare_word") || (x.act === "statement" && !x.asserted && !x.hedged) || r?.unread || (r?.call != null && x.act !== "question"); if (r?.reach?.length || r?.people || !odd || how.own || !(r?.unread || r?.call != null || (mindful.length === 1 && !how.doing))) return r; const W = SAY.wordFor(language, x.text); if (W?.hears) return r;
      const found = SAY.lookUp(x.text); return found ? await SAY.standsFor(language, x.text, held, { ...how, found }) : r; });
      if (f?.is && !f.reach?.length) { x.called = { state: "found", call: f.call ?? null }; x.own = { meant: { explained: x.text }, text: `«${f.is.t}» (${f.is.of}${f.is.defines ? "" : `, ${f.is.title}`})`, gaps: [] }; x.herself = null; continue; } if (f?.reach?.length || f?.people) found.set(x, f); else if (f?.unread) x.called = { state: "unread" }; else if (f?.call != null) x.called = { state: "nothing", call: f.call }; } // called out, and it comes to nothing a text stands against
    const sayings = new Set(then.filter((e) => e.kind === "instance.saying" && e.body.source === source).map((e) => e.id)), before = found.size ? then.filter((e) => e.kind === "penelope.said" && sayings.has(e.body.saying)).flatMap((e) => e.body.said ?? []).map((x) => x.called).filter(Boolean) : [];
    for (const [x, f] of found) { const p = purposeOf({ found: f, text: x.text, intent: x.intent?.intent ?? null, beside: mindful.filter((y) => y !== x && !found.has(y)).length, before }), w = weighCall(f, { purpose: p }); x.called = { ...w, purpose: p.purpose, sure: p.state, signs: p.signs.map((s) => s.sign) }; const tongue = f.language ?? language; if (tongue !== language) x.called.language = tongue;
      if (["declined", "open", "shared"].includes(w.state)) { const W = await tryFor(async () => SAY.wordFor(tongue, x.text)); x.called.say = placesFor(w.at, held, sayIn(tongue)); x.called.words = { denied: W?.says?.denied?.word ?? null, why: W?.says?.why?.word ?? null }; x.herself = null; } else if (w.state === "told_of") x.toHer = null; } }
  if (waiting) throw waiting;
  // WHAT HAS NO SENTENCE OF ITS OWN: a saying said to her, and a thing told with nothing open for it. The dictionary's word for the move
  for (const x of mindful) { if (SAYS.has(x.called?.state) || x.own?.meant?.explained) continue; /* what it is has been found: that is what is said */ if (x.called?.state === "nothing" && !x.herself) { const W = await tryFor(async () => SAY.wordFor(language, x.text)), m = W && !W.hears ? moveOf({ ...x, toHer: null }, W) : null; if (m) { x.own = m.text ? { meant: { taken: x.clause ?? null }, text: m.text, gloss: m.gloss, gaps: [] } : { text: null, gaps: [m] }; continue; } } const told = x.act === "statement" && (x.asserted || x.hedged) && !x.toHer && !x.recalled && !x.now && !x.herself && !x.cannot?.length && !x.demands?.length && !meantBy(x); if (!told && !(x.toHer && !x.herself && !x.answer && !x.filled)) continue;
    const m = await tryFor(async () => moveOf(x, SAY.wordFor(language, x.text))); if (m) x.own = m.text ? { meant: x.toHer ? { heard: m.move } : { taken: x.clause ?? null }, text: m.text, gloss: m.gloss, gaps: [] } : { text: null, gaps: [m] }; }
  for (const x of mindful) { if (x.now || x.own?.meant?.explained || x.called && x.own || SAYS.has(x.called?.state)) continue; const meant = meantBy(x); if (!meant) continue; x.own = { meant, ...((await tryFor(async () => sayMeant(meant, { language, W: writer = writer ?? await SAY.loadWriter(language) }))) ?? { text: null, gaps: [] }) };
    if (!x.own.text && meant.open) { const said = notKnown(x, await tryFor(async () => SAY.wordFor(language, x.text))); if (said) Object.assign(x.own, said); } }
  if (waiting) throw waiting;
  // whether this one has been asking what her answers rest on: read off her own earlier replies to them
  const mineBefore = new Set(then.filter((e) => e.kind === "instance.saying" && e.body.source === source).map((e) => e.id)), items = then.filter((e) => e.kind === "penelope.said" && mineBefore.has(e.body.saying)).flatMap((e) => e.body.said ?? []);
  const reasons = wantsReasons({ answered: items.filter((x) => x?.answer && !x.again).length, askedBack: items.filter((x) => x?.again).length });
  // what the saying's own read could not do; and what the instruments could not (janus says so on the log), with what the reader could not read of whom a pronoun is on
  const whom = entries.find((e) => e.kind === "panini.whom" && e.body.saying === saying), tools = entries.findLast((e) => e.kind === "janus.instruments" && e.body.language === language);
  if (reasons) for (const x of mindful) x.reasons = true; // on the item, which travels whole
  return { said: mindful, read: whole.body.gaps ?? [], gaps: [...(tools?.body.gaps ?? []), ...(whom?.body.gap ? [whom.body.gap] : [])] };
}

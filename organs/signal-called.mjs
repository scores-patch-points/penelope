// penelope/organs/signal-called.mjs — IS THERE ANYTHING IN IT? SHE CALLS (owner, 2026-12-29; "Janus firm, Penelope beyond reason"). Janus wrote what a string that is no language's words may be, each guess with the
// bits it saves over noise (`janus.signal`). She takes one of four, and the entry says which and by how much:
//   reads      a language, and what it says: it saves more than MATTERS over noise, over the string as it stands (by the reader's words and by janus's letters), and over every guess that reads otherwise
//   something  a guess saves more than MATTERS, but which it is is not settled, or it is an order and no language
//   nothing    no guess saves anything, on a string long enough to have shown it (ENOUGH)
//   open       between the two: not enough to say. Then nothing is written into the reply, which stands as it was
// DECLARED: MATTERS, 10 bits, a thousand to one, for the asker who would act on it; ENOUGH, 20 symbols; NEARLY, four in five. A string that reads as it stands is ordinary talk and is not called at all.
//   penelope.signal_called (EVA·Figure) { saying, signal, call, what, language, read, whole, save, lead, runner }
// a series set in a question is there to be gone on with, so SET, 5 bits, is enough
export const MATTERS = 10, SET = 5, ENOUGH = 20, NEARLY = 0.8, KIND = "penelope.signal_called", CELL = "EVA·Figure", PLAIN = "as it stands";
const runs = (t) => { const s = new Set(); for (let i = 0; i + 4 <= t.length; i++) { const r = t.slice(i, i + 4); if (!r.includes("·")) s.add(r); } return s; }; // "·" stands where janus read nothing
/** two guesses say the same where at least half the runs of four letters of the one that reads less are in the other: a text read whole and the same text read in part are no rivals */
export function saysTheSame(a, b) { if (!a.read || !b.read) return (a.read ?? a.what) === (b.read ?? b.what); const [x, y] = [runs(a.read), runs(b.read)].sort((p, q) => p.size - q.size); if (!x.size) return a.read === b.read; let n = 0; for (const r of x) if (y.has(r)) n++; return n * 2 >= x.size; }
/** callSignal(body of janus.signal) → { call, what, language, read, whole, save, lead, runner } | null for ordinary talk */
export function callSignal({ guesses = [], words = { save: 0 }, looked = 0, series = null }) {
  if (series) return series.save > SET && series.lead > SET ? { call: "goes on", kind: "order", onward: series, save: series.save, lead: series.lead, runner: null } : null;
  const first = guesses[0]; if (!first || first.how === PLAIN) return null;
  // read in places, and four letters in five of it read: the same undoing of the whole is what was written (a name reads as noise to letters alone), where that too saves more than MATTERS
  const full = first.read && !first.whole ? guesses.find((g) => g.whole && g.save > MATTERS && saysTheSame(g, first) && first.read.replaceAll("·", "").length >= NEARLY * g.read.length) : null, top = full ? { ...full, save: first.save } : first;
  const stands = guesses.find((g) => g.how === PLAIN), over = top.save - Math.max(0, words.save ?? 0, stands?.save ?? 0), base = { what: top.what, kind: top.kind, language: top.language ?? null, how: top.how ?? null, read: top.read ?? null, whole: top.whole === true, save: top.save, ...(top.text ? { text: top.text } : {}), ...(top.onward ? { onward: top.onward } : {}), ...(top.repeats ? { repeats: top.repeats } : {}), ...(top.redo ? { redo: top.redo } : {}), ...(top.control ? { control: top.control } : {}) };
  // guesses that read the same are one: what is said is settled though how it was hidden may be told two ways
  const other = guesses.find((g) => g !== first && !saysTheSame(g, top)) ?? null, lead = +(top.save - Math.max(0, other?.save ?? 0)).toFixed(1), runner = other ? other.what : null;
  // the same text word for word in another language, and not much dearer in it: the text is settled and its language is not. Which it is, is for the reader of it to say
  const tongues = top.text ? [...new Set(guesses.filter((g) => g !== top && g.text === top.text && g.language !== top.language && top.save - g.save < MATTERS).map((g) => g.language))] : [];
  if (over > MATTERS) return { call: top.kind === "language" && lead > MATTERS ? "reads" : "something", ...base, lead, runner, ...(tongues.length ? { language: null, tongues: [top.language, ...tongues] } : {}) };
  if (looked >= ENOUGH && top.save <= 0 && words.save < -MATTERS) return { call: "nothing", ...base, what: null, language: null, how: null, read: null, lead: null, runner: null };
  return { call: "open", ...base, lead, runner };
}
/** noteSignal(P, h, saying) → her call on the log, or null where janus wrote no signal. Run again it adds nothing */
export function noteSignal(P, h, saying) {
  const all = P.entries(h), was = all.find((e) => e.kind === KIND && e.body.saying === saying); if (was) return was;
  const s = all.find((e) => e.kind === "janus.signal" && e.body.saying === saying), c = s && callSignal(s.body); if (!c) return null;
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  return P.weave(h, { cell: CELL, kind: KIND, addr: `signal_called:${saying}`, of: [s.id], body: { saying, signal: s.id, ...c } });
}
/** intoReply(reply, called, text) → the reply with her call standing for what was said, unless something in it was answered: a string that is no telling is not held as one */
export function intoReply(reply, called, text) {
  if (!called || called.body.call === "open" || reply.said.some((s) => s.answer || s.filled || s.count || s.clock || s.herself)) return reply;
  if (called.body.call === "goes on" && !reply.said.some((s) => s.act === "question")) return reply; // numbers in a telling are left as told
  const { saying, signal, ...x } = called.body; return { ...reply, said: [{ text, act: "data", asserted: false, signal: { ...x, on_log: { saying, found: signal, called: called.id } } }] };
}
/** noteInside(P, h, called, saying) → what a hidden text says, set down for the door to say to her as a saying of its own: then it can be asked about. `penelope.inside` { saying, text, language, how, save, lead } */
export const INSIDE = "penelope.inside";
export function noteInside(P, h, called) {
  if (called?.body.call !== "reads" || !called.body.text) return null; const saying = called.body.saying, was = P.entries(h).find((e) => e.kind === INSIDE && e.body.saying === saying); if (was) return was;
  if (!P.hasKind(h, INSIDE)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${INSIDE}`, body: { name: INSIDE, cell: "INS·Figure" } });
  return P.weave(h, { cell: "INS·Figure", kind: INSIDE, addr: `inside:${saying}`, of: [called.id], body: { saying, text: called.body.text, ...(called.body.language && !called.body.language.includes("+") ? { language: called.body.language } : {}), how: called.body.how, save: called.body.save, lead: called.body.lead } });
}

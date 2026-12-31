// penelope/organs/meant.mjs — WHAT SHE MEANS BY A REPLY, AND NO LINE TYPED FOR IT (owner, 2026-12-29: "take out the pre written things and give her access to the nameless concepts of what she's trying to
// express, and have her express it in the way that's most natural for the way that she's been engaging with the other person").
// THE THING MEANT IS A VOID ON THE LOG, and none is defined here: janus declares what a saying leaves open (`janus.void`, and `janus.owed` where no doing could be tied to a referent) and which told doing meets it
// (`janus.void_met`). (Until 2026-12-29 three constants of my own stood here, and she said "I didn't know" to every telling, though nothing had been open.)
//   { open: <entry id> }                 what this saying asks is still open: nothing met it and nothing answers it
//   { met: <entry id>, void: <id> }      an earlier void that stood open until this telling met it
//   { stood: <entry id> }                this one told her the same before (the earlier clause)
//   null                                 a telling that nothing was open for: she means nothing by it that is written yet, and does not say she did not know
//   { answers: <inference id> }          an earlier question that stood open is answered now, by what follows from this telling with the rest: she gives that answer (said.mjs `now`)
//   { taken: <clause id> }               told, with nothing open for it: it is taken in. The word is the one the dictionary defines so (the reader's panini.word_for)
//   { heard: thanks | greeting | leaving }   a saying that claims nothing and asks nothing, known by the dictionary's definition of its words. Thanks are met by the word defined as the reply to them; a greeting or a
//                                        leaving by the same, done back: her own doing of it, in the words this person chose for it
// A language the dictionary gives no such word for is the typed gap `no_word_for_move`, and a sign stands.
// HOW IT IS SAID is the language's: the doing the trees show people denying of themselves with a question as its object (the reader's constructions.open), its form for now or for before, the word for the one
// speaking only where that language usually says it, and the denial as that language makes one. A language whose trees show too few of these is the typed gap `no_word_for_open`; what is still open is then said by the phrase its dictionary explains as just that (notKnown), and with neither, nothing is.
// HOW MUCH IS SAID follows the talk: what an answer rests on is always on the log and always given when asked for; it is volunteered only to one who has asked for it after most of her answers (wantsReasons).
// NOT DONE: which of several fitting words this person uses; how formal, how long; a reply that opens something new. Each is a gap, not a line.
// A QUESTION THAT IS A GREETING ("how are you?") is one the dictionary defines so and that is the whole of what was said (the reader's `whole`): it is met as any greeting is. She does not say how she is: she holds no record
// of it, and would be making it up.
import * as SAY from "./say-eot.mjs";

/** voidsOf({ entries, doc, observation, root }) → { open, met }: the void this sentence's asking left open and nothing met; and the void open before this telling that its own doing met. root: the place of that doing */
export function voidsOf({ entries, doc, observation, root = null }) {
  const at = new Map(entries.map((e, i) => [e.id, i])), byAddr = new Map(entries.filter((e) => e.kind === "janus.void").map((e) => [e.addr, e])), mets = entries.filter((e) => e.kind === "janus.void_met" && !e.body.reported), here = at.get(observation) ?? Infinity;
  const mine = [...byAddr.values()].filter((v) => v.body.doc === doc && v.body.asked && !v.body.from), unmet = mine.find((v) => !mets.some((m) => `void:${m.body.void}` === v.addr)), owed = mine.length ? null : entries.findLast((e) => e.kind === "janus.owed" && e.body.observation === observation && e.body.places?.length);
  // met by THIS telling: written after it was heard, by the doing the sentence itself asserts (not one it only reports), towards a void declared before it
  const met = root && mets.find((m) => m.body.link === `link:${root}` && at.get(m.id) > here && at.get(byAddr.get(`void:${m.body.void}`)?.id) < here && byAddr.get(`void:${m.body.void}`).body.asked && !mets.some((o) => o.body.void === m.body.void && at.get(o.id) < here));
  return { open: (unmet ?? owed)?.id ?? null, met: met ? { met: met.id, void: byAddr.get(`void:${met.body.void}`).id } : null };
}
/** meantBy(item) → the thing meant by one reply item, or null where the item has something of its own to say, or nothing was open. item.voids: voidsOf; item.before: the clause that told her this before */
export function meantBy(x) {
  if (x.nothingRead || x.herself || x.toHer || x.signal || x.clock || x.count || x.filled || x.answer || x.again || x.recalled) return null;
  if (x.act === "statement") return x.asserted && !x.cannot?.length && !x.demands?.length ? (x.before ? { stood: x.before } : x.voids?.met ?? null) : null;
  return x.unanswered && !x.unanswered.clash?.length && x.voids?.open ? { open: x.voids.open } : null;
}
/** greets(item, W) → whether a saying that asks is, by the dictionary's own definition of all its words, a greeting or a leaving, and neither what was told nor her own record answers it ("what do you want?" is a rude greeting in the dictionary, and a question of what she does first) */
export const greets = (x, W) => !!(W?.hears?.whole && ["greeting", "leaving"].includes(W.hears.is) && x.act !== "statement" && !x.answer && !x.filled && !x.count && !x.clock && !x.again && !(x.herself && !x.herself.gives?.gap));
/** moveOf(item, W) → { move, text } | { gap }: what the reader's dictionary gives for a thing told with nothing open for it, or for a saying said to her. Shaped after this person's own saying: a capital and a closing
 *  mark where theirs has one. W: panini.word_for */
export function moveOf(x, W) {
  if (!W || W.gap) return W ?? { gap: "no_reply_words" }; const said = String(x.text ?? "").trim(), first = said.match(/\p{L}/u)?.[0] ?? "", stop = said.match(/[^\p{L}\p{M}\p{N}\s'’)\]»”"]$/u)?.[0] ?? ""; // regex-ok: a letter and a mark of any script
  // something said of nothing, that is no greeting, thanks or leaving and no call she can follow: she did not make out what it is said for, and says so (never "I see": it may be a slogan she does not know)
  const move = x.toHer ? W.hears?.is ?? (x.toHer.some((s) => s === "nothing_predicated" || s === "bare_word") ? "missed" : null) : "taken", word = !move ? null : move === "missed" ? W.says?.missed?.word : move === "thanks" ? W.says?.thanked?.word : move === "taken" ? W.says?.taken?.word : W.hears.words; if (!word) return { gap: "no_word_for_move", move };
  // A GREETING IS GIVEN BACK ONLY ONCE IT IS KNOWN WHERE IT LEADS: the dictionary files "Heil Hitler" as one. What tells it from "Salaam alaikum" is the way from its explanation to what the held texts stand against (said.mjs `walked`), and no name
  if (x.walked === false && ["greeting", "leaving"].includes(move)) return { gap: "not_known_where_it_leads", move };
  // a greeting that is a question by its form ("How are you?") is given back as one; a closing question mark is not kept on anything else. Where a script opens with a mark too, theirs opens hers
  const back = move === "greeting" && x.act !== undefined && x.act !== "statement", start = said.match(/^[¡¿]/u)?.[0] ?? ""; // regex-ok: a script's own opening mark
  const cap = first && first !== first.toLowerCase() ? word[0].toUpperCase() + word.slice(1) : word; return { move, text: (back ? start : move === "missed" ? "" : start.replace("¿", "")) + cap + (back ? stop : stop.replace(move === "missed" ? /[^.。।]/u : /[?？؟]/u, "")), gloss: move === "thanks" ? W.says.thanked.gloss : move === "taken" ? W.says.taken.gloss : move === "missed" ? W.says.missed.gloss : W.hears.gloss };
}
/** rowsFor(meant, C) → { rows, gaps }: the thing meant, as a clause of this language's own making */
export function rowsFor(meant, C, code = null) {
  const o = C?.open, tenses = Object.entries(o?.forms ?? {}).sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1)); if (!o) return { rows: null, gaps: [{ gap: "no_word_for_open", language: code }] };
  const now = tenses.find(([t]) => t === "Pres"), was = tenses.find(([t]) => t && t !== "Pres" && t !== "Fut"), form = meant.met ? was : now; if (!form) return { rows: null, gaps: [{ gap: "no_form_for_open", language: code, meant: Object.keys(meant)[0] }] };
  const w = o.speaker, said = w && w.said[0] * 2 > w.said[1], rows = []; if (said) rows.push({ id: 1, form: w.lemma, lemma: w.lemma, upos: w.upos, xpos: "_", feats: w.feats || "_", head: 2, deprel: "nsubj" });
  rows.push({ id: rows.length + 1, form: o.verb, lemma: o.verb, upos: "VERB", xpos: "_", feats: form[1].feats, head: 0, deprel: "root" }); const gaps = meant.stood ? [] : SAY.deny(rows, C, code); return { rows: gaps.length ? null : rows, gaps };
}
/** sayMeant(meant, { language, W }) → { text, gaps }. Throws Pending while the reader has not answered */
export async function sayMeant(meant, { language, W }) {
  if (!W || W.gap) return { text: null, gaps: [W ?? { gap: "no_grammar" }] }; const { rows, gaps } = rowsFor(meant, W.constructions, W.code); if (!rows) return { text: null, gaps };
  const rec = await SAY.recordOf(rows, { language }); const out = await SAY.write(rec, W); return { text: out.text, gaps: out.gaps ?? [] };
}
/** notKnown(item, W) → { text, gloss } | null: what is asked is still open, and the trees of this language showed no way to make the sentence. Its dictionary may have one phrase that means just that ("не знаю"): that is said,
 *  begun as the asker began. Only for a question left open: "I didn't know" and "I know" are other things and are not said by it. W: panini.word_for */
export function notKnown(x, W) {
  const w = x.own?.meant?.open && W?.says?.unknown; if (!w?.word) return null; const first = String(x.text ?? "").match(/\p{L}/u)?.[0] ?? ""; // regex-ok: a letter of any script
  return { text: first !== first.toLowerCase() ? w.word[0].toUpperCase() + w.word.slice(1) : w.word, gloss: w.gloss };
}
/** wantsReasons({ answered, askedBack }) → whether this person has asked what an answer rests on after more than half of the answers she gave them; two answers at least. DECLARED: the half, and the two */
export const wantsReasons = ({ answered, askedBack }) => answered >= 2 && askedBack * 2 > answered;

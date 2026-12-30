// penelope/organs/meant.mjs — WHAT SHE MEANS BY A REPLY, AND NO LINE TYPED FOR IT (owner, 2026-12-29: "take out the pre written things and give her access to the nameless concepts of what she's trying to
// express, and have her express it in the way that's most natural for the way that she's been engaging with the other person").
// THE THING MEANT IS A VOID ON THE LOG, and none is defined here: janus declares what a saying leaves open (`janus.void`, and `janus.owed` where no doing could be tied to a referent) and which told doing meets it
// (`janus.void_met`). (Until 2026-12-29 three constants of my own stood here, and she said "I didn't know" to every telling, though nothing had been open.)
//   { open: <entry id> }                 what this saying asks is still open: nothing met it and nothing answers it
//   { met: <entry id>, void: <id> }      an earlier void that stood open until this telling met it
//   { stood: <entry id> }                this one told her the same before (the earlier clause)
//   null                                 a telling that nothing was open for: she means nothing by it that is written yet, and does not say she did not know
// NOT SEEN: a void this telling closes only by what follows from it (nothing says yet which earlier asking a new conclusion would answer).
// HOW IT IS SAID is the language's: the doing the trees show people denying of themselves with a question as its object (the reader's constructions.open), its form for now or for before, the word for the one
// speaking only where that language usually says it, and the denial as that language makes one. A language whose trees show too few of these is the typed gap `no_word_for_open`, and nothing is said in its place.
// HOW MUCH IS SAID follows the talk: what an answer rests on is always on the log and always given when asked for; it is volunteered only to one who has asked for it after most of her answers (wantsReasons).
// NOT DONE: which of several fitting words this person uses; how formal, how long; a reply that opens something new. Each is a gap, not a line.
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
/** wantsReasons({ answered, askedBack }) → whether this person has asked what an answer rests on after more than half of the answers she gave them; two answers at least. DECLARED: the half, and the two */
export const wantsReasons = ({ answered, askedBack }) => answered >= 2 && askedBack * 2 > answered;

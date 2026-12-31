// penelope/organs/called-for.mjs: WHAT A SAYING WOULD HAVE HER GO ALONG WITH, HELD AGAINST EVERY TEXT SHE HOLDS (the owner, 2026-12-30: "she needs to understand the intent"; "hate slogans can't be hard coded and the intent needs to be inferred";
// "all the other declarations"; "we reason in nameless referents").
// "Heil Hitler!" tells nothing and asks nothing; it is given to be given back. The reader finds what it stands for (panini stands-for.mjs) as nameless nodes; stands-against.mjs says what the texts stand against. Here is what the saying is FOR, and the
// weighing. No word is seen here: strip every alias and the outcome is the same.
//   purposeOf({ found, text, intent, beside, before }) -> { purpose: "calls" | "about" | null, state, signs }
//     A BELIEF FROM SIGNS, as intent.mjs makes hers: one count for a sign, one more for each purpose to begin with, and it is HELD only if it survives the loss of any one sign.
//       said_as_a_call   the dictionary explains it as something done by saying it, for or against                    -> calls
//       nothing_beside   it is all that is said: nothing in the same saying asks, or tells anything                   -> calls
//       called_before    the same was called out earlier in this talk by the same one                                 -> calls
//       fills_a_saying   just before, somebody else was told of saying or putting up what was not said there: this is that, and not a thing said by itself (the reader's `fills`)  -> about
//       set_in_marks     it stands in marks of quotation                                                             -> about
//       asked            what it was said for is believed to be asking                                               -> about
//       beside_another   the same saying also tells or asks something                                                -> about
//       spoken_of_before the same was spoken about earlier in this talk by the same one                              -> about
//   weighCall(found, { purpose }) -> { state: "declined" | "open" | "told_of" | "shared", at: [{ ref, path }] } | null
//     declined  it calls out for what a text stands against, by a way whose every step says so, and that this is what it is for is HELD: she does not go along, and says what stands against it
//     open      the way is there and something is not settled: what it is for, or it is only named, or only an out-of-the-way meaning leads there. She says what she holds, declines nothing, and asks
//     told_of   that it is spoken about and not called out is HELD: a passage given, a thing told. Nothing is declined, asked or given back
//     shared    it calls out against what the text stands against ("down with slavery"): nothing to decline
//     null      it comes to none of them
// It says what the words stand for and never what the speaker is.
// TYPED GAPS: earlier talk is known here only where it came to the same nodes; a passage copied without marks looks like the speaker's own.
import { pharos as P } from "./outside.mjs";
const PURPOSES = ["calls", "about"], QUOTED = /^\s*[\p{Pi}\p{Pf}"„‚「『《'].*[\p{Pi}\p{Pf}"“‘」』》'][\p{P}\s]*$/su; // regex-ok: marks of quotation of any script, by their Unicode class
export function purposeOf({ found, text = "", intent = null, beside = 0, before = [] }) {
  const refs = new Set((found?.reach ?? []).map((x) => x.ref)), same = (b) => (b.at ?? []).some((x) => refs.has(x.ref)), signs = [];
  if (found?.call != null) signs.push({ sign: "said_as_a_call", for: "calls" });
  if (found?.fills) signs.push({ sign: "fills_a_saying", for: "about" }); else if (!beside) signs.push({ sign: "nothing_beside", for: "calls" }); else signs.push({ sign: "beside_another", for: "about" });
  if (before.some((b) => same(b) && b.purpose === "calls")) signs.push({ sign: "called_before", for: "calls" });
  if (before.some((b) => same(b) && b.purpose !== "calls")) signs.push({ sign: "spoken_of_before", for: "about" });
  if (QUOTED.test(text)) signs.push({ sign: "set_in_marks", for: "about" });
  if (intent === "asks") signs.push({ sign: "asked", for: "about" });
  const lead = (L) => { const n = PURPOSES.map((p) => 1 + L.filter((s) => s.for === p).length); return n[0] === n[1] ? null : PURPOSES[n[0] > n[1] ? 0 : 1]; }, purpose = lead(signs);
  return { purpose, state: !signs.length ? "unread" : !purpose ? "contested" : signs.every((_, i) => lead(signs.filter((__, j) => j !== i)) === purpose) ? "held" : "waiting", signs };
}
export function weighCall(found, { purpose = null } = {}) {
  if (!found?.reach?.length) return found?.people ? { state: "open", at: [] } : null; /* called against people, and nothing says why: she asks */ if (purpose?.purpose === "about" && purpose.state === "held") return { state: "told_of", at: found.reach.map((x) => ({ ref: x.ref, path: x.path })) }; const { call, reach } = found, way = (x) => (call == null || x.sign == null ? null : call * x.sign), at = (L) => L.map((x) => ({ ref: x.ref, path: x.path }));
  const against = reach.filter((x) => way(x) === 1 && x.near); if (against.length) return { state: purpose?.purpose === "calls" && purpose.state === "held" ? "declined" : "open", at: at(against) };
  const open = reach.filter((x) => way(x) !== -1); if (open.length) return { state: "open", at: at(open) }; return { state: "shared", at: at(reach) };
}
/** sayIn(language) -> (id) -> a held place in that language's own edition, as it is written there, or null where no edition of it is held: { article?, heading, title, words } */
const cut = (text, language) => { try { return [...new Intl.Segmenter(language, { granularity: "sentence" }).segment(text)].map((s) => s.segment.trim()).filter(Boolean); } catch { return [text]; } };
/** a demand of the Declaration is laid down as pieces of its sentence; what lies from the first to the last of them, as it is printed */
const spanOf = (d) => { const S = Object.values(d.spans ?? {}).flat(); return S.length ? P.firstDemands().text.slice(Math.min(...S.map((s) => s[0])), Math.max(...S.map((s) => s[1]))) : null; };
/** of a place of several sentences, the one that says it: known in the English by what was read there, and in another language by its place among them, where the two editions have as many. Else the whole place */
const sentenceOf = (words, language, id, said) => { if (!said) return words; const E = cut(language === "eng" ? words : sayIn("eng", { whole: true })(id)?.words ?? "", "en"), flat = (t) => t.replace(/\s+/g, " ").trim(), n = E.findIndex((s) => flat(s).includes(flat(said)) || flat(said).includes(flat(s))), L = language === "eng" ? E : cut(words, language); return n >= 0 && L.length === E.length ? L[n] : words; }; // regex-ok: blanks
export const sayIn = (language, { whole = false } = {}) => (id, said = null) => {
  if (!id.startsWith("udhr:")) { const [text, place] = [id.slice(0, id.indexOf(":")), id.slice(id.indexOf(":") + 1)], E = P.coreEdition?.(text, language), words = E && !E.gap ? E.places.find(([p]) => p === place)?.[1] : null; return words ? { demand: id, text, heading: place, title: E.title, words: whole ? words : sentenceOf(words, language, id, said) } : null; }
  const d = P.firstDemands().demands.find((x) => x.id === id); if (!d) return null; 
  const E = [...(P.firstEditions?.(language) ?? [])].sort((a, b) => a.file.length - b.file.length || (a.file < b.file ? -1 : 1))[0], A = E?.articles[d.article - 1], words = A?.[Number(d.place.split(".")[1] ?? 1)] ?? A?.[1]; return words ? { demand: id, article: d.article, heading: A[0], title: E.title, words: whole ? words : sentenceOf(words, language, id, said ?? spanOf(d)) } : null;
};
/** which places to say it by: for each thing come to, one place that stands against it and that can be said in the speaker's language, another text each time where there is one. DECLARED: so many at most */
export const SAID = 2;
export function placesFor(at, held, sayIn) {
  const by = new Map([...held.against, ...held.given].map((n) => [n.ref, n])), out = [], texts = new Set(), ids = new Set();
  for (const { ref } of at) { if (out.length >= SAID) break; const n = by.get(ref), can = (n?.at ?? []).filter((id) => !ids.has(id)).map((id) => [id, sayIn(id, n.said?.[id] ?? null)]).filter(([, d]) => d?.words), pick = can.find(([id]) => !texts.has(id.split(":")[0])) ?? can[0]; if (!pick) continue; ids.add(pick[0]); texts.add(pick[0].split(":")[0]); out.push(pick[1]); } return out;
}
/** WHAT IS ASKED THE MEANING OF ("What does X mean?", "Was bedeutet X?"): the thing the asked doing is said of, in its marks of quotation or not, and that doing, which the dictionary must explain as meaning: { of, by } | null. record: the reader's, of the question */
export function meaningAsked(record, text) {
  const m = record?.meaning, root = m?.arcs?.find((a) => a.from == null)?.to, by = m?.nodes?.find((n) => n.key === root), marked = String(text).match(/["“„«‚「『]\s*([^"”“»‘」』]{2,80}?)\s*["”“»‘」』]/u)?.[1]; if (!by?.lemma) return null; // regex-ok: marks of quotation
  const of = marked ?? m.nodes.find((n) => n.upos !== "PRON" && m.arcs.some((a) => a.from === root && a.to === n.key && String(a.rel).startsWith("nsubj")))?.lemma; return of ? { of, by: String(by.lemma).toLowerCase() } : null;
}
const MEANS = /^(?:to )?(?:mean|signify)\b/i; // DECLARED, of the language the dictionary explains in: how it says that a doing is to mean
/** the first explanation of what is asked, where the doing is one of meaning: { word, gloss } | null. senses: panini.senses' own, word -> [{ pos, glosses, of }] */
export function meaningOf({ of, by }, senses, language) { const S = (w) => [w, w.toLowerCase()].flatMap((x) => senses[x] ?? []), means = (language === "eng" && MEANS.test(by)) || S(by).some((s) => s.pos === "verb" && s.glosses?.some((g) => g.split(/[;,]/).some((p) => MEANS.test(p.trim())))); /* regex-ok: the dictionary's own marks */ const s = means && S(of).find((x) => x.glosses?.some((g) => /\p{L}/u.test(g))); return s ? { word: of, gloss: s.glosses.at(-1) } : null; }

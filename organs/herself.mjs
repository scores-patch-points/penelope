// penelope/organs/herself.mjs — A QUESTION PUT TO HER ABOUT HERSELF ("who are you", "what can you do") is answered from HER OWN RECORD, never from the library and never
// from a line written for the occasion. Whether a saying is such a question is a belief of hers, formed like her belief about intent (intent.mjs): from signs read off the
// meaning record the one reader made (features and structure in EOT). None is a word of any language.
//
// SIGNS
//   addressed_one   a personal pronoun of the second person (Person=2, PronType=Prs) is what the saying is said of: the head, or the one the head is said of / its doer
//   asking_word     a word carries PronType=Int, or PronType=Rel with no clause above it to hang from (the reader gives the asking pronoun either way)
//   asks_being      the asking word and the addressed one are joined as what is said and the one it is said of, nothing else between them  -> what she IS
//   asks_doing      the head is a doing, the addressed one its doer, and the asking word what is done (karman, or the object)               -> what she DOES
//   asks_able, tell_of_self   the same two questions in other shapes (round 2, described where they are read)
//   asks_how_she_is   as asks_being, but the asking word is an adverb ("how are you", "where are you"): it asks for a state or a place, not what she is. Her record holds neither, so nothing is taken to be asked of it
//                 (until 2026-12-30 it was taken as asks_being, and "how are you?" was answered "My name is Elinor.")
// THE BELIEF holds only when the saying is addressed AND exactly one of what she IS / what she DOES is asked; otherwise nothing is written (a part that wrote nothing has
// said nothing). WHAT SHE GIVES is what was handed in as her own record (`own`): the instance's record of its parts as it started, what its door says it can do, and what she
// has met on this log from the asker. Nothing is made up here; a record that was not handed in is a gap, written as one.
// WHO SHE IS IS ANSWERED BY HER NAME ALONE (owner, 2026-12-29): her edition, her parts and the rest are for who asks further (her version or edition, what she is made of).
// NOT DONE: what is hers ("what is your name": a possessive on the thing asked about); a question about her with no asking word ("can you count?"); the one spoken to
// in a language whose reader marks no Person. The sign's weight is not measured.
export const HERSELF_KINDS = Object.freeze({ of_herself: "REC·Figure" });
const feat = (x, name) => x?.feats?.find((f) => f.name === name)?.value ?? null, base = (r) => String(r ?? "").split(":")[0], asksBy = (x) => String(feat(x, "PronType") ?? "").split(",").includes("Int"); // a feature with two values is split at its own comma

// THE FIELD OF HER RECORD she can be asked for by itself: its key in the record (`instance.record.name`). DECLARED: a key is a base form of English; no word of any other language is typed.
export const FIELD = "name";
const plain = (s) => String(s ?? "").toLowerCase(), opening = (g) => plain(g).split(/[^\p{L}]+/u).filter(Boolean)[0] ?? null; // regex-ok: splits a definition at whatever is not a letter, in any script
export const MORE = Object.freeze(["version", "edition"]); // asked for by either, she gives her edition and each part's number
/** which field does a noun name, or null? In English its lemma is the key; in another language a noun sense the dictionary gives it opens with the key (as janus clock.mjs finds a field of a date) */
export const namesField = (lemma, language, defined = []) => [FIELD, ...MORE].find((f) => (language === "eng" ? plain(lemma) === f : defined.some((s) => s.pos === "noun" && opening((s.glosses ?? []).at(-1)) === f))) ?? null;
/** the nouns a saying asks or orders about as belonging to the one spoken to (a possessive or genitive of the second person), as lemmas: what may name a field */
export function ownedOfHers(record) {
  const m = record?.meaning ?? { nodes: [], arcs: [], markers: [] }, node = new Map((m.nodes ?? []).map((n) => [n.key, n])), words = [...(m.nodes ?? []), ...(m.markers ?? [])];
  const head = (m.nodes ?? []).find((n) => !(m.arcs ?? []).some((a) => a.to === n.key && a.from != null && node.has(a.from)));
  if (!head || !(words.some(asksBy) || feat(head, "Mood") === "Imp")) return [];
  const yours = (x) => x && (feat(x, "Person[psor]") === "2" || (feat(x, "Person") === "2" && (feat(x, "Poss") === "Yes" || feat(x, "Case") === "Gen"))); // the possessor's person, however the language's reading marks it
  return (m.nodes ?? []).filter((n) => n.upos === "NOUN" && ((m.arcs ?? []).some((a) => a.from === n.key && yours(node.get(a.to))) || (m.markers ?? []).some((x) => x.attachedTo === n.key && yours(x)))).map((n) => n.lemma);
}

/** signsOfHerself(record, { field }) -> { asks: "being" | "doing" | "able" | "how" | "name" | "told" | null, signs: [string] }. `field(lemma)`: does this noun name the field of her record (namesField) */
export function signsOfHerself(record, { field = (lemma) => namesField(lemma, "eng") } = {}) {
  const m = record?.meaning ?? { nodes: [], arcs: [], markers: [] }, node = new Map(m.nodes.map((n) => [n.key, n])), signs = [];
  const headKey = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && a.from != null && node.has(a.from)))?.key ?? null, head = node.get(headKey) ?? null; if (!head) return { asks: null, signs };
  const out = m.arcs.filter((a) => a.from === headKey && node.has(a.to)), subj = out.find((a) => a.karaka === "kartṛ") ?? out.find((a) => base(a.rel) === "nsubj") ?? null, obj = out.find((a) => a.karaka === "karman") ?? out.find((a) => base(a.rel) === "obj") ?? null;
  const you = (x) => x?.upos === "PRON" && feat(x, "Person") === "2" && feat(x, "PronType") === "Prs", asking = (x) => String(feat(x, "PronType") ?? "").split(",").includes("Int") || (feat(x, "PronType") === "Rel" && (x.key === headKey || out.some((a) => a.to === x.key)));
  const s = subj ? node.get(subj.to) : null, o = obj ? node.get(obj.to) : null, addressed = you(head) || you(s), asker = [head, ...out.map((a) => node.get(a.to))].find(asking) ?? null;
  if (addressed) signs.push("addressed_one"); if (asker) signs.push("asking_word");
  const rest = out.filter((a) => node.get(a.to).upos !== "PUNCT" && a !== subj && a !== obj);
  // what is said and the one it is said of, the asking word on one side and the addressed one on the other
  if (addressed && asker && !rest.length && !obj && ((you(head) && s === asker) || (head === asker && you(s)))) signs.push(asker.upos === "ADV" ? "asks_how_she_is" : "asks_being");
  const forAsker = (a) => { const x = node.get(a.to); return x.upos === "PRON" && feat(x, "Person") === "1" && feat(x, "PronType") === "Prs"; }; // "what could you do for me": the one asking, as the one it is done for, adds nothing to what is asked
  if (addressed && asker && you(s) && o === asker && ["VERB", "AUX"].includes(head.upos) && rest.every(forAsker)) signs.push("asks_doing");
  //   asks_help  the same, with the asking word put in front and its case word left behind, and the one asking the one it is done for ("what can you help me with"). The reader hangs such an asking word
  //              on the doing by whatever relation it has left, so only that it hangs there is asked. Without the one asking in it ("what are you looking at") nothing is taken to be asked of what she does
  const leftBehind = (a) => { const x = node.get(a.to); return x.upos === "ADP" && !m.arcs.some((b) => b.from === x.key); }, others0 = out.filter((a) => a !== subj && node.get(a.to).upos !== "PUNCT" && node.get(a.to) !== asker);
  if (!signs.includes("asks_doing") && addressed && asker && asker !== s && asker !== head && you(s) && head.upos === "VERB" && others0.some(leftBehind) && others0.some(forAsker) && others0.every((a) => leftBehind(a) || forAsker(a))) signs.push("asks_help");
  //   asks_whether_able   no asking word; the one spoken to is the doer, a helper that writes no mood carries the doing ("can you solve ciphers", "could you do a sum"; "do you like" has a mood on its helper), and all else is things
  //   asks_how_to_give    an asking adverb on the doing, the one asking the doer, the one spoken to the one it is done for or to ("how do I give you a puzzle")
  const helper = (m.markers ?? []).filter((x) => x.attachedTo === headKey && base(x.rel) === "aux"), nominal = (a) => { const x = node.get(a.to); return ["NOUN", "PROPN"].includes(x.upos) || forAsker(a); }, isMine = (x) => x?.upos === "PRON" && feat(x, "Person") === "1" && feat(x, "PronType") === "Prs";
  if (!asker && you(s) && head.upos === "VERB" && helper.length === 1 && !feat(helper[0], "Mood") && out.filter((a) => a !== subj && node.get(a.to).upos !== "PUNCT").every(nominal)) return { asks: "able", signs: [...signs, "asks_whether_able"] };
  if (asker?.upos === "ADV" && isMine(s) && head.upos === "VERB" && out.some((a) => a !== subj && you(node.get(a.to)) && ["iobj", "obj", "obl"].includes(base(a.rel)))) return { asks: "how", signs: [...signs, "asks_how_to_give"] };
  // ROUND 2, the same two questions in other shapes, still by structure and feature alone:
  //   asks_able     a quality (ADJ) is said of the addressed one, a doing hangs open under that quality (xcomp, no finite form), and the asking word is joined to the quality
  //                 from either side ("what are you able to do", "what are you willing to do")                                                   -> what she DOES
  //   tell_of_self  the head is an order (Mood=Imp) and what it is about is the addressed one named back to herself (Person=2, Reflex=Yes); there is no asking word,
  //                 and nothing else but the one who is to be told (Person=1), who must be there                                                                   -> what she IS
  const all = [...node.values()], subjOf = (n) => { const a = m.arcs.find((x) => x.from === n.key && node.has(x.to) && (x.karaka === "kartṛ" || base(x.rel) === "nsubj")); return a ? node.get(a.to) : null; }, anyAsk = all.find((x) => String(feat(x, "PronType") ?? "").split(",").includes("Int")) ?? null;
  const quality = all.find((n) => n.upos === "ADJ" && you(subjOf(n))) ?? null;
  if (quality && anyAsk) { const under = m.arcs.filter((a) => a.from === quality.key && node.has(a.to)), open = under.map((a) => node.get(a.to)).find((n) => n.upos === "VERB" && feat(n, "VerbForm") === "Inf") ?? null, joined = m.arcs.some((a) => (a.from === quality.key && a.to === anyAsk.key) || (a.from === anyAsk.key && a.to === quality.key));
    const others = all.filter((n) => ![quality, anyAsk, subjOf(quality), open].includes(n) && n.upos !== "PUNCT"); if (open && joined && !others.length && !m.arcs.some((a) => a.from === open.key && node.has(a.to))) { if (!signs.includes("addressed_one")) signs.push("addressed_one"); if (!signs.includes("asking_word")) signs.push("asking_word"); signs.push("asks_able"); } }
  if (feat(head, "Mood") === "Imp" && !anyAsk) { const self = out.map((a) => node.get(a.to)).filter((n) => n.upos === "PRON" && feat(n, "Person") === "2" && feat(n, "Reflex") === "Yes"), restI = out.map((a) => node.get(a.to)).filter((n) => !self.includes(n) && n.upos !== "PUNCT");
    if (self.length === 1 && restI.length === 1 && restI.every((n) => n.upos === "PRON" && feat(n, "Person") === "1") && all.length === 1 + self.length + restI.length) signs.push("addressed_one", "tell_of_self"); }
  // three more things asked that her record and the log hold:
  //   asks_name  a noun that names a field of her record (namesField), owned by the one spoken to, in a saying that asks or orders
  //   asks_made  a passive said of the addressed one, the asking word left with its case word behind ("... made of")  -> what she IS
  //   asks_told  a past doing of the one asking, the asking word what was done, and it was done to her
  const owned = ownedOfHers(record).map(field).find(Boolean);
  if (owned) return MORE.includes(owned) ? { asks: "version", signs: [...signs, "asks_version"] } : { asks: "name", signs: [...signs, "asks_name"] };
  const marked = (u, rel) => (m.markers ?? []).some((x) => x.upos === u && (!rel || x.deprel === rel || x.rel === rel));
  if (addressed && you(s) && anyAsk && anyAsk.upos === "PRON" && head.upos === "VERB" && marked("AUX", "aux:pass") && out.some((a) => a.to === anyAsk.key && base(a.rel) === "obl") && all.some((n) => n.upos === "ADP")) return { asks: "being", signs: [...signs, "asks_made"] };
  const mine = (n) => n?.upos === "PRON" && feat(n, "Person") === "1" && feat(n, "PronType") === "Prs", helped = (m.markers ?? []).filter((x) => x.upos === "AUX"), past = feat(head, "Tense") === "Past" || helped.some((x) => feat(x, "Tense") === "Past") || (feat(head, "VerbForm") === "Part" && !feat(head, "Tense") && helped.length > 0); // a participle that marks no tense of its own, with its helper, is a perfect
  const asked = all.find(asksBy) ?? null;
  if (past && head.upos === "VERB" && mine(subjOf(head)) && asked && out.some((a) => a.to === asked.key && !/nsubj/.test(a.rel))) { const other = out.map((a) => node.get(a.to)).filter((n) => n !== asked && n !== subjOf(head) && !["ADV", "INTJ", "PART", "AUX", "PUNCT"].includes(n.upos));
    if (other.length === 1 && other.every(you)) return { asks: "told", signs: [...signs, "asks_told"] }; }
  const being = signs.includes("asks_being") || signs.includes("tell_of_self"), doing = signs.includes("asks_doing") || signs.includes("asks_help") || signs.includes("asks_able");
  return { asks: being !== doing ? (being ? "being" : "doing") : null, signs };
}

/** ableTo(record, can) -> the lines of what her parts say they can do that name a thing the saying names (or the doing, where it names no thing). DECLARED: a word of a line is the saying's when it is its base form,
 *  or that with at most two letters more ("cipher", "ciphers"); so a language her parts did not write their lines in matches nothing, and she says what she can do and no more */
export function ableTo(record, can) {
  const m = record?.meaning ?? { nodes: [] }, of = (u) => (m.nodes ?? []).filter((n) => u.includes(n.upos)).map((n) => String(n.lemma).toLowerCase()), asked = of(["NOUN", "PROPN"]).length ? of(["NOUN", "PROPN"]) : of(["VERB"]);
  return String(can ?? "").split("\n").filter((l) => { const w = l.toLowerCase().split(/[^\p{L}]+/u); return asked.length && asked.every((a) => w.some((x) => x.startsWith(a) && x.length <= a.length + 2)); }); // regex-ok: a line cut into words, in any script
}

/** noteHerself(P, h, { observation, record, own }) -> the entry woven on her log, or null when she does not take the saying as asked of her.
 *  own: { id, started, parts: { name: version }, can: string | null, met: number } — her record, handed in by the instance. */
export function noteHerself(P, h, { observation, record, own = null, field }) {
  const b = signsOfHerself(record, { field }); if (!b.asks) return null;
  for (const [kind, cell] of Object.entries(HERSELF_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  if (b.asks === "told" && !own?.before) return null; // nothing was said before this one: she does not take it as asked of her
  const asks = b.asks === "name" || b.asks === "version" ? "being" : b.asks, further = b.asks === "version" || b.signs.includes("asks_made"); // asked what she is: her name, and no more unless asked further
  const gives = asks === "told" ? { told: own.before } : !own ? { gap: "her_record_was_not_handed_in" } : asks === "being" && !further ? { name: own.name ?? null } : asks === "being" ? { ...(own.name ? { name: own.name } : {}), id: own.id ?? null, started: own.started ?? null, ...(own.edition ? { edition: own.edition } : {}), parts: own.parts ?? {}, met: own.met ?? null } : own.can ? { can: own.can, ...(asks === "able" ? { able: ableTo(record, own.can) } : {}), ...(asks === "how" ? { how: own.how ?? null } : {}) } : { gap: "what_her_door_can_do_was_not_handed_in" };
  return P.weave(h, { cell: HERSELF_KINDS.of_herself, kind: "of_herself", addr: `of_herself:${observation}`, of: [observation], body: { observation, asks, signs: b.signs, gives } });
}

// HOW SHE SAYS WHAT SHE IS (round 2). Her record is not a sentence, and she is not given one written for the occasion: each field of the record that was handed in becomes ONE
// proposition at the meaning layer (who or what it is said of, what is said, by role and feature), and the sentence is written from that meaning through the language's
// grammar by her own way back (say-eot.mjs recordOf + write: the reader's kernel/eot-realize.js, measured order and forms). A field that was not handed in gives no
// proposition; a proposition the writer cannot write is left out and named. Numbers and dates stand as they are in the record.
// DECLARED: which concept names each field ("name", "part", "start", "say", "thing") is chosen here, in base forms, once; the sentence around them is not. English base
// forms only, so another language needs its own; "I am X" is not used because the writer orders a pronoun and the copula as a question (a fault of the writer's, left there).
const I = { upos: "PRON", feats: "Case=Nom|Number=Sing|Person=1|PronType=Prs" }, MY = { lemma: "my", upos: "PRON", feats: "Case=Gen|Number=Sing|Person=1|Poss=Yes|PronType=Prs", deprel: "nmod:poss" };
const row = (id, lemma, upos, feats, head, deprel) => ({ id, form: lemma, lemma, upos, feats, head, deprel }), be = (id, head, n) => row(id, "be", "AUX", `Mood=Ind|Number=${n}|Person=3|Tense=Pres|VerbForm=Fin`, head, "cop");
/** propositionsOfHerself(gives) -> [{ field, rows }]: one proposition for each field of her record */
export function propositionsOfHerself(g = {}) {
  const out = [], n = Object.keys(g.parts ?? {}).length;
  if (g.name) out.push({ field: "name", rows: [row(1, MY.lemma, MY.upos, MY.feats, 2, MY.deprel), row(2, "name", "NOUN", "Number=Sing", 4, "nsubj"), be(3, 4, "Sing"), row(4, String(g.name), "PROPN", "Number=Sing", 0, "root")] });
  if (g.started) out.push({ field: "started", rows: [row(1, "I", I.upos, I.feats, 2, "nsubj"), row(2, "start", "VERB", "Mood=Ind|Number=Sing|Person=1|Tense=Past|VerbForm=Fin", 0, "root"), row(3, "on", "ADP", "_", 4, "case"), row(4, String(g.started).slice(0, 10), "NUM", "NumType=Card", 2, "obl")] });
  if (n) out.push({ field: "parts", rows: [row(1, "I", I.upos, I.feats, 2, "nsubj"), row(2, "have", "VERB", "Mood=Ind|Number=Sing|Person=1|Tense=Pres|VerbForm=Fin", 0, "root"), row(3, String(n), "NUM", "NumType=Card", 4, "nummod"), row(4, "part", "NOUN", `Number=${n === 1 ? "Sing" : "Plur"}`, 2, "obj")] });
  if (g.met != null) out.push({ field: "met", rows: [row(1, "you", "PRON", "Case=Nom|Person=2|PronType=Prs", 3, "nsubj"), row(2, "have", "AUX", "Mood=Ind|Tense=Pres|VerbForm=Fin", 3, "aux"), row(3, "say", "VERB", "Tense=Past|VerbForm=Part", 0, "root"), row(4, String(g.met), "NUM", "NumType=Card", 5, "nummod"), row(5, "thing", "NOUN", `Number=${g.met === 1 ? "Sing" : "Plur"}`, 3, "obj"), row(6, "to", "ADP", "_", 7, "case"), row(7, "I", "PRON", "Case=Acc|Number=Sing|Person=1|PronType=Prs", 3, "obl")] });
  return out;
}
/** sayHerself(gives, { language }) -> { said: [{ field, text }], gaps: [{ field, gap }] }: each proposition written from its meaning; nothing is said that the writer did not write */
export async function sayHerself(gives, { language = "eng" } = {}) {
  const SAY = await import("./say-eot.mjs"), W = await SAY.loadWriter(language), said = [], gaps = []; if (!W || W.gap) return { said, gaps: [{ field: null, gap: W?.gap ?? "no_grammar" }] };
  let waiting = null; // by the log (say-eot.mjs askBy): a proposition whose record or words the reader has not answered yet waits; every one is asked before she stops, so the reader answers them together
  for (const p of propositionsOfHerself(gives)) { try { const w = await SAY.write(await SAY.recordOf(p.rows, { language }), W); if (w.text) said.push({ field: p.field, text: w.text }); else gaps.push({ field: p.field, gap: w.gaps?.[0]?.gap ?? "not_written" }); } catch (e) { if (e?.pending) { waiting = e; continue; } gaps.push({ field: p.field, gap: String(e?.message ?? e).slice(0, 80) }); } }
  if (waiting) throw waiting;
  return { said, gaps };
}

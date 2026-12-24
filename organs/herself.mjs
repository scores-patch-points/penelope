// penelope/organs/herself.mjs — A QUESTION PUT TO HER ABOUT HERSELF ("who are you", "what can you do") is answered from HER OWN RECORD, never from the library and never
// from a line written for the occasion. Whether a saying is such a question is a belief of hers, formed like her belief about intent (intent.mjs): from signs read off the
// meaning record the one reader made (features and structure in EOT). None is a word of any language.
//
// SIGNS
//   addressed_one   a personal pronoun of the second person (Person=2, PronType=Prs) is what the saying is said of: the head, or the one the head is said of / its doer
//   asking_word     a word carries PronType=Int, or PronType=Rel with no clause above it to hang from (the reader gives the asking pronoun either way)
//   asks_being      the asking word and the addressed one are joined as what is said and the one it is said of, nothing else between them  -> what she IS
//   asks_doing      the head is a doing, the addressed one its doer, and the asking word what is done (karman, or the object)               -> what she DOES
// THE BELIEF holds only when the saying is addressed AND asks AND exactly one of the last two signs is there; otherwise nothing is written (a part that wrote nothing has
// said nothing). WHAT SHE GIVES is what was handed in as her own record (`own`): the instance's record of its parts as it started, what its door says it can do, and what she
// has met on this log from the asker. Nothing is made up here; a record that was not handed in is a gap, written as one.
// NOT DONE: what is hers ("what is your name": a possessive on the thing asked about); a question about her with no asking word ("can you count?"); the one spoken to
// in a language whose reader marks no Person. The sign's weight is not measured.
export const HERSELF_KINDS = Object.freeze({ of_herself: "REC·Figure" });
const feat = (x, name) => x?.feats?.find((f) => f.name === name)?.value ?? null, base = (r) => String(r ?? "").split(":")[0];

/** signsOfHerself(record) -> { asks: "being" | "doing" | null, signs: [string] } */
export function signsOfHerself(record) {
  const m = record?.meaning ?? { nodes: [], arcs: [], markers: [] }, node = new Map(m.nodes.map((n) => [n.key, n])), signs = [];
  const headKey = m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && a.from != null && node.has(a.from)))?.key ?? null, head = node.get(headKey) ?? null; if (!head) return { asks: null, signs };
  const out = m.arcs.filter((a) => a.from === headKey && node.has(a.to)), subj = out.find((a) => a.karaka === "kartṛ") ?? out.find((a) => base(a.rel) === "nsubj") ?? null, obj = out.find((a) => a.karaka === "karman") ?? out.find((a) => base(a.rel) === "obj") ?? null;
  const you = (x) => x?.upos === "PRON" && feat(x, "Person") === "2" && feat(x, "PronType") === "Prs", asking = (x) => feat(x, "PronType") === "Int" || (feat(x, "PronType") === "Rel" && (x.key === headKey || out.some((a) => a.to === x.key)));
  const s = subj ? node.get(subj.to) : null, o = obj ? node.get(obj.to) : null, addressed = you(head) || you(s), asker = [head, ...out.map((a) => node.get(a.to))].find(asking) ?? null;
  if (addressed) signs.push("addressed_one"); if (asker) signs.push("asking_word");
  const rest = out.filter((a) => node.get(a.to).upos !== "PUNCT" && a !== subj && a !== obj);
  // what is said and the one it is said of, the asking word on one side and the addressed one on the other
  if (addressed && asker && !rest.length && !obj && ((you(head) && s === asker) || (head === asker && you(s)))) signs.push("asks_being");
  if (addressed && asker && you(s) && o === asker && ["VERB", "AUX"].includes(head.upos) && !rest.length) signs.push("asks_doing");
  const being = signs.includes("asks_being"), doing = signs.includes("asks_doing");
  return { asks: being !== doing ? (being ? "being" : "doing") : null, signs };
}

/** noteHerself(P, h, { observation, record, own }) -> the entry woven on her log, or null when she does not take the saying as asked of her.
 *  own: { id, started, parts: { name: version }, can: string | null, met: number } — her record, handed in by the instance. */
export function noteHerself(P, h, { observation, record, own = null }) {
  const b = signsOfHerself(record); if (!b.asks) return null;
  for (const [kind, cell] of Object.entries(HERSELF_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const gives = !own ? { gap: "her_record_was_not_handed_in" } : b.asks === "being" ? { id: own.id ?? null, started: own.started ?? null, parts: own.parts ?? {}, met: own.met ?? null } : own.can ? { can: own.can } : { gap: "what_her_door_can_do_was_not_handed_in" };
  return P.weave(h, { cell: HERSELF_KINDS.of_herself, kind: "of_herself", addr: `of_herself:${observation}`, of: [observation], body: { observation, asks: b.asks, signs: b.signs, gives } });
}

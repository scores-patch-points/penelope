// penelope/organs/said-to-her.mjs — A SAYING THAT CLAIMS NOTHING AND ASKS NOTHING, SAID TO HER ("good morning", "thank you", "see you later"). Her intent organ (intent.mjs)
// knows asking, telling and requesting; a saying like these is none of the three, and taking it as a claim ("You told me: Thank you") is a misreading. Whether a saying is of
// this kind is a belief of hers, formed like the others: from signs in the meaning record the one reader made. None is a word of any language.
// SIGNS
//   nothing_predicated  nothing in it is said OF anything: no finite verb, no copula, no asking word, and no word that something is said of (many languages write no "is": "Рекс верный?" has one that it is said of) ("good morning", "hello there", "good night, and thanks for the chat")
//   bare_word           one word alone, whatever the reader made of it ("goodbye", "hi")
//   to_you              the one spoken to (Person=2, PronType=Prs) takes part in what the head says, nothing is asked, and nobody else is in it: no third-person pronoun,
//                       no name ("thank you", "see you tomorrow", "nice to meet you")
// THE BELIEF is that the saying is said TO her (`meets`) when any sign is there. It decides nothing about what to answer. No reply is borrowed for it (owner, 2026-12-24):
// what the person wants, and what would really fill that place, is to be reasoned out from the ground that she is a chatbot and someone has just said this to her; until
// that is built she says she has nothing to say to it. With only `to_you` the saying may still be a claim about her
// ("you are kind" has no object 'you' and is not caught; "I trust you" is): the claim is still on the log, and this belief stands beside it.
// NOT DONE: a language whose reader marks no Person; weights are not measured.
export const SAID_TO_KINDS = Object.freeze({ said_to_her: "REC·Figure" });
const feat = (x, name) => x?.feats?.find((f) => f.name === name)?.value ?? null, base = (r) => String(r ?? "").split(":")[0];

/** signsSaidToHer(record) -> { meets: boolean, signs: [string] } */
export function signsSaidToHer(record) {
  const m = record?.meaning ?? { nodes: [], arcs: [], markers: [] }, words = m.nodes.filter((n) => n.upos !== "PUNCT"), all = [...words, ...(m.markers ?? [])], signs = []; if (!words.length) return { meets: false, signs };
  const asks = all.some((x) => ["Int", "Rel"].includes(feat(x, "PronType"))), finite = all.some((x) => feat(x, "VerbForm") === "Fin"), cop = (m.markers ?? []).some((x) => x.upos === "AUX" || base(x.rel) === "cop");
  if (words.length === 1 && !asks && !cop) signs.push("bare_word"); // with a copula one word is a claim whose subject the verb carries ("Estoy cansado.")
  const of = m.arcs.some((a) => a.from != null && (a.karaka === "kartṛ" || base(a.rel) === "nsubj"));
  if (!asks && !finite && !cop && !of && words.length > 1) signs.push("nothing_predicated");
  const node = new Map(m.nodes.map((n) => [n.key, n])), you = (x) => x?.upos === "PRON" && feat(x, "Person") === "2" && feat(x, "PronType") === "Prs" && feat(x, "Reflex") !== "Yes"; // "tell me about yourself" speaks OF her, and is hers to answer another way (herself.mjs)
  const taken = m.arcs.some((a) => a.from != null && node.has(a.from) && you(node.get(a.to)) && (["karman", "sampradāna"].includes(a.karaka) || ["obj", "iobj"].includes(base(a.rel))));
  if (!asks && taken && !words.some((x) => x.upos === "PROPN" || (x.upos === "PRON" && feat(x, "Person") === "3"))) signs.push("to_you");
  return { meets: signs.length > 0, signs };
}

/** noteSaidToHer(P, h, { observation, record }) -> the entry woven, or null when she does not take the saying so */
export function noteSaidToHer(P, h, { observation, record }) {
  const b = signsSaidToHer(record); if (!b.meets) return null;
  for (const [kind, cell] of Object.entries(SAID_TO_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  return P.weave(h, { cell: SAID_TO_KINDS.said_to_her, kind: "said_to_her", addr: `said_to_her:${observation}`, of: [observation], body: { observation, signs: b.signs } });
}

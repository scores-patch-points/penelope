// penelope/organs/whom-talk.mjs — WHOM A PRONOUN SAID TO HER IN A TALK IS ON, AS A BELIEF OF HERS ON THE ONE LOG. A pronoun is an alias on loan (owner, 2026-12-23): it points at
// something in the talk first, and only through that at anyone. The reader (Panini reader/adapters/text/whom.js) says who is POSSIBLE for each third-person word, with a belief
// for each; it is handed the asker's talk so far as one text. Who it IS is hers to hold (whom-held.mjs does this for a text she reads; this is the same call for a talk, written
// on the talk's own log beside her beliefs about intent, so that janus can reason over the one meant and rest its answer on this entry).
//   whom_in_talk (REC·Figure)  { observation, record, key, word, kind, many, possible: [{ word, belief, at }], standing, to, line, by }
//     held      the first choice is over the reader's own line (handed in: Panini tables/whom.json): she takes the word as that one
//     leaning   it is under the line but outweighs every rival together: she takes it as that one AS A GUESS, and whoever reasons from it must say so
//     open      neither: the word stays "they"; every possible one is kept and nothing is drawn from it
//     many      the word may stand for more than one (the reader's kind "they"): nobody is chosen here; every possible one is kept for whoever reasons to try
// TWO NAMINGS SPELLED ALIKE IN ONE TALK ARE TAKEN AS ONE (janus follows.mjs declares the same): their beliefs are added. A newer entry for the same word rests on the one it
// takes the place of; nothing is erased. Nothing here reads a word: the forms are compared with each other, never with a list.
// TYPED GAPS: a telling by the asker ("no, I meant Tom") is not read yet (whom-held.mjs tellWhom is the pattern); "outweighs every rival together" is hand-set, not measured.
export const WHOM_TALK_KINDS = Object.freeze({ whom_in_talk: "REC·Figure" });
const fold = (s) => String(s ?? "").toLocaleLowerCase();

/** believeWhom(word, { line }) -> { standing, to, many, possible } from one of the reader's whom words: { word, kind, possible: [{ word, at, belief }] } */
export function believeWhom(w, { line = null } = {}) {
  const by = new Map(); for (const p of w.possible ?? []) { const k = fold(p.word), x = by.get(k) ?? { word: p.word, belief: 0, at: [] }; x.belief += p.belief; x.at.push(p.at?.[0] ?? null); by.set(k, x); }
  const possible = [...by.values()].map((x) => ({ ...x, belief: +x.belief.toFixed(4) })).sort((a, b) => b.belief - a.belief || (a.word < b.word ? -1 : 1)), many = w.kind === "they";
  if (many) return { standing: "many", to: null, many, possible };
  const top = possible[0] ?? null, rest = possible.slice(1).reduce((a, x) => a + x.belief, 0);
  const standing = !top ? "open" : line != null && top.belief >= line ? "held" : top.belief > rest ? "leaning" : "open";
  return { standing, to: standing === "open" ? null : top.word, many, possible };
}

/** noteWhom(P, h, { observation, record, key, word, line }) -> the entry woven, or null when the belief is the one already held for that word */
export function noteWhom(P, h, { observation, record = 0, key, word, line = null }) {
  for (const [kind, cell] of Object.entries(WHOM_TALK_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const b = believeWhom(word, { line }), addr = `whom_in_talk:${observation}:${record}:${key}`, prior = P.entries(h).filter((e) => e.kind === "whom_in_talk" && e.addr === addr).at(-1) ?? null;
  const body = { observation, record, key, word: word.word, kind: word.kind, ...b, line, by: "panini whom.js gave who is possible; penelope whom-talk.mjs holds whom it is taken for" };
  if (prior && JSON.stringify([prior.body.standing, prior.body.to, prior.body.possible]) === JSON.stringify([body.standing, body.to, body.possible])) return null;
  return P.weave(h, { cell: WHOM_TALK_KINDS.whom_in_talk, kind: "whom_in_talk", addr, of: [observation, ...(prior ? [prior.id] : [])], body });
}

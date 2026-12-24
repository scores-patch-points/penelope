// penelope/organs/heard.mjs — WHAT SHE TOOK A WORD SHE NEVER MET FOR IS A BELIEF OF HERS (the owner, 2026-12-24: guesses are kept on the log "until the Penelope belief of intent can land", and "I remember
// each of what I thought it was"). The reader only weighs what such a word may be and keeps every guess beside what was typed (a record's `second`: another reading, its changes, each with all that was tried). Here she
// takes that reading up, or does not. It is decided before the saying is logged and carried on its record (`taken`), so whoever reads the log reasons from one meaning; the entry says it and keeps every guess. What was typed is
// never written over.
// SIGNS, one count each, for each word she takes for another:
//   listed     a dictionary lists it as a form of that word        fitted   its pieces most likely stand for that word        near     it is one slip of the hand from that word
// STATE, by the test her other beliefs pass: held where it survives removing any one sign, waiting on a single one. She acts on a waiting one and says what she took the word for, so that whoever said it can put her right.
// NOT DONE: being put right ("no, I meant ...") is not read yet; how the same teller says other words is no sign yet; a word the reader left unsettled is left as typed.
export const HEARD_KINDS = Object.freeze({ heard: "REC·Figure" });

/** believeHeard(record) -> { took: [{ from, to, state, signs, tried }], text, meaning } or null, where the reader offered no other reading or gave it no meaning */
export function believeHeard(record) {
  const s = record?.second; if (!s?.guess || !s.meaning?.nodes?.length || !s.changes?.length) return null;
  const took = s.changes.map((c) => { const best = c.tried?.find((x) => x.form === c.to), signs = []; if (best?.listed) signs.push("listed"); else if (best && c.tried[0] === best) signs.push("fitted"); if (c.near) signs.push("near"); return { from: c.from, to: c.to, at: c.at, state: signs.length > 1 ? "held" : "waiting", signs, tried: c.tried ?? [] }; });
  return { took, text: s.text ?? null, meaning: s.meaning };
}

/** noteHeard(P, h, { observation, record, belief }) -> the entry. One address for each saying's sentence: a later taking supersedes the earlier, which stays to be read */
export function noteHeard(P, h, { observation, record, belief }) {
  for (const [kind, cell] of Object.entries(HEARD_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  return P.weave(h, { cell: HEARD_KINDS.heard, kind: "heard", addr: `heard:${observation}:${record}`, of: [observation], body: { observation, record, took: belief.took, text: belief.text } });
}

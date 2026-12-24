// penelope/organs/whom-held.mjs: WHOM A PRONOUN IS ON, HELD WITH ITS RIVALS. The reader (Panini whom.js, a read's `whom`) gives what is POSSIBLE for each word, and how much. Who it IS cannot always be reasoned
// out (owner, 2026-12-23), so it is a belief of hers, on the log, open to being told otherwise, never erased.
//   penelope.whom  (REC·Figure)  one entry per word whose call is new or changed: { doc, holder, at: [a, b], word, kind, possible: [{ id, word, belief }], standing: "held" | "open" | "told", to: id | null, by }
//     held   the reader's first choice is over its line       open   it is not: she speaks of them as "they", and every rival is kept        told   a named source said; the latest telling stands
// A newer entry rests on the one it takes the place of. A fresh read moves a held or an open call, never a told one.
// A CORRECTION MOVES THAT ONE WORD. Moving the others with it, or reopening all of them on the whole text, was tried and fell short of its bar (first choice right .548 to .552 and .706 to .712, together z 1.3;
// other words fixed / broken by one telling 27 / 15): eval/whom-held. TYPED GAP: tellings are not weighed against each other, and someone's own word about what they go by has no greater standing here yet.
export const KIND = "penelope.whom", WRITER = "penelope";
const open = (P, dir) => { const h = P.open("reading", { dir, writer: WRITER }); if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: "REC·Figure" } }); return h; };
const addrOf = (doc, at) => `whom:${doc}:${at[0]}`, bodyOf = (b) => JSON.stringify([b.standing, b.to, b.kind, b.possible.map((p) => [p.id, p.belief])]);
/** newest entry of each word of a document, by address */
export const newestWhom = (P, h, doc) => { const m = new Map(); for (const e of P.entries(h)) if (e.kind === KIND && e.body.doc === doc && !(m.get(e.addr)?.at > e.at)) m.set(e.addr, e); return m; };

/** holdWhom({ P, dir, doc }, words) -> { added, unchanged, told }: words = the reader's whom.words. What a source has told stands */
export function holdWhom({ P, dir, doc }, words) {
  const h = open(P, dir), have = newestWhom(P, h, doc), batch = []; let unchanged = 0, told = 0;
  for (const w of words) {
    const addr = addrOf(doc, w.at), prior = have.get(addr); if (prior?.body.standing === "told") { told++; continue; }
    const body = { doc, holder: WRITER, at: w.at, word: w.word, kind: w.kind, possible: w.possible.map(({ id, word, belief }) => ({ id, word, belief })), standing: w.say ? "held" : "open", to: w.say ?? null, by: null };
    if (prior && bodyOf(prior.body) === bodyOf(body)) { unchanged++; continue; } batch.push({ cell: "REC·Figure", kind: KIND, addr, of: prior ? [prior.id] : [], body });
  }
  if (batch.length) P.weaveMany(h, batch); return { added: batch.length, unchanged, told };
}
/** tellWhom({ P, dir, doc }, { at, to, by }) -> the entry. `to` is a being's id, or null: nobody she was offered. Its rivals and their beliefs stay on it, and what it takes the place of stays on the log */
export function tellWhom({ P, dir, doc }, { at, to = null, by }) {
  if (typeof by !== "string" || !by) throw new Error("a correction names who told it");
  const h = open(P, dir), prior = newestWhom(P, h, doc).get(addrOf(doc, at)); if (!prior) throw new Error("no call is held for that word: hold the reading first");
  return P.weave(h, { cell: "REC·Figure", kind: KIND, addr: prior.addr, of: [prior.id], body: { ...prior.body, standing: "told", to, by } });
}
/** whomHeld({ P, dir, doc }) -> Map(start of the word -> { to, standing, by, possible, before }) as the log stands; to null: say "they". before = how many calls it took the place of */
export function whomHeld({ P, dir, doc }) {
  const h = P.open("reading", { dir, writer: WRITER }), n = new Map(); for (const e of P.entries(h)) if (e.kind === KIND && e.body.doc === doc) n.set(e.addr, (n.get(e.addr) ?? 0) + 1);
  return new Map([...newestWhom(P, h, doc).values()].map(({ addr, body: b }) => [b.at[0], { to: b.to, standing: b.standing, by: b.by, possible: b.possible, before: n.get(addr) - 1 }]));
}

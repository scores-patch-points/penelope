// penelope/organs/whom-held.mjs: WHOM A PRONOUN IS ON, HELD WITH ITS RIVALS. The reader (Panini whom.js, a read's `whom`) gives what is POSSIBLE for each word, and how much. Who it IS cannot always be reasoned
// out (owner, 2026-12-23), so it is a belief of hers, on the log, open to being told otherwise, never erased.
//   penelope.whom  (REC·Figure)  one entry per word whose call is new or changed: { doc, holder, at: [a, b], word, kind, possible: [{ id, word, belief }], standing: "held" | "open" | "told", to: id | null, by }
//     held   the reader's first choice is over its line       open   it is not: she speaks of them as "they", and every rival is kept        told   a named source said; the latest telling stands
// A newer entry rests on the one it takes the place of. A fresh read moves a held or an open call, never a told one.
// A CORRECTION MOVES THAT ONE WORD. Moving the others with it, or reopening all of them on the whole text, was tried and fell short of its bar (first choice right .548 to .552 and .706 to .712, together z 1.3;
// other words fixed / broken by one telling 27 / 15): eval/whom-held. TYPED GAP: tellings are not weighed against each other, and someone's own word about what they go by has no greater standing here yet.
// The reader's words come to her on the log, as its entry `panini.text_whom { doc, words }` (doc = the sha256 of the text's bytes; Panini's chain/whom.mjs writes it). By hand:
//   node organs/whom-held.mjs <logdir> hold <textfile>                               take up the reader's newest entry for this text, hold every call, show them
//   node organs/whom-held.mjs <logdir> tell <textfile> <n> <id|none> <who says so>   the n-th word is on <id>, by a named source; the call before it stays on the log
//   node organs/whom-held.mjs <logdir> show <textfile>                               what stands. Where it shows "they", nobody is named
// env: PHAROS_LIB (the log library's module)
import { readFileSync, realpathSync } from "node:fs"; import { createHash } from "node:crypto"; import { resolve } from "node:path"; import { fileURLToPath } from "node:url";
export const KIND = "penelope.whom", READ = "panini.text_whom", WRITER = "penelope";
const open = (P, dir) => { const h = P.open("reading", { dir, writer: WRITER }); if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: "REC·Figure" } }); return h; };
const addrOf = (doc, at) => `whom:${doc}:${at[0]}`, bodyOf = (b) => JSON.stringify([b.standing, b.to, b.kind, b.possible.map((p) => [p.id, p.belief])]);
/** newest entry of each word of a document, by address */
export const newestWhom = (P, h, doc) => { const m = new Map(); for (const e of P.entries(h)) if (e.kind === KIND && e.body.doc === doc && !(m.get(e.addr)?.at > e.at)) m.set(e.addr, e); return m; };

/** holdWhom({ P, dir, doc, from }, words) -> { added, unchanged, told }: words = the reader's whom.words; from = the id of the reader's entry they came in, which each call then rests on. What a source has told stands */
export function holdWhom({ P, dir, doc, from = null }, words) {
  const h = open(P, dir), have = newestWhom(P, h, doc), batch = []; let unchanged = 0, told = 0;
  for (const w of words) {
    const addr = addrOf(doc, w.at), prior = have.get(addr); if (prior?.body.standing === "told") { told++; continue; }
    const body = { doc, holder: WRITER, at: w.at, word: w.word, kind: w.kind, possible: w.possible.map(({ id, word, belief }) => ({ id, word, belief })), standing: w.say ? "held" : "open", to: w.say ?? null, by: null };
    if (prior && bodyOf(prior.body) === bodyOf(body)) { unchanged++; continue; } batch.push({ cell: "REC·Figure", kind: KIND, addr, of: [...(from ? [from] : []), ...(prior ? [prior.id] : [])], body });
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
/** holdFromLog({ P, dir, doc }) -> holdWhom's count, from the reader's newest entry for the text; a refusal when the reader has written none, or wrote that it could not read it */
export function holdFromLog({ P, dir, doc }) {
  const e = P.entries(P.open("reading", { dir, writer: WRITER })).filter((x) => x.kind === READ && x.body.doc === doc).reduce((a, x) => (a?.at > x.at ? a : x), null);
  if (!e) throw new Error(`the reader has written no ${READ} for this text on the log`); if (!e.body.words) throw new Error(`the reader could not say: ${(e.body.gaps ?? []).join(", ") || "no gap named"}`);
  return holdWhom({ P, dir, doc, from: e.id }, e.body.words);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [dirArg, verb, file, ...rest] = process.argv.slice(2), refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dirArg || !["hold", "tell", "show"].includes(verb) || !file) refuse("usage: node organs/whom-held.mjs <logdir> hold|tell|show <textfile> [n id|none who]");
  if (!process.env.PHAROS_LIB) refuse("set PHAROS_LIB to the log library's module");
  const P = (await import("./outside.mjs")).pharos, bytes = readFileSync(file), text = bytes.toString("utf8"), at = { P, dir: resolve(dirArg), doc: createHash("sha256").update(bytes).digest("hex") };
  const held = () => [...whomHeld(at)].sort((a, b) => a[0] - b[0]), wordAt = (i) => text.slice(i).split(/[\s,.;:!?]/, 1)[0];   // regex-ok: only to print the word that stands at an address
  try {
    if (verb === "hold") console.log(JSON.stringify(holdFromLog(at)));
    if (verb === "tell") { const [n, to, ...who] = rest, c = held()[Number(n) - 1]; if (!c || !to || !who.length) refuse("say which word (its number in show), whom it is on (an id, or none), and who says so"); if (to !== "none" && !/^at:\d+$/.test(to)) refuse("an id looks like at:0"); tellWhom(at, { at: [c[0]], to: to === "none" ? null : to, by: who.join(" ") }); }   // regex-ok: an id of ours, not language
  } catch (e) { refuse(e.message); }
  for (const [i, [s, c]] of held().entries()) { const before = text.slice(Math.max(0, s - 25), s).replace(/\s+/g, " "), on = c.to ? `${wordAt(Number(c.to.slice(3)))} (${c.to})` : "they", rivals = c.possible.slice(0, 3).map((p) => `${p.word} ${p.id} ${p.belief}`).join(", ");   // regex-ok: printing
    console.log(`${i + 1}. ${before}[${wordAt(s)}] -> ${on}, ${c.standing}${c.by ? ` by ${c.by}` : ""}${c.before ? `, ${c.before} earlier kept` : ""} | ${rivals}`); }
}

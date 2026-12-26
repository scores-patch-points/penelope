// study.mjs — WHAT THE SCRIPTS BESIDE IT ASK THE OTHER PARTS, ON THE LOG (owner, 2026-12-25: "repos should never call each other and all just write to an instances shared pharos"). Learning who is who,
// and scoring it against a marked corpus, needs the reader's trees and labels, khôra's word on who takes part and janus's on who may be whom. Each is an ask on the study's log; the part's own step answers it:
//   penelope.to_score    → panini.scored      Panini  scripts/gold-asked.mjs <logdir> --stay
//   penelope.to_perceive → khora.perceived    khora   spine/asked-step.mjs <logdir> --stay
//   penelope.to_cut      → janus.cut          janus   native/organs/asked-cut.mjs <logdir> --stay
// They are started by whoever runs the study: the hub's `node study.mjs <logdir> -- node eval/who/<script>.mjs …` starts the three and then the script. An ask waits for its answer; none within WHO_WAIT seconds
// (600 where it is not said) is refused by the name of the step that was silent. No step's code is loaded here.
// env: PHAROS_LIB (the log library's module) or PHAROS_REPO (its checkout), KHORA_READING_LOG (the study's log folder). No default.
// TYPED: every ninth training document is held out of learning (index % 9 == 4).
import fs from "node:fs"; import path from "node:path"; import { gunzipSync, gzipSync } from "node:zlib"; import { pathToFileURL } from "node:url";
export const need = (n) => { const v = process.env[n]; if (!v) throw new Error(`set ${n}`); return v; };
export const dir = path.resolve(need("KHORA_READING_LOG")), P = await import(process.env.PHAROS_LIB ? (process.env.PHAROS_LIB.startsWith("file:") ? process.env.PHAROS_LIB : pathToFileURL(path.resolve(process.env.PHAROS_LIB)).href) : pathToFileURL(path.join(need("PHAROS_REPO"), "lib/pharos.mjs")).href);
export const WHO = ["third", "speech", "noun"], heldOut = (n) => n % 9 === 4;
const STEPS = { panini: { log: "scored", kind: "penelope.to_score", cell: "EVA·Figure", answer: "panini.scored", step: "scripts/gold-asked.mjs", zip: true }, khora: { log: "perceived", kind: "penelope.to_perceive", cell: "INS·Figure", answer: "khora.perceived", step: "spine/asked-step.mjs" }, janus: { log: "cut", kind: "penelope.to_cut", cell: "SEG·Figure", answer: "janus.cut", step: "native/organs/asked-cut.mjs" } };
const still = new Int32Array(new SharedArrayBuffer(4)), WAIT = 1000 * Number(process.env.WHO_WAIT ?? 600);
const opened = (S) => { if (!S.h) { S.h = P.open(S.log, { dir, writer: "penelope", members: false }); if (!P.hasKind(S.h, S.kind)) P.weave(S.h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${S.kind}`, body: { name: S.kind, cell: S.cell } }); } return S.h; };
/** `upTo`: the newest entry of the reading log, for an ask whose answer depends on what stands there, so that asking again after it has changed is another ask. */
const standing = () => P.entries(P.open("reading", { dir, writer: "penelope" })).at(-1)?.id ?? null;
/** ask(part, list, as) → what the part's step answered, one for each of the list, in its order. An answer that says why not is an error here: a study never goes on without what it asked for */
export function ask(part, list, as = null, upTo = null) {
  const S = STEPS[part], h = opened(S), pack = S.zip ? gzipSync : (b) => b, unpack = S.zip ? gunzipSync : (b) => b, body = { ...(as ? { as } : { within: null }), ...(upTo ? { upTo } : {}), n: list.length, asks: P.putBlob(h, pack(Buffer.from(JSON.stringify(list)))) };
  const id = P.weave(h, { cell: S.cell, kind: S.kind, addr: `${S.kind}:${body.asks}`, body }).id, until = Date.now() + WAIT;
  for (let nap = 2; ; nap = Math.min(50, nap * 1.2)) {
    const all = P.entries(h); let a = null; for (let i = all.length - 1; i >= 0 && !a; i--) if (all[i].kind === S.answer && all[i].by === part && all[i].body.ask === id) a = all[i];
    if (a) { if (a.body.refused) throw new Error(`${part} refused${as ? ` "${as}"` : ""}: ${a.body.refused}`); return JSON.parse(unpack(P.getBlob(h, a.body.answers)).toString("utf8")).map((x) => { if (x.gap) throw new Error(`${part} did not answer one${as ? ` "${as}"` : ""}: ${x.gap}`); return x.v; }); }
    if (Date.now() > until) throw new Error(`no answer on this log: is ${part}'s ${S.step} standing on it?`); Atomics.wait(still, 0, 0, nap);
  }
}
const SOME = 24;
/** many asks in lots, so no one entry holds a whole corpus, and no one wait stands for all of it */
export const lots = (part, list, as, some = SOME) => { const out = []; for (let i = 0; i < list.length; i += some) out.push(...ask(part, list.slice(i, i + some), as)); return out; };
const plain = (sentences) => sentences.map(({ order, rows }) => ({ order, rows })), bare = (L) => ({ sentences: plain(L.sentences), mentions: L.mentions });

/** study(corpus) → everything the scripts ask about one marked corpus */
export function study(corpus, { classes = false } = {}) {
  const english = !corpus.includes("Greek"), stem = english ? "eng" : "grc", files = new Map(), kinds = new Map(); // regex-ok: a corpus folder name
  /** the reader's kāraka labels on every sentence that has none yet */
  function label(layersOrSentences) { const todo = layersOrSentences.flatMap((x) => (x.sentences ? x.sentences : [x])).filter((s) => !s.labelled), out = []; for (let i = 0; i < todo.length; i += 400) out.push(...ask("panini", [{ stem, sentences: todo.slice(i, i + 400).map((s) => s.rows) }], "labels")[0]); todo.forEach((s, i) => { s.labelled = out[i]; });
    if (classes) { const words = [...new Set(todo.flatMap((s) => s.rows.filter((r) => r.upos === "NOUN").map((r) => String(r.lemma ?? "").toLowerCase())))].filter((w) => !kinds.has(w)); if (words.length) ask("panini", words, "classes").forEach((c, i) => kinds.set(words[i], c ?? undefined)); }
    return layersOrSentences; }
  const nounClass = classes ? (w) => { if (!kinds.has(w)) kinds.set(w, ask("panini", [w], "classes")[0] ?? undefined); return kinds.get(w); } : null;
  /** documents(split) → { file, parsedBy, documents }: each { head, sents, trees, rows, at: how it is named in an ask } */
  function documents(split) { if (!files.has(split)) { const f = ask("panini", [{ corpus, split }], "documents")[0]; f.documents.forEach((d, n) => { d.at = { corpus, split, n }; }); files.set(split, f); } return files.get(split); }
  /** a document's sentences as the learning sees them: the corpus's own trees, or another parser's reading of the same text where the reader was handed one */
  const rowsOf = (d) => d.rows ?? d.trees;
  /** khôra's mentions by her own rule, for each list of sentences */
  const own = (lists) => lots("khora", lists.map((s) => ({ sentences: plain(s) }))).map((x) => x.mentions);
  const wide = (lists) => { const mine = own(lists); return lots("panini", lists.map((s, i) => ({ sentences: plain(s), own: mine[i] })), "wide"); };
  /** her mentions as a layer has them */
  const asLayer = (list, tag, sentences = null) => { const rows = sentences && new Map(sentences.map((s) => [s.order, new Map(s.rows.map((r) => [r.id, r]))])); return list.map((m, k) => { const r = rows?.get(m.order).get(m.id); return { entry: `${tag}:${k}`, order: m.order, row: String(m.id), kind: m.kind, person: m.person, number: m.number, gender: m.gender, ...(r?.end != null ? { start: r.start, end: r.end } : {}) }; }); };
  const marked = (m) => ({ gold: new Map(m.gold), ent: new Map(m.ent), tokenOf: new Map(m.tokenOf) });
  /** marks([{ d, L }]) → for each { gold, ent, tokenOf }: which gold being each mention of the layer is */
  const marks = (pairs) => lots("panini", pairs.map(({ d, L }) => ({ document: d.at, layer: bare(L) })), "marks").map(marked);
  /** trainLayers(mentionsOf) → the training documents as layers over the corpus's own trees, with the gold; mentionsOf: `own` or `wide` */
  function trainLayers(by = own) { const docs = documents("train").documents, found = by(docs.map((d) => d.trees)), layers = docs.map((d, n) => ({ sentences: d.trees, mentions: asLayer(found[n], n) })); label(layers); const m = marks(layers.map((L, n) => ({ d: docs[n], L }))); return layers.map((L, n) => ({ L, ...m[n] })); }
  /** logged(split) → { docs, file, source }: what khôra and janus have on the log of a split's documents, beside the gold */
  function logged(split) { const { file, source, documents: D } = ask("panini", [{ corpus, split }], "layers", standing())[0], gdocs = documents(split).documents, docs = D.map((x) => { const L = { ...x.layer, links: x.links, linkEntry: new Map(x.links.map((l) => [`same:${l.from}~${l.to}`, l.entry])) }; return { doc: x.doc, L, ...marked(x), gdoc: gdocs[x.n] }; }); label(docs.map((x) => x.L)); return { docs, file, source }; }
  /** janus's answer for a layer: { links, offered(who) }; asked once for a layer and a reach */
  const answers = new WeakMap(), asked = (L, reach) => { const m = answers.get(L) ?? answers.set(L, new Map()).get(L); if (!m.has(reach)) { const a = ask("janus", [{ layer: P.putBlob(opened(STEPS.janus), Buffer.from(JSON.stringify(bare(L)))), reach }], "mentions")[0]; m.set(reach, { links: a.links, offered: new Map(a.offered) }); } return m.get(reach); };
  const offered = (L, { reach, who = "third" }) => asked(L, reach).offered.get(who), linksIn = (L, reach) => asked(L, reach).links;
  /** written(L, doc, reach) → the same for a document that stands on the log; janus also writes there what each mention may be */
  const written = (doc, reach) => ask("janus", [{ doc, reach }], "mentions", standing())[0];
  /** linked(of, { agreement, possible, write }) → { links, unbound, possible?, wrote? }: janus's links with the reader's presence rung among them. She lays the document out, the reader says what each anaphor points at, and janus
   *  makes the links of it: three asks. of: { doc } (one that stands on the log) or { L }, and written: true for the written mentions alone. write: "links" | "possible", what janus also writes there of a `doc` */
  function linked({ doc = null, L = null, written = false }, { agreement = true, possible = false, write = null } = {}) {
    const of = { ...(doc ? { doc } : { layer: P.putBlob(opened(STEPS.janus), Buffer.from(JSON.stringify(bare(L)))) }), written, agreement }, upTo = doc ? standing() : null, posed = ask("janus", [of], "posed", upTo)[0], { rung, dials, ...pointed } = ask("panini", [{ posed, candidates: possible }], "pointed")[0]; if (possible && pointed.gap) throw new Error(`the reader does not say what an anaphor may be: ${pointed.gap}`);
    return ask("janus", [{ ...of, pointed, rung, dials, write }], "linked", upTo)[0]; }
  /** the habit of which words are mentions, as the reader learns it from documents ([{ d, sentences }]) */
  function admission(list) { const mine = own(list.map((x) => x.sentences)); return admits(ask("panini", [{ documents: list.map((x, i) => ({ document: x.d.at, sentences: plain(x.sentences), own: mine[i] })) }], "learned")[0]); }
  function admits(saved) { let id = null; const ways = { saved: () => saved, many(lists) { id ??= P.putBlob(opened(STEPS.panini), gzipSync(Buffer.from(JSON.stringify(saved)))); const mine = own(lists.map((x) => x.sentences)); return lots("panini", lists.map((x, i) => ({ habit: id, sentences: plain(x.sentences), own: mine[i], tag: x.tag })), "admitted"); }, admit: (sentences, tag) => ways.many([{ sentences, tag }])[0] }; return ways; }
  const widened = (L) => ({ sentences: L.sentences, mentions: ask("panini", [{ layer: bare(L) }], "widened")[0] });
  /** conll(gold, lines, out) → the stand-in scorer's number; the system file is kept at `out`. gold: a split's name, or the lines of a gold file */
  const conll = (gold, lines, out) => { fs.writeFileSync(out, lines.join("\n") + "\n"); return ask("panini", [{ gold: Array.isArray(gold) ? gold : { corpus, split: gold }, system: lines }], "scored")[0]; };
  /** measures(split, lines, out) → every measure of the stand-in scorer: { conll, muc: { r, p, f1 }, ... } */
  const measures = (split, lines, out) => { fs.writeFileSync(out, lines.join("\n") + "\n"); return ask("panini", [{ gold: { corpus, split }, system: lines, all: true }], "scored")[0]; };
  /** the lines of a gold file that holds only these documents */
  const goldLines = (list) => list.flatMap((d) => [...d.head, ...d.sents.flatMap((g) => [...g.lines, ""])]);
  return { english, stem, label, nounClass, documents, rowsOf, own, wide, asLayer, marks, trainLayers, logged, offered, linksIn, written, linked, admission, admits, widened, conll, measures, goldLines };
}
/** what she measured, on the log */
export function measured(addr, body) { const ev = P.open("reading", { dir, writer: "penelope.eval" }); if (!P.hasKind(ev, "penelope.measure")) P.weave(ev, { cell: "DEF·Figure", kind: "kind", addr: "kind:penelope.measure", body: { name: "penelope.measure", cell: "EVA·Figure" } }); P.weave(ev, { cell: "EVA·Figure", kind: "penelope.measure", addr, body: { at: new Date().toISOString(), ...body } }); }
/** the newest entries of a kind on the reading log, by address */
export const newest = (h, kind, keep = () => true) => { const m = new Map(); for (const e of P.entries(h)) if (e.kind === kind && keep(e) && !(m.get(e.addr)?.at > e.at)) m.set(e.addr, e); return m; };
/** layerAt(h, doc) → one document as it stands on the log: khôra's sentences with the reader's rows, and the mentions she holds possible, in reading order. What was taken back, and what was seen in a sentence taken back, is left out */
export function layerAt(h, doc) {
  const all = P.entries(h), gone = P.takenBack(all), under = `sha256:${doc}#s`, live = all.filter((e) => e.addr.startsWith(under) && !gone.has(e.id)), dropped = new Set(all.filter((e) => e.kind === "khora.sentence" && gone.has(e.id)).map((e) => e.id));
  const latest = (kind) => { const m = new Map(); for (const e of live) if (e.kind === kind && !e.of.some((id) => dropped.has(id)) && !(m.get(e.addr)?.at > e.at)) m.set(e.addr, e); return [...m.values()].map((e) => ({ e, order: parseInt(e.addr.slice(under.length), 10) })); };
  const sentences = latest("khora.sentence").map(({ e, order }) => ({ order, id: e.id, rows: JSON.parse(P.getBlob(h, e.body.rows).toString("utf8")) }));
  const mentions = latest("khora.mention").filter(({ e }) => e.body.standing === "possible").map(({ e, order }) => ({ entry: e.id, order, row: e.addr.slice(e.addr.lastIndexOf("t", e.addr.lastIndexOf(":")) + 1, e.addr.lastIndexOf(":")), ...e.body }));
  return { sentences: sentences.sort((a, b) => a.order - b.order), mentions: mentions.sort((a, b) => a.order - b.order || +a.row - +b.row) };
}

// penelope/organs/talk-referents.mjs — A TALK IS ONE WORK (owner, 2026-12-28). Each sentence of a saying is perceived as a text of its own, so her referents (entity.mjs) stop at the sentence. Here the whole talk of
// one giver is folded by the same fold (entity.mjs entitiesOf): every mention khora admitted, in the order the talk was said, and for every word that could point back (he, it, the man, a name said again) the
// weights the reader wrote for the whole talk (panini.word_links with that source: chain/saying-read.mjs `given`). A word is joined only where one referent holds more than half; no word is compared with a word
// here. Referents of different works are not touched: that is penelope.standing's.
//   penelope.talk_referents (REC·Figure)  { source, table, referents: { place: referent id }, held: [{ mention, referent, share }], gaps }
// TYPED GAP: what is offered to a word is what the reader listed (janus offers within a sentence only). With no weights on the log, each mention stands on its own.
import { entitiesOf, layerIn, whereOf } from "./entity.mjs";
export const KIND = "penelope.talk_referents", CELL = "REC·Figure", NO_WEIGHTS = "no_reading_of_the_whole_talk_so_no_mention_is_joined_across_sentences";

export function holdTalk({ P, dir, source }) {
  const h = P.open("reading", { dir, writer: "penelope" }), all = P.entries(h), gone = P.takenBack(all);
  // the order the reader set the talk down in: the observations of this giver as they stand on the log
  const records = [], at = []; for (const o of all) if (o.kind === "observation" && o.by === "khora" && o.body.source === source && !gone.has(o.id) && Array.isArray(o.body.records)) o.body.records.forEach((_, i) => at.push({ doc: o.body.doc, order: i }));
  const layers = new Map(), layer = (d) => layers.get(d) ?? layers.set(d, layerIn(P, h, d)).get(d), placeOf = new Map(), mentions = [];
  at.forEach(({ doc, order }, n) => { for (const m of layer(doc).mentions.filter((x) => x.order === order)) { mentions.push({ ...m, order: n }); placeOf.set(`${n}:${m.row}:${m.kind}`, m.place); } });
  const read = all.filter((e) => e.kind === "panini.word_links" && e.body.source === source && !gone.has(e.id)).at(-1), bytes = read ? P.getBlob(h, read.body.links) : null;
  const offers = new Map(), weights = new Map();
  for (const w of bytes ? JSON.parse(bytes.toString("utf8")) : []) { const p = placeOf.get(`${w.s}:${w.row}:${w.kind ?? "written"}`); if (!p) continue;
    offers.set(p, { candidates: [] }); weights.set(p, { offered: (w.possible ?? []).map((c) => ({ to: placeOf.get(`${c.s}:${c.row}:${c.kind ?? "written"}`) ?? null, belief: c.belief })), nothing: w.nothing }); }
  const F = entitiesOf({ mentions, links: [], offers }, weights), referents = Object.fromEntries([...F.loans].map(([p, l]) => [p, l.referent]));
  const held = [...F.loans].filter(([, l]) => l.basis === "held").map(([mention, l]) => ({ mention, referent: l.referent, share: Math.round(l.weight * 1e4) / 1e4 }));
  const body = { source, table: read?.body.table ?? null, referents, held, gaps: bytes ? [] : [NO_WEIGHTS] };
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const addr = `talk_referents:${source}`, prior = all.filter((e) => e.kind === KIND && e.addr === addr).at(-1);
  if (!prior || P.canonical(prior.body) !== P.canonical(body)) P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [...(read ? [read.id] : []), ...(prior ? [prior.id] : [])] });
  return body;
}

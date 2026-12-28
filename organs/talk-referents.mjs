// penelope/organs/talk-referents.mjs — A TALK IS ONE WORK (owner, 2026-12-28). Each sentence of a saying is perceived as a text of its own, so her referents (entity.mjs) stop at the sentence. Here each saying ADDS
// its own mentions to the talk's referents, and only those: what was said before stays as she held it, and nothing of it is written again (the log grows with what was said). For every new word that could point
// back (he, it, the man, a name said again) the reader has weighed every earlier mention of the talk (panini.talk_links); she joins it, as entity.mjs does, only where one referent holds more than half. No word is
// compared with a word here. Referents of different works are not touched: that is penelope.standing's.
//   penelope.talk_referents (REC·Figure)  { source, saying, table, referents: { new place: referent id }, held: [{ mention, referent, share }], gaps }   resting on the earlier ones it joins to
// TYPED GAPS: an earlier join is not revised by what is said later. What is offered to a word is what the reader listed. With no weights on the log, each mention stands on its own.
import { idOf, layerIn } from "./entity.mjs";
export const KIND = "penelope.talk_referents", CELL = "REC·Figure", NO_WEIGHTS = "what_the_new_words_point_back_to_was_not_weighed";

/** the new mentions of a saying joined to the talk's referents — pure. `mentions`: places in the order said; `weights`: Map place → [{ to: place | null, belief }]; `held`: Map place → referent, from before */
export function joinNew({ mentions, weights, held }) {
  const referents = {}, joins = [], of = (p) => held.get(p) ?? referents[p];
  for (const place of mentions) {
    const share = new Map(); for (const c of weights.get(place) ?? []) { const r = c.to == null ? null : of(c.to); if (r) share.set(r, (share.get(r) ?? 0) + c.belief); }
    const top = [...share].sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] > 0.5) { referents[place] = top[0]; joins.push({ mention: place, referent: top[0], share: Math.round(top[1] * 1e4) / 1e4 }); } else referents[place] = idOf(place);
  }
  return { referents, held: joins };
}

export function holdTalk({ P, dir, source, saying }) {
  const h = P.open("reading", { dir, writer: "penelope" }), all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id));
  if (live.some((e) => e.kind === KIND && e.body.saying === saying)) return null;
  const reads = new Set(live.filter((e) => e.kind === "panini.sentence_read" && e.body.saying === saying).map((e) => e.id)), heldText = new Set(live.filter((e) => e.kind === "held_text" && (e.of ?? []).some((id) => reads.has(id))).map((e) => e.id));
  const mine = live.filter((e) => e.kind === "observation" && e.by === "khora" && heldText.has(e.body.held));
  const earlier = live.filter((e) => e.kind === KIND && e.body.source === source), held = new Map(earlier.flatMap((e) => Object.entries(e.body.referents)));
  const link = live.filter((e) => e.kind === "panini.talk_links" && e.body.saying === saying).at(-1), place = (x) => `sha256:${x.doc}#s${x.order}t${x.row}:${x.kind}`;
  const weights = new Map((link?.body.words ?? []).map((w) => [place(w.at), w.possible.map((c) => ({ to: place(c), belief: c.belief }))]));
  const mentions = [...new Set(mine.flatMap((o) => layerIn(P, h, o.body.doc).mentions.map((m) => m.place)))].filter((p) => !held.has(p));
  if (!mentions.length) return null;
  const F = joinNew({ mentions, weights, held }), joined = new Set(F.held.map((x) => x.referent));
  const body = { source, saying, table: link?.body.table ?? null, ...F, gaps: link || !earlier.length ? [] : [NO_WEIGHTS] };
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  P.weave(h, { cell: CELL, kind: KIND, addr: `talk_referents:${saying}`, body, of: [...mine.map((o) => o.id), ...(link ? [link.id] : []), ...earlier.filter((e) => Object.values(e.body.referents).some((r) => joined.has(r))).map((e) => e.id)] });
  return body;
}

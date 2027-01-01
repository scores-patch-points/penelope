// penelope/organs/talk-referents.mjs — A TALK IS ONE WORK (owner, 2026-12-28). Each sentence of a saying is perceived as a text of its own, so her referents (entity.mjs) stop at the sentence. Here each saying ADDS
// its own mentions to the talk's referents, and only those: what was said before stays as she held it, and nothing of it is written again (the log grows with what was said). For every new word that could point
// back (he, it, the man, a name said again) the reader has weighed every earlier mention of the talk (panini.talk_links); she joins it, as entity.mjs does, only where one referent holds more than half. No word is
// compared with a word here. Referents of different works are not touched: that is penelope.standing's.
// WHO IS SPEAKING is the sign no other referent can give: the saying names its speaker, and the reader says of each word its person and number and whether it is quoted. Outside a quotation, a word for one speaker
// ("I") is the one that speaker's earlier such words are on; their first stands on its own, whoever the weights liked; and "you" is never the one saying it. A word that says no number of the one meant ("my") goes by
// the weights. Measured on marked texts never learned from (English GUM, 79 documents): joins right 66.1 to 77.6%, 74.0 to 80.1% and, one voice only, 84.6 to 87.4%, with more right ones each time. Tried and refused:
// taking the winner away to see whether the word would settle on somebody else, and refusing every clash of person, gender or number.
//   penelope.talk_referents (REC·Figure)  { source, saying, table, speaker, voices: { speaker: referent of their "I" }, referents: { new place: referent id }, held: [{ mention, referent, share, by? }], firmer, gaps }   resting on the earlier ones it joins to
// GUESSES, AND A FIRMER SET. The reader's weights lean towards joining (`dare`). `referents` are her guesses and keep that lean. `firmer` { voices, referents, held } is a second set, kept beside them and joined
// only among itself, over the same beliefs with the lean taken out (the reader's `undared`): nearer the truth in most texts and still wrong about one time in eight (unopened English texts: guesses 80.5% right, firmer 87.5%, a fifth of the right ones lost; German, never learned from: 74.2 and 82.0%;
// Turkish, nine texts: 88.8 and 84.6%, worse), so not a certainty. Null where the reader did not say what it is without the lean, or did not for an earlier saying.
// TYPED GAPS: a speaker who was named before they first say "I" is not tied to that name; a talk where one asker's door is used by two people is heard as one speaker; an earlier join is not revised by what is said later. What is offered to a word is what the reader listed. With no weights on the log, each mention stands on its own.
import { idOf, layerIn } from "./entity.mjs"; import { between, sayingsWith } from "./between.mjs";
export const KIND = "penelope.talk_referents", CELL = "REC·Figure", NO_WEIGHTS = "what_the_new_words_point_back_to_was_not_weighed";

/** the new mentions of a saying joined to the talk's referents — pure. `mentions`: places in the order said; `weights`: Map place → [{ to: place | null, belief }]; `held`: Map place → referent, from before;
 *  `says`: Map place → { person, number, quoted }, `speaker` whose saying it is, `voices`: Map speaker → the referent of their own "I". With no speaker or nothing said of a word, the weights alone decide */
export function joinNew({ mentions, weights, held, says = new Map(), speaker = null, listener = null, voices = new Map() }) {
  const referents = {}, joins = [], mine = new Map(voices), of = (p) => held.get(p) ?? referents[p];
  for (const place of mentions) {
    const s = speaker == null ? null : says.get(place), told = s && !s.quoted;
    if (told && s.person === "1" && s.number === "Sing") {
      if (mine.has(speaker)) { referents[place] = mine.get(speaker); joins.push({ mention: place, referent: referents[place], share: 1, by: "speaker" }); } else mine.set(speaker, (referents[place] = idOf(place)));
      continue;
    }
    // "you", said to one person in a talk between others, is that person: the one their own "I" is on (between.mjs)
    if (told && listener != null && s.person === "2" && s.number !== "Plur") {
      if (mine.has(listener)) { referents[place] = mine.get(listener); joins.push({ mention: place, referent: referents[place], share: 1, by: "listener" }); } else mine.set(listener, (referents[place] = idOf(place)));
      continue;
    }
    const not = told && s.person === "2" ? mine.get(speaker) : null, share = new Map(); let out = 0;
    for (const c of weights.get(place) ?? []) { const r = c.to == null ? null : of(c.to); if (r && r === not) out += c.belief; else if (r) share.set(r, (share.get(r) ?? 0) + c.belief); }
    if (out && out < 1) for (const [r, v] of share) share.set(r, v / (1 - out)); // what the speaker's own "I" held is shared out again, "nobody yet" with the rest
    const top = [...share].sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] > 0.5) { referents[place] = top[0]; joins.push({ mention: place, referent: top[0], share: Math.round(top[1] * 1e4) / 1e4 }); } else referents[place] = idOf(place);
  }
  return { referents, held: joins, voices: mine };
}

/** one word's weights with the reader's lean taken out: "nobody yet" goes from `nothing` to `undared`, the rest share what is left as they did */
export const unleaned = ({ nothing, undared, possible }) => possible.map((c) => ({ ...c, belief: nothing < 1 ? (c.belief * (1 - undared)) / (1 - nothing) : 0 }));

export function holdTalk({ P, dir, source, saying }) {
  const h = P.open("reading", { dir, writer: "penelope" }), all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id));
  if (live.some((e) => e.kind === KIND && e.body.saying === saying)) return null;
  const reads = new Set(live.filter((e) => e.kind === "panini.sentence_read" && e.body.saying === saying).map((e) => e.id)), heldText = new Set(live.filter((e) => e.kind === "held_text" && (e.of ?? []).some((id) => reads.has(id))).map((e) => e.id));
  const mine = live.filter((e) => e.kind === "observation" && e.by === "khora" && heldText.has(e.body.held));
  const said = live.find((e) => e.id === saying), one = said ? sayingsWith(live, said) : new Set(), others = new Set(live.filter(between).map((e) => e.id)), listener = said?.body.talk != null && said.body.to?.length === 1 ? said.body.to[0] : null;
  const earlier = live.filter((e) => e.kind === KIND && (said?.body.talk != null ? one.has(e.body.saying) : e.body.source === source && !others.has(e.body.saying))), held = new Map(earlier.flatMap((e) => Object.entries(e.body.referents)));
  const link = live.filter((e) => e.kind === "panini.talk_links" && e.body.saying === saying).at(-1), place = (x) => `sha256:${x.doc}#s${x.order}t${x.row}:${x.kind}`;
  const weights = new Map((link?.body.words ?? []).map((w) => [place(w.at), w.possible.map((c) => ({ to: place(c), belief: c.belief }))]));
  const says = new Map((link?.body.words ?? []).filter((w) => w.says).map((w) => [place(w.at), w.says])), speaker = live.find((e) => e.id === saying)?.body.who ?? null, voices = new Map(earlier.flatMap((e) => Object.entries(e.body.voices ?? {})));
  const mentions = [...new Set(mine.flatMap((o) => layerIn(P, h, o.body.doc).mentions.map((m) => m.place)))].filter((p) => !held.has(p));
  if (!mentions.length) return null;
  const words = link?.body.words ?? [], told = words.every((w) => w.undared != null) && (link || !earlier.length) && earlier.every((e) => e.body.firmer), was = earlier.map((e) => e.body.firmer ?? {});
  const S = told ? joinNew({ mentions, says, speaker, listener, weights: new Map(words.map((w) => [place(w.at), unleaned(w).map((c) => ({ to: place(c), belief: c.belief }))])), held: new Map(was.flatMap((s) => Object.entries(s.referents ?? {}))), voices: new Map(was.flatMap((s) => Object.entries(s.voices ?? {}))) }) : null, firmer = S && { voices: Object.fromEntries(S.voices), referents: S.referents, held: S.held };
  const { voices: known, ...F } = joinNew({ mentions, weights, held, says, speaker, listener, voices }), joined = new Set(F.held.map((x) => x.referent));
  const body = { source, saying, table: link?.body.table ?? null, speaker, voices: Object.fromEntries(known), ...F, firmer, gaps: link || !earlier.length ? [] : [NO_WEIGHTS] };
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  P.weave(h, { cell: CELL, kind: KIND, addr: `talk_referents:${saying}`, body, of: [...mine.map((o) => o.id), ...(link ? [link.id] : []), ...earlier.filter((e) => Object.values(e.body.referents).some((r) => joined.has(r))).map((e) => e.id)] });
  return body;
}

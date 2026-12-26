// penelope/organs/entity.mjs — ENTITY, the first step of the typed stack: EVERY MENTION OF A TEXT ON A NAMELESS REFERENT, ON THE LOG.
// A referent is formed from its mentions' places and from nothing else: its id is the hash of the place it was first met at (its anchor). No word, name or
// description is in it. A word, a name, a description, a pronoun is an ALIAS ON LOAN to a referent: the loan says on what it rests and can be moved.
// She reads off the log what the parts below wrote, and writes three kinds of her own:
//   penelope.entity         (REC·Figure, operator INS)  one referent: { doc, id, anchor, type: { in: "Mention", out: "Entity" }, operator: "INS", terrain: "Entity",
//                           standing: "formed" | "ended", open, mentions, seed, absorbed?, released?, from?, into? }
//   penelope.alias_loan     (DEF·Figure)  one per standing mention: { doc, mention, referent, basis, janus?, weight, evidence, by, told? }
//       basis   anchor      the place the referent was formed at
//               same-word   janus PROPOSED that this noun or name is the earlier one of the same word (`janus: "proposed"`). A word, not yet a recognition.
//               person      janus proposed one being per speaking person (`janus: "proposed"`); who is speaking is not tracked
//               held        a pointing word (he, she, it, who, this, a subject its verb carries) whose first referent outweighs nothing
//               open        a pointing word nobody outweighs nothing for: it stands on a referent of its own, to be spoken of as "they", every rival kept
//               told        a named source said; a fresh read does not move it
//   penelope.entity_belief  (REC·Figure)  one per pointing word: { doc, mention, offered: [{ to: place | null, belief }], offeredNothing, possible: [{ referent, share }],
//                           nothing, unplaced, standing: "held" | "open" | "told", to, told?, rule, by, weights: { table, reader } }
// WHO DOES WHAT, AND ALL OF IT REACHES HER BY THE LOG. Khôra admits the mentions. Janus proposes what follows from structure (the same word again; one being a person)
// and says where it stops: for a pointing word it lists everything it may be and chooses none (janus.possibilities, who "third"). How much each bears is the READER'S
// to say, and the reader says it in an entry of its own (panini.word_links: for each pointing word, by sentence and row, the weight on each earlier row and on
// "nothing", with the hash of the table it read by). She is handed no weights and loads no part: she finds the reader's entry by what rests on what (offeredIn), keeps
// what it offered on her own entry with the table's hash, and so everything here rebuilds FROM THE LOG ALONE. The call is hers, and it is the rule beings-held.mjs
// already keeps: a join is held only when ONE referent outweighs none.
// Belief that falls on an earlier pointing word passes on by that word's own shares; what an OPEN word never brings down to anyone is that word's own referent.
// NOTHING IS ERASED. A newer entry at an address rests on the one it takes the place of. When two referents become one, the later is written "ended" with
// `into`, and the one that stays is written again with `absorbed`; when one comes apart the new one says `from` and the old one `released`.
// A NEED (owner, 2026-12-25: a neuron "requires a task to need to accopmlish, the for whom"). A word that stands open with someone it may be on carries `need`: { waits: the step that takes it next, stake:
// "not worked", ruled_out }. The slot is `mention`, the candidates are `possible`. What would change is janus's to say, and he says it: his janus.link rests on this belief and holds the slot open. Where a kind of
// hers settles it (reason-collapse, organs/kind-step.mjs `at`), the word is held with `settled: { collapse, kind }`, resting on that collapse, until it is shown wrong (reason-credit `failed`): then it stands open
// again with that one in `ruled_out`. The reader's shares are never altered by it.
// TYPED GAPS, said here: an id holds within ONE read of ONE held text (a place carries the document's name, and the name changes when more is read): across reads
// she must recognise afresh. Two unlike descriptions of one being are two referents; two beings under one noun are one. A subject its verb carries is not weighed
// by the habit and stands open. Nothing here reads a spelling, a capital, a word list or a language's name.
import { createHash } from "node:crypto";

export const WRITER = "penelope";
export const KINDS = Object.freeze({ "penelope.entity": "REC·Figure", "penelope.alias_loan": "DEF·Figure", "penelope.entity_belief": "REC·Figure" });
export const TYPE = Object.freeze({ in: "Mention", out: "Entity" });
export const RULE = "held when the first referent outweighs nothing and unplaced together (beings-held: none unless one being outweighs it)";
const LINE = Object.freeze({ "same-lemma": "same-word", person: "person" });
/** the reader's entry she reads the weights from: written by the reader, never by her */
export const OFFERED = "panini.word_links";

/** the id of the referent formed at a place: the place and nothing else */
export const idOf = (anchor) => `ent:${createHash("sha256").update(`entity\0${anchor}`).digest("hex").slice(0, 32)}`;
const open = (P, dir) => { const h = P.open("reading", { dir, writer: WRITER }); for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); return h; };
/** where a place is in its text: the sentence, the row, written or carried by its verb. A place is a log address of khora's: sha256:<doc>#s<sentence>t<row>:<kind> */
export const whereOf = (place) => { const a = place.indexOf("#s"), rest = place.slice(a + 2), t = rest.indexOf("t"), c = rest.lastIndexOf(":"); return { order: Number(rest.slice(0, t)), row: rest.slice(t + 1, c), kind: rest.slice(c + 1) }; };

/** layerIn(P, h, doc) → what the log holds for one document, newest of each address, without what was taken back:
 *  { mentions: [{ place, entry, order, row, kind, person, number, gender }] in reading order, links, offers, beliefs, loans, entities, sentences() } */
export function layerIn(P, h, doc) {
  const all = P.entries(h), gone = P.takenBack(all), pre = `sha256:${doc}#s`, lost = new Set(), placeOf = new Map();
  for (const e of all) { if (e.kind === "khora.sentence" && gone.has(e.id)) lost.add(e.id); if (e.kind === "khora.mention" && e.addr.startsWith(pre)) placeOf.set(e.id, e.addr); }
  const newest = (keep) => { const m = new Map(); for (const e of all) if (!gone.has(e.id) && keep(e) && !(m.get(e.addr)?.at > e.at)) m.set(e.addr, e); return m; };
  const mine = (kind) => newest((e) => e.kind === kind && e.body.doc === doc);
  const mentions = [...newest((e) => e.kind === "khora.mention" && e.addr.startsWith(pre) && !e.of.some((id) => lost.has(id))).values()].filter((e) => e.body.standing === "possible")
    .map((e) => ({ place: e.addr, entry: e.id, ...whereOf(e.addr), person: e.body.person ?? null, number: e.body.number ?? null, gender: e.body.gender ?? null }))
    .sort((a, b) => a.order - b.order || Number(a.row) - Number(b.row) || (a.kind === b.kind ? 0 : a.kind === "written" ? -1 : 1));
  const links = [...mine("janus.mention_link").values()].filter((e) => e.body.standing === "proposed" && placeOf.has(e.body.from) && placeOf.has(e.body.to)).map((e) => ({ from: placeOf.get(e.body.from), to: placeOf.get(e.body.to), type: e.body.type, entry: e.id }));
  const offers = new Map(); for (const e of mine("janus.possibilities").values()) { const from = placeOf.get(e.addr.slice("possible:".length)); if (from && e.body.who === "third") offers.set(from, { entry: e.id, candidates: e.body.candidates.map((c) => placeOf.get(c.to)).filter(Boolean) }); }
  const byPlace = (kind, cut) => new Map([...mine(kind).values()].map((e) => [e.addr.slice(cut), e]));
  const sentences = () => [...newest((e) => e.kind === "khora.sentence" && e.addr.startsWith(pre)).values()].map((e) => ({ order: Number(e.addr.slice(pre.length)), entry: e.id, rows: JSON.parse(P.getBlob(h, e.body.rows).toString("utf8")) })).sort((a, b) => a.order - b.order);
  const settled = new Map(), ruled = new Map(), pre2 = `need:${pre}`, wrong = new Map(); for (const e of all) if (e.kind === "reason-credit" && e.body.outcome === "failed" && !gone.has(e.id)) wrong.set(e.body.collapse, e.id);
  for (const e of all) if (e.kind === "reason-collapse" && e.addr.startsWith(pre2) && !gone.has(e.id) && e.body.verdict === "chosen") { const p = e.addr.slice("need:".length); if (wrong.has(e.id)) { (ruled.get(p) ?? ruled.set(p, []).get(p)).push({ candidate: e.body.chosen.value, by: wrong.get(e.id) }); if (settled.get(p)?.entry === e.id) settled.delete(p); } else settled.set(p, { entry: e.id, to: e.body.chosen.value, kind: e.body.kind }); }
  return { doc, settled, ruled, mentions, links, offers, beliefs: byPlace("penelope.entity_belief", "belief:".length), loans: byPlace("penelope.alias_loan", "loan:".length), entities: byPlace("penelope.entity", "entity:".length), sentences };
}

/** entitiesOf(layer, weights) → { referents, loans, beliefs } — PURE. The fold: lines janus proposed, then each pointing word in reading order.
 *    layer    layerIn's answer (mentions, links, offers; tellings are read from its beliefs and loans)
 *    weights  Map place → { offered: [{ to: place | null, belief }], nothing } for pointing words; a word with none stands open, unweighed
 *  referents: [{ id, anchor, open, members: [place] }]   loans: Map place → { referent, basis, weight, evidence, by, janus?, told? }
 *  beliefs: Map place → { offered, offeredNothing, possible: [{ referent, share }], nothing, unplaced, standing, to, by, told? } */
export function entitiesOf({ mentions, links, offers, beliefs = new Map(), loans = new Map(), settled = new Map(), ruled = new Map() }, weights = new Map()) {
  const at = new Map(mentions.map((m, i) => [m.place, i])), pointing = new Set([...offers.keys()].filter((p) => at.has(p)));
  const told = new Map(), nounTold = new Map();
  for (const [p, e] of beliefs) if (e.body.standing === "told" && pointing.has(p)) told.set(p, { to: e.body.told ?? null, by: e.body.by });
  for (const [p, e] of loans) if (e.body.basis === "told" && at.has(p) && !pointing.has(p)) nounTold.set(p, { to: e.body.told ?? null, by: e.body.by });
  // 1. THE LINES JANUS PROPOSED. A noun a source has told about is taken out of its line; what leaned on it leans on what it leaned on.
  const up = new Map(); for (const l of links) if (LINE[l.type] && at.has(l.from) && at.has(l.to) && !pointing.has(l.from) && !pointing.has(l.to) && at.get(l.to) < at.get(l.from)) up.set(l.from, l);
  const leans = (p) => { let l = up.get(p); while (l && nounTold.has(l.to)) { const next = up.get(l.to); if (!next) return null; l = { ...l, to: next.to }; } return l ?? null; };
  const ref = new Map(), anchorOf = new Map(), rootOf = new Map(), out = new Map();
  for (const m of mentions) { if (pointing.has(m.place)) continue; const l = nounTold.has(m.place) ? null : leans(m.place), root = l ? rootOf.get(l.to) ?? l.to : m.place; rootOf.set(m.place, root); if (root === m.place) anchorOf.set(idOf(root), root); }
  for (const [p, t] of nounTold) if (t.to && anchorOf.has(t.to) && anchorOf.get(t.to) !== p) { anchorOf.delete(idOf(p)); rootOf.set(p, anchorOf.get(t.to)); }
  for (const m of mentions) { if (pointing.has(m.place)) continue; const root = rootOf.get(m.place), id = idOf(root), l = up.get(m.place), t = nounTold.get(m.place); ref.set(m.place, id);
    out.set(m.place, t ? { referent: id, basis: "told", weight: null, evidence: [], by: t.by, told: t.to } : root === m.place ? { referent: id, basis: "anchor", weight: null, evidence: [], by: null }
      : { referent: id, basis: LINE[l.type], janus: "proposed", weight: null, evidence: [{ kind: "janus.mention_link", type: l.type, from: l.from, to: l.to }], by: null, link: l.entry }); }
  // 2. EACH POINTING WORD, first to last. What it carries on to a later word that points at it: its shares; and what it never brought down to anyone is its own
  //    referent when it stands open, and nobody's when it is held.
  const calls = new Map(), held = new Map();
  for (const m of mentions) { if (!pointing.has(m.place)) continue; const w = m.place, own = idOf(w), t = told.get(w), wt = weights.get(w), q = new Map(); let nothing = wt ? wt.nothing : 0, unplaced = 0;
    const add = (r, v) => { if (v > 0) q.set(r, (q.get(r) ?? 0) + v); };
    for (const c of wt?.offered ?? []) { const b = c.belief; if (!(b > 0)) continue; if (c.to == null || !at.has(c.to) || at.get(c.to) >= at.get(w)) { unplaced += b; continue; }
      const k = calls.get(c.to); if (!k) { add(ref.get(c.to), b); continue; } for (const [r, v] of k.carry) add(r, v * b); nothing += k.lost * b; }
    const possible = [...q].map(([referent, share]) => ({ referent, share })).sort((x, y) => y.share - x.share || at.get(anchorOf.get(x.referent)) - at.get(anchorOf.get(y.referent))), top = possible[0] ?? null;
    const clear = top && top.share > nothing + unplaced, kinded = !t && !clear && possible.some((x) => x.referent === settled.get(w)?.to) ? settled.get(w) : null;
    const standing = t ? "told" : clear || kinded ? "held" : "open", to = t ? (t.to && anchorOf.has(t.to) ? t.to : own) : kinded ? kinded.to : standing === "held" ? top.referent : own;
    if (to === own) anchorOf.set(own, w); ref.set(w, to);
    const carry = standing === "told" ? new Map([[to, 1]]) : new Map(q), lost = standing === "held" ? nothing + unplaced : 0; if (standing === "open") carry.set(own, (carry.get(own) ?? 0) + (wt ? nothing + unplaced : 1));
    calls.set(w, { carry, lost });
    held.set(w, { offered: wt?.offered ?? [], offeredNothing: wt ? wt.nothing : null, possible, nothing: wt ? nothing : null, unplaced: wt ? unplaced : null, standing, to, by: t?.by ?? null, ...(t ? { told: t.to } : {}), ...(kinded ? { settled: { collapse: kinded.entry, kind: kinded.kind } } : {}),
      ...(standing === "open" && possible.length ? { need: { waits: "janus.link", stake: "not worked", ruled_out: ruled.get(w) ?? [] } } : {}) });
    out.set(w, standing === "told" ? { referent: to, basis: "told", weight: null, evidence: [{ kind: "penelope.entity_belief", at: `belief:${w}` }], by: t.by, told: t.to }
      : standing === "held" ? { referent: to, basis: "held", weight: kinded ? possible.find((x) => x.referent === to).share : top.share, evidence: [{ kind: "penelope.entity_belief", at: `belief:${w}` }], by: null }
      : { referent: to, basis: "open", weight: wt ? nothing + unplaced : null, evidence: [{ kind: wt ? "penelope.entity_belief" : "unweighed", at: `belief:${w}` }], by: null }); }
  // 3. THE REFERENTS: every mention is on exactly one; a referent formed at a pointing word is open (nobody was named for it)
  const members = new Map(); for (const m of mentions) { const id = ref.get(m.place); (members.get(id) ?? members.set(id, []).get(id)).push(m.place); }
  const referents = [...members].map(([id, ms]) => ({ id, anchor: anchorOf.get(id), open: pointing.has(anchorOf.get(id)), members: ms }));
  return { referents, loans: out, beliefs: held };
}

const same = (P, a, b) => P.canonical(a) === P.canonical(b), union = (a, b) => [...new Set([...(a ?? []), ...(b ?? [])])].sort();

/** offeredIn(P, h, doc, L) → { entry, table, reader, weights: Map place → { offered: [{ to: place | null, belief }], nothing } } | null — WHAT THE READER WROTE for this
 *  document's pointing words, found by what rests on what: the document's observation names the text held, the text held rests on the read it came from, and the
 *  reader's weights rest on that same read. The reader says a word by sentence and row; the place is khôra's address for that row. A row khôra did not admit, or one
 *  janus did not offer, is `to: null` (belief that cannot be placed). A word janus did not offer for is not hers to call. null: no reader's entry reached this log. */
export function offeredIn(P, h, doc, L = layerIn(P, h, doc)) {
  const all = P.entries(h), gone = P.takenBack(all), byId = new Map(all.map((e) => [e.id, e])); let obs = null, e = null;
  for (const x of all) if (x.kind === "observation" && x.body.doc === doc && !gone.has(x.id) && !(obs?.at > x.at)) obs = x;
  const reads = new Set((byId.get(obs?.body.held)?.of ?? []).filter((id) => byId.get(id)?.kind === "panini.read" && !gone.has(id)));
  for (const x of all) if (x.kind === OFFERED && !gone.has(x.id) && x.of.some((id) => reads.has(id)) && !(e?.at > x.at)) e = x;
  const bytes = e ? P.getBlob(h, e.body.links) : null; if (!bytes) return null;
  const standing = new Set(L.mentions.map((m) => m.place)), place = (s, row) => { const p = `sha256:${doc}#s${s}t${row}:written`; return standing.has(p) ? p : null; }, weights = new Map();
  for (const l of JSON.parse(bytes.toString("utf8"))) { const p = place(l.s, l.row); if (!p || !L.offers.has(p)) continue; const on = new Set(L.offers.get(p).candidates);
    weights.set(p, { offered: l.possible.map((c) => { const to = place(c.s, c.row); return { to: to && on.has(to) ? to : null, belief: c.belief }; }), nothing: l.nothing }); }
  return { entry: e.id, table: e.body.table ?? null, reader: e.body.reader ?? null, weights };
}

/** holdEntities({ P, dir, doc }, { seed }) → { referents, held, open, told, added, unchanged, offered } — THE FOLD, FROM THE LOG AND NOTHING ELSE.
 *    The weights are the reader's entry for this document (offeredIn); where no reader's entry reached the log, what she wrote before is folded again.
 *    seed  recorded on each referent; nothing here is drawn by lot
 *  What a source has told stands against a fresh read. Only what changed is written. */
export function holdEntities({ P, dir, doc }, { seed = null, ...handed } = {}) {
  if (Object.keys(handed).length) throw new TypeError(`holdEntities is handed nothing but a seed (got ${Object.keys(handed).join(", ")}): the reader's weights reach her as the reader's own entry on the log (${OFFERED}), never as an argument`);
  const h = open(P, dir), L = layerIn(P, h, doc), W = new Map(), src = new Map(), read = offeredIn(P, h, doc, L), weights = read?.weights ?? null, table = read?.table ?? null, reader = read?.reader ?? null, fresh = new Set();
  for (const [p, e] of L.beliefs) if (e.body.standing !== "withdrawn") { if (e.body.offeredNothing !== null) W.set(p, { offered: e.body.offered, nothing: e.body.offeredNothing }); src.set(p, e.body.weights); }
  if (weights) for (const [p, w] of weights) if (L.offers.has(p) && L.beliefs.get(p)?.body.standing !== "told") { W.set(p, { offered: w.offered.filter((c) => c.belief > 0).map((c) => ({ to: c.to ?? null, belief: c.belief })), nothing: w.nothing }); src.set(p, { table, reader }); fresh.add(p); }
  if (weights) for (const p of [...W.keys()]) if (!weights.has(p) && L.beliefs.get(p)?.body.standing !== "told") { W.delete(p); src.delete(p); }
  const F = entitiesOf(L, W), entry = new Map(L.mentions.map((m) => [m.place, m.entry])), added = { beliefs: 0, entities: 0, loans: 0 }; let unchanged = 0;
  const priorSeed = [...L.entities.values()].find((e) => e.body.seed != null)?.body.seed ?? null; seed ??= priorSeed;
  // beliefs
  const B = []; for (const [p, b] of F.beliefs) { const prior = L.beliefs.get(p), body = { doc, mention: p, ...b, rule: RULE, weights: src.get(p) ?? { table: null, reader: null } };
    if (prior && same(P, prior.body, body)) { unchanged++; continue; } B.push({ cell: KINDS["penelope.entity_belief"], kind: "penelope.entity_belief", addr: `belief:${p}`, of: [entry.get(p), L.offers.get(p).entry, ...(fresh.has(p) ? [read.entry] : []), ...(b.settled ? [b.settled.collapse] : []), ...(b.need ? b.need.ruled_out.map((x) => x.by) : []), ...(prior ? [prior.id] : [])], body }); }
  for (const [p, e] of L.beliefs) if (!F.beliefs.has(p) && e.body.standing !== "withdrawn") B.push({ cell: KINDS["penelope.entity_belief"], kind: "penelope.entity_belief", addr: e.addr, of: [e.id], body: { ...e.body, standing: "withdrawn" } });
  // referents: formed, ended into another, absorbed, come apart
  const now = new Map(F.referents.map((r) => [r.id, r])), refNow = new Map(); for (const r of F.referents) for (const p of r.members) refNow.set(p, r.id);
  const stood = new Map([...L.entities].filter(([, e]) => e.body.standing === "formed")), E = [], into = new Map();
  for (const [id, e] of stood) if (!now.has(id)) { const to = refNow.get(e.body.anchor) ?? null; into.set(id, to); E.push({ cell: KINDS["penelope.entity"], kind: "penelope.entity", addr: e.addr, of: [e.id], body: { ...e.body, standing: "ended", into: to } }); }
  const cameFrom = new Map(); for (const r of F.referents) if (!stood.has(r.id)) { const was = L.loans.get(r.anchor)?.body.referent ?? null; if (was && was !== r.id && now.has(was)) cameFrom.set(r.id, was); }
  for (const r of F.referents) { const prior = L.entities.get(r.id), was = prior?.body.standing === "formed" ? prior.body : null;
    const absorbedNow = [...into].filter(([, to]) => to === r.id).map(([id]) => id), absorbed = union(was?.absorbed, absorbedNow).filter((id) => !now.has(id)), releasedNow = [...cameFrom].filter(([, from]) => from === r.id).map(([id]) => id), released = union(was?.released, releasedNow).filter((id) => now.has(id)), from = was?.from ?? cameFrom.get(r.id) ?? null;
    const body = { doc, id: r.id, anchor: r.anchor, type: TYPE, operator: "INS", terrain: "Entity", standing: "formed", open: r.open, mentions: r.members.length, seed, ...(absorbed.length ? { absorbed } : {}), ...(released.length ? { released } : {}), ...(from ? { from } : {}) };
    if (prior && same(P, prior.body, body)) { unchanged++; continue; }
    E.push({ cell: KINDS["penelope.entity"], kind: "penelope.entity", addr: `entity:${r.id}`, of: [...new Set([...r.members.map((p) => entry.get(p)), ...(prior ? [prior.id] : []), ...absorbedNow.map((id) => L.entities.get(id).id), ...(cameFrom.has(r.id) ? [L.entities.get(cameFrom.get(r.id)).id] : [])])], body }); }
  // loans
  const N = []; for (const [p, l] of F.loans) { const prior = L.loans.get(p), { link, ...rest } = l, body = { doc, mention: p, ...rest };
    if (prior && same(P, prior.body, body)) { unchanged++; continue; } N.push({ cell: KINDS["penelope.alias_loan"], kind: "penelope.alias_loan", addr: `loan:${p}`, of: [entry.get(p), ...(link ? [link] : []), ...(L.offers.has(p) ? [L.offers.get(p).entry] : []), ...(prior ? [prior.id] : [])], body }); }
  for (const [p, e] of L.loans) if (!F.loans.has(p) && e.body.basis !== "withdrawn") N.push({ cell: KINDS["penelope.alias_loan"], kind: "penelope.alias_loan", addr: e.addr, of: [e.id], body: { ...e.body, basis: "withdrawn", referent: null } });
  if (B.length) P.weaveMany(h, B); if (E.length) P.weaveMany(h, E); if (N.length) P.weaveMany(h, N);
  added.beliefs = B.length; added.entities = E.length; added.loans = N.length;
  const n = (s) => [...F.beliefs.values()].filter((b) => b.standing === s).length;
  return { doc, referents: F.referents.length, mentions: L.mentions.length, pointing: F.beliefs.size, held: n("held"), open: n("open"), told: n("told"), added, unchanged, offered: read?.entry ?? null };
}

const unneeded = ({ need, settled, ...rest }) => rest; // told is told: nothing waits, and no kind settled it
/** tellEntity({ P, dir, doc }, { mention, referent, by }) → holdEntities' answer after it. A NAMED SOURCE SAYS which referent a mention is on (`referent` an id that stands),
 *  or that it is on none she holds (null: it stands on a referent of its own). It moves that one mention; what pointed at it follows by its own shares. A noun's loan
 *  may be told too, which is how a line janus proposed by a word is split. The call before it stays on the log. */
export function tellEntity({ P, dir, doc }, { mention, referent = null, by }) {
  if (typeof by !== "string" || !by) throw new Error("a telling names who told it");
  const h = open(P, dir), L = layerIn(P, h, doc), formed = new Set([...L.entities.values()].filter((e) => e.body.standing === "formed").map((e) => e.body.id));
  if (referent !== null && !formed.has(referent)) throw new Error("no such referent stands: hold the reading first, and name a referent by its id");
  if (L.offers.has(mention)) { const prior = L.beliefs.get(mention); if (!prior) throw new Error("no call is held for that word: hold the reading first");
    P.weave(h, { cell: KINDS["penelope.entity_belief"], kind: "penelope.entity_belief", addr: prior.addr, of: [prior.id], body: { ...unneeded(prior.body), standing: "told", told: referent, to: referent ?? idOf(mention), by } }); }
  else { const prior = L.loans.get(mention); if (!prior) throw new Error("no loan is held for that mention: hold the reading first");
    P.weave(h, { cell: KINDS["penelope.alias_loan"], kind: "penelope.alias_loan", addr: prior.addr, of: [prior.id], body: { ...prior.body, basis: "told", told: referent, by } }); }
  return holdEntities({ P, dir, doc });
}

/** entitiesIn(P, h, doc) → what stands on the log: { referents: [{ id, anchor, open, mentions: [place], body }], loans: Map place → body, beliefs: Map place → body } */
export function entitiesIn(P, h, doc) {
  const L = layerIn(P, h, doc), loans = new Map([...L.loans].filter(([, e]) => e.body.basis !== "withdrawn").map(([p, e]) => [p, e.body])), beliefs = new Map([...L.beliefs].filter(([, e]) => e.body.standing !== "withdrawn").map(([p, e]) => [p, e.body]));
  const on = new Map(); for (const m of L.mentions) { const l = loans.get(m.place); if (l) (on.get(l.referent) ?? on.set(l.referent, []).get(l.referent)).push(m.place); }
  const referents = [...L.entities.values()].filter((e) => e.body.standing === "formed").map((e) => ({ id: e.body.id, anchor: e.body.anchor, open: e.body.open, mentions: on.get(e.body.id) ?? [], body: e.body })).sort((a, b) => { const x = whereOf(a.anchor), y = whereOf(b.anchor); return x.order - y.order || Number(x.row) - Number(y.row); });
  return { referents, loans, beliefs };
}

/** sharesFor(P, h, doc) → Map place → { possible: [{ referent, share }], nothing, unplaced, standing, to }: every pointing word WEIGHTED, for the steps that may take a weight (Link, Kind) */
export function sharesFor(P, h, doc) {
  return new Map([...entitiesIn(P, h, doc).beliefs].map(([p, b]) => [p, { possible: b.possible, nothing: b.nothing, unplaced: b.unplaced, standing: b.standing, to: b.to }]));
}

/** joinsFor(P, h, doc, { sameWord }) → Map mention entry → { to: the anchor's mention entry, entry: the loan's entry }: the loans that JOIN, in the shape janus's referents.mjs takes.
 *  Held and told loans always; the word lines janus proposed only when sameWord (the default). Open words and anchors join nothing. For a step that must not guess. */
export function joinsFor(P, h, doc, { sameWord = true } = {}) {
  const L = layerIn(P, h, doc), entry = new Map(L.mentions.map((m) => [m.place, m.entry])), anchor = new Map([...L.entities.values()].filter((e) => e.body.standing === "formed").map((e) => [e.body.id, e.body.anchor])), joins = new Map();
  for (const [p, e] of L.loans) { const b = e.body.basis, a = anchor.get(e.body.referent); if (!a || a === p || !entry.has(p) || !entry.has(a)) continue; if (b === "held" || b === "told" || (sameWord && (b === "same-word" || b === "person"))) joins.set(entry.get(p), { to: entry.get(a), entry: e.id }); }
  return joins;
}

/** unitsOf(P, h, doc) → [{ entityRef, terrain: "Entity", signatures: [], type, id }]: each referent as a typed unit, so typed-neurons `wire` can take it as terrain Entity.
 *  It carries no signature yet: what a referent does and undergoes is the next step's to read (Link), and Kind is cut from that. */
export function unitsOf(P, h, doc) { return entitiesIn(P, h, doc).referents.map((r) => ({ id: r.id, entityRef: r.id, terrain: TYPE.out, type: TYPE, signatures: [] })); }

// penelope/organs/floors.mjs — PENELOPE HOLDS WHO HAS THE FLOOR. "I" and "you" name nobody: they point at whoever is speaking and whom that one is
// speaking to. So she keeps a running state while the reading goes: a FRAME with its speaker and its listener (mentions, by kāraka: the kartṛ and the
// sampradāna of the predication that opens it), which lasts until another is opened, and which can stand INSIDE another (someone quoting someone).
// What is said inside a frame is that speaker's, not the text's. These are beliefs about a point of view: a reading, to be weighed and superseded.
//
// Declared, untuned, and each a reading that may be wrong:
//   - which predications open a frame is the caller's (`opens`, learned from text)
//   - a first-person speaker is the one already speaking; a second-person speaker is the one being spoken to (the two change sides)
//   - a frame opened from inside the current one is nested in it; one opened from outside replaces it
//   - with no recipient named, the listener is the one who was speaking before (a reply), if there was one
//   - the framing predication's own kartṛ and sampradāna stand outside the frame it opens
// TYPED GAPS: nothing closes a frame but the next one (narration resuming is not read: the age of the frame is given, for the weigher to learn);
// what each party knows is not held; thinking and saying are not told apart.
export const WRITER = "penelope";
export const KINDS = Object.freeze({ "penelope.floor": "DEF·Pattern" });

/**
 * floorsOf({ mentions, frames, opens }) → { of: Map entry → floor | null, floors: [floor] }
 *   mentions  in reading order: { entry, order, row, gov } (gov: the frame whose clause holds it, or null)
 *   frames    in reading order: { n, order, row, verb, kartr, to, parent } (kartr, to: mentions with .person; parent: the frame holding its verb)
 *   floor     { n, speaker, listener, outer: floor | null, before: floor | null, depth, order, verb, frame }
 */
export function floorsOf({ mentions, frames, opens }) {
  const of = new Map(), floors = [], opened = new Map(); let current = null, next = 0;
  const list = frames.filter(opens), participants = new Map();
  const open = (f) => {
    const person = f.kartr?.person ?? "3", nested = !!current && ((f.parent && opened.has(f.parent.n)) || person !== "3");
    const base = nested && f.parent && opened.has(f.parent.n) ? opened.get(f.parent.n) : current;
    for (const m of [f.kartr, f.to]) if (m) participants.set(m.entry, base);
    let speaker = f.kartr ?? null, listener = f.to ?? null;
    if (person === "1") { speaker = base?.speaker ?? f.kartr; listener ??= base?.listener ?? null; }
    else if (person === "2") { speaker = base?.listener ?? f.kartr; listener ??= base?.speaker ?? null; }
    else listener ??= base && base.speaker?.entry !== f.kartr?.entry ? base.speaker : null;
    current = { n: floors.length, speaker, listener, outer: nested ? base : (base?.outer ?? null), before: base, depth: nested ? (base?.depth ?? 0) + 1 : (base?.depth ?? 1), order: f.order, verb: f.verb, frame: f.n };
    floors.push(current); opened.set(f.n, current);
  };
  const reached = (f, m) => f.order < m.order || (f.order === m.order && f.row < m.row);
  // a frame's own participants may be read before or after its verb: they are marked first, so they never fall inside it
  const own = new Set(list.flatMap((f) => [f.kartr?.entry, f.to?.entry].filter(Boolean)));
  for (const m of mentions) {
    while (next < list.length && reached(list[next], m)) open(list[next++]);
    if (own.has(m.entry)) continue;
    of.set(m.entry, (m.gov && opened.get(m.gov.n)) || current);
  }
  while (next < list.length) open(list[next++]);
  for (const m of mentions) if (own.has(m.entry)) of.set(m.entry, participants.get(m.entry) ?? null);
  return { of, floors };
}

// WHAT EACH PARTY KNOWS. The reader has read everything; a party has only what reached it. Of a being, a party (itself a being) has had:
//   said    it spoke of it (a mention of that being inside a frame whose speaker is the party)
//   heard   it was told of it (inside a frame whose listener is the party)
//   took    it took part with it (both stand in one predication)
// None of the three: so far as the reading shows, only the reader knows it. This is access, not the content of anyone's belief.
// TYPED GAPS: what a party takes to be true, including falsely, is not held; presence at a scene without taking part is not read.
const inParty = (party, m) => !!m && party.has(m.entry);
/** partyOf(members) → what a party's being has to be looked up by */
export function partyOf(members) { return { is: new Set(members.map((m) => m.entry)), predications: new Set(members.map((m) => `${m.order}.${m.predicateAt}`)) }; }
/** accessOf(party, being) → { said, heard, took } — `being` is a list of mentions carrying their floor */
export function accessOf(party, being) {
  let said = false, heard = false, took = false;
  for (const x of being) { if (x.floor) { said ||= inParty(party.is, x.floor.speaker); heard ||= inParty(party.is, x.floor.listener); } took ||= !party.is.has(x.entry) && party.predications.has(`${x.order}.${x.predicateAt}`); }
  return { said, heard, took };
}

/** depositMinds({ P, dir, doc }, { mentions, pointer }) → { added, unchanged } — for each party of a frame, under the held joins, what has reached it
 *  by the end; and for each frame, what was said in it: the speaker's claim, not the text's */
export function depositMinds({ P, dir, doc }, { mentions, pointer }) {
  const h = P.open("reading", { dir, writer: WRITER });
  const KIND = { "penelope.knows": "CON·Pattern", "penelope.claim": "DEF·Pattern" };
  for (const [name, cell] of Object.entries(KIND)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const have = new Map(); for (const e of P.entries(h)) if (KIND[e.kind] && e.body.doc === doc && !(have.get(e.addr)?.at > e.at)) have.set(e.addr, e);
  const root = (e) => { const seen = new Set(); while (pointer.get(e) && !seen.has(e)) { seen.add(e); e = pointer.get(e); } return e; };
  const beings = new Map(); for (const m of mentions) (beings.get(root(m.entry)) ?? beings.set(root(m.entry), []).get(root(m.entry))).push(m);
  const parties = new Set(mentions.flatMap((m) => [m.floor?.speaker?.entry, m.floor?.listener?.entry]).filter(Boolean).map(root));
  const want = [];
  for (const id of parties) { const party = partyOf(beings.get(id) ?? []), knows = [...beings].filter(([k]) => k !== id).map(([k, b]) => [k, accessOf(party, b)]).filter(([, a]) => a.said || a.heard || a.took).map(([k, a]) => [k, `${a.said ? "s" : ""}${a.heard ? "h" : ""}${a.took ? "t" : ""}`]);
    want.push(["penelope.knows", `knows:${doc}:${id}`, { doc, holder: WRITER, party: id, knows }, [id]]); }
  const frames = new Map(); for (const m of mentions) if (m.floor) (frames.get(m.floor.frame) ?? frames.set(m.floor.frame, { floor: m.floor, about: new Set() }).get(m.floor.frame)).about.add(root(m.entry));
  for (const [n, f] of frames) want.push(["penelope.claim", `claim:${doc}:${n}`, { doc, holder: WRITER, by: f.floor.speaker ? root(f.floor.speaker.entry) : null, to: f.floor.listener ? root(f.floor.listener.entry) : null, about: [...f.about] }, []]);
  const batch = []; let unchanged = 0;
  for (const [kind, addr, body, of] of want) { const prior = have.get(addr); if (prior && JSON.stringify(prior.body) === JSON.stringify(body)) { unchanged++; continue; }
    batch.push({ cell: KIND[kind], kind, addr, body, of: prior ? [...of, prior.id] : of }); }
  if (batch.length) P.weaveMany(h, batch);
  return { added: batch.length, unchanged };
}

/** depositFloors({ P, dir, doc }, floors) → { added, unchanged } — the frames as she holds them; a changed one supersedes */
export function depositFloors({ P, dir, doc }, floors) {
  const h = P.open("reading", { dir, writer: WRITER });
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const have = new Map(); for (const e of P.entries(h)) if (e.kind === "penelope.floor" && e.body.doc === doc && !(have.get(e.addr)?.at > e.at)) have.set(e.addr, e);
  const batch = []; let unchanged = 0;
  for (const f of floors) {
    const addr = `floor:${doc}:${f.frame}`, prior = have.get(addr), body = { doc, holder: WRITER, verb: f.verb, order: f.order, speaker: f.speaker?.entry ?? null, listener: f.listener?.entry ?? null, depth: f.depth, inside: f.outer?.frame ?? null };
    if (prior && JSON.stringify({ ...prior.body }) === JSON.stringify(body)) { unchanged++; continue; }
    batch.push({ cell: KINDS["penelope.floor"], kind: "penelope.floor", addr, body, of: [body.speaker, body.listener, prior?.id].filter(Boolean) });
  }
  if (batch.length) P.weaveMany(h, batch);
  return { added: batch.length, unchanged };
}

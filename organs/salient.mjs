// penelope/organs/salient.mjs — BELIEVE ONLY WHAT A CHANGE TOUCHES. From the head of the log back to where she last believed, take what is new; find through
// the pharos's referent index only what bears on it; weigh that. Because sameness does not chain, one hop is enough: a saying about two referents can change
// only claims that mention one of them or a referent said to be one with them (beliefs.mjs heard()).
//   new           clauses, same-referent sayings and retractions since her cursor (`believed_to`), read newest first (pharos since, or recent)
//   salient       claims mentioning a referent of the new, or one said to be one with it; the sayings about all those claims' referents, premises included;
//                 their words (as janus wrote them beside the claim), cuttings, retractions and her own entries under their keys
//   whole instead no cursor yet; a chosen meaning is among the new (whose words are at issue is asked over every document); a new clause written whole
//   TYPED GAPS: a referent mentioned very often brings many claims; inferences (weigh) still read the whole log.
import { settle } from "./dilemma-log.mjs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { consider } from "./beliefs.mjs";
import { worded } from "./worded.mjs";

import { pharos as P } from "./outside.mjs";
const LIB = process.env.PHAROS_LIB ?? null;
// the pharos with the index (scoped.mjs) beside the whole one: both are the same log
const picks = LIB && P.pick;
const beside = !LIB ? null : picks ? P : await import(new URL("./scoped.mjs", LIB.startsWith("file:") ? LIB : pathToFileURL(path.resolve(LIB))).href).catch(() => null);
const S = beside?.pick ? beside : null;   // a pharos without the referent index: the whole log is read, and the mode says so
const W = picks ? await import(new URL("./pharos.mjs", LIB.startsWith("file:") ? LIB : pathToFileURL(path.resolve(LIB))).href) : P;

export const CURSOR = Object.freeze({ believed_to: "SIG·Figure" });
const NEW = ["clause", "same_referent", "retraction", "meaning_choice", "retract", "same_work", "speaks_as", "cannot_be_heard"];

const referents = (c) => (c.body.split ? c.body.meaning.nodes.map((n) => n.referent) : []);
const ends = (s) => [s.body.a, s.body.b, ...(s.body.premises ?? []).flatMap((p) => p.split("~"))];

/** bearing(h, fresh) -> { entries } that bear on the new entries, or { whole: why } */
export function bearing(h, fresh) {
  for (const kind of ["retract", "same_work", "speaks_as", "cannot_be_heard"]) if (fresh.some((e) => e.kind === kind)) return { whole: kind }; // either can change any belief that already stands
  if (fresh.some((e) => e.kind === "meaning_choice")) return { whole: "meaning_choice" };
  if (fresh.some((e) => e.kind === "clause" && !e.body.split)) return { whole: "unsplit_clause" };
  const refs = new Set(), take = (list) => { for (const r of list) refs.add(r); };
  for (const e of fresh) if (e.kind === "same_referent") take(ends(e)); else if (e.kind === "clause") take(referents(e));
  const gone = fresh.filter((e) => e.kind === "retraction").map((e) => e.body.observation);
  if (gone.length) for (const c of S.pick(h, { obs: gone, kind: "clause" })) take(referents(c));
  if (!refs.size) return { entries: [] };
  for (const s of S.pick(h, { about: [...refs], kind: "same_referent" })) take(ends(s));                            // one hop: who is said to be one with them
  const found = S.pick(h, { about: [...refs], kind: "clause" }), clauses = found.length ? S.pick(h, { addr: found.map((c) => c.addr) }).filter((e) => e.kind === "clause") : [];
  const asked = new Set(); let more = new Set([...refs, ...clauses.flatMap(referents)]); const sayings = new Map();
  while (more.size) { for (const r of more) asked.add(r); const got = S.pick(h, { about: [...more], kind: "same_referent" }); more = new Set();
    for (const s of got) { sayings.set(s.id, s); for (const r of (s.body.premises ?? []).flatMap((p) => p.split("~"))) if (!asked.has(r)) more.add(r); } }
  const words = clauses.length ? S.pick(h, { addr: clauses.flatMap((c) => [`aliases:${c.addr}`, `worded:${c.addr}`]) }) : [];
  const taken = clauses.length ? S.pick(h, { obs: clauses.map((c) => c.body.observation), kind: "retraction" }) : [];
  const keys = clauses.length ? [...new Set(worded([...clauses, ...words]).filter((e) => e.kind === "clause").map((e) => e.body.key))] : [];
  const mine = keys.length ? S.pick(h, { key: keys }) : [];
  const all = new Map([...S.pick(h, { kind: "kind" }), ...S.pick(h, { kind: "retract" }), ...S.pick(h, { kind: "same_work" }), ...S.pick(h, { kind: "speaks_as" }), ...S.pick(h, { kind: "cannot_be_heard" }), ...clauses, ...words, ...sayings.values(), ...taken, ...mine].map((e) => [e.id, e]));
  return { entries: S.inOrder([...all.values()]) };
}

/** considerWhatChanged(h) -> { wrote, mode, entriesRead }: consider over what bears on the news since her cursor, then move the cursor to where this began */
export function considerWhatChanged(h) {
  const began = new Date().toISOString();
  if (!P.hasKind(h, "believed_to")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:believed_to", body: { name: "believed_to", cell: CURSOR.believed_to } });
  const cursor = S ? S.pick(h, { addr: ["believed_to"], latest: true })[0] ?? null : null;
  let mode = "whole: no pharos index", view = null;
  if (S && !cursor) mode = "whole: first time";
  if (cursor) {
    const b = bearing(h, S.since ? S.since(h, { kinds: NEW, at: cursor.body.at }) : S.recent(h, { kinds: NEW, since: cursor.body.at }));   // by the index where the pharos can: what is older is not read
    if (b.whole) mode = `whole: ${b.whole}`; else { mode = "what changed"; view = b.entries; }
  }
  let wrote = [];
  if (view) {
    if (view.length) wrote = consider(h, { read: () => view });   // gathered once; she remembers what she writes during the pass
  } else wrote = consider(h, { read: () => W.entries(h) });
  wrote = [...wrote, ...settle(h)];   // a dilemma is weighed again on how its claims stand now (dilemma-log.mjs)
  const entriesRead = view ? view.length : W.entries(h).length;
  P.weave(h, { cell: CURSOR.believed_to, kind: "believed_to", addr: "believed_to", body: { at: began, mode, entriesRead } });
  return { wrote, mode, entriesRead };
}

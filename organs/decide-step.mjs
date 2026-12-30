#!/usr/bin/env node
// penelope/organs/decide-step.mjs — HER STEP ON THE LOG FOR A DECISION. janus settles what follows and says
// where it stops; she calls among what is left (the owner, 2026-12-25). A turn already RULES — saying-step
// reaches referent-beliefs through beliefs.mjs — but nothing on a turn's path makes a CALL where the ruling
// comes back contested, and nothing supplies a perspective, so `asker.mjs` and its `cares` go unused. This is
// that step.
//
//   node organs/decide-step.mjs <logdir> [--for <name>] [--log <log>]
//   node organs/decide-step.mjs --stay        one call for every line { "dir", "for", "log" } on stdin
//
// env: PHAROS_LIB (the log library's module). Nothing of another part's is used: janus's sayings and the
// reader's reach her as their entries on the shared log (rule 15).
//
// THERE IS NO VIEW FROM NOWHERE. A pair is held, contested or refused FOR SOMEONE, and that someone is only
// what the log holds for them (asker.mjs personOf: whom they trust, which slots count, what they care about).
// Two perspectives reading one log may differ, and that is not a fault to be averaged away.
//
//   penelope.same_call   EVA·Figure   { pair, for, state, called, rule, under, set_aside, reopens_if }
//
// WHAT SHE MAY CALL, and what she may not:
//   held / refused   reason settled it. She writes NO call: a call where nothing was open would be her
//                    overwriting janus, not deciding beyond him.
//   contested        those she trusts disagree. She calls, names the rule she called under, and records what
//                    she SET ASIDE (the sayings she did not follow) and what would REOPEN it.
//   unsaid           nobody she trusts has spoken. She writes NO call: nothing was open, so there is nothing to
//                    decide among, and an open world means silence is not hers to answer (converse.mjs conv-eva).
//                    `callOne` still says what she would need, for whoever asks it directly.
//
// SHE MAY ALWAYS DECLINE. `none` is a real outcome, not a failure to decide: a call with no ground is a guess
// wearing a verdict's clothes. Nothing is overwritten; a later call is a new entry that supersedes (rule 11).
import path from "node:path"; import readline from "node:readline"; import { pathToFileURL } from "node:url";
import { personOf } from "./asker.mjs";
import { sameFor } from "./referent-beliefs.mjs";
import { admitted, DENIER } from "./note-standing.mjs";

const lib = process.env.PHAROS_LIB;
if (!lib) { console.error("penelope refused: PHAROS_LIB (the log library's module) was not handed in"); process.exit(2); }
const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href);

export const CALL_KINDS = Object.freeze({ "penelope.same_call": "EVA·Figure" });
const declare = (h) => { for (const [name, cell] of Object.entries(CALL_KINDS))
  if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); };

// HER OWN JOINS, READ AS SAYINGS SO THEY CAN BE CONTESTED. talk-referents.mjs decides that a new word points back to a referent of this talk; that decision sat in
// `penelope.talk_referents` and nothing could argue with it, because only a `same_referent` saying can be denied, held or called, and that kind is CON·Figure — janus's
// by the writer partition. So nothing is written here. Her joins are PROJECTED into the shape of a saying, in memory, and handed to `sameFor` beside the log's own
// entries. The log is untouched and nothing of hers is filed in another part's cell.
//
// TWO GIVERS, because they do not rest on the same thing:
//   penelope-points-back   a weighed join: the reader offered every earlier mention and one referent held more than half. `from` carries that share.
//   penelope-speaker       a join that rests on WHO SAID IT: outside a quotation, a speaker's "I" is the one their earlier "I" is on. It carries no share. Its `share: 1`
//                          in `held` means NOT WEIGHED, never certain, so it is not dressed as a belief of 1 — that would outrank every weighed join by construction.
// Neither is trusted by default (as with janus-own-note). A trust set should hold { by, from } and measure its line PER KIND of word (names,
// nouns, he-she-it, his-her): one line over all of them would hide any spread. TYPED GAP: the counts by kind once given here used a wrong answer key and are not yet redone.
//
// ONE PAIR PER DECISION SHE MADE, not every pair under a referent: pairing everything would invent decisions she never took and bury the ones she did.
//
// WHICH MENTION THE NEW WORD IS PAIRED WITH. Her decision was about a REFERENT, not a mention, so any single partner is a projection and the choice of it matters. The
// first version took the referent's FIRST mention, and a peer session showed that is unfair: once a group is spoiled, that pair reads as wrong even where the word sits
// with its right partner (their count of how often used a wrong answer key and is withdrawn; the reason stands without it). So the partner is now the mention THE READER WEIGHED
// HIGHEST inside that referent (`panini.talk_links`, a word's `possible`), which is the one she actually leaned on. The first mention is the fallback where the reader
// offered nothing, and a speaker join has no weights at all, so it keeps the first — that is the rule: a speaker's earlier "I" is the one theirs is on.
//
// `from` IS NOT A CALIBRATED BELIEF, and a trust line set on it inherits a lean. Checked in Panini, not taken on report: `tables/points-back.json` carries `"dare": -1`
// and `reader/adapters/text/points-back.js:112` applies it as `const none = z(alone) + (table.dare ?? 0)`, so "nobody yet" is scored e times lower before Penelope sees
// anything. That is deliberate there — the table's own words are "how much more a wrong tie costs than one left open was settled where it was learned" — but it means
// `from` is a leaned score, not a probability. A line on it is still honest while it is MEASURED against outcomes, which rule 13 requires anyway; reading it as a
// belief is not.
export const POINTS_BACK = "penelope-points-back", SPEAKER = "penelope-speaker";
const placeOf = (x) => `sha256:${x.doc}#s${x.order}t${x.row}:${x.kind}`;   // as talk-referents.mjs spells it; the same word must name the same place in both

export function joinsSaid(entries) {
  const first = new Map(), all = new Map(), out = [];
  const seen = (place, ref) => { if (!ref || !place) return; if (!first.has(ref)) first.set(ref, place);
    if (!all.has(ref)) all.set(ref, new Set()); all.get(ref).add(place); };
  // WHICH SET SHE PUBLISHES. talk-referents keeps two: her guesses, which carry the reader's lean towards joining, and a `firmer` set joined without it (unopened English texts, corrected key: 80.5% right against 87.5%, a fifth
  // of the right joins lost; Turkish, nine texts, went the other way, 88.8 against 84.6). A saying of sameness is contestable and the deniers run after it, so the firmer set is published where the reader said enough to build one, and her guesses only where it did not. The body says which.
  // what the reader offered each word, and with how much belief: the highest inside the referent she joined to is the partner she leaned on
  const offered = new Map();
  for (const e of entries ?? []) if (e?.kind === "panini.talk_links") for (const w of e.body?.words ?? [])
    if (w?.at) offered.set(placeOf(w.at), (w.possible ?? []).filter((c) => c && c.belief != null).map((c) => ({ place: placeOf(c), belief: c.belief })));
  for (const e of entries ?? []) {
    if (e?.kind !== "penelope.talk_referents") continue;
    const set = e.body?.firmer ?? e.body, firm = e.body?.firmer ? "the firmer set, joined without the reader's lean" : "her guesses; the reader did not say what it is without its lean";
    const held = (set?.held ?? []).filter((h) => h?.mention && h?.referent);
    const byMention = new Map(held.map((h) => [h.mention, h]));
    const under = new Map();                               // referent -> every place known to be on it, so a candidate can be tested for being inside it
    for (const [r, places] of all) under.set(r, [...places]);
    for (const [pl, r] of Object.entries(set?.referents ?? {})) { if (!under.has(r)) under.set(r, []); if (!under.get(r).includes(pl)) under.get(r).push(pl); }
    for (const [place, ref] of Object.entries(set?.referents ?? {})) {
      const h = byMention.get(place), was = first.get(ref);
      if (h && was && was !== place) {
        const inRef = new Set((under.get(ref) ?? []).filter((x) => x !== place));
        const leaned = h.by === "speaker" ? null : (offered.get(place) ?? []).filter((c) => inRef.has(c.place)).sort((a, b) => b.belief - a.belief)[0];
        const b = leaned?.place ?? was, by = h.by === "speaker" ? SPEAKER : POINTS_BACK;
        out.push({ id: `${e.id}:${place}`, kind: "same_referent", addr: `same:${[place, b].sort().join("~")}:${by}`,
          by: "penelope", of: [e.id], body: { a: place, b, by, polarity: "affirm", set: firm,
            ...(by === SPEAKER ? { rests: "who said it" } : { from: h.share ?? null, partner: leaned ? "the mention the reader weighed highest in this referent" : "the referent's first mention; the reader offered none inside it" }) } });
      }
      seen(place, ref);
    }
    for (const h of held) seen(h.mention, h.referent);
  }
  return out;
}

/** pairsOn(entries) -> every pair anyone has said anything about. Nothing is invented: a pair she was never
 *  told of is not hers to decide. */
export function pairsOn(entries) {
  const out = new Map();
  for (const e of [...(entries ?? []), ...joinsSaid(entries)]) if (e?.kind === "same_referent" && e.body?.a && e.body?.b) {
    const k = [e.body.a, e.body.b].sort().join("~"); if (!out.has(k)) out.set(k, k.split("~"));
  }
  return [...out.values()];
}

/** callOne(entries, { a, b, person }) -> what she would call for this perspective, and why. Reads only.
 *  The rule is NAMED, never implicit: whoever reads the call can see what it was called under. */
export function callOne(entries, { a, b, person }) { return calling(entries, person)(a, b); }
/** calling(entries, person) -> (a, b) -> her call. What stands and who is trusted is worked out once, and each pair is looked up in it */
function calling(entries, person) {
  const trusting = [...(person?.trusted ?? []), ...[...admitted(entries)].map((p) => `${DENIER}:${p}`)];
  const withHers = [...(entries ?? []), ...joinsSaid(entries)];
  const view = sameFor(withHers, { trusting }), about = new Map(), pairOf = (a, b) => [a, b].sort().join("~");
  for (const e of withHers) if (e.kind === "same_referent") { const k = pairOf(e.body?.a, e.body?.b); (about.get(k) ?? about.set(k, []).get(k)).push(e); }
  return (a, b) => callOf(view.pair(a, b), about.get(pairOf(a, b)) ?? [], trusting);
}
function callOf(p, said, trusting) {
  const mine = said.filter((e) => trusting.includes(e.body.by));
  const yes = mine.filter((e) => e.body.polarity !== "deny"), no = mine.filter((e) => e.body.polarity === "deny");

  if (p.state === "held" || p.state === "refused")
    return { state: p.state, called: null, rule: "reason settled it; a call here would overwrite what follows, not decide beyond it",
      under: p.under, set_aside: [], reopens_if: null };

  // NOBODY SHE TRUSTS HAS SPOKEN, so there is nothing to decide AMONG and she writes no call. An open world means none is never no (converse.mjs conv-eva), and that is
  // exactly why silence is not hers to answer: a `none` here would be a verdict on every pair the log has ever mentioned, and would say the same thing about each. The
  // first version did write one, and the instance's own test caught it: 279 test files, the two that failed were "a talk gets the same replies whether or not the door
  // was opened afresh" and the one for an earlier talk, because every call in those replies was this one and each carried a mention address that is not the same twice.
  if (p.state === "unsaid")
    return { state: "unsaid", called: null, rule: "nobody she trusts has spoken, so nothing was open and there is nothing to decide among",
      under: [], set_aside: [], reopens_if: said.length ? `she comes to trust one of ${[...new Set(said.map((e) => e.body.by))].sort().join(", ")}` : "anyone she trusts says something about this pair" };

  // contested: those she trusts disagree. A note denier reads each thing ALONE and needs nothing shared, so
  // where one stands against the pair she follows it and sets the affirmers aside — and says so.
  const notes = no.filter((e) => String(e.body.by).startsWith(`${DENIER}:`));
  if (notes.length)
    return { state: "contested", called: "other",
      rule: `a note on each thing alone stands against it (${notes.map((e) => String(e.body.by).slice(DENIER.length + 1)).sort().join(", ")}), and a note needs nothing shared to apply`,
      under: p.under, set_aside: yes.map((e) => ({ by: e.body.by, id: e.id })),
      reopens_if: "a standing is withdrawn from that property, or a witness names the two as one" };

  return { state: "contested", called: "none",
    rule: "those she trusts disagree and no reading of each thing alone decides it; she declines rather than guess",
    under: p.under, set_aside: [],
    reopens_if: `a property's standing admits one of ${[...new Set(no.map((e) => e.body.by))].sort().join(", ") || "the deniers"}, or one side stops saying it` };
}

/** decide(P, h, { entries, person }) -> her calls, written. Only where something was open: a held or refused
 *  pair gets no entry at all. Run again on the same log and nothing is added. */
export function decide(Pl, h, { entries, person }) {
  const out = [];
  const have = new Set((entries ?? []).filter((e) => e.kind === "penelope.same_call").map((e) => e.addr));
  const pairs = pairsOn(entries), call = pairs.length ? calling(entries, person) : null;
  for (const [a, b] of pairs) {
    const c = call(a, b);
    if (c.called === null) continue;                       // reason settled it: she says nothing
    const addr = `same_call:${[a, b].sort().join("~")}:${person?.who ?? "penelope"}`;
    if (have.has(addr)) continue;
    declare(h);
    const rests = (c.under ?? []).map((u) => u.id).filter(Boolean);
    out.push(Pl.weave(h, { cell: CALL_KINDS["penelope.same_call"], kind: "penelope.same_call", addr, of: rests,
      body: { pair: [a, b].sort(), for: person?.who ?? "penelope", state: c.state, called: c.called, rule: c.rule,
        under: c.under, set_aside: c.set_aside, reopens_if: c.reopens_if } }));
  }
  return out;
}

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
async function run(dir, forWhom, log) {
  const h = P.open(log, { dir: path.resolve(dir), writer: "penelope", members: false });
  const entries = P.entries(h);
  const person = personOf(entries, forWhom) ?? { who: forWhom, trusted: [] };
  const wrote = decide(P, h, { entries, person });
  return { for: person.who ?? forWhom, log, pairs: pairsOn(entries).length, called: wrote.length,
    by: Object.fromEntries(Object.entries(wrote.reduce((m, e) => ((m[e.body.called] = (m[e.body.called] ?? 0) + 1), m), {}))) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (process.argv.includes("--stay")) {
    const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
    for await (const line of rl) { if (!line.trim()) continue;
      try { const j = JSON.parse(line); console.log(JSON.stringify(await run(j.dir, j.for ?? "penelope", j.log ?? "beliefs"))); }
      catch (e) { console.log(JSON.stringify({ refused: true, why: String(e.message) })); } }
  } else {
    const dir = process.argv[2];
    if (!dir) { console.error("penelope refused: name the log's folder"); process.exit(2); }
    console.log(JSON.stringify(await run(dir, arg("for", "penelope"), arg("log", "beliefs"))));
  }
}

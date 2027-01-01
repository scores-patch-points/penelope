// penelope/organs/mind-in-talk.mjs — WHAT IS TOLD IN A TALK AS WHAT SOMEBODY SAW, DID OR WAS TOLD, AND A QUESTION ANSWERED FROM THAT. Nothing here is a second theory of mind:
// the events are knows-from-reading.mjs's, the record who-knows.mjs's. This hands them a talk off the log and reads a question's marks: the kāraka janus says it asks
// (`janus.owed`), the person features, and whether it holds one clause or more. No word of any language is named; names are the reader's lemmas, compared with each other.
//   knowsOf({ records, tells, beingAt })      → { events, told, forms } for one saying's records, with the whole talk read for what is a place
//   answerFrom({ entries, saying, observation, asked }) → { place | who | told } or null (the record says nothing: whatever janus said stands)
// PRESENCE IS SHOWN, NEVER ASSUMED (owner, 2026-12-27): a telling shows who is here (who does, is done to, is told, or is named beside the doing), each written as a
// `penelope.present` entry, NUL: still here, with the mark that showed it. One unsaid place stands for "here"; a move takes a being out of it.
// A NEW FRAME is read where a main clause sets its ground before its doer (an oblique or a clause ahead of the subject; adverbs were tried and opened one on a word that only joins sentences): the frame-setting position (Chafe
// 1976), a new index of time or place opening a new situation (Zwaan, Langston & Graesser 1995). Position only; no word is named.
// TYPED GAPS: a frame set after the doer, or by no mark at all, is missed; a frame set by an adverb alone is missed; who is asleep or
// turned away is shown like anyone; coming back is not read; going toward and going from are not told apart by the reading;
// a question's own doing is not matched to the doing told ("where did she put it" is answered as "where does she hold it to be"); only places, doers, tellers and the talk
// itself are asked for; the askers of one instance do not share a record.
import { eventsOf, rowsOf } from "./knows-from-reading.mjs"; import { recordOf, READER } from "./who-knows.mjs"; import { SELF, SPEAKER, withTold } from "./between.mjs";
export { SELF, SPEAKER };
const HERE = "·here", NOMINAL = new Set(["NOUN", "PROPN"]);
const feat = (r, k) => String(r?.feats ?? "").split("|").find((x) => x.startsWith(k + "="))?.slice(k.length + 1) ?? null;
const person = (r) => (r?.upos === "PRON" && feat(r, "PronType") === "Prs" ? feat(r, "Person") : null);
const named = (rows, r) => [...rows.filter((k) => k.head === r.id && ["compound", "flat", "amod", "fixed"].includes(k.deprel.split(":")[0])), r].sort((a, b) => a.id - b.id);
const nameOf = (rows, r) => named(rows, r).map((x) => (x.lemma || x.form).toLowerCase()).join(" ").replaceAll("_", " ");

/** records: every record of the talk so far, this saying's last `count` of them; tells(i): sentence i of this saying is a telling; whomAt(i, rowId): who a pronoun is taken for */
// parties (between.mjs partiesOf): the two who talk, by name. The chatbot is one of them where it is spoken to, and is no special self (owner, 2026-12-31)
export function knowsOf({ records, count, tells, whomAt = () => null, parties = { me: SPEAKER, you: SELF, to: [SELF] } }) {
  const offset = records.length - count, all = records.map(rowsOf);
  const beingAt = (i, id) => { const r = all[i].find((x) => x.id === id), p = person(r); if (p === "1") return parties.me; if (p === "2") return parties.you; return i >= offset ? whomAt(i - offset, id) : null; };
  // GOING FROM SOMEWHERE is read off the reader's own role: the doer of a doing with a source (apādāna) and nothing done to anything has left the others, whatever word says it
  const left = records.flatMap((rec, i) => {
    const node = new Map((rec.meaning?.nodes ?? []).map((n) => [n.key, n])), arcs = rec.meaning?.arcs ?? [], idOf = (key) => +Object.entries(rec.surface.keyOfId ?? {}).find(([, k]) => k === key)?.[0];
    return arcs.filter((a) => a.karaka === "apādāna" && a.from != null).flatMap((a) => {
      if (arcs.some((b) => b.from === a.from && b.karaka === "karman")) return [];
      const doers = arcs.filter((b) => b.from === a.from && b.karaka === "kartṛ" && node.has(b.to)), place = all[i].find((r) => r.id === idOf(a.to)); if (!place) return [];
      return doers.flatMap((b) => { const d = all[i].find((r) => r.id === idOf(b.to)); if (!d) return []; const who = [d, ...all[i].filter((k) => k.head === d.id && k.deprel.split(":")[0] === "conj")];
        return who.map((r) => (r.upos === "PRON" ? beingAt(i, r.id) : nameOf(all[i], r))).filter(Boolean).map((being) => ({ n: i, kind: "left", being, from: nameOf(all[i], place) })); });
    });
  });
  // what each telling shows: a new ground, and who is on it
  const frames = [], shown = [];
  for (let i = offset; i < records.length; i++) {
    if (!tells(i - offset)) continue; const rows = all[i], main = rows.find((r) => r.head === 0); if (!main) continue;
    const base = (d) => d.split(":")[0], doer = rows.find((r) => r.head === main.id && base(r.deprel) === "nsubj");
    // THE GROUND A SCENE IS NAMED BY: what stands before the doer in the reader's own place (adhikaraṇa) or time (kāla) role. A clause there, or a word the reader gave no role, opens a ground with no name;
    // a word read in any other role ("with a smile, ...") opens none, and what was here goes on fading until it is shown again
    const roleOn = (r) => { const keys = records[i].surface.keyOfId ?? {}; return (records[i].meaning?.arcs ?? []).find((a) => a.from === keys[main.id] && a.to === keys[r.id])?.karaka ?? null; };
    for (const r of rows.filter((x) => x.head === main.id && ["obl", "advcl"].includes(base(x.deprel)) && x.id < (doer?.id ?? main.id))) {
      const role = base(r.deprel) === "obl" ? roleOn(r) : null; if (role && !["adhikaraṇa", "kāla"].includes(role)) continue;
      frames.push({ n: i, kind: "frame", ...(role ? { ground: nameOf(rows, r), by: role } : {}) }); break;
    }
    const inSaying = (r) => { const seen = new Set(); for (let u = r; u && u.head && !seen.has(u.id); u = rows.find((x) => x.id === u.head)) { seen.add(u.id); if (["ccomp", "parataxis"].includes(base(u.deprel))) return true; } return false; };
    for (const r of rows) {
      const v = rows.find((x) => x.id === r.head), d = base(r.deprel); if (!v || v.upos !== "VERB" || !["nsubj", "obj", "iobj", "obl"].includes(d) || inSaying(v) || feat(v, "Polarity") === "Neg") continue;
      for (const m of [r, ...rows.filter((k) => k.head === r.id && base(k.deprel) === "conj")]) {
        const being = m.upos === "PRON" ? beingAt(i, m.id) : NOMINAL.has(m.upos) ? nameOf(rows, m) : null;
        if (being) shown.push({ n: i, kind: "present", being, by: d, sure: d === "nsubj" || m.upos === "PROPN" });
      }
    }
  }
  // who left is not also read as going there
  const read = eventsOf({ eot: records }, { beingAt }).events.filter((e) => !(e.kind === "move" && left.some((l) => l.n === e.n && l.being === e.being)));
  const rank = { frame: 0, present: 1 }, events = [...frames, ...shown, ...read, ...left].sort((a, b) => a.n - b.n || (rank[a.kind] ?? 2) - (rank[b.kind] ?? 2)).filter((e) => e.n >= offset && tells(e.n - offset)).map((e) => ({ ...e, n: e.n - offset }));
  const forms = {}; for (const rows of all.slice(offset)) for (const r of rows) if (NOMINAL.has(r.upos)) forms[nameOf(rows, r)] ??= named(rows, r).map((x) => x.form).join(" ");
  return { events: withTold(events, parties), forms };
}

/** the record of one asker's talk, off the log: every `penelope.knows` entry of theirs, in order */
/** parties: who "I" and "you" are to the one asking now (partiesOf); an entry written before the parties were named says `·speaker` and `·self`, and is read as them. With `talk`, of that talk between others, whoever spoke; without, only what the asker said to her */
export function recordOfTalk(entries, source, { talk = null, parties = { me: SPEAKER, you: SELF, to: [SELF] } } = {}) {
  const named = (x) => (talk !== null ? x : x === SPEAKER ? parties.me : x === SELF ? parties.you : x);
  const inIt = (e) => (e.body.talk ?? null) === talk && (talk !== null || e.body.source === source);
  const events = [], texts = [], forms = {}, baseOf = new Map(), nth = new Map(); // nth: the sentence each observation is
  for (const k of entries.filter((e) => e.kind === "penelope.knows" && inIt(e))) {
    const base = texts.length; baseOf.set(k.body.saying, base); for (const t of k.body.told) { nth.set(t.observation, texts.length); texts.push(t); } Object.assign(forms, k.body.forms);
    for (const e of k.body.events) events.push({ ...e, n: base + e.n, ...(e.by ? { by: named(e.by) } : {}), ...(e.being ? { being: named(e.being) } : {}), ...(e.to ? { to: e.to.map(named) } : {}) });
  }
  for (const p of entries.filter((e) => e.kind === "penelope.present" && inIt(e) && baseOf.has(e.body.saying))) events.push({ kind: "present", n: baseOf.get(p.body.saying) + p.body.n, being: named(p.body.being), by: p.body.by, sure: p.body.sure });
  // a telling its teller took back (took-back.mjs writes a `retract`): the path was followed and then corrected
  for (const r of entries.filter((e) => e.kind === "retract")) for (const o of r.of ?? []) if (nth.has(o) && nth.has(r.body.by)) events.push({ kind: "refute", n: nth.get(r.body.by), of: nth.get(o) });
  const beings = [...new Set(events.filter((e) => !e.party).flatMap((e) => (e.kind === "claim" ? [e.by, ...(e.to ?? [])] : e.kind === "move" || e.kind === "left" ? [e.being] : e.kind === "at" ? [e.by] : [])).filter(Boolean))];
  for (const e of events) if (e.kind === "present" && e.sure && !beings.includes(e.being)) beings.push(e.being);
  // being told is being there
  for (const e of events.filter((x) => x.kind === "claim" && !x.party)) for (const h of e.to ?? []) events.push({ kind: "present", n: e.n, being: h, by: "told", sure: true });
  const rank = { frame: 0, present: 1, refute: 3 };
  events.sort((a, b) => a.n - b.n || (rank[a.kind] ?? 2) - (rank[b.kind] ?? 2));
  const record = recordOf(events.filter((e) => e.kind !== "present" || beings.includes(e.being)).map((e) => (e.kind === "present" ? { ...e, place: HERE } : e)));
  return { record, events, texts, forms, beings, parties, things: new Set(events.filter((e) => !e.party).map((e) => e.thing).filter(Boolean)), places: new Set(events.map((e) => e.place).filter(Boolean)) };
}

/** answerFrom({ T, records, places }) — T: recordOfTalk; records: the question's; places: janus.owed's. A place of a record that marks an order is left alone. */
export function answerFrom({ T, records, places }) {
  const { me, you } = T.parties;
  for (const p of places ?? []) {
    const rec = records[p.record ?? 0]; if (!rec) continue;
    // ASKED WITH AN ORDER ("Wer sang zuerst?", who sang FIRST): the reader marks which came first on the record (`time_order`), and who did it is then not what is asked. Janus answers such a question or says it is open; it is not
    // filled from who did what (2027-01-01: with two told and neither before the other, janus left it open and "Felix" was said all the same, a name from the tellings).
    if (rec.time_order?.length) continue; const rows = rowsOf(rec), id = Object.entries(rec.surface.keyOfId ?? {}).find(([, k]) => k === p.at)?.[0], asked = rows.find((r) => r.id === +id); if (!asked) continue;
    const persons = new Set(rows.map(person).filter(Boolean));
    const mentions = rows.flatMap((r) => (person(r) === "1" ? [{ name: me, row: r }] : person(r) === "2" ? [{ name: you, row: r }] : NOMINAL.has(r.upos) ? [{ name: nameOf(rows, r), row: r }] : []));
    const thing = mentions.find((m) => T.things.has(m.name))?.name ?? null, holders = mentions.filter((m) => T.beings.includes(m.name) && m.name !== thing).map((m) => m.name);
    const clauses = rows.filter((r) => rows.some((k) => k.head === r.id && ["nsubj", "cop"].includes(k.deprel.split(":")[0]))).length;
    const restOf = (e) => (e && e.n >= 0 ? [T.texts[e.n].text] : []), tellings = T.texts.filter((t) => t.lemmas), say = (name) => T.forms[name] ?? name;
    // what was said to her, or what she was told about them: asked of the one spoken to and naming the one speaking (or the reverse)
    if (p.place === "karman" && persons.has("1") && persons.has("2") && !rows.some((r) => feat(r, "Reflex") === "Yes")) return tellings.length ? { told: tellings.map((t) => t.text) } : null;
    if (p.place === "kartṛ" && asked.upos === "PRON") {
      const doing = rows.find((r) => r.id === asked.head), to = rows.filter((r) => r.head === doing?.id && ["iobj", "obj"].includes(r.deprel.split(":")[0]) && r.id !== asked.id);
      const hearer = to.map((r) => (person(r) === "2" ? you : person(r) === "1" ? me : NOMINAL.has(r.upos) && T.beings.includes(nameOf(rows, r)) ? nameOf(rows, r) : null)).find(Boolean) ?? null;
      if (hearer !== null && hearer === you) { // who told the one asked: the one speaking, in their own words
        const words = new Set(rows.filter((r) => NOMINAL.has(r.upos)).map((r) => r.lemma.toLowerCase())), mine = tellings.filter((t) => [...words].every((w) => t.lemmas.includes(w))); return words.size && mine.length ? { told: mine.map((t) => t.text) } : null; }
      if (!thing) continue;
      const truth = T.record.holds(READER, thing); if (!truth) continue;
      if (hearer) { const c = T.events.findLast((e) => e.kind === "claim" && !e.party && e.thing === thing && e.to.includes(hearer)); return c ? { who: [c.by], say, rests: [T.texts[c.n].text], tried: T.beings } : null; }
      if (clauses < 2) { const d = T.events.findLast((e) => e.kind === "at" && e.thing === thing && e.by); return d ? { who: [d.by], say, rests: [T.texts[d.n].text], tried: T.beings } : null; }
      const where = mentions.find((m) => T.places.has(m.name))?.name ?? truth.place, who = T.beings.filter((b) => b !== me && b !== you && T.record.holds(b, thing)?.place === where);
      return who.length ? { who, say, rests: [...new Set(who.flatMap((b) => restOf(T.record.holds(b, thing))))], tried: T.beings.filter((b) => b !== me && b !== you) } : null;
    }
    if (p.place === "adhikaraṇa" && thing) {
      // whose holding is asked: nobody named → what is so as told; one named → theirs; one inside another → what the outer takes the inner to hold
      const got = !holders.length ? T.record.holds(READER, thing) : holders.length === 1 ? T.record.holds(holders[0], thing) : T.record.thinks(holders.at(-2), holders.at(-1), thing);
      return got ? { place: say(got.place), rests: restOf(got) } : null;
    }
  }
  return null;
}

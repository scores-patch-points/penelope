// penelope/organs/mind-in-talk.mjs — WHAT IS TOLD IN A TALK AS WHAT SOMEBODY SAW, DID OR WAS TOLD, AND A QUESTION ANSWERED FROM THAT. Nothing here is a second theory of mind:
// the events are knows-from-reading.mjs's, the record who-knows.mjs's. This hands them a talk off the log and reads a question's marks: the kāraka janus says it asks
// (`janus.owed`), the person features, and whether it holds one clause or more. No word of any language is named; names are the reader's lemmas, compared with each other.
//   knowsOf({ records, tells, beingAt })      → { events, told, forms } for one saying's records, with the whole talk read for what is a place
//   answerFrom({ entries, saying, observation, asked }) → { place | who | told } or null (the record says nothing: whatever janus said stands)
// DECLARED ASSUMPTION: whoever takes part in what is told was together with the others until said to have gone somewhere. who-knows.mjs sees only what happened where one was,
// so each being is put in one unsaid place before anything else, and any move takes them out of it.
// TYPED GAPS: coming back is not read; going toward and going from are not told apart by the reading; being there is not read off "while she watches";
// a question's own doing is not matched to the doing told ("where did she put it" is answered as "where does she hold it to be"); only places, doers, tellers and the talk
// itself are asked for; the askers of one instance do not share a record.
import { eventsOf, rowsOf } from "./knows-from-reading.mjs"; import { recordOf, READER } from "./who-knows.mjs";
export const SPEAKER = "·speaker", SELF = "·self";
const HERE = "·here", NOMINAL = new Set(["NOUN", "PROPN"]);
const feat = (r, k) => String(r?.feats ?? "").split("|").find((x) => x.startsWith(k + "="))?.slice(k.length + 1) ?? null;
const person = (r) => (r?.upos === "PRON" && feat(r, "PronType") === "Prs" ? feat(r, "Person") : null);
const named = (rows, r) => [...rows.filter((k) => k.head === r.id && ["compound", "flat", "amod", "fixed"].includes(k.deprel.split(":")[0])), r].sort((a, b) => a.id - b.id);
const nameOf = (rows, r) => named(rows, r).map((x) => (x.lemma || x.form).toLowerCase()).join(" ").replaceAll("_", " ");

/** records: every record of the talk so far, this saying's last `count` of them; tells(i): sentence i of this saying is a telling; whomAt(i, rowId): who a pronoun is taken for */
export function knowsOf({ records, count, tells, whomAt = () => null }) {
  const offset = records.length - count, all = records.map(rowsOf);
  const beingAt = (i, id) => { const r = all[i].find((x) => x.id === id), p = person(r); if (p === "1") return SPEAKER; if (p === "2") return SELF; return i >= offset ? whomAt(i - offset, id) : null; };
  // GOING FROM SOMEWHERE is read off the reader's own role: the doer of a doing with a source (apādāna) and nothing done to anything has left the others, whatever word says it
  const left = records.flatMap((rec, i) => {
    const node = new Map((rec.meaning?.nodes ?? []).map((n) => [n.key, n])), arcs = rec.meaning?.arcs ?? [], idOf = (key) => +Object.entries(rec.surface.keyOfId ?? {}).find(([, k]) => k === key)?.[0];
    return arcs.filter((a) => a.karaka === "apādāna" && a.from != null).flatMap((a) => {
      if (arcs.some((b) => b.from === a.from && b.karaka === "karman")) return [];
      const doers = arcs.filter((b) => b.from === a.from && b.karaka === "kartṛ" && node.has(b.to)), place = all[i].find((r) => r.id === idOf(a.to)); if (!place) return [];
      return doers.flatMap((b) => { const d = all[i].find((r) => r.id === idOf(b.to)); if (!d) return []; const who = [d, ...all[i].filter((k) => k.head === d.id && k.deprel.split(":")[0] === "conj")];
        return who.map((r) => (r.upos === "PRON" ? beingAt(i, r.id) : nameOf(all[i], r))).filter(Boolean).map((being) => ({ n: i, kind: "move", being, place: nameOf(all[i], place) })); });
    });
  });
  const read = eventsOf({ eot: records }, { beingAt }).events.filter((e) => !(e.kind === "move" && left.some((l) => l.n === e.n && l.being === e.being)));
  const events = [...read, ...left].sort((a, b) => a.n - b.n).filter((e) => e.n >= offset && tells(e.n - offset)).map((e) => ({ ...e, n: e.n - offset }));
  const forms = {}; for (const rows of all.slice(offset)) for (const r of rows) if (NOMINAL.has(r.upos)) forms[nameOf(rows, r)] ??= named(rows, r).map((x) => x.form).join(" ");
  return { events, forms };
}

/** the record of one asker's talk, off the log: every `penelope.knows` entry of theirs, in order */
export function recordOfTalk(entries, source) {
  const events = [], texts = [], forms = {};
  for (const k of entries.filter((e) => e.kind === "penelope.knows" && e.body.source === source)) {
    const base = texts.length; for (const t of k.body.told) texts.push(t); Object.assign(forms, k.body.forms);
    for (const e of k.body.events) events.push({ ...e, n: base + e.n });
  }
  const beings = [...new Set(events.flatMap((e) => (e.kind === "claim" ? [e.by, ...(e.to ?? [])] : e.kind === "move" ? [e.being] : [e.by])).filter(Boolean))];
  const record = recordOf([...beings.map((b) => ({ n: -1, kind: "move", being: b, place: HERE })), ...events]);
  return { record, events, texts, forms, beings, things: new Set(events.map((e) => e.thing).filter(Boolean)), places: new Set(events.map((e) => e.place).filter((p) => p !== HERE)) };
}

/** answerFrom({ T, records, places }) — T: recordOfTalk; records: the question's; places: janus.owed's */
export function answerFrom({ T, records, places }) {
  for (const p of places ?? []) {
    const rec = records[p.record ?? 0]; if (!rec) continue; const rows = rowsOf(rec), id = Object.entries(rec.surface.keyOfId ?? {}).find(([, k]) => k === p.at)?.[0], asked = rows.find((r) => r.id === +id); if (!asked) continue;
    const persons = new Set(rows.map(person).filter(Boolean));
    const mentions = rows.flatMap((r) => (person(r) === "1" ? [{ name: SPEAKER, row: r }] : person(r) === "2" ? [{ name: SELF, row: r }] : NOMINAL.has(r.upos) ? [{ name: nameOf(rows, r), row: r }] : []));
    const thing = mentions.find((m) => T.things.has(m.name))?.name ?? null, holders = mentions.filter((m) => T.beings.includes(m.name) && m.name !== thing).map((m) => m.name);
    const clauses = rows.filter((r) => rows.some((k) => k.head === r.id && ["nsubj", "cop"].includes(k.deprel.split(":")[0]))).length;
    const restOf = (e) => (e && e.n >= 0 ? [T.texts[e.n].text] : []), tellings = T.texts.filter((t) => t.lemmas), say = (name) => T.forms[name] ?? name;
    // what was said to her, or what she was told about them: asked of the one spoken to and naming the one speaking (or the reverse)
    if (p.place === "karman" && persons.has("1") && persons.has("2") && !rows.some((r) => feat(r, "Reflex") === "Yes")) return tellings.length ? { told: tellings.map((t) => t.text) } : null;
    if (p.place === "kartṛ" && asked.upos === "PRON") {
      const doing = rows.find((r) => r.id === asked.head), to = rows.filter((r) => r.head === doing?.id && ["iobj", "obj"].includes(r.deprel.split(":")[0]) && r.id !== asked.id);
      const hearer = to.map((r) => (person(r) === "2" ? SELF : person(r) === "1" ? SPEAKER : NOMINAL.has(r.upos) && T.beings.includes(nameOf(rows, r)) ? nameOf(rows, r) : null)).find(Boolean) ?? null;
      if (hearer === SELF) { // who told her: the one speaking, in their own words
        const words = new Set(rows.filter((r) => NOMINAL.has(r.upos)).map((r) => r.lemma.toLowerCase())), mine = tellings.filter((t) => [...words].every((w) => t.lemmas.includes(w))); return words.size && mine.length ? { told: mine.map((t) => t.text) } : null; }
      if (!thing) continue;
      const truth = T.record.holds(READER, thing); if (!truth) continue;
      if (hearer) { const c = T.events.findLast((e) => e.kind === "claim" && e.thing === thing && e.to.includes(hearer)); return c ? { who: [c.by], say, rests: [T.texts[c.n].text], tried: T.beings } : null; }
      if (clauses < 2) { const d = T.events.findLast((e) => e.kind === "at" && e.thing === thing && e.by); return d ? { who: [d.by], say, rests: [T.texts[d.n].text], tried: T.beings } : null; }
      const where = mentions.find((m) => T.places.has(m.name))?.name ?? truth.place, who = T.beings.filter((b) => b !== SPEAKER && b !== SELF && T.record.holds(b, thing)?.place === where);
      return who.length ? { who, say, rests: [...new Set(who.flatMap((b) => restOf(T.record.holds(b, thing))))], tried: T.beings.filter((b) => b !== SPEAKER && b !== SELF) } : null;
    }
    if (p.place === "adhikaraṇa" && thing) {
      // whose holding is asked: nobody named → what is so as told; one named → theirs; one inside another → what the outer takes the inner to hold
      const got = !holders.length ? T.record.holds(READER, thing) : holders.length === 1 ? T.record.holds(holders[0], thing) : T.record.thinks(holders.at(-2), holders.at(-1), thing);
      return got ? { place: say(got.place), rests: restOf(got) } : null;
    }
  }
  return null;
}

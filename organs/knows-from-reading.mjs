// penelope/organs/knows-from-reading.mjs: a reading's marks -> the events who-knows.mjs takes. Reads relations and parts of speech only: no word lists, no language named.
// In: Panini's readDocument result (eot rows, givers), and optionally `places`: what a word does in its language, learned from text ({ noun(lemma), verb(lemma) } -> how surely it is, or
// takes, a WHERE; null when unknown). Without it, only what this text itself shows to be a place counts.
// Whose a sentence is comes from the reading's givers (attribution): what stands inside somebody's saying or thinking becomes that one's claim, never a fact of the text.
// TYPED GAPS: one place a sentence; a doer left unsaid is not filled in; a pronoun is followed only through `beingAt`, handed in; denied and merely possible sentences are left out, and counted.
const base = (d) => String(d ?? "").split(":")[0], CORE = ["nsubj", "obj", "iobj", "obl", "nmod"];
export function rowsOf(rec) { return (rec.surface?.lines ?? []).map((l) => l.split("\t")).filter((c) => c.length > 7 && Number.isInteger(Number(c[0]))).map((c) => ({ id: +c[0], form: c[1], lemma: c[2], upos: c[3], feats: c[5], head: +c[6], deprel: c[7] })); }
const feat = (r, k) => String(r?.feats ?? "").split("|").find((x) => x.startsWith(k + "="))?.slice(k.length + 1) ?? null;

export function eventsOf(reading, { places = null, beingAt = null, sure = 2 } = {}) {
  const events = [], left = { denied: 0, noDoer: 0 }, known = new Set(), S = (reading.eot ?? []).map((rec, i) => ({ rec, i, rows: rowsOf(rec) }));
  const kidsOf = (rows, id) => rows.filter((r) => r.head === id), nominal = (r) => r && ["NOUN", "PROPN", "PRON"].includes(r.upos);
  // a thing's name: its head with whatever is built into the name
  const nameOf = (rows, r) => [...kidsOf(rows, r.id).filter((k) => ["compound", "flat", "amod", "fixed"].includes(base(k.deprel))), r].sort((a, b) => a.id - b.id).map((x) => (x.lemma || x.form).toLowerCase()).join(" ").replaceAll("_", " ");
  const being = (rows, r, i) => (r.upos === "PRON" ? beingAt?.(i, r.id) ?? null : nameOf(rows, r));
  const joined = (rows, r) => [r, ...kidsOf(rows, r.id).filter((k) => base(k.deprel) === "conj" && nominal(k))];
  // the clauses of a sentence, each with its doer, what it is done to, where, and to whom
  const clauses = ({ rows }) => rows.filter((r) => kidsOf(rows, r.id).some((k) => ["nsubj", "obj", "obl"].includes(base(k.deprel))) || r.head === 0).map((v) => { const K = kidsOf(rows, v.id), one = (d) => K.filter((k) => base(k.deprel) === d && nominal(k)); const passive = K.some((k) => k.deprel === "nsubj:pass");
    return { v, doer: passive ? null : one("nsubj")[0] ?? null, done: passive ? one("nsubj")[0] ?? null : one("obj")[0] ?? null, to: one("iobj")[0] ?? null, wheres: [...one("obl"), ...one("obj").flatMap((o) => kidsOf(rows, o.id).filter((k) => base(k.deprel) === "nmod" && nominal(k)))], denied: feat(v, "Polarity") === "Neg" || K.some((k) => feat(k, "Polarity") === "Neg"), stands: nominal(v) || v.upos === "ADV" ? v : null }; });
  // a first look over the whole text: what it says is IN something shows that something to be a place
  for (const s of S) for (const c of clauses(s)) if (c.stands && c.doer && kidsOf(s.rows, c.v.id).some((k) => base(k.deprel) === "case")) known.add(nameOf(s.rows, c.stands));
  // what the verb is seen to take decides first: "likes the office" is no move, though an office is a place. Only a verb never seen leaves it to the noun
  const isPlace = (rows, r, v) => { const verb = places?.verb?.(v.lemma) ?? null; return verb !== null ? verb > sure : known.has(nameOf(rows, r)) || (places?.noun?.(r.lemma.toLowerCase()) ?? 0) > sure; };
  for (let round = 0; round < 2; round++) for (const s of S) for (const c of clauses(s)) if (c.doer && c.done && !c.wheres.length && c.v.upos === "VERB" && isPlace(s.rows, c.done, c.v)) known.add(nameOf(s.rows, c.done));
  for (const s of S) for (const c of clauses(s)) {
    const { rows, i } = s; if (c.denied) { left.denied++; continue; }
    // inside whose saying or thinking: the frame's own doer and listener, from the marks the givers were made of
    let up = c.v, holder = null, to = []; const chain = new Set(); while (up && up.head && !chain.has(up.id)) { chain.add(up.id); const h = rows.find((r) => r.id === up.head); if (h && ["ccomp", "parataxis"].includes(base(up.deprel))) { const f = clauses(s).find((x) => x.v.id === h.id); if (f?.doer) { holder = being(rows, f.doer, i); to = [f.to, ...(f.to ? [] : f.done && nominal(f.done) ? [f.done] : [])].filter(Boolean).flatMap((x) => joined(rows, x)).map((x) => being(rows, x, i)).filter(Boolean); break; } } up = h; }
    if (!holder) { const g = reading.givers?.[i]?.ladder?.at(-1); if (g?.rung === 4 && g.who && clauses(s).every((x) => !(x.doer && nameOf(rows, x.doer) === String(g.who).toLowerCase()))) holder = String(g.who).toLowerCase(); }
    const say = (thing, place, by) => { if (thing === place) return; events.push(holder ? { n: i, kind: "claim", by: holder, to, thing, place } : { n: i, kind: "at", thing, place, ...(by ? { by } : {}) }); };
    if (c.stands && c.doer && kidsOf(rows, c.v.id).some((k) => base(k.deprel) === "case")) { for (const d of joined(rows, c.doer)) say(being(rows, d, i), nameOf(rows, c.stands), null); continue; }
    if (c.v.upos !== "VERB") continue;
    // an oblique ahead of the doer sets the ground the doing is on; where the thing goes is looked for after it first
    const marked = c.wheres.filter((w) => kidsOf(rows, w.id).some((k) => base(k.deprel) === "case") || feat(w, "Case")), where = marked.find((w) => !c.doer || w.id > c.doer.id) ?? marked[0] ?? null;
    if (c.done && where) { const by = c.doer ? being(rows, c.doer, i) : null; if (!by) left.noDoer++; say(nameOf(rows, c.done), nameOf(rows, where), by); continue; }
    const goal = c.done && isPlace(rows, c.done, c.v) ? c.done : !c.done && where && isPlace(rows, where, c.v) ? where : null;
    if (goal && c.doer && !holder) for (const d of joined(rows, c.doer)) { const b = being(rows, d, i); if (b) events.push({ n: i, kind: "move", being: b, place: nameOf(rows, goal) }); }
  }
  return { events, left, places: [...known] };
}

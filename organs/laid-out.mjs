// penelope/organs/laid-out.mjs — ONE THING TO SAY, LAID OUT IN ANY FORMAT. What she has to say is claims; a claim is a doing and what stands in each place round it (kartṛ, karman …). That tree is the
// same whatever it is laid out as. A format is no code: it is the marks that open, part and close three things (all of it, one claim, one place), and how a mark that would be mistaken for one of
// them is written. A format nobody here thought of is one more row of marks. The words in each place are written by the reader's grammar, as every word of hers is.
//   treeOf(rows) → { doing: rows, opens, places: [{ place, rows, opens }] } | null   opens: the piece holds the sentence's first word, whose capital may be the sentence's. rows: one clause, as the reader gives it. `karaka`: row id → the kāraka the record gives that arc
//   layOut(claims, marks) → text                                              claims: [[{ place, text }]], the first place being the doing
// DECLARED: a place is named by its kāraka, or by the relation where the record gives none; these are names of places and no words of the talk's language.
const base = (r) => String(r ?? "").split(":")[0], FEATS = (r) => String(r.feats ?? "_").split("|"), RELATIONS = new Set(["nsubj", "csubj", "obj", "iobj", "obl", "xcomp", "ccomp", "advcl", "advmod", "vocative", "dislocated"]); // the scheme's own names of what stands round a doing; all else is part of the doing's own words
export const denies = (r) => FEATS(r).some((f) => f === "Polarity=Neg" || (f.startsWith("PronType=") && f.slice(9).split(",").includes("Neg"))), DOING = "kriyā";
const under = (rows, id) => { const out = new Set([id]); for (let grew = true; grew;) { grew = false; for (const r of rows) if (!out.has(r.id) && out.has(r.head)) { out.add(r.id); grew = true; } } return out; };
/** the rows of `ids` as a clause of their own: numbered from one, `top` its root */
export const alone = (rows, ids, top) => { const kept = rows.filter((r) => ids.has(r.id)).sort((a, b) => a.id - b.id), no = new Map(kept.map((r, i) => [r.id, i + 1])); return kept.map((r) => ({ ...r, id: no.get(r.id), head: r.id === top ? 0 : no.get(r.head), deprel: r.id === top ? "root" : r.deprel })); };
export function treeOf(all, karaka = new Map()) {
  const rows = all.filter((r) => r.upos !== "PUNCT"), top = rows.find((r) => r.head === 0); if (!top) return null;
  const round = rows.filter((r) => r.head === top.id && RELATIONS.has(base(r.deprel)) && !(base(r.deprel) === "advmod" && denies(r))), gone = new Set(round.flatMap((r) => [...under(rows, r.id)])), met = new Map();
  const first = rows[0]?.id, name = (r) => { const n = karaka.get(r.id) ?? base(r.deprel), k = (met.get(n) ?? 0) + 1; met.set(n, k); return k === 1 ? n : `${n}.${k}`; };
  return { doing: alone(rows, new Set(rows.filter((r) => !gone.has(r.id)).map((r) => r.id)), top.id), opens: !gone.has(first), places: round.map((r) => { const ids = under(rows, r.id); return { place: name(r), rows: alone(rows, ids, r.id), opens: ids.has(first) }; }) };
}
/** THE MARKS OF A FORMAT: all / one / place: [opens, parts, closes]. `named`: what stands between a place's name and its words (null: the name is not written there). `head`: the names are written once above,
 *  then `rule` for each. `every`: a place that a claim leaves empty is still written. `says`: [mark, how it is written inside words], in order. */
export const FORMATS = Object.freeze({
  table: { all: ["", "\n", "\n"], one: ["| ", " | ", " |"], place: ["", ""], named: null, head: true, rule: "---", every: true, says: [["\\", "\\\\"], ["|", "\\|"], ["\n", " "]] },
  json: { all: ["[\n  ", ",\n  ", "\n]\n"], one: ["{ ", ", ", " }"], place: ["\"", "\""], named: "\": \"", says: [["\\", "\\\\"], ["\"", "\\\""], ["\n", "\\n"]] },
  csv: { all: ["", "\n", "\n"], one: ["", ",", ""], place: ["\"", "\""], named: null, head: true, rule: null, every: true, says: [["\"", "\"\""]] },
  xml: { all: ["<all>\n", "\n", "\n</all>\n"], one: ["<claim>", "", "</claim>"], place: ["<place name=\"", "</place>"], named: "\">", says: [["&", "&amp;"], ["<", "&lt;"], [">", "&gt;"], ["\"", "&quot;"]] },
});
export function layOut(claims, F) {
  const says = (t) => F.says.reduce((x, [mark, as]) => x.replaceAll(mark, as), String(t)), laid = ([open, part, close], xs) => open + xs.join(part) + close, names = [...new Set(claims.flatMap((c) => c.map((p) => p.place)))];
  const put = (name, text) => F.place[0] + (F.named === null ? "" : says(name) + F.named) + says(text) + F.place[1];
  const line = (c) => laid(F.one, (F.every ? names.map((place) => c.find((p) => p.place === place) ?? { place, text: "" }) : c).map((p) => put(p.place, p.text)));
  return laid(F.all, [...(F.head ? [laid(F.one, names.map((n) => put(n, n))), ...(F.rule ? [laid(F.one, names.map(() => F.rule))] : [])] : []), ...claims.map(line)]);
}

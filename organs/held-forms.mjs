// organs/held-forms.mjs — WHICH NAME FORMS PENELOPE HOLDS AS ONE, for the asker: from the sayings in the log (affirmed or denied), judged by referent-beliefs.
// The caller hands the log: all() -> entries, logOf(q) -> this question's entries, write(writer, cell, kind, q, body). Appends `carried` and `held` entries; erases nothing.
import { sameFor } from "./referent-beliefs.mjs";
const plain = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/\p{M}/gu, ""); // regex-ok: unicode accent marks on a name's letters, not language

export function makeHeldForms({ all, logOf, write }) {
  return function holdForms(q) {
  const log = logOf(q), claims = log.filter((e) => e.kind === "claim"), names = [...new Set(claims.map((e) => e.body.name))];
  const sayings = all().filter((e) => e.kind === "saying"), view = sameFor(sayings.map((e) => ({ ...e, kind: "same_referent" })));
  const earlier = sayings.filter((e) => e.body.q !== q && (names.includes(e.body.a) || names.includes(e.body.b)));
  if (earlier.length) write("penelope", "CON·Pattern", "carried", q, { sayings: earlier.map((e) => e.id), says: "forms she was told about on earlier questions" });
  const often = (x) => claims.filter((e) => e.body.name === x).length, groups = [];
  for (const name of [...names].sort((a, b) => often(b) - often(a))) { const fits = groups.filter((g) => g.some((m) => view.same(m, name)));
    const clash = fits.some((g) => fits.some((h) => g.some((x) => h.some((y) => view.pair(x, y).state === "refused")))) || fits.some((g) => g.some((m) => view.pair(m, name).state === "refused"));
    if (!fits.length || clash) groups.push([name]); else { fits[0].push(name); for (const g of fits.slice(1)) { fits[0].push(...g); groups.splice(groups.indexOf(g), 1); } } }
  for (const g of groups) { const as = g.reduce((a, b) => (often(b) > often(a) || (often(b) === often(a) && b.split(" ").length > a.split(" ").length) ? b : a)); write("penelope", "DEF·Figure", "held", q, { as, forms: g }); }
};
}

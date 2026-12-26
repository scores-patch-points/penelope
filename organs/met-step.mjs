#!/usr/bin/env node
// penelope/organs/met-step.mjs — PENELOPE'S STEP ON THE LOG FOR WHETHER THE NEXT SAYING MEETS A PLACE LEFT OPEN. One process; it is given the log's folder and nothing else, and loads no other part.
// For each `janus.owed` with places, the next observation on the same log from the same source is looked at, and one `penelope.met` is written:
//   filled    a word of it holds the kāraka asked (for "whether": an interjection, or a word marked for polarity)
//   unseen    none does. It is NOT "not met": a bare fragment ("At home.") is often read with no kāraka at all.
// It judges only places asked. Whether a telling was taken up is not judged here. No list of words of any language.
// MEASURED (2026-12-26, English, 68 pairs): filled in 54% of real replies and 40% of turns from elsewhere, short of the mark set (99% of shuffles). Nothing should be decided on it alone. Not wired into a saying.
//   node organs/met-step.mjs <logdir>   env: PHAROS_LIB
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "penelope", KIND = "penelope.met", CELL = "EVA·Figure", GAPS = Object.freeze(["fragment_role_unread", "taking_up_of_a_telling_unjudged"]);
const has = (n, name) => !!n.feats?.some((f) => f.name === name);
export function metOf(places, records) {
  const nodes = (records ?? []).flatMap((r) => r.meaning?.nodes ?? []).concat((records ?? []).flatMap((r) => r.meaning?.markers ?? [])), roles = new Set((records ?? []).flatMap((r) => (r.meaning?.arcs ?? []).filter((a) => a.from).map((a) => a.panini)));
  return places.map((p) => ({ place: p.place, met: (p.place === "whether" ? nodes.some((n) => n.upos === "INTJ" || has(n, "Polarity")) : roles.has(p.place)) ? "filled" : "unseen" }));
}
export function sayMet({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), out = [];
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  for (const owed of all.filter((e) => e.kind === "janus.owed" && e.by === "janus" && !gone.has(e.id) && e.body.places?.length)) {
    const i = all.findIndex((e) => e.id === owed.body.observation), next = all.slice(i + 1).find((e) => e.kind === "observation" && e.by === "khora" && e.body.source === owed.body.source && !gone.has(e.id)); if (!next) continue;
    const addr = `met:${owed.body.observation}`, body = { owed: owed.id, observation: next.id, places: metOf(owed.body.places, next.body.records), gaps: [...GAPS] }, prior = all.findLast((x) => x.addr === addr && x.by === WRITER);
    if (prior && P.canonical(prior.body) === P.canonical(body)) continue;
    P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [owed.id, next.id, ...(prior ? [prior.id] : [])] }); out.push(body);
  }
  return out;
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: node organs/met-step.mjs <logdir>, with PHAROS_LIB set"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify({ penelope: "met", wrote: sayMet({ P, dir: path.resolve(dir) }).length })); }

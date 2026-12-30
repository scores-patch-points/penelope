#!/usr/bin/env node
// penelope/organs/unweave-step.mjs — PENELOPE TAKES BACK WHAT NO LONGER HOLDS (the owner, 2026-12-30: "Should Penelope do the actions?" Yes). One process; it is given a log's folder and nothing else, and loads no other part.
// Others write what they found; whether a later finding defeats an earlier one is a judgement about what is believed, and it is hers. She reads `web.found` off the log and weaves a retraction:
//   when    a later finding bears on an earlier one (the same asking, or the same thing under the same keys) and an earlier value STANDS IN IT NO LONGER. A value still there takes nothing back, whatever was added beside it:
//           two things under one key are not at odds. A later finding with nothing in it (looked again, and nothing shown to be so) defeats what was there before
//   what    the earlier finding, and every entry that cites it directly and is an answer of the asked part (`ask.answered`): what rested on it falls with it
// Nothing is erased, and a retraction can be taken back (pharos takenBack). No word of any language is read: ids, values as given, and order.
//   node organs/unweave-step.mjs <logdir>     env: PHAROS_LIB
// TYPED GAPS: only `web.found` is weighed (not what a sentence, a teller or the reader said); two givers who disagree are not told apart from one that changed; a finding never looked up again is never questioned.
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "penelope";
const values = (e) => new Set((e.body.says ?? []).map((s) => `${s.p ?? ""} ${s.v ?? s.value}`));
/** findings oldest first -> [{ old, by }]: each earlier finding some later one defeats, with the first that did */
export function defeated(findings) {
  const out = [];
  findings.forEach((old, i) => { const had = values(old); if (!had.size) return; const by = findings.slice(i + 1).find((n) => (n.body.ask === old.body.ask || n.addr === old.addr) && ![...had].every((v) => values(n).has(v))); if (by) out.push({ old, by }); });
  return out;
}
export function unweaveFound({ P, dir, log = "thinking" }) {
  const h = P.open(log, { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id)), found = live.filter((e) => e.kind === "web.found").sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)), out = [];
  for (const { old, by } of defeated(found)) {
    const rested = live.filter((e) => e.kind === "ask.answered" && (e.of ?? []).includes(old.id)), ids = [old.id, ...rested.map((e) => e.id)].sort(), shown = (e) => (e.body.says ?? []).map((s) => s.value).join(", ") || null;
    P.weave(h, { cell: "NUL·Figure", kind: "retract", addr: `retract:${ids.join(",")}`, of: ids, body: { why: by.body.says?.length ? "a later finding no longer holds it" : "looked for again, and not shown to be so", was: shown(old), now: shown(by), by: by.id } });
    out.push({ retracted: ids, was: shown(old), now: shown(by) });
  }
  return out;
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: node organs/unweave-step.mjs <logdir>, with PHAROS_LIB set"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify({ penelope: "unweave", retracted: unweaveFound({ P, dir: path.resolve(dir) }).length })); }

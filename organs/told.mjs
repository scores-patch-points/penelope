// penelope/organs/told.mjs — FOR TESTS ONLY. What janus writes for a few told claims, as it was recorded (organs/told/*.json), written again on a test's own log in the same order. No code of janus's is loaded: she reads its
// entries, as in an instance. Each recording stands beside what was told, and names the command that made it and the sha256 of what went in:
//   node <janus>/native/organs/record-told.mjs < organs/told/<name>.tellings.json > organs/told/<name>.json       (PHAROS_LIB: the log library)
import { createHash } from "node:crypto"; import { readFileSync } from "node:fs"; import { worded } from "./worded.mjs";
/** openTold(name) → { next(P, h) }: the next group of the recording is written on h, each entry resting on those written here for the ones it rested on; the claim it told is given back as she reads it, or null */
export function openTold(name) {
  const file = (x) => readFileSync(new URL(`./told/${name}${x}.json`, import.meta.url)), R = JSON.parse(file("")), ids = new Map(); let at = 0;
  if (R.tellings !== createHash("sha256").update(file(".tellings")).digest("hex")) throw new Error(`told/${name}: the recording was not made from the tellings beside it; make it again`);
  const here = (v) => (typeof v === "string" ? ids.get(v) ?? v : Array.isArray(v) ? v.map(here) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, here(x)])) : v);
  return { next(P, h) { const group = R.groups[at++]; if (!group) throw new Error(`told/${name}: nothing more was told`); let clause = null;
    for (const { id, of, body, ...e } of group) { if (e.kind === "kind" && P.hasKind(h, body.name)) continue; const w = P.weave(h, { ...e, of: here(of), body: here(body) }); ids.set(id, w.id); if (e.kind === "clause") clause = w.id; }
    return clause && worded(P.entries(h)).find((x) => x.id === clause); } };
}

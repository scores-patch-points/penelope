// pharos-member.mjs — PENELOPE ON A SHARED LOG. Whoever runs a tool hands this module to pharos (PHAROS_MEMBERS); pharos calls it when the log is used.
// She judges only against a standard someone holds (organs/standard.mjs): a `rendering` entry { standard, source, rendering, maker }, whose source and
// rendering are the ids of two `text` entries, is judged once both have been read and cut into clauses. When janus has cut a text and there is nothing to
// judge, she says so. She invents no standard and no verdict.
// The answers she can give from clauses: happened (predicate, with its polarity), who (kartṛ), what (karman), when (dates marked). Any other question a
// standard counts is unanswered, so the verdict is "cannot tell". Nothing here follows out a consequence.
import { judge, standing } from "./organs/standard.mjs";

export const does = "judges renderings against held standards";
export const kinds = ["rendering", "member.reply"];
export const accepts = (e) => e.kind === "rendering" || (e.body.member === "janus" && e.body.onKind === "observation");

const answersOf = (claims) => (claims.length ? {
  happened: claims.map((c) => `${c.polarity}:${c.pred}`),
  who: claims.flatMap((c) => c.roles.get("kartṛ")?.word ?? []),
  what: claims.flatMap((c) => c.roles.get("karman")?.word ?? []),
  when: claims.flatMap((c) => c.when ?? []),
} : {});

export async function react(e, { P, h }) {
  if (e.kind === "member.reply") {
    const held = P.recent(h, { kinds: ["std_def"] }).length;
    return { quiet: held ? "a rendering of this text is judged when its `rendering` entry is answered" : "no standard is held in this log, so nothing here can be judged" };
  }
  const { standard, source, rendering, maker } = e.body ?? {};
  if (!standard || !source || !rendering || !maker) return { quiet: "a rendering names a standard, a source, a rendering and its maker" };
  const std = standing(P, h, standard);
  if (std.gap) return { quiet: std.gap.why };
  const observed = new Set(P.recent(h, { kinds: ["observation"] }).map((o) => o.body.source));
  const cut = new Set(P.recent(h, { kinds: ["member.reply"] }).filter((r) => r.body.member === "janus").map((r) => r.body.on));
  const done = (id) => observed.has(id) && P.recent(h, { kinds: ["observation"] }).some((o) => o.body.source === id && cut.has(o.id));
  if (!done(source) || !done(rendering)) return { wait: `the source and the rendering of ${standard} have not both been read and cut` };
  const { claimsOf } = await import("./organs/sameness.mjs");
  const entries = P.entries(h);
  const out = judge(P, h, { id: standard, caseId: e.id, maker, judge: "penelope", source: answersOf(claimsOf(entries, source)), rendering: answersOf(claimsOf(entries, rendering)) });
  if (out.gap) return { quiet: out.gap.why };
  return { wrote: [{ id: out.entry }], said: `${out.verdict} for ${out.for} (standard ${standard} v${out.version})` };
}

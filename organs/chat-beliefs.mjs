// organs/chat-beliefs.mjs — THE BELIEFS PENELOPE MINTS IN A CONVERSATION, about the world and about the asker, as it moves. The test is her own (beliefs.mjs judge).
// Nothing is overwritten: a change is a new entry. What she believes about the asker is read only from what the asker asked, chose or offered.
// The caller hands the log: all() -> entries, logOf(q), write(writer, cell, kind, q, body), and `strong`, the set of claim levels that count as testimony.
// TYPED GAP: copies under another name count twice if the caller's mirror check missed them.
import { judge } from "./beliefs.mjs";

export function makeChatBeliefs({ all, logOf, write, strong }) {
const same = (a, b) => a.kind === b.kind && a.verb === b.verb && (a.words ?? []).join(" ") === (b.words ?? []).join(" ");
const latest = (kind, key) => all().filter((e) => e.kind === kind && e.body.key === key).at(-1)?.body;
const sentence = (s, name) => (s.stem && s.stem !== "eng" ? `${name}: ${s.thing}` : s.kind === "when" ? `${s.thing} is dated to ${name}` : `${name} ${s.past} ${s.thing}`);
const STANDS = { held: "I hold this", waiting: "I've only been told this", contested: "sources disagree on this", refused: "I don't hold this: it is denied", unheard: "nobody has said this" };

/** after a part: weigh every name said for it, over everything read in this conversation */
  function mint(q, shape) {
  if (shape.kind === "why") {
    for (const e of logOf(q).filter((x) => x.kind === "reason")) {
      const key = `why|${shape.verb}|${shape.words.join(" ")}|${e.body.says}`;
      if (!latest("belief", key)) write("penelope", "REC·Figure", "belief", q, { key, about: `why ${shape.by ?? ""} ${shape.verb} ${shape.thing}`.replace("  ", " "), state: "heard", claim: e.body.says, sources: [], says: `a reason I've heard, not one I hold. ${e.body.says}` });
    }
    return;
  }
  const qs = new Set(all().filter((e) => e.kind === "shape" && same(e.body, shape)).map((e) => e.body.q));
  const mine = all().filter((e) => qs.has(e.body?.q)), claims = mine.filter((e) => e.kind === "claim" && !e.body.encyclopedia), groups = [];
  for (const g of mine.filter((e) => e.kind === "held")) { const hit = groups.find((x) => x.forms.some((f) => g.body.forms.includes(f))); if (hit) hit.forms.push(...g.body.forms); else groups.push({ as: g.body.as, forms: [...g.body.forms] }); }
  for (const g of groups) {
    const said = claims.filter((c) => g.forms.includes(c.body.name) && (c.body.denies || strong.has(c.body.level)));
    const list = [...new Map(said.map((c) => [`${c.body.host}|${c.body.denies ? "deny" : "affirm"}`, { source: c.body.host, polarity: c.body.denies ? "deny" : "affirm" }])).values()];
    if (!list.length) continue;
    const name = said.map((c) => c.body.name).sort((a, b) => b.split(" ").length - a.split(" ").length).find((n) => n.split(" ").length < 4) ?? g.as;
    const key = `${shape.kind}|${shape.verb}|${shape.words.join(" ")}|${g.forms.map((f) => f.toLowerCase().split(" ").at(-1)).sort()[0]}`;
    const was = latest("belief", key), now = judge(list), sources = [...new Set(list.map((t) => t.source))].sort();
    if (was && was.state === now.state && was.sources.join() === sources.join()) continue;
    write("penelope", "REC·Figure", "belief", q, { key, about: `${shape.kind} ${shape.verb} ${shape.thing}`, claim: sentence(shape, name), state: now.state, sources, from: was?.state ?? "unheard",
      says: `${STANDS[now.state]}: ${sentence(shape, name)} (${sources.join(", ")})${was ? ` · before: ${STANDS[was.state]}` : ""}` });
  }
}

/** what she makes of the asker, from their side of the talk only */
  function mindAsker(q, parts) {
  if (!parts.length) return;
  const found = parts.map((p) => p.answer).filter(Boolean), every = [...new Set(parts.map((p) => p.thing))], things = every.length > 1 ? every.filter((t) => !found.includes(t)) : every, kinds = [...new Set(parts.map((p) => p.kind))], offered = parts.flatMap((p) => p.offered ?? []);
  const note = (key, says) => { if (latest("about_you", key)?.says !== says) write("penelope", "REC·Figure", "about_you", q, { key, says }); };
  note("after", `you're asking about ${things.join(" and ")} (${kinds.join(", ")})`);
  const asked = all().filter((e) => e.kind === "turned").flatMap((e) => e.body.parts);
  if (asked.some((p) => p.kind === "why")) note("depth", "you want the reasons, not only the names and dates");
  if (offered.length) note(`guess|${things.join()}`, `you have a guess of your own: that it was because of being ${offered.join(" or ")}. I haven't taken it as mine`);
}
  return { mint, mindAsker };
}

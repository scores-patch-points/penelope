// story.mjs — A STORY MAY INVENT; IT MAY NOT COLLIDE. (owner 2026-12-05, asked whether the small model may invent things nobody told, in stories only,
// logged as fiction, knowing the check will sometimes let a contradiction through: "Yes, allow it".) A story is declared EMPTY SLOTS beside what was told;
// a model proposes one sentence for a slot, the mechanical side reads it and keeps it only if it collides with nothing and has the slot's shape.
// COLLISIONS (refused): denies a told claim; fills a told role of the same event with another being; its predicate is a WordNet antonym of a told one with
// the same doer; brings a proper name nobody told; cannot be read; says a sentence already said. NOT CAUGHT: contradictions that need consequences ("kept"
// after "sold"). What is kept is FICTION: its own log, resting on the told sentences, never a belief about the world.
// DECLARED, typed in, English: the slots, their asks, and how many tries a slot gets.
export const STORY_KINDS = Object.freeze({ story_offered: "DEF·Figure", story_checked: "EVA·Figure", story_kept: "REC·Figure" });
export const TRIES = 3;
const low = (w) => String(w ?? "").toLowerCase();
const CORE = ["kartṛ", "karman"];
const sameDoer = (a, b) => a.roles["kartṛ"] && low(a.roles["kartṛ"]) === low(b.roles["kartṛ"]);

/** collides({ claims, told, toldWords, opposite }) -> why | null. claims: [{ pred, deny, roles, eventRoles, names }] */
export async function collides({ claims, told, toldWords, opposite = null }) {
  const said = new Set(); if (opposite) for (const c of claims) for (const t of told) if (low(c.pred) !== low(t.pred) && sameDoer(c, t) && (await opposite(low(t.pred), low(c.pred)))) said.add(`${low(t.pred)} ${low(c.pred)}`);
  return clash({ claims, told, toldWords, opposite: (a, b) => said.has(`${a} ${b}`) }); }
/** the same, where what is opposite is known at once: opposite(told, new) -> true | false */
export function clash({ claims, told, toldWords, opposite = null }) {
  if (!claims.length) return "no claim could be read";
  const name = claims.flatMap((c) => c.names ?? []).find((n) => !toldWords.has(low(n))); if (name) return `a name nobody told: ${name}`;
  for (const c of claims) for (const t of told) {
    const shared = CORE.filter((r) => c.roles[r] && low(c.roles[r]) === low(t.roles[r]));
    if (low(c.pred) !== low(t.pred)) { if (opposite && sameDoer(c, t) && opposite(low(t.pred), low(c.pred))) return `the opposite of what was told: ${c.pred} / ${t.pred}`; continue; }
    if (!shared.length) continue;
    if (!!c.deny !== !!t.deny) return `denies what was told: ${t.pred}`;
    const other = CORE.find((r) => c.roles[r] && t.roles[r] && low(c.roles[r]) !== low(t.roles[r]) && !(c.eventRoles ?? []).includes(r) && !(t.eventRoles ?? []).includes(r));
    if (other) return `puts ${c.says?.[other] ?? c.roles[other]} where ${t.says?.[other] ?? t.roles[other]} was told`;
  }
  return null;
}

/** imagined({ things: [{ id, verdict, sources, claims }], told, words, most }) -> { woven: [{ id, verdict }], left: [{ id, why }] }: WHAT A WHAT-IF IS WOVEN OF. (The owner, 2026-12-30: "she needs to be able to invent, to 'lie' as it were";
 *  "penelope needs to be in there too".) Janus has said of each thing whether it falls, stands or may not have been; she keeps what bears on the supposing, turns away what collides with what was told, and orders it: what falls, then what may not have
 *  been, the best borne out first, then who might have stood in the empty place (verdict "instead"). What stands is no part of it. It is fiction, and whoever writes it down marks it so. `told`: what is known and is not supposed away */
export function imagined({ things, told = [], words = [], most = 4 }) { if (!Array.isArray(things)) throw new Error("what there is to weave is a list"); const RANK = { falls: 0, may: 1, instead: 2 }, toldWords = new Set(words.map(low)), woven = [], left = [];
  for (const t of [...things].sort((a, b) => (RANK[a.verdict] ?? 9) - (RANK[b.verdict] ?? 9) || (b.sources ?? 1) - (a.sources ?? 1))) { if (!(t.verdict in RANK)) { left.push({ id: t.id, why: "it stands either way" }); continue; }
    const why = t.verdict === "instead" ? clash({ claims: t.claims ?? [], told, toldWords }) : null; if (why) left.push({ id: t.id, why }); else if (t.verdict !== "instead" && woven.filter((x) => x.verdict !== "instead").length >= most) left.push({ id: t.id, why: "enough is said" }); else woven.push({ id: t.id, verdict: t.verdict }); }
  return { woven, left }; }

/** slotsFor({ hero, thing, event }) -> the empty slots. event: { pred, sentence } the last thing told about the hero */
export function slotsFor({ hero, heroRef = null, thing = null, thingRef = null, event }) {
  // a being is found in a claim by its address where one is given; the word is for asking
  const has = (c, w) => { const a = w === hero ? heroRef : w === thing ? thingRef : null; return a ? (c.refs ?? []).includes(a) : (c.words ?? []).some((x) => low(x) === low(w)); };
  const own = (cs) => cs.some((c) => c.asserted !== false && !c.deny && low(c.pred) !== low(event.pred) && has(c, hero));
  return [
    { id: "before", empty: "what happened before", ask: `Write one short sentence about something the ${hero} did before any of this.`, fits: own },
    { id: "why", empty: `why: “${event.sentence}”`, ask: `Write one short sentence with the word because, saying why this happened: ${event.sentence}`, fits: (cs) => cs.some((c) => c.hetu && low(c.pred) === low(event.pred)) },
    { id: "turn", empty: "what happened next", ask: `Write one short sentence about what the ${hero} did next.`, fits: own },
    { id: "end", empty: "how it ends", ask: `Write one short sentence that ends the story, about the ${hero}${thing ? ` and the ${thing}` : ""}.`, fits: (cs) => cs.some((c) => has(c, hero) || (thing && has(c, thing))) },
  ];
}

/** tell({ slots, sources, told, toldWords, read, opposite, model(messages, seed), gary, P, h }) -> { kept: [{ slot, text }], empty: [slot] } */
export async function tell({ slots, sources, told, toldWords, read, opposite = null, model = null, gary = null, P = null, h = null, tries = TRIES, from = 0 }) {
  const kept = [], empty = [], events = [...told];
  for (const s of slots) {
    let done = false;
    for (let seed = 1; model && seed <= tries && !done; seed++) {
      const messages = [{ role: "system", content: ["This is a made-up story. These things are true in it:", ...sources, ...(kept.length ? ["The story so far:", ...kept.map((k) => k.text)] : [])].join("\n") }, { role: "user", content: s.ask }];
      if (gary?.check(messages, {}).findings.some((f) => f.severity === "refuse")) break;
      const reply = await model(messages, from + seed + kept.length * 10).catch(() => null), text = firstSentence(reply), addr = `story:${s.id}:${sources.join(" ")}`;
      const offered = log(P, h, "story_offered", addr, { fiction: true, slot: s.id, seed, reply, rests: sources });
      const claims = text ? read(text) : [];
      let why = !text ? "the model did not answer" : kept.some((k) => k.text === text) || sources.includes(text) ? "said already" : await collides({ claims, told: events, toldWords, opposite });
      if (!why && !s.fits(claims)) why = "does not have the slot's shape";
      const checked = log(P, h, "story_checked", addr, { fiction: true, passes: !why, why }, offered ? [offered] : []);
      if (!why) { kept.push({ slot: s.id, text }); events.push(...claims); log(P, h, "story_kept", addr, { fiction: true, slot: s.id, text, rests: sources }, checked ? [checked] : []); done = true; }   // what was invented binds what comes after
    }
    if (!done) empty.push(s);
  }
  return { kept, empty };
}
const firstSentence = (reply) => { const line = String(reply ?? "").split("\n").map((x) => x.trim()).filter(Boolean)[0] ?? ""; const cut = line.replace(/([.!?])\s+/g, "$1\u0001").split("\u0001")[0]; return cut.split("*").join("").trim(); }; // regex-ok: sentence marks of the model's own reply
const log = (P, h, kind, addr, body, of = []) => { if (!P) return null; if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell: STORY_KINDS[kind] } }); const e = P.weave(h, { cell: STORY_KINDS[kind], kind, addr, body, of }); return e.id ?? e; };

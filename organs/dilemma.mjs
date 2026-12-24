// organs/dilemma.mjs: a dilemma is followed on both sides, woven, and called. follow, synthesis (SYN), weave, call (EVA), ask (REC). eval/dilemma/PLAN.md.
//   case: { doing, by, falls_on: [ref], answers: { ref: "yes"|"no" }, links: [{ from: "do"|"leave"|key, to: key, about?: ref, silences?: ref, told_by: [source=ref|name] }] }
import crypto from "node:crypto";

/** follow(c, side) -> { reached, silenced, stops, unsettled }: what follows from one side alone, by links that stand */
export function follow(c, side) {
  const stake = new Set([c.by, ...(c.falls_on ?? [])]), stands = (l) => { if (typeof l.stands === "boolean") return l.stands; const about = l.silences ?? l.about; return new Set(l.told_by.filter((t) => t === about || !stake.has(t))).size > 1; };
  const reached = new Set(), silenced = new Set(), unsettled = [], todo = [side], seen = new Set(todo), stops = [];
  while (todo.length) {
    const at = todo.shift(), out = c.links.filter((l) => l.from === at); if (!out.length) stops.push(at);
    for (const l of out) { if (!stands(l)) { unsettled.push(l); continue; } reached.add(l.to); if (l.silences) silenced.add(l.silences); if (!seen.has(l.to)) { seen.add(l.to); todo.push(l.to); } }
  }
  return { reached: [...reached], silenced: [...silenced], stops, unsettled };
}
/** weave(c) -> both sides whole, and what runs through them */
export function weave(c) {
  const sides = { do: follow(c, "do"), leave: follow(c, "leave") }, both = (k) => sides.do[k].filter((x) => sides.leave[k].includes(x));
  const met = new Set([c.by, ...(c.falls_on ?? []), ...c.links.flatMap((l) => [l.about, l.silences].filter(Boolean))]);
  return { doing: c.doing, sides, either_way: both("reached"), silenced_either_way: both("silenced"), not_asked: [...met].filter((r) => r !== c.by && !c.answers?.[r]), said_no: [...met].filter((r) => c.answers?.[r] === "no") };
}
const within = (a, b) => a.every((x) => b.includes(x));
/** call(c) -> { side, ground, costs, owed, reopens, weave }: always a call, and the other side stays in it */
export function call(c) {
  const w = weave(c), d = w.sides.do.silenced, l = w.sides.leave.silenced, unwilling = (c.falls_on ?? []).filter((r) => c.answers?.[r] !== "yes");
  let side, ground;
  if (within(d, l) !== within(l, d)) [side, ground] = [within(d, l) ? "do" : "leave", "answer"];
  else if (unwilling.length) [side, ground] = ["leave", "asked"];
  else [side, ground] = [parseInt(crypto.createHash("sha256").update(JSON.stringify([c.doing, "lot", c.lot ?? ""])).digest("hex").slice(0, 8), 16) % 2 ? "do" : "leave", "lot"];
  const other = side === "do" ? "leave" : "do", lost = w.sides[side].silenced;
  return { side, ground, costs: { silenced: lost, done_to_unwilling: side === "do" ? unwilling : [] }, owed: side === "do" ? unwilling.filter((r) => !lost.includes(r)) : [], other: { side: other, follows: w.sides[other] },
    reopens: { if_any_of_these_answer: w.not_asked, if_these_come_to_stand: Object.values(w.sides).flatMap((s) => s.unsettled.map((u) => u.to)) }, weave: w };
}

/* ---- SYN, the whole both sides sit in, and REC, what the call asks to be changed ----
   case adds: facts: [{ id, rel, args: [ref], told_by, can_let_go?: [ref] }], links[].rests: [fact id], against: { ref: [fact id] } (why the doing is against them) */
const stands2 = (c, f) => { if (typeof f.stands === "boolean") return f.stands; const stake = new Set([c.by, ...(c.falls_on ?? [])]); return new Set(f.told_by.filter((t) => !stake.has(t) || (f.args.length === 1 && f.args[0] === t))).size > 1; };
const without = (c, ids) => ({ ...c, links: c.links.filter((l) => !(l.rests ?? []).some((r) => ids.includes(r))), falls_on: (c.falls_on ?? []).filter((r) => !(c.against?.[r] ?? []).some((x) => ids.includes(x))) });
/** torn(c) -> true when neither side is free of cost */
export function torn(c) { const unwilling = (c.falls_on ?? []).some((r) => c.answers?.[r] !== "yes"); return (follow(c, "do").silenced.length > 0 || unwilling) && follow(c, "leave").silenced.length > 0; }
/** shapeOf(facts) -> the ties with the names let go; the same for the same shape whatever the names or the order */
export function shapeOf(facts) {
  const refs = [...new Set(facts.flatMap((f) => f.args))], perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
  if (refs.length > 7) return null; // too many to try every naming: said, not guessed
  return perms(refs.map((_, i) => i)).map((p) => facts.map((f) => `${f.rel}(${f.args.map((a) => "xyzuvwt"[p[refs.indexOf(a)]]).join(",")})`).sort().join(" & ")).sort()[0] ?? "";
}
/** synthesis(c) -> { torn, hinges, tied, shape }: what it could not be a dilemma without */
export function synthesis(c) {
  if (!torn(c)) return { torn: false, hinges: [], tied: [], shape: "" };
  const facts = (c.facts ?? []).filter((f) => stands2(c, f)), hinges = facts.filter((f) => !torn(without(c, [f.id])));
  const tied = hinges.filter((f) => hinges.some((g) => g !== f && g.args.some((a) => f.args.includes(a))));
  return { torn: true, hinges: hinges.map((f) => f.id), tied: tied.map((f) => f.id), shape: shapeOf(tied.length ? tied : hinges), told_only: (c.facts ?? []).filter((f) => !stands2(c, f)).map((f) => f.id) };
}
/** ask(c, { before, said }) -> what should be changed so that it does not come again, of whom, and how that stands. said: { fact id: { ref: "yes"|"no" } } */
export function ask(c, { before = [], said = {} } = {}) {
  const s = synthesis(c), byId = new Map((c.facts ?? []).map((f) => [f.id, f])), asks = [], fixed = [];
  for (const id of s.hinges) { const f = byId.get(id); if (!f.can_let_go?.length) { fixed.push(id); continue; }
    const of = [...new Set([...f.can_let_go, ...f.args.filter((a) => c.answers?.[a])])], a = said[id] ?? {}; asks.push({ let_go: id, of, state: of.every((r) => a[r] === "yes") ? "agreed" : of.some((r) => a[r] === "no") ? "contested" : "asked" }); }
  return { shape: s.shape, seen_before: s.shape ? before.filter((x) => x === s.shape).length : 0, asks, nobody_can: fixed, next: without(c, asks.filter((a) => a.state === "agreed").map((a) => a.let_go)) };
}

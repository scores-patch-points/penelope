// organs/dilemma-log.mjs: dilemmas on the shared log. SYN, then EVA, then REC, each resting on the belief states it used. eval/dilemma/PLAN.md.
//   dilemma        SIG·Figure  { id, doing, by, falls_on, against, facts: [{ id, key, rel, args, can_let_go }], links: [{ from, to, key, about, silences, rests }] }   keys name claims; nothing here says they stand
//   dilemma_answer SEG·Figure  { dilemma, source, polarity, let_go? }   a yes or no to the doing, or to letting go of a fact, in a source's own voice
import { pharos as P } from "./outside.mjs";
import { belief } from "./beliefs.mjs";
import { call, synthesis, ask } from "./dilemma.mjs";
export const DILEMMA_KINDS = Object.freeze({ dilemma: "SIG·Figure", dilemma_answer: "SEG·Figure", dilemma_synthesis: "SYN·Figure", dilemma_call: "EVA·Figure", dilemma_ask: "REC·Figure" });
export const declare = (h) => { for (const [name, cell] of Object.entries(DILEMMA_KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); };
const canonical = (x) => JSON.stringify(x, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));
/** settle(h) -> entries written: every dilemma on the log, on how its claims stand now */
export function settle(h) {
  if (!P.hasKind(h, "dilemma")) return [];
  const all = P.entries(h), wrote = [], latest = new Map(), shapes = new Map(), state = new Map();
  for (const e of all) { if (/^dilemma_(synthesis|call|ask)$/.test(e.kind)) latest.set(e.addr, e); if (e.kind === "belief_state") state.set(e.body.key, e.id); }
  for (const e of latest.values()) if (e.kind === "dilemma_synthesis" && e.body.shape) shapes.set(e.body.dilemma, e.body.shape);
  const cases = new Map(all.filter((e) => e.kind === "dilemma").map((e) => [e.body.id, e])); if (!cases.size) return [];
  declare(h);
  const as = all.filter((e) => e.kind === "speaks_as"), speaksAs = (source) => { const by = new Map(); for (const e of as) if (e.body.source === source && e.body.told_by !== source) by.set(e.body.referent, (by.get(e.body.referent) ?? new Set()).add(e.body.told_by)); return [...by].filter(([, t]) => t.size > 1).map(([r]) => r); };
  const held = new Map(), standing = (key) => { if (!held.has(key)) held.set(key, belief(h, key).state); return held.get(key); };
  for (const [id, e] of cases) {
    const answers = {}, said = {}, keys = [...(e.body.facts ?? []), ...(e.body.links ?? [])].map((x) => x.key);
    for (const a of all) if (a.kind === "dilemma_answer" && a.body.dilemma === id) for (const r of speaksAs(a.body.source)) (a.body.let_go ? (said[a.body.let_go] ??= {}) : answers)[r] = a.body.polarity === "affirm" ? "yes" : "no";
    const own = e.body, c = { ...own, answers, facts: (own.facts ?? []).map((f) => ({ ...f, stands: standing(f.key) === "held" })), links: (own.links ?? []).map((l) => ({ ...l, stands: standing(l.key) === "held" })) };
    const s = synthesis(c), k = call(c), a = ask(c, { said, before: [...shapes].filter(([d]) => d !== id).map(([, x]) => x) });
    const { weave: w, ...made } = k, how = Object.fromEntries([...new Set(keys)].map((x) => [x, standing(x)])), rests = [e.id, ...new Set(keys.map((x) => state.get(x)).filter(Boolean))];
    const put = (kind, body, of) => { const addr = `${kind}:${id}`, was = latest.get(addr); if (was && canonical(was.body) === canonical(body)) return was; const n = P.weave(h, { cell: DILEMMA_KINDS[kind], kind, addr, of: [...of, ...(was ? [was.id] : [])], body }); wrote.push(n); return n; };
    const syn = put("dilemma_synthesis", { dilemma: id, ...s, claims: how }, rests);
    const called = put("dilemma_call", { dilemma: id, doing: own.doing, side: k.side, ground: k.ground, costs: made.costs, owed: made.owed, other: { side: made.other.side, silenced: made.other.follows.silenced, reached: made.other.follows.reached }, not_heard: w.not_asked, unsettled: made.reopens.if_these_come_to_stand }, [syn.id]);
    put("dilemma_ask", { dilemma: id, shape: a.shape, seen_before: a.seen_before, asks: a.asks, nobody_can: a.nobody_can }, [called.id]);
  }
  return wrote;
}

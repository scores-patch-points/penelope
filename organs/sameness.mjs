// penelope/organs/sameness.mjs — SAME, NOT SAME, OR CANNOT TELL, FOR SOMEONE. Input is claims marked off in EOT (janus) and the ties janus offers between two words;
// the asker (organs/asker.mjs) says which ties count for them. No claim is compared as text. "cannot tell" is the default and is never wrong.
//   same       every claim of each side meets one of the other, slot by slot (predicate and kāraka fillers), polarity agreeing
//   not same   the slots meet and one side denies it; the same two fill kartṛ and karman the other way round; an opposite; one at the same end of converses
//   implies    one claim each side, and the only differences are narrower words in plain affirmed slots (natural logic, MacCartney & Manning 2007)
// Every verdict names for whom and what it rests on; a "same" that needs a tie they have neither taken nor refused is "same (if ...)".
// THE RULES ARE DECLARED, written by Claude 2026-12-03/04 and measured only on small and one-shot sets (Panini REGISTER). Not yet per person: opposites,
// kind-of ties, converses and the role rules.
import { worded } from "./worded.mjs";

export const SAMENESS_KINDS = Object.freeze({ sameness_proposed: "DEF·Figure", sameness_test: "EVA·Figure", sameness_state: "REC·Figure" });

/** claimsOf(entries, source): the asserted claims of that source's newest observation, from their EOT meanings (roles and referents), never the text */
export function claimsOf(log, source) {
  const entries = worded(log);
  const obs = entries.filter((e) => e.kind === "observation" && e.body.source === source).at(-1);
  if (!obs) return [];
  const clauses = [...new Map(entries.filter((e) => e.kind === "clause" && e.body.observation === obs.id).map((e) => [e.addr, e])).values()];
    // what each referent is called, other than by a pronoun
    const called = new Map(); for (const c of clauses) for (const n of c.body.meaning.nodes) if (n.referent && n.upos !== "PRON" && !called.has(n.referent)) called.set(n.referent, n); // regex-ok: UD part-of-speech name
  return clauses.filter((c) => c.body.asserted).map((c) => {
      const m = c.body.meaning, node = new Map(m.nodes.map((n) => [n.key, n])), mark = new Map(m.markers.map((x) => [x.key, x])), root = m.arcs.find((x) => !x.from).to;
      const shown = (n) => (n.upos === "PRON" && n.referent && called.has(n.referent) ? called.get(n.referent) : n);
      const which = (key) => [...(node.get(key).markers ?? []).map((x) => mark.get(x)?.lemma), ...m.arcs.filter((x) => x.from === key).map((x) => node.get(x.to).lemma)].filter(Boolean).map((x) => String(x).toLowerCase()).sort().join(" ");
      const roles = new Map(); for (const x of m.arcs.filter((y) => y.from === root && y.panini)) roles.set(x.panini, { word: String(shown(node.get(x.to)).lemma).toLowerCase(), name: node.get(x.to).upos === "PROPN", which: which(x.to) });
      return { pred: String(node.get(root).lemma).toLowerCase(), roles, polarity: c.body.polarity };
  });
}

/** makeSameness({ slot(a, b, pos), relate(verbA, verbB) -> "converse"|null, rests: [] }) -> { judge(claimsA, claimsB, asker) } */
export function makeSameness({ slot, relate = () => null, rests: RESTS = [] }) {
  const rel = { relate }, offered = new Map();   // id -> { slot, text }
  // what the asker said themselves, both ways, ties two words for them only
  const tie = (a, b, pos, who) => (a !== b && who.told.has(`${a}|${b}`) && who.told.has(`${b}|${a}`) ? { v: "TOLD" } : slot(a, b, pos));

  function claimPair(x, y, who) {
    if (!who?.who || !who.asks) return { v: "refused", why: "sameness is for someone: no perspective was declared" };
    const conditions = [], notes = [], assumed = new Set(), oneWay = [], opposed = [];
    const open = [];
    const take = (s, label) => {
      if (s.v === "TOLD") { notes.push(`${label}: tied because ${who.who} said so, both ways`); assumed.add(`told by ${who.who}: that tie, for ${who.who} only`); return true; }
      if (s.v === "SAME") { assumed.add(s.why ? "a listed form is taken as its word" : "the same word is taken in the same meaning"); return true; }
      if (s.v === "OPPOSITE") { opposed.push(`${label}: ${s.why}`); return true; }
      if (s.v === "KIND" && x.polarity === "affirm" && y.polarity === "affirm") { oneWay.push(`${label}: ${s.why} (${s.dir})`); return true; }
      if (s.v !== "SAME-IF") return false;
      const asked = s.options.map((o) => ({ o, says: o.ids.map((id) => who.accepts(id)) }));
      for (const x of asked) for (const id of x.o.ids) offered.set(id, { slot: label, text: x.o.text, ask: x.o.ask ?? `Do you accept this: ${x.o.text}?` });
      const mine = asked.find((x) => x.says.every((y) => y.v === "yes"));
      if (mine) { notes.push(`${who.who} takes: ${mine.o.text} (${[...new Set(mine.says.map((y) => y.on))].join(", ")})`); for (const y of mine.says) assumed.add(`${who.who}'s records: ${y.on}`); return true; }
      const live = asked.filter((x) => x.says.every((y) => y.v === "yes" || y.v === "unsaid"));
      if (live.length) { conditions.push(`${label}: ${live.map((x) => x.o.text).join(" / ")}`); return true; }
      s.why = asked.some((x) => x.says.some((y) => y.v === "conflict")) ? `those ${who.who} trusts disagree about this meaning` : `${who.who} refuses every meaning offered`;
      return false;
    };
    const fillers = (p, q, role) => {
      if (!p || !q) return { ok: false, why: `${role} on one side only` };
      const s = p.name || q.name ? (p.word === q.word ? { v: "SAME" } : { v: "OPEN" }) : tie(p.word, q.word, "noun", who);
      if (!take(s, role)) return { ok: false, why: `${role}: ${p.word} / ${q.word} ${s.v}${s.why ? ` (${s.why})` : ""}` };
      if (who.asks.includes("which one") && p.which !== q.which) return { ok: false, why: `${who.who} asks which one: ${role} "${p.which} ${p.word}" / "${q.which} ${q.word}"` };
      return { ok: true };
    };
    const out = (v00, why00) => { const v0 = opposed.length && v00 === "same" ? "not same" : v00, why0 = opposed.length && v00 === "same" ? `opposite: ${opposed.join("; ")}` : why00; const dirs = new Set(oneWay.map((o) => o.endsWith("(narrower)") ? "A" : "B")); const one = v0 === "same" && oneWay.length; const v = one ? "cannot tell" : v0, why = one ? (dirs.size === 1 ? `one way only: ${dirs.has("A") ? "the first entails the second" : "the second entails the first"} (${oneWay.join("; ")})` : `slots narrow in opposite directions (${oneWay.join("; ")})`) : why0; return { v, entails: one && dirs.size === 1 ? (dirs.has("A") ? "A->B" : "B->A") : null, for: who.who, why, conditions, notes, rests: [...RESTS, ...[...assumed].map((a) => `assumed (rules): ${a}`), ...(oneWay.length ? ["natural logic: a narrower word in a plain affirmed slot entails the broader (MacCartney & Manning 2007)"] : [])] }; };
    const verb = tie(x.pred, y.pred, "verb", who);
    // roles filled crosswise under one predicate
    if (x.pred === y.pred && x.roles.has("kartṛ") && x.roles.has("karman") && y.roles.has("kartṛ") && y.roles.has("karman")) {
      const [s1, o1, s2, o2] = [x.roles.get("kartṛ").word, x.roles.get("karman").word, y.roles.get("kartṛ").word, y.roles.get("karman").word];
      if (s1 !== o1 && s1 === o2 && o1 === s2) return out("not same", "the same two fill kartṛ and karman the other way round");
    }
    const relation = x.pred === y.pred ? null : rel.relate(x.pred, y.pred);
    if (relation === "converse") {
      const other = (c) => c.roles.get("sampradāna") ?? c.roles.get("apādāna");
      const k1 = x.roles.get("kartṛ"), k2 = y.roles.get("kartṛ");
      const sameEnd = k1 && k2 && take(k1.name || k2.name ? { v: k1.word === k2.word ? "SAME" : "OPEN" } : tie(k1.word, k2.word, "noun", who), "the one acting");
      if (sameEnd) return out(x.polarity === y.polarity ? "not same" : "cannot tell", `${x.pred} and ${y.pred} are converses and the same one stands at the same end of both (${k1.word} / ${k2.word})`);
      const pairs = [[k1, other(y)], [other(x), k2], [x.roles.get("karman"), y.roles.get("karman")]];
      for (const [p, q] of pairs) { const f = fillers(p, q, "converse end"); if (!f.ok) return out("cannot tell", f.why); }
      return out(x.polarity === y.polarity ? "same" : "not same", `${x.pred} and ${y.pred} are converses and the two ends are exchanged`);
    }
    if (!take(verb, "what happened")) return out("cannot tell", `what happened: ${x.pred} / ${y.pred} ${verb.v}${verb.why ? ` (${verb.why})` : ""}`);
    const roles = new Set([...x.roles.keys(), ...y.roles.keys()]);
    for (const r of roles) { const f = fillers(x.roles.get(r), y.roles.get(r), r); if (!f.ok) open.push(f.why); }
    if (open.length) return out("cannot tell", open.join("; "));
    return out(x.polarity === y.polarity ? "same" : "not same", x.polarity === y.polarity ? "every slot meets" : "every slot meets and one side denies it");
  }
  function passage(A, B, who) {
    if (!A.length || !B.length) return { v: "cannot tell", for: who.who, rests: RESTS, why: "a side has no asserted claim" };
    const table = []; for (const x of A) { const row = []; for (const y of B) row.push(claimPair(x, y, who, rel)); table.push(row); }
    const flat = table.flat(), no = flat.find((r) => r.v === "not same");
    const allA = table.every((row) => row.some((r) => r.v === "same")), allB = B.every((_, j) => table.some((row) => row[j].v === "same"));
    if (allA && allB) { const used = flat.filter((r) => r.v === "same"); return { v: "same", for: who.who, rests: [...new Set(used.flatMap((r) => r.rests))], why: used.map((r) => r.why).join("; "), conditions: [...new Set(used.flatMap((r) => r.conditions))], notes: [...new Set(used.flatMap((r) => r.notes))] }; }
    if (no) return { v: "not same", for: who.who, why: no.why, rests: no.rests };
    const one = flat.filter((r) => r.entails), dirs = new Set(one.map((r) => r.entails));   // one claim each side, implied one way
    return { v: "cannot tell", entails: A.length === 1 && B.length === 1 && one.length === 1 ? one[0].entails : null, for: who.who, rests: RESTS, why: [...new Set(flat.map((r) => r.why))].slice(0, 3).join("; ") };
  }

  // there is no view from nowhere: what every verdict stands on, each with its holder

  function judge(A, B, who) {
    if (!who?.who || !who.asks) return { v: "refused", why: "sameness is for someone: no asker was given", offered: [], ties: {} };
    offered.clear();
    const v = passage(A, B, who);
    return { ...v, conditions: v.conditions ?? [], notes: v.notes ?? [], offered: [...offered.keys()], ties: Object.fromEntries(offered) };
  }
  return { judge };
}

/** record(P, h, { id, asker, verdict, from }): the verdict proposed, tested and landed in the log, resting on the entries `from`. Nothing is overwritten. */
export function record(P, h, { id, asker, verdict: v, from = [], upTo = null }) {
  for (const [kind, cell] of Object.entries(SAMENESS_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const addr = `same:${id}:${asker.who}`, said = v.v + (v.conditions?.length ? " (if)" : "");
  const prop = P.weave(h, { cell: SAMENESS_KINDS.sameness_proposed, kind: "sameness_proposed", addr, of: from, body: { for: asker.who, trusted: asker.trusted ?? [asker.who], upTo, offered: v.offered ?? [], notes: v.notes ?? [], conditions: v.conditions ?? [] } });
  const test = P.weave(h, { cell: SAMENESS_KINDS.sameness_test, kind: "sameness_test", addr, of: [prop.id ?? prop], body: { for: asker.who, why: v.why, rests: v.rests ?? [] } });
  return P.weave(h, { cell: SAMENESS_KINDS.sameness_state, kind: "sameness_state", addr, of: [test.id ?? test], body: { for: asker.who, verdict: said, entails: v.entails ?? null } });
}

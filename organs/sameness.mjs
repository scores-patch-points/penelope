// penelope/organs/sameness.mjs — SAME, NOT SAME, OR CANNOT TELL, FOR SOMEONE. Input is claims marked off in EOT (janus) and the ties janus offers between two words;
// the asker (organs/asker.mjs) says which ties count for them. No claim is compared as text. "cannot tell" is the default and is never wrong.
//   same       every claim of each side meets one of the other, slot by slot (predicate and kāraka fillers), polarity agreeing
//   not same   the slots meet and one side denies it; the same two fill kartṛ and karman the other way round; an opposite; one at the same end of converses
//   implies    one claim each side, and the only differences are narrower words in plain affirmed slots (natural logic, MacCartney & Manning 2007)
// Every verdict names for whom and what it rests on; a "same" that needs a tie they have neither taken nor refused is "same (if ...)".
// THE RULES ARE DECLARED, written by Claude 2026-12-03/04 and measured only on small and one-shot sets (Panini REGISTER). Not yet per person: opposites,
// kind-of ties, converses and the role rules.
// COPY (dmd-at-forwhom, PREREG-12): an asker may also say which slots count for them (counts:<slot>) and that untied words differ (stance:untied-differs); see the COUNTED block.
// RESPECTS: an asker may count force (stated, asked, unrealised), frame (open, framed) and many (one or many of each who took part). What a clause commits to is
// read by whoever reads the language and handed to claimsOf; nothing here reads it. Without that, or for an asker who counts none, everything is as before.
import { worded } from "./worded.mjs";

export const RESPECTS = Object.freeze(["force", "frame", "many"]);
/** the respects this asker counts, compared: { differs: [{ respect, why }], holes: [why] }. A hole is a counted respect one side does not show. */
function weighRespects(x, y, C) {
  const differs = [], holes = [];
  const one = (respect, label, a, b) => { if (a == null || b == null) holes.push(`${label} cannot be read on ${a == null && b == null ? "either side" : "one side"}`); else if (a !== b) differs.push({ respect, why: `${label}: ${a} / ${b}` }); };
  for (const k of RESPECTS) {
    if (!C.has(k)) continue;
    if (!x.respects || !y.respects) { holes.push(`${k} was not read`); continue; }
    if (k !== "many") { one(k, k, x.respects[k], y.respects[k]); continue; }
    for (const role of ["kartṛ", "karman"]) {
      const a = x.respects.many ?? {}, b = y.respects.many ?? {};
      if (!(role in a) || !(role in b)) continue;                                                                      // no one there to count: the role's own slot judges that
      if (a[role] == null && b[role] == null && x.roles.get(role)?.word === y.roles.get(role)?.word) continue;   // the same word, unmarked on both sides alike
      one("many", `many (${role})`, a[role], b[role]);
    }
  }
  return { differs, holes };
}

export const SAMENESS_KINDS = Object.freeze({ sameness_proposed: "DEF·Figure", sameness_test: "EVA·Figure", sameness_state: "REC·Figure" });

/** claimsOf(entries, source, { respects }): the asserted claims of that source's newest observation, from their EOT meanings (roles and referents), never the text.
 *  respects(clause, record) -> { force, frame, many } | null, where handed in: each claim then carries what it commits to, and a clause that is not asserted
 *  comes too, marked so, when the reader offers it. Our own sayings never do. carriers, where the reader names them, are nodes that carry a respect (who said it) and fill no role. */
export function claimsOf(log, source, { respects = null } = {}) {
  const entries = worded(log);
  const obs = entries.filter((e) => e.kind === "observation" && e.body.source === source).at(-1);
  if (!obs) return [];
  const clauses = [...new Map(entries.filter((e) => e.kind === "clause" && e.body.observation === obs.id).map((e) => [e.addr, e])).values()];
    // what each referent is called, other than by a pronoun
    const called = new Map(); for (const c of clauses) for (const n of c.body.meaning.nodes) if (n.referent && n.upos !== "PRON" && !called.has(n.referent)) called.set(n.referent, n); // regex-ok: UD part-of-speech name
  const own = (c) => (c.body.gaps ?? []).some((g) => g.gap === "own_saying");
  const read = new Map(respects ? clauses.map((c) => [c, respects(c.body, obs.body.records?.[c.body.record])]) : []);
  return clauses.filter((c) => c.body.asserted || (read.get(c) && !own(c))).map((c) => {
      const m = c.body.meaning, node = new Map(m.nodes.map((n) => [n.key, n])), mark = new Map(m.markers.map((x) => [x.key, x])), root = m.arcs.find((x) => !x.from).to;
      const shown = (n) => (n.upos === "PRON" && n.referent && called.has(n.referent) ? called.get(n.referent) : n);
      const which = (key) => [...(node.get(key).markers ?? []).map((x) => mark.get(x)?.lemma), ...m.arcs.filter((x) => x.from === key).map((x) => node.get(x.to).lemma)].filter(Boolean).map((x) => String(x).toLowerCase()).sort().join(" ");
      const roles = new Map(); for (const x of m.arcs.filter((y) => y.from === root && y.panini)) { if (read.get(c)?.carriers?.includes(x.to)) continue; roles.set(x.panini, { word: String(shown(node.get(x.to)).lemma).toLowerCase(), name: node.get(x.to).upos === "PROPN", which: which(x.to) }); }
      // the dates the reader marked in this clause (Calendar=Month|Year on a node), under any role or none: what the clause says about when
      const when = [...new Set(m.nodes.filter((n) => (n.feats ?? []).some((f) => f.name === "Calendar")).map((n) => String(n.lemma).toLowerCase()))].sort();
      return { pred: String(node.get(root).lemma).toLowerCase(), roles, polarity: c.body.polarity, when, ...(respects ? { asserted: c.body.asserted, respects: read.get(c) } : {}) };
  });
}

/** makeSameness({ slot(a, b, pos), relate(verbA, verbB) -> "converse"|null, rests: [], power: { slot: measured share } }) -> { judge(claimsA, claimsB, asker) } */
export function makeSameness({ slot, relate = () => null, rests: RESTS = [], power: POWER = null }) {
  const rel = { relate }, offered = new Set();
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
      for (const x of asked) for (const id of x.o.ids) offered.add(id);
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
    // COUNTED, only when the asker said which slots count for them (counts:<slot>): nothing outside those slots is looked at. DECLARED rules, not yet measured per person.
    //   a counted role on one side only is a difference; words nobody tied differ if they take untied words to differ (stance:untied-differs), else cannot tell;
    //   kāla and every other role compare the head word AND the whole phrase under it (`which`); kartṛ and karman the head word, and the phrase only if they ask "which one";
    //   `when` is the set of dates the reader marked in the clause (claimsOf), under any role;
    //   `participants` is kartṛ and karman as an unordered pair. A clause that is not asserted gets here only for an asker who counts a respect (judge).
    if (who.counts) {
      const C = who.counts, differs = who.untied === "differs", core = new Set(["kartṛ", "karman", "kāla"]);
      const miss = (why) => out(differs ? "not same" : "cannot tell", why);
      const link = (p, q) => (p.name || q.name ? (p.word === q.word ? { v: "SAME" } : { v: "OPEN" }) : tie(p.word, q.word, "noun", who));
      const meet = (p, q, role) => { const s = link(p, q); return take(s, role) ? null : `${role}: ${p.word} / ${q.word} ${s.v}${s.why ? ` (${s.why})` : ""}`; };
      // POWERED (PREREG-15 T2a): when the asker says stance:needs-power and a measured power map was handed in. A probe is a counted slot. ANSWERED when present on both sides;
      // SILENT when not (a typed hole, never agreement); "same" needs no answered probe to differ AND at least one answered probe with measured power > 0, else "cannot tell".
      // stance:silent-is-hole: a slot on one side only is silent (the prior art); otherwise it is a difference (the current rule).
      if (who.needsPower && POWER) {
        const holes = who.silent === "hole", answered = [], silent = [], hard = [], soft = [], names = [];
        const side = (name, why) => { if (holes) silent.push(name); else { answered.push(name); hard.push(why); names.push(name); } };
        if (C.has("pred")) { answered.push("pred"); if (!take(verb, "what happened")) { soft.push(`what happened: ${x.pred} / ${y.pred} ${verb.v}${verb.why ? ` (${verb.why})` : ""}`); names.push("pred"); } }
        let restSeen = false;
        for (const r of new Set([...x.roles.keys(), ...y.roles.keys()])) {
          const isCore = core.has(r), name = isCore ? r : "rest";
          if (!(C.has(r) || (C.has("rest") && !isCore))) continue;
          const p = x.roles.get(r), q = y.roles.get(r);
          if (!p || !q) { side(name, `${r} on one side only, and it counts for ${who.who}`); continue; }
          if (name === "rest") restSeen = true; else answered.push(name);
          const why = meet(p, q, r); if (why) { soft.push(why); names.push(name); continue; }
          if ((r === "kāla" || !isCore || who.asks.includes("which one")) && p.which !== q.which) { soft.push(`${r}: "${p.which} ${p.word}" / "${q.which} ${q.word}"`); names.push(name); }
        }
        if (restSeen) answered.push("rest");
        if (C.has("when")) {
          const a = x.when ?? [], b = y.when ?? [];
          if (a.length && b.length) { answered.push("when"); if (a.join("|") !== b.join("|")) { hard.push(`the dates named differ: ${a.join(" ")} / ${b.join(" ")}`); names.push("when"); } }
          else if (a.length || b.length) side("when", `the dates named differ: ${a.join(" ") || "none"} / ${b.join(" ") || "none"}`);
          else silent.push("when");
        }
        if (C.has("participants")) {
          const pa = [x.roles.get("kartṛ"), x.roles.get("karman")], pb = [y.roles.get("kartṛ"), y.roles.get("karman")];
          if (pa[0] && pa[1] && pb[0] && pb[1]) {
            answered.push("participants");
            const fits = (a, b) => a.every((p, i) => p && b[i] && ["SAME", "TOLD", "SAME-IF"].includes(link(p, b[i]).v));
            const order = fits(pa, pb) ? pb : fits(pa, [pb[1], pb[0]]) ? [pb[1], pb[0]] : null;
            if (!order) { soft.push("the two who took part are not the same two for " + who.who); names.push("participants"); }
            else for (const [i, role] of ["kartṛ", "karman"].entries()) { const why = meet(pa[i], order[i], role); if (why) { soft.push(why); names.push("participants"); } }
          } else if ([0, 1].some((i) => !!pa[i] !== !!pb[i])) side("participants", "the two who took part: a role on one side only");
          else silent.push("participants");
        }
        if (C.has("polarity")) { answered.push("polarity"); if (x.polarity !== y.polarity) { hard.push("one side denies it"); names.push("polarity"); } }
        const R = weighRespects(x, y, C); for (const d of R.differs) { answered.push(d.respect); hard.push(d.why); names.push(d.respect); } for (const why of R.holes) silent.push(why);
        const powerless = answered.filter((n) => !(POWER[n] > 0)), probes = { answered, silent, differs: [...new Set(names)], hard: hard.length, soft: soft.length, powerless };
        const done = (v, why) => { const r = v === "soft" ? miss(why) : out(v, why); r.probes = probes; return r; };
        if (hard.length) return done("not same", hard[0]);
        if (soft.length) return done("soft", soft[0]);
        if (answered.some((n) => POWER[n] > 0)) return done("same", "no answered probe differs and at least one has measured power");
        return done("cannot tell", answered.length ? "every answered probe has no measured power" : "no probe was answered");
      }
      if (C.has("pred") && !take(verb, "what happened")) return miss(`what happened: ${x.pred} / ${y.pred} ${verb.v}${verb.why ? ` (${verb.why})` : ""}`);
      for (const r of new Set([...x.roles.keys(), ...y.roles.keys()])) {
        if (!(C.has(r) || (C.has("rest") && !core.has(r)))) continue;
        const p = x.roles.get(r), q = y.roles.get(r);
        if (!p || !q) return out("not same", `${r} on one side only, and it counts for ${who.who}`);
        const why = meet(p, q, r); if (why) return miss(why);
        if ((r === "kāla" || !core.has(r) || who.asks.includes("which one")) && p.which !== q.which) return miss(`${r}: "${p.which} ${p.word}" / "${q.which} ${q.word}"`);
      }
      // `when`: the dates the reader marked anywhere in the clause, as a set; no tie applies to a date, a difference is a difference
      if (C.has("when") && (x.when ?? []).join("|") !== (y.when ?? []).join("|")) return out("not same", `the dates named differ: ${(x.when ?? []).join(" ") || "none"} / ${(y.when ?? []).join(" ") || "none"}`);
      if (C.has("participants")) {
        const pa = [x.roles.get("kartṛ"), x.roles.get("karman")], pb = [y.roles.get("kartṛ"), y.roles.get("karman")];
        const fits = (a, b) => a.every((p, i) => (!p && !b[i]) || (p && b[i] && ["SAME", "TOLD", "SAME-IF"].includes(link(p, b[i]).v)));
        const order = fits(pa, pb) ? pb : fits(pa, [pb[1], pb[0]]) ? [pb[1], pb[0]] : null;
        if (!order) return miss("the two who took part are not the same two for " + who.who);
        for (const [i, role] of ["kartṛ", "karman"].entries()) if (pa[i]) { const why = meet(pa[i], order[i], role); if (why) return miss(why); }
      }
      const denied = C.has("polarity") && x.polarity !== y.polarity;
      const R = weighRespects(x, y, C), named = [...(denied ? ["denied"] : []), ...new Set(R.differs.map((d) => d.respect))];
      if (R.differs.length) return { ...out("not same", `every other counted slot meets and they differ in ${[...(denied ? ["one side denies it"] : []), ...R.differs.map((d) => d.why)].join("; ")}`), respects: named };
      if (!denied && R.holes.length) return out("cannot tell", R.holes.join("; "));
      return { ...out(denied ? "not same" : "same", denied ? "every counted slot meets and one side denies it" : "every counted slot meets"), ...(denied ? { respects: named } : {}) };
    }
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
    const flat = table.flat(), no = flat.find((r) => r.v === "not same" && r.respects) ?? flat.find((r) => r.v === "not same"), probesOf = (rs) => { const a = new Set(), sl = new Set(), d = new Set(); for (const r of rs) for (const n of r.probes?.answered ?? []) a.add(n); for (const r of rs) for (const n of r.probes?.silent ?? []) sl.add(n); for (const r of rs) for (const n of r.probes?.differs ?? []) d.add(n); return flat.some((r) => r.probes) ? { answered: [...a], silent: [...sl], differs: [...d] } : undefined; };
    const allA = table.every((row) => row.some((r) => r.v === "same")), allB = B.every((_, j) => table.some((row) => row[j].v === "same"));
    if (allA && allB) { const used = flat.filter((r) => r.v === "same"); return { v: "same", for: who.who, rests: [...new Set(used.flatMap((r) => r.rests))], why: used.map((r) => r.why).join("; "), conditions: [...new Set(used.flatMap((r) => r.conditions))], notes: [...new Set(used.flatMap((r) => r.notes))], probes: probesOf(used) }; }
    if (no) return { v: "not same", for: who.who, why: no.why, rests: no.rests, probes: probesOf([no]), ...(no.respects ? { respects: no.respects } : {}) };
    const one = flat.filter((r) => r.entails), dirs = new Set(one.map((r) => r.entails));   // one claim each side, implied one way
    return { v: "cannot tell", entails: A.length === 1 && B.length === 1 && one.length === 1 ? one[0].entails : null, for: who.who, rests: RESTS, why: [...new Set(flat.map((r) => r.why))].slice(0, 3).join("; "), probes: probesOf(flat) };
  }

  // there is no view from nowhere: what every verdict stands on, each with its holder

  function judge(A, B, who) {
    if (!who?.who || !who.asks) return { v: "refused", why: "sameness is for someone: no asker was given", offered: [] };
    offered.clear();
    // a claim nobody asserted is compared only for someone who counts what it commits to
    const wants = RESPECTS.some((k) => who.counts?.has(k)), seen = (cs) => (wants ? cs : cs.filter((c) => c.asserted !== false));
    const v = passage(seen(A), seen(B), who);
    return { ...v, conditions: v.conditions ?? [], notes: v.notes ?? [], offered: [...offered] };
  }
  return { judge };
}

/** record(P, h, { id, asker, verdict, from }): the verdict proposed, tested and landed in the log, resting on the entries `from`. Nothing is overwritten. */
export function record(P, h, { id, asker, verdict: v, from = [], upTo = null }) {
  for (const [kind, cell] of Object.entries(SAMENESS_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const addr = `same:${id}:${asker.who}`, said = v.v + (v.conditions?.length ? " (if)" : "");
  const prop = P.weave(h, { cell: SAMENESS_KINDS.sameness_proposed, kind: "sameness_proposed", addr, of: from, body: { for: asker.who, trusted: asker.trusted ?? [asker.who], upTo, offered: v.offered ?? [], notes: v.notes ?? [], conditions: v.conditions ?? [] } });
  const test = P.weave(h, { cell: SAMENESS_KINDS.sameness_test, kind: "sameness_test", addr, of: [prop.id ?? prop], body: { for: asker.who, why: v.why, rests: v.rests ?? [], ...(v.respects ? { respects: v.respects } : {}) } });
  return P.weave(h, { cell: SAMENESS_KINDS.sameness_state, kind: "sameness_state", addr, of: [test.id ?? test], body: { for: asker.who, verdict: said, entails: v.entails ?? null } });
}

// organs/session.mjs — PENELOPE'S JUDGMENT over a research session (2026-11-29).
//
// Khora reads (the surface hands in text -> facts), janus relates (the surface hands in edges), and THIS
// file judges: which entities the turns attest, how many DISTINCT turns support each, which a turn refuted,
// and what survives. It is not a benchmark parser and it does not search — it is the interpretation holon's
// part of one session with preserved history. Pure: facts in, verdict out; no IO, no model, no word list.
//
// WHAT IT CLAIMS, AND WHAT IT DOES NOT. A survivor is a candidate attested in >= minSupport distinct turns
// with no recorded refutation. That is COHERENCE, not correspondence: `coherent_only: true` rides every
// verdict, and a candidate the turns never distinguished stays tied, never silently chosen.
export const SESSION_SCHEMA = 'ResearchSession@1';

const nameLike = (s) => { const t = String(s ?? '').trim(); return t.length > 1 && /^[\p{L}][\p{L}\p{M}'’ .-]*$/u.test(t) && !/^\p{N}+$/u.test(t); };
const STOP = new Set('the a an and or of to in on at for by with from as is was were are be been being he she it they them his her their its this that these those who whom whose which what when where why how not no i you we me my our your'.split(' '));

/**
 * makeSession({ minSupport }) -> { observe, refute, survivors, answer, verdict, candidates, state }
 *   observe(facts, { turn, source })  count each fact's OBJECT as a candidate attested by this turn (distinct turns only)
 *   refute(name, why)                 record that a turn eliminated a candidate (kept, never removed silently)
 *   survivors()                       candidates with no refutation and >= minSupport distinct supporting turns
 *   verdict()                         ResearchSession@1: answer, survivors, tied, ranked (coherent_only)
 */
export function makeSession({ minSupport = 2 } = {}) {
  const candidates = new Map();
  const get = (name) => { const k = String(name ?? '').trim().toLowerCase(); if (!nameLike(k)) return null; return candidates.get(k) ?? null; };
  const ensure = (k) => { const c = candidates.get(k) ?? { name: k, turns: new Set(), refutedBy: [], sources: [], exemplar: null }; candidates.set(k, c); return c; };

  function observe(facts, { turn = 0, source = null } = {}) {
    const added = [];
    for (const f of facts ?? []) {
      for (const ent of [f?.s, f?.o]) {                 // an answer is often the article's SUBJECT, so both count
        const k = String(ent ?? '').trim().toLowerCase();
        if (!nameLike(k) || STOP.has(k)) continue;
        const c = ensure(k);
        const before = c.turns.size; c.turns.add(turn);
        if (source && !c.sources.includes(source)) c.sources.push(source);
        if (!c.exemplar) c.exemplar = { s: String(f?.s ?? '').toLowerCase(), rel: String(f?.rel ?? '').toLowerCase(), o: String(f?.o ?? '').toLowerCase() };
        if (c.turns.size !== before) added.push(k);
      }
    }
    return added;
  }
  function refute(name, why) { const k = String(name ?? '').trim().toLowerCase(); const c = get(k); if (!c) return null; if (why) c.refutedBy.push(why); return c; }
  /** falsify(name, evidence): a refutation counts ONLY when it scopes the asserted claim
   *  (the candidate AND the claim's subject/relation in the SAME negative sentence). An unscoped
   *  negation is reported and NOT counted — we falsify our falsifications. */
  function falsify(name, evidence) {
    const c = get(String(name ?? '').toLowerCase());
    if (!c) return { refuted: false, gap: 'no_candidate' };
    const ex = c.exemplar, text = String(evidence ?? '');
    for (const sent of text.split(/(?<=[.!?])\s+/)) {
      const low = sent.toLowerCase();
      if (!low.includes(c.name)) continue;
      const neg = /\b(not|never|no|isn't|wasn't|didn't|doesn't|none)\b|n't\b/i.test(sent);
      const scoped = !!(ex && ex.s && low.includes(ex.s) && (!ex.rel || low.includes(ex.rel)));
      if (neg && scoped) { c.refutedBy.push('scoped negation: ' + sent.trim().slice(0, 160)); return { refuted: true, scoped: true, why: 'a scoped negation of the asserted claim' }; }
      if (neg && !scoped) return { refuted: false, scoped: false, why: 'a negation appeared but did not scope the asserted claim (control failed)' };
    }
    return { refuted: false, scoped: null, why: 'no refutation found' };
  }
  const survivors = () => [...candidates.values()].filter((c) => c.refutedBy.length === 0 && c.turns.size >= minSupport)
    .map((c) => ({ name: c.name, support: c.turns.size, sources: c.sources })).sort((a, b) => b.support - a.support || a.name.localeCompare(b.name));
  function verdict() {
    const s = survivors();
    const ranked = [...candidates.values()].map((c) => ({ name: c.name, support: c.turns.size, refuted: c.refutedBy.length > 0 })).sort((a, b) => b.support - a.support).slice(0, 12);
    return {
      schema: SESSION_SCHEMA, coherent_only: true, minSupport,
      answer: s[0]?.name ?? null, survivors: s, unfalsified: s, refuted: [...candidates.values()].filter((c) => c.refutedBy.length).map((c) => ({ name: c.name, why: c.refutedBy })), tied: s.length > 1, ranked,
      why: s.length ? 'survivors of the accumulated refutations' : (candidates.size ? `no candidate was attested in >= ${minSupport} distinct turns without refutation` : 'no facts have been observed yet'),
    };
  }
  return { observe, refute, falsify, survivors, answer: () => survivors()[0] ?? null, verdict, candidates: () => [...candidates.values()], state: () => ({ candidates: candidates.size }) };
}
export default makeSession;

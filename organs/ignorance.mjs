// organs/ignorance.mjs — PENELOPE NAMES OUR IGNORANCE, AND A TESTABLE HYPOTHESIS OF WHAT TO DO (2026-11-30).
//
// A typed gap is not a failure: it is the most valuable thing the system produces — a precise sense of
// what we do not know. This organ turns a gap into an Ignorance@1 record: WHAT is missing, a HYPOTHESIS
// of how to fill it, and the FALSIFIER that would show the hypothesis wrong. It does not answer; it says
// what would settle the question, and how we would know if we were wrong.
//
// Pure: a gap and a question in, a record out. No IO, no model. The doors perform the test; the pharos
// records whether it filled; the regression corpus ratchets whether the hypothesis was the right one.
export const IGNORANCE_SCHEMA = 'Ignorance@1';

const words = (s) => String(s ?? '').toLowerCase().split(/\s+/).map((w) => w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')).filter(Boolean);
// a fact whose truth changes with the date cannot be settled by undated memory: it needs a dated giver
const TIME_CUES = new Set(['current', 'currently', 'now', 'today', 'president', 'incumbent', 'ceo', 'mayor', 'king', 'queen', 'leader', 'champion', 'holder', 'latest', 'today\'s']);
const isTimeVarying = (q) => words(q).some((w) => TIME_CUES.has(w));
// gaps a giver can fill (a referent/description the thread does not hold)
const REFERENT_GAPS = new Set(['unknown_referent', 'unknown_description', 'unknown', 'identity', 'no_antecedent', 'no_such_person']);
const RELATION_GAPS = /^(no_.*_fact|no_relation|no_such_relation)$/;

/**
 * hypothesize({ question, gap, frame }) -> Ignorance@1
 *   gap:   the typed gap the reader/doors produced (its kind)
 *   frame: what the question already holds (its kāraka frame), so the hypothesis can name the derivation
 * Shape: { schema, question, gap, missing, hypothesis: { claim, how:[{door,why}], falsifier, timeVarying }, testable }
 */
export function hypothesize({ question = null, gap = null, frame = null } = {}) {
  const g = String(gap ?? (frame?.gap?.kind ?? 'no_answer')).trim().toLowerCase().replace(/\s+/g, '_');
  const tv = isTimeVarying(question);
  let h;

  if (REFERENT_GAPS.has(g)) {
    h = {
      claim: 'a giver names the referent the question is about',
      how: [{ door: 'person', why: 'Wikidata, for a known person' }, { door: 'wiki', why: 'Wikipedia, for a named thing' }, { door: 'search', why: 'the web, when neither names it' }],
      falsifier: 'no giver returns an entity whose label/description matches the question’s head',
    };
  } else if (RELATION_GAPS.test(g)) {
    h = {
      claim: 'a giver lists the relation the question asks for',
      how: [{ door: 'relation', why: 'Wikidata lists kin and similar relations as properties' }],
      falsifier: 'the giver has no statement for that relation and subject',
    };
  } else if (g === 'no_answer' || g === 'no_candidate') {
    h = {
      claim: 'a reading of the source holds the frame the question asks about (predicate + the asked role)',
      how: [{ door: 'hunt', why: 'read whole pages for the sentence that fills the asked role' }, { door: 'search', why: 'retrieve more of the source' }],
      falsifier: 'no sentence in the reachable source has the question’s predicate with the asked role filled',
    };
  } else {
    h = { claim: 'read the source the question points at', how: [{ door: 'search', why: 'retrieve the relevant text' }], falsifier: 'the retrieved text does not state it' };
  }

  // an inference gap: the premise is held but the question uses another predicate (give ⇒ have, die ⇒ time)
  if (frame?.derivation) {
    h = {
      claim: `declare the derivation ${frame.derivation.from} ⇒ ${frame.derivation.to} over ${frame.derivation.role ?? 'the named role'}, with a giver`,
      how: [{ door: 'derive', why: `compose ${frame.derivation.from} into ${frame.derivation.to} for that role` }],
      falsifier: `a frame where ${frame.derivation.from} does not entail ${frame.derivation.to} (e.g. “gave away”) refutes the derivation for that frame`,
    };
  }

  // time-varying: a dated giver is required; undated memory cannot settle it
  if (tv) {
    h.claim += ' — time-varying';
    h.how = [{ door: 'person', why: 'a dated snapshot of the officeholder' }, ...h.how];
    h.falsifier = 'the giver returns no dated value, or a value whose date the question cannot accept';
  }

  h.how = h.how.filter((x, i, arr) => arr.findIndex((y) => y.door === x.door) === i);   // one entry per door
  return {
    schema: IGNORANCE_SCHEMA, question, gap: g,
    missing: frame?.askedRole ?? frame?.gap?.role ?? 'the asked role or referent',
    hypothesis: { ...h, timeVarying: tv },
    testable: h.how.length > 0,
    note: 'a gap is our ignorance made precise; the falsifier is how we would know the hypothesis was wrong',
  };
}

export default hypothesize;

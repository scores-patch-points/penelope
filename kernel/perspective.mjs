// penelope/kernel/perspective.mjs — who holds what, projected from the log, each holder kept apart (after Mahavira's anekantavada: a claim is true from a standpoint).
// Hers: moved here from the library (Zenodotus native/kernel/perspective.js at 6f607975), the projection she uses and what it rests on, word for word. Projected, never stored.

/** The reading's own point of view. Reserved: never a character, never a
 * chat participant — the one holder whose beliefs are the log's own. */
export const READER = "holder:reader";

/** How a belief got into a holder's hands. Closed, and each one is a
 * different epistemic claim — collapsing them is the error this module
 * exists to prevent. */
export const BASIS = Object.freeze({
  WITNESSED: "witnessed", // the reading's own operation established it
  ASSERTED: "asserted", // this holder said it, in the material
  REPORTED: "reported", // relayed: someone said this holder holds it
  INHERITED: "inherited", // came from an injected prior, not this material
});

/** What the holder does with the claim. */
export const STANCE = Object.freeze({
  HOLDS: "holds",
  DOUBTS: "doubts",
  REFUSES: "refuses",
  CONCEDED: "conceded", // held once, re-zeroed since — kept, never erased
});

const freeze = Object.freeze;
const beliefKey = (holder, claim) => `${holder}\u0000${claim}`;

/** An operation's declared holder, or the reader. Caller annotation only:
 * `payload.holder` is read, never derived from content. */
const holderOf = (op) => {
  const declared = op?.payload?.holder;
  return typeof declared === "string" && declared ? declared : READER;
};

const viaOf = (op) => {
  const via = op?.payload?.via;
  return Array.isArray(via) ? freeze(via.filter((h) => typeof h === "string" && h)) : freeze([]);
};

const basisOf = (op, via) => {
  const declared = op?.payload?.basis;
  if (declared && Object.values(BASIS).includes(declared)) return declared;
  if (via.length) return BASIS.REPORTED; // relayed by construction
  if (holderOf(op) !== READER) return BASIS.ASSERTED;
  return BASIS.WITNESSED;
};

const stanceOf = (op) => {
  const declared = op?.payload?.stance;
  if (declared && Object.values(STANCE).includes(declared)) return declared;
  if (op?.operator === "REC") return STANCE.CONCEDED;
  return STANCE.HOLDS;
};

/**
 * Walk an append-only entry list and project every holder's beliefs as of
 * `atSeq` (exclusive of nothing — a cursor of N reads the first N entries).
 *
 * `claimOf` is the caller's — which part of an operation names the claim
 * being held is a question about the caller's own payload vocabulary, and
 * guessing it here would be the same overreach as reading `role`. The
 * default reads `payload.claim`, and an operation without one is COUNTED as
 * an unclaimed act rather than silently dropped.
 */
export function projectPerspectives(entries = [], { atSeq = null, claimOf = (op) => op?.payload?.claim ?? null } = {}) {
  if (atSeq != null && !Number.isInteger(atSeq)) throw new TypeError("projectPerspectives: a cursor is an integer seq — a lens reads at a cursor it names (II.17)");
  if (atSeq != null && atSeq < 0) throw new TypeError("projectPerspectives: a cursor is a prefix, never a suffix — a negative seq would read end-relative, a projection the caller never named");
  const list = Array.isArray(entries) ? entries : [];
  const slice = atSeq == null ? list : list.slice(0, atSeq);

  const holders = new Map(); // holder -> Map(claim -> belief)
  const unclaimed = new Map(); // holder -> count of acts naming no claim
  let operations = 0;
  let lensActs = 0;

  const ensure = (holder) => {
    if (!holders.has(holder)) holders.set(holder, new Map());
    return holders.get(holder);
  };

  let seq = 0;
  for (const entry of slice) {
    const ops = entry?.schema === "DeltaFold@1" ? entry.operations ?? [] : entry?.schema === "EOOperation@1" ? [entry] : [];
    for (const op of ops) {
      operations += 1;
      // Only the Interpretation-Figure cell is a perspective act. Everything
      // else in the log is the reading's structure, not anyone's belief
      // about it — and conflating them is how "the book says" and "Victor
      // says" become one sentence.
      if (op?.terrain !== "Lens") continue;
      lensActs += 1;
      const holder = holderOf(op);
      const claim = claimOf(op);
      const via = viaOf(op);
      if (claim == null) {
        unclaimed.set(holder, (unclaimed.get(holder) ?? 0) + 1);
        continue;
      }
      const beliefs = ensure(holder);
      const prior = beliefs.get(claim) ?? null;
      const stance = stanceOf(op);
      beliefs.set(claim, freeze({
        holder,
        claim,
        stance,
        basis: basisOf(op, via),
        via,
        witness: op.witness ?? null,
        operator: op.operator ?? null,
        firstSeq: prior?.firstSeq ?? seq,
        lastSeq: seq,
        // A re-zero keeps what it conceded — the past is kept, never erased
        // (the same rule the build-log lineage states for REC).
        supersedes: prior && prior.stance !== stance ? freeze({ stance: prior.stance, atSeq: prior.lastSeq }) : null,
        revisions: (prior?.revisions ?? 0) + (prior && prior.stance !== stance ? 1 : 0),
      }));
    }
    seq += 1;
  }

  const perspectives = {};
  for (const [holder, beliefs] of holders) {
    perspectives[holder] = freeze({
      holder,
      beliefs: freeze([...beliefs.values()].sort((a, b) => a.firstSeq - b.firstSeq)),
      unclaimedActs: unclaimed.get(holder) ?? 0,
    });
  }
  for (const [holder, n] of unclaimed) {
    if (!perspectives[holder]) perspectives[holder] = freeze({ holder, beliefs: freeze([]), unclaimedActs: n });
  }

  return freeze({
    schema: "EOPerspectives@1",
    atSeq: atSeq == null ? slice.length : atSeq,
    cursorBasis: atSeq == null ? "the whole log as received" : "declared cursor",
    holders: freeze(Object.keys(perspectives).sort()),
    perspectives: freeze(perspectives),
    counted: freeze({ operations, lensActs, holdersFound: holders.size }),
    // P4: a gap is a result. An empty projection over a non-empty log is a
    // fact about the assembly (nothing annotated a holder), not an absence
    // of perspective in the material.
    gap: lensActs === 0 && operations > 0
      ? freeze({ type: "no_perspective_acts", detail: `${operations} operations, none in the Lens cell — this assembly recorded no perspective acts; attribution is an adapter's to supply (S6)` })
      : null,
  });
}

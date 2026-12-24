// penelope/spine/def.mjs — DEF (Interpretation · Differentiate): frame, claims, verify.
// The first operator of penelope's generate: define the standard before composing. One action per grain:
//   DEF·Ground  frame   define the response's frame (the relation declared composable, with shape and giver)
//   DEF·Figure  claims  define the answer as meaning (a set of claims from the record — no wording yet)
//   DEF·Pattern verify  define against the paradigm (the standard is well-formed: relation, shape, giver all present)
// Pure: validates the asker's standard and returns it as a record. No log write (weave-mark declares DEF kinds;
// persistence stays in converse/the loom, not the spine).
const SHAPES = new Set(["adjacency", "transitive"]);

/** defineStandard({ relation, shape, giver }) -> { relation, shape, giver } or { gap } — DEF. */
export function defineStandard({ relation = null, shape = "adjacency", giver = null } = {}) {
  if (!relation || typeof relation !== "string") return { gap: { gap: "no_relation", why: "DEF needs a relation to compose over" } };
  if (!SHAPES.has(shape)) return { gap: { gap: "bad_shape", why: `DEF shape is one of ${[...SHAPES].join("/")}, not ${shape}` } };
  if (!giver) return { gap: { gap: "no_giver", why: "DEF needs a giver's licence: no giver, nothing composes" } };
  return { relation, shape, giver };
}

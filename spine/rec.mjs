// penelope/spine/rec.mjs — REC (Interpretation · Generate): render, join, deliver.
// The third operator of penelope's generate: write the judged answer from meaning. One action per grain:
//   REC·Ground  render  render each claim as a sentence in the language's grammar (never a stock sentence)
//   REC·Figure  join    join the sentences by how the claims relate (a cause becomes because)
//   REC·Pattern deliver record and deliver (grounds carried as addresses; a disagreement updates the trails)
// Orchestrates derive-say (derive + say from a declared relation — the same door gu's derive uses). Rendering the full
// converse SAY (say-eot over EOT) stays in converse; persistence (weave-mark) stays in the loom, not the spine.
import { deriveSay } from "../organs/derive-say.mjs";

/** generateConsequence({ sentences, relation, giver, shape }) -> { said, refused } — REC. Consequences written, or refused with reason. */
export async function generateConsequence({ sentences, relation, giver = null, shape = "adjacency" } = {}) {
  return deriveSay({ sentences, relation, giver, shape });
}

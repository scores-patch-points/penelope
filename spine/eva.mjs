// penelope/spine/eva.mjs — EVA (Interpretation · Relate): prune, order, sources.
// The second operator of penelope's generate: judge each question against the record. One action per grain:
//   EVA·Ground  prune   evaluate the claims (stated/follows/denied/both/none; none writes nothing)
//   EVA·Figure  order   arrange is the verdict's answers (deduped, sorted — the order this reader needs)
//   EVA·Pattern sources attach the source to each claim (grounds are addresses, never quotations)
// Thin orchestration over converse.js::judge (exported for the spine; the verdict, never a copy). No log write.
import { judge } from "../organs/converse.mjs";

/** judgeQuestion(ask, record) -> { verdict, ... } — EVA. ask: { form, lemma, s/o/slot/known }; record: { live, products, denied, premises } as Maps. */
export function judgeQuestion(ask, record) {
  return judge(ask, record);
}

// penelope/organs/outside.mjs — WHAT PENELOPE IS HANDED, all of it, in one place. She stands on her own: she holds no reader, no log library and no kernel,
// and looks for none (nexus rule 15). Whoever runs her gives these, with no default; without one she refuses and names it.
//   PHAROS_LIB        the log library's module
//   PENELOPE_KIT      a module whose exports are the needs below, by name
//   KHORA_PRIORS_DIR  a folder of the reader's priors
// Where each came from when she reached for it herself (for whoever writes a kit): the reader's kernel = Zenodotus native/, the reasoner = janus native/organs/.
import path from "node:path";
import { pathToFileURL } from "node:url";

export class NotGiven extends Error {
  constructor(need, how) { super(`penelope refused: ${need} was not given. ${how}`); this.name = "NotGiven"; this.code = "NOT_GIVEN"; this.need = need; }
}

/** the kit's members, by the name penelope calls each: a module's exports */
export const NEEDS = Object.freeze({
  bayesSurprise: "klDirichlet", perspective: "projectPerspectives, STANCE, BASIS",                                    // kernel/bayes-surprise, kernel/perspective
  reading: "readDocument", questionGrammar: "the English question grammar",                                           // reading.js, adapters/text/question-grammar.en.js
  englishParser: "loadModel, analyse", claimRealize: "formsFromParserLexicon", eotRich: "rich meaning records", eotRealize: "realizeRecord, realizeToken, normFeats",
  taskLog: "the task log", hyperlexicon: "makeHyperlexicon", derivation: "makeDerivation", declarations: "createDeclarationLog", priorSource: "the priors door",
  undecided: "undecided slots", trailRules: "trail standing",
  rng: "lcg, shuffled",                                                                                                              // kernel/rng (Panini: the seeded generator the dealt control uses)
  entityKindInduction: "induceEntityKindCandidates", abstractionRegistry: "createAbstractionRegistry, admitAbstraction, releaseDecision",        // kernel/entity-kind-induction, kernel/hyperlexicon-abstraction (terrain induction is hers; these two are not)
  reasoningFlow: "lays paths and slots", cueTransfer: "transferCues", reasonLedger: "openLedger, competencyFromLog", hyperlexiconBin: "openHyperlexiconBin", eo: "the nine operators",  // the reasoner
});

const load = (at) => import(at.startsWith("file:") ? at : pathToFileURL(path.resolve(at)).href);
const kit = process.env.PENELOPE_KIT ? await load(process.env.PENELOPE_KIT) : null;

/** the kit's member, or a refusal that names it */
export function need(name) {
  if (kit?.[name]) return kit[name];
  throw new NotGiven(name, `set PENELOPE_KIT to a module that exports ${name} (${NEEDS[name] ?? "see organs/outside.mjs"})`);
}

/** the log library handed in; reading anything off it without one is the refusal */
export const pharos = process.env.PHAROS_LIB ? await load(process.env.PHAROS_LIB)
  : new Proxy({}, { get: (_, member) => { throw new NotGiven(`the log library (${String(member)})`, "set PHAROS_LIB to its module"); } });

/** a file of the priors folder handed in */
export function priorFile(name) {
  if (!process.env.KHORA_PRIORS_DIR) throw new NotGiven(`the priors folder (${name})`, "set KHORA_PRIORS_DIR");
  return path.join(process.env.KHORA_PRIORS_DIR, name);
}

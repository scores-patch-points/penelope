// experiments/reasoning-flow/gen.mjs — FIXTURES for RF-1: English sentences of 14 families whose reasoning is known by construction. The sentences are input
// for the reader (khora readDocument), written by the experiment as derive-say's "A succeeded B." fixtures are; the gold is the family's, never read off the text.
// The dev and fresh vocabularies are DISJOINT, so what the trails learn on dev can only carry to fresh through grammatical context, not through words.
export const VOCAB = {
  dev: {
    names: ["Ann", "Bob", "Cara", "Dan", "Eve"], nouns: ["bridge", "river", "road", "dam", "market"],
    verbs: [["collapse", "collapsed", "collapsed", "collapses"], ["flood", "flooded", "flooded", "floods"], ["fail", "failed", "failed", "fails"], ["open", "opened", "opened", "opens"], ["close", "closed", "closed", "closes"]],
    ving: ["cooking", "reading", "singing"], adjs: ["asleep", "tired", "rich", "happy"], weather: ["rain", "snow"], vt: ["sign", "read", "pay", "check"],
    generics: [["Birds", "fly"], ["Dogs", "bark"], ["Bees", "sting"], ["Fish", "swim"], ["Frogs", "jump"]],
  },
  fresh: {
    names: ["Fred", "Gina", "Hal", "Ivy", "Jon"], nouns: ["tower", "harbor", "school", "engine", "field"],
    verbs: [["crack", "cracked", "cracked", "cracks"], ["sink", "sank", "sunk", "sinks"], ["burn", "burned", "burned", "burns"], ["shake", "shook", "shaken", "shakes"], ["freeze", "froze", "frozen", "freezes"]],
    ving: ["painting", "writing", "running"], adjs: ["hungry", "busy", "calm", "ready"], weather: ["hail", "storm"], vt: ["fill", "send", "file", "copy"],
    generics: [["Wolves", "hunt"], ["Cows", "graze"], ["Owls", "hoot"], ["Ants", "dig"], ["Horses", "run"]],
  },
};
// gold: [cue kind as the flow organ names it, the reading that is right]; nest: [outer cue kind, inner cue kind] whose readings must nest outer over inner
export const FAMILIES = {
  SINCE_T: { contested: true, make: (v, p) => `Since the ${p(v.nouns)} ${p(v.verbs)[1]}, the ${p(v.nouns)} has ${p(v.verbs)[2]}.`, gold: [["mark:since", "temporal"]] },
  SINCE_C: { contested: true, make: (v, p) => `Since the ${p(v.nouns)} is ${p(v.adjs)}, we must ${p(v.vt)} the ${p(v.nouns)}.`, gold: [["mark:since", "cause"], ["aux:must", "obligation"]] },
  MUST_O: { contested: true, make: (v, p) => `You must ${p(v.vt)} the ${p(v.nouns)}.`, gold: [["aux:must", "obligation"]] },
  MUST_E: { contested: true, make: (v, p) => `${p(v.names)} must be ${p(v.adjs)}.`, gold: [["aux:must", "necessity"]] },
  WHILE_T: { contested: true, make: (v, p) => `While ${p(v.names)} was ${p(v.ving)}, the ${p(v.nouns)} ${p(v.verbs)[1]}.`, gold: [["mark:while", "temporal"]] },
  WHILE_C: { contested: true, make: (v, p) => `While ${p(v.names)} is ${p(v.adjs)}, ${p(v.names)} is ${p(v.adjs)}.`, gold: [["mark:while", "concession"]] },
  MAY_P: { contested: true, make: (v, p) => `You may ${p(v.vt)} the ${p(v.nouns)} now.`, gold: [["aux:may", "permission"]] },
  MAY_E: { contested: true, make: (v, p) => `It may ${p(v.weather)} tomorrow.`, gold: [["aux:may", "possibility"]] },
  CF: { contested: false, make: (v, p) => `If the ${p(v.nouns)} had ${p(v.verbs)[2]}, the ${p(v.nouns)} would have ${p(v.verbs)[2]}.`, gold: [["mark:if", "counterfactual"]] },
  IND: { contested: false, make: (v, p) => `If the ${p(v.nouns)} ${p(v.verbs)[3]}, the ${p(v.nouns)} ${p(v.verbs)[3]}.`, gold: [["mark:if", "condition"]] },
  GEN: { contested: true, make: (v, p) => { const [n, vb] = p(v.generics); return `${n} ${vb}.`; }, gold: [["bare-plural-subject", "generic"]] },
  KNOW: { contested: false, make: (v, p) => `${p(v.names)} knows that the ${p(v.nouns)} ${p(v.verbs)[1]}.`, gold: [["attitude:know", "knowledge"]] },
  BELIEVE: { contested: false, make: (v, p) => `${p(v.names)} believes that the ${p(v.nouns)} might ${p(v.verbs)[0]}.`, gold: [["attitude:believe", "belief"], ["aux:might", "possibility"]], nest: ["attitude:believe", "aux:might"] },
  SAYBEC: { contested: false, make: (v, p) => `${p(v.names)} said that the ${p(v.nouns)} ${p(v.verbs)[1]} because the ${p(v.nouns)} ${p(v.verbs)[1]}.`, gold: [["attitude:say", "report"], ["mark:because", "cause"]], nest: ["attitude:say", "mark:because"] },
};
const lcg = (seed) => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
/** items(split, seed, perFamily) -> [{ family, text, gold, nest }] in a seeded shuffle */
export function items(split, seed, perFamily) {
  const r = lcg(seed), p = (xs) => xs[Math.floor(r() * xs.length)], v = VOCAB[split], out = [];
  for (const [family, F] of Object.entries(FAMILIES)) for (let i = 0; i < perFamily; i += 1) out.push({ family, contestedFamily: F.contested, text: F.make(v, p), gold: F.gold, nest: F.nest ?? null });
  for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// penelope/organs/typed-neurons.mjs — a TYPED NEURON is a terrain_candidate (organs/terrain-work.mjs) read as a unit that can be asked "do you fire on this?".
// Its type is where it reads and what it writes: { in: the terrain of the units it takes, out: the terrain of the thing it forms }. Induction from entities forms a Kind, so
// the neurons that exist today are Entity → Kind. A unit of any other terrain is refused, and one neuron feeds another only when its out is the other's in.
// What makes a neuron fire is not typed in: it is the features that set its members apart from the whole population, as induction found them against its null.
// Everything is read from the log; nothing here keeps a neuron anywhere else.
import { candidatesIn, evidenceIn } from "./terrain-work.mjs";

export class TypeMismatch extends Error {
  constructor(message, detail = {}) { super(message); this.name = "TypeMismatch"; this.code = "TYPE_MISMATCH"; Object.assign(this, detail); }
}

/** the signature induction gives a feature: key=value, the value as JSON, an absent value meaning true */
export const signatureOf = (featureKey, featureValue) => `${featureKey}=${featureValue === undefined ? "true" : JSON.stringify(featureValue)}`;

/** the neurons the log holds now */
export function neuronsIn(h) {
  return candidatesIn(h).map((e) => ({ id: e.id, kindKey: e.body.kindKey, type: e.body.type, standing: e.body.standing, released: e.body.released,
    members: e.body.members, defines: (e.body.distinguishes ?? []).map((p) => p.signature) }));
}

/** the units the log holds evidence for, of one terrain: [{ entityRef, terrain, signatures }] */
export function unitsIn(h, terrain = "Entity") {
  const by = new Map();
  for (const e of evidenceIn(h)) {
    if (!by.has(e.body.entityRef)) by.set(e.body.entityRef, new Set());
    by.get(e.body.entityRef).add(signatureOf(e.body.featureKey, e.body.featureValue));
  }
  return [...by].map(([entityRef, sigs]) => ({ entityRef, terrain, signatures: [...sigs] }));
}

/** does the neuron fire on the unit? It does when the unit has every feature that defines it. A neuron that defines nothing never fires. A unit of the wrong terrain is refused */
export function fires(neuron, unit) {
  if (unit.terrain !== neuron.type.in) throw new TypeMismatch(`a ${neuron.type.in}→${neuron.type.out} neuron takes ${neuron.type.in} units, not ${unit.terrain}`, { want: neuron.type.in, got: unit.terrain });
  const has = new Set(unit.signatures), missed = neuron.defines.filter((s) => !has.has(s));
  return { fires: neuron.defines.length > 0 && missed.length === 0, missed };
}

/** feed one neuron's output to another's input: only if the terrains agree */
export function wire(from, to) {
  if (from.type.out !== to.type.in) throw new TypeMismatch(`${from.type.in}→${from.type.out} cannot feed ${to.type.in}→${to.type.out}: ${from.type.out} is not ${to.type.in}`, { want: to.type.in, got: from.type.out });
  return { from: from.id, to: to.id };
}

// penelope/organs/typed-neurons.mjs — a TYPED NEURON is a terrain_candidate (organs/terrain-work.mjs) read as a unit that can be asked "do you fire on this?".
// Its type is where it reads and what it writes: { in: the terrain of the units it takes, out: the terrain of the thing it forms }. Induction from entities forms a Kind, so
// the neurons that exist today are Entity → Kind. A unit of any other terrain is refused, and one neuron feeds another only when its out is the other's in.
// What makes a neuron fire is not typed in: it is the kind's signature, the features its members share, as induction found it against its null. A neuron is for someone: its forWhom is the candidate's.
// TWO THINGS KEEP IT STANDING, both worked out from the evidence as it stands now. (1) What it rests on: when all of it has been taken back the neuron is gone. (2) Chance: the features
// that define it must depend on each other, by more bits than it costs to say so. No line is typed in; `chance.bits` is how far past it stands. It is asked of the features together, not of
// one kind alone: a real sort can be no commoner than its features' frequencies predict, because its sister sorts raised them (the planted test shows it). So it does not say WHICH of
// several kinds on the same features is real. A lone feature depends on nothing, so a kind defined by one never fires.
// Everything is read from the log; nothing here keeps a neuron anywhere else.
import { candidatesIn, evidenceIn, rowsIn, signatureOf } from "./terrain-work.mjs";

export { signatureOf };

export class TypeMismatch extends Error {
  constructor(message, detail = {}) { super(message); this.name = "TypeMismatch"; this.code = "TYPE_MISMATCH"; Object.assign(this, detail); }
}

const featuresOf = (body) => body.forWhom.relevant.filter((k) => body.signatures.some((s) => s.startsWith(`${k}=`)));

/** beyondChance(rows, keys) -> { units, gain, cost, bits }: do these features depend on each other? gain: the bits saved by keeping them together instead of apart (total correlation
 *  times units); cost: half log2 of the units for each extra number the joint table needs (the minimum-description-length price). `bits` above 0: not what their own frequencies explain */
export function beyondChance(rows, keys) {
  const n = rows.length, H = (of) => { const c = new Map(); for (const r of rows) { const k = of(r); c.set(k, (c.get(k) ?? 0) + 1); } return { size: c.size, bits: [...c.values()].reduce((x, m) => x - (m / n) * Math.log2(m / n), 0) }; };
  if (!n || keys.length < 2) return { units: n, gain: 0, cost: 0, bits: 0 };
  const each = keys.map((k) => H((r) => String(r.features[k]))), joint = H((r) => JSON.stringify(keys.map((k) => String(r.features[k]))));
  const gain = n * (each.reduce((x, e) => x + e.bits, 0) - joint.bits), extra = each.reduce((x, e) => x * e.size, 1) - 1 - each.reduce((x, e) => x + e.size - 1, 0), cost = extra * Math.log2(n) / 2;
  return { units: n, gain, cost, bits: gain - cost };
}

/** the neurons that stand now: what each rests on, and how far past chance it is, on the evidence that still stands */
export function neuronsIn(h) {
  const live = new Set(evidenceIn(h).map((e) => e.id)), rowsFor = new Map();
  const rows = (w) => { const k = JSON.stringify([...w.relevant].sort()); return rowsFor.get(k) ?? rowsFor.set(k, rowsIn(h, w).rows).get(k); };
  return candidatesIn(h).map((e) => ({ e, stands: e.of.filter((id) => live.has(id)).length })).filter((x) => x.stands > 0).map(({ e, stands }) => ({ restsOn: { cited: e.of.length, stands }, chance: beyondChance(rows(e.body.forWhom), featuresOf(e.body)), id: e.id, kindKey: e.body.kindKey, type: e.body.type, standing: e.body.standing, released: e.body.released,
    forWhom: e.body.forWhom, matching: e.body.matching, defines: [...e.body.signatures] }));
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

/** does the neuron fire on the unit? It does when the unit has every feature that defines it and the neuron is past chance (untested counts as not). A neuron that defines nothing never fires. A unit of the wrong terrain is refused */
export function fires(neuron, unit) {
  if (unit.terrain !== neuron.type.in) throw new TypeMismatch(`a ${neuron.type.in}→${neuron.type.out} neuron takes ${neuron.type.in} units, not ${unit.terrain}`, { want: neuron.type.in, got: unit.terrain });
  const has = new Set(unit.signatures), missed = neuron.defines.filter((s) => !has.has(s));
  const past = neuron.chance?.bits > 0;
  return { fires: past && neuron.defines.length > 0 && missed.length === 0, missed, ...(past ? {} : { why: neuron.chance ? "no better than chance" : "untested against chance" }) };
}

/** feed one neuron's output to another's input: only if the terrains agree */
export function wire(from, to) {
  if (from.type.out !== to.type.in) throw new TypeMismatch(`${from.type.in}→${from.type.out} cannot feed ${to.type.in}→${to.type.out}: ${from.type.out} is not ${to.type.in}`, { want: to.type.in, got: from.type.out });
  return { from: from.id, to: to.id };
}

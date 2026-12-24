// PLAN.md's tests. node music.mjs <midi.js> <a.mid> <b.mid>
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL as U } from "node:url";
import { makeExpecting, meets } from "../../organs/meets.mjs"; import { openPenelope } from "../../organs/beliefs.mjs";
const [lib, ...files] = process.argv.slice(2), { parseMidi } = await import(U(lib)), possible = 128, N = 200;
let seed = 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }, mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const pieces = files.map((f) => ({ name: path.basename(f), notes: parseMidi(fs.readFileSync(f)).notes.map((n) => ({ at: n.at, what: n.pitch })) }));
const shuffled = (x) => { const a = [...x]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** keeps every count of which follows which: swaps two stretches that begin alike and end alike */
const pairsKept = (x) => { let a = [...x], did = 0; const L = a.length; for (let t = 0; t < 40 * L; t++) { const [i, j, k, l] = [0, 0, 0, 0].map(() => Math.floor(rnd() * L)).sort((p, q) => p - q); if (!(i < j && j <= k && k < l) || a[i] !== a[k] || a[j] !== a[l]) continue; a = [...a.slice(0, i), ...a.slice(k, l), ...a.slice(j, k), ...a.slice(i, j), ...a.slice(l)]; did++; } return { a, did }; };
const bits = (x, before = []) => { const E = makeExpecting({ possible }); before.forEach((w, i) => E.meet(before.slice(Math.max(0, i - 4), i), w)); return mean(x.map((w, i) => { const r = x.slice(Math.max(0, i - 4), i), b = -Math.log2(E.chance(r, w)); E.meet(r, w); return b; })); };
const say = (label, real, them, need) => { const n = them.filter((t) => real < t).length; console.log(`${n >= need ? "PASS" : "MISS"}  ${label}: ${real.toFixed(3)} bits a note, control ${mean(them).toFixed(3)} (${Math.min(...them).toFixed(3)} to ${Math.max(...them).toFixed(3)}); fewer than ${n} of ${them.length}, needed ${need}`); };
const many = (f) => Array.from({ length: N }, f);
for (const [i, p] of pieces.entries()) {
  const x = p.notes.map((n) => n.what), o = pieces[1 - i].notes.map((n) => n.what), real = bits(x); console.log(`\n${p.name}: ${x.length} notes, ${new Set(x).size} pitches`);
  say("1 order", real, many(() => bits(shuffled(x))), N);
  let least = Infinity, same = 0; say("2 more than pairs", real, many(() => { const { a, did } = pairsKept(x), c = {}, d = {}; for (let k = 1; k < x.length; k++) { c[[x[k - 1], x[k]]] = (c[[x[k - 1], x[k]]] ?? 0) + 1; d[[a[k - 1], a[k]]] = (d[[a[k - 1], a[k]]] ?? 0) + 1; } if (Object.keys(c).some((k) => c[k] !== d[k])) throw new Error("pairs not kept"); least = Math.min(least, did); same = Math.max(same, mean(a.map((w, k) => +(w === x[k])))); return bits(a); }), 190); console.log(`      (swaps made: at least ${least}; the most alike kept ${(100 * same).toFixed(0)}% of notes in place)`);
  say("3 carried over from the other", bits(x, o), many(() => bits(x, shuffled(o))), 190); console.log(`      (having met nothing: ${real.toFixed(3)})`);
  const go = () => { const h = openPenelope(fs.mkdtempSync(path.join(os.tmpdir(), "music-")), "reading"), t = { medium: "midi:pitch", possible, source: p.name, events: p.notes }; return [meets(h, t), meets(h, t)].map((w) => w.map((e) => e.body)); }, A = go(), B = go(), m = A.map((w) => mean(w.map((e) => e.surprisalBits)));
  console.log(`${JSON.stringify(A) === JSON.stringify(B) && m[1] < m[0] && Math.abs(m[0] - real) < 1e-9 ? "PASS" : "MISS"}  4 through her log: first hearing ${m[0].toFixed(3)}, second ${m[1].toFixed(3)}; twice the same: ${JSON.stringify(A) === JSON.stringify(B)}`);
}

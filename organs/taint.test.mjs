// taint.test.mjs — THE FRUIT OF THE POISON TREE (pharos taint; the owner, 2026-12-29): in commercial mode she weighs nothing that is non-commercial, by its own word or by what it rests on; in
// non-commercial mode, the default, she weighs everything, and the log itself says which of her beliefs are non-commercial, because each rests on the clauses it was made of.
import { test, handed } from "./given.mjs"; import assert from "node:assert/strict"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const P = await handed("PHAROS_LIB"), { openPenelope, consider } = await import("./beliefs.mjs"), can = typeof P.tainted === "function" ? {} : { skip: "this log library has no taint" };
const NC = [{ what: "tables/nc/long-endings.json", licence: "CC BY-NC-SA 4.0" }];
const kind = (h, k, cell) => { if (!P.hasKind(h, k)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell } }); };
const claim = (verb) => ({ nodes: [{ key: "v", lemma: verb, upos: "VERB", referent: `ref-${verb}`, markers: [], feats: [] }, { key: "d", lemma: "x", upos: "NOUN", referent: "ref-x", markers: [] }], markers: [], arcs: [{ from: null, to: "v", rel: "root" }, { from: "v", to: "d", rel: "nsubj", karaka: "kartṛ" }] });
function planted() { const h = openPenelope(mkdtempSync(join(tmpdir(), "taint-")), "reading"); for (const [k, c] of [["clause", "SEG·Figure"], ["observation", "INS·Figure"]]) kind(h, k, c);
  const obs = (addr, more = {}) => P.weave(h, { cell: "INS·Figure", kind: "observation", addr, body: { source: "ada", ...more } });
  const tell = (o, verb) => P.weave(h, { cell: "SEG·Figure", kind: "clause", addr: `clause:${o.addr}:0:0`, of: [o.id], body: { source: "ada", observation: o.id, record: 0, polarity: "affirm", asserted: true, key: `claim-${verb}`, meaning: claim(verb), claim: claim(verb) } });
  const clean = tell(obs("obs:clean"), "sleep"), dirty = tell(obs("obs:nc", { noncommercial: NC }), "wake"); return { h, clean, dirty }; }
const keys = (w) => [...new Set(w.filter((e) => e.kind === "belief_state").map((e) => e.body.key))].sort();
const inMode = (m, f) => { const was = process.env.PHAROS_MODE; if (m) process.env.PHAROS_MODE = m; else delete process.env.PHAROS_MODE; try { return f(); } finally { if (was == null) delete process.env.PHAROS_MODE; else process.env.PHAROS_MODE = was; } };
test("commercial mode: she forms no belief from a clause that rests on something non-commercial", can, () => inMode("commercial", () => { const { h } = planted(); assert.deepEqual(keys(consider(h)), ["claim-sleep"]); }));
test("non-commercial mode, the default: she weighs both, and the log says which belief is non-commercial and why", can, () => inMode(null, () => {
  const { h } = planted(), w = consider(h); assert.deepEqual(keys(w), ["claim-sleep", "claim-wake"]); const T = P.tainted(P.entries(h)), of = (k) => w.find((e) => e.kind === "belief_state" && e.body.key === k);
  assert.equal(T.has(of("claim-sleep").id), false); assert.equal(T.get(of("claim-wake").id)?.[0].what, NC[0].what);
}));
test("a log she weighed in non-commercial mode, asked in commercial mode: the belief that rests on something non-commercial is not there; the clean one is", can, async () => {
  const { belief } = await import("./beliefs.mjs"), { h } = inMode(null, () => { const x = planted(); consider(x.h); return x; });
  assert.ok(inMode(null, () => belief(h, "claim-wake").state)); const clean = inMode("commercial", () => belief(h, "claim-sleep")), gone = inMode("commercial", () => belief(h, "claim-wake"));
  assert.ok(clean.state); assert.notEqual(JSON.stringify(gone), JSON.stringify(inMode(null, () => belief(h, "claim-wake"))), "in commercial mode it is not what it was"); assert.ok(!gone.heard?.length && !gone.said?.length, JSON.stringify(gone).slice(0, 300));
});

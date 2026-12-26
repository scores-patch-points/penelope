// organs/need.test.mjs — KINDS AT THE POINT OF NEED (organs/kind-step.mjs `at`): a word left open that janus's link waits for is a need; a kind is formed there from ways of settling that were SHOWN, it settles the word, what
// follows changes, and it is credited only by what does not rest on it. Planted by hand: places and shares only, no word anywhere, janus's links written as janus writes them. It says nothing of how right she is on real text.
// Needs PHAROS_LIB (the log library) and PENELOPE_KIT with two kernel files (undecided, trailRules) and nothing else: no reader, no janus.
import { test, handed } from "./given.mjs"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { atNeeds, linksOn, shownLater, kindsOn } from "./kind-step.mjs"; import { holdEntities, tellEntity, layerIn, idOf, OFFERED } from "./entity.mjs"; import { creditShown, restsOn, standingsOn } from "./reason-weave.mjs"; import { waysOf, formKinds, unitsOf } from "./kind.mjs"; import { dealer } from "./form.mjs";
const P = await handed("PHAROS_LIB"), SEED = "need-test", kit = process.env.PENELOPE_KIT ? {} : { skip: "PENELOPE_KIT was not given" };
const world = () => ({ P, dir: fs.mkdtempSync(path.join(os.tmpdir(), "need-")), talks: new Map() }), all = (w) => P.entries(P.open("reading", { dir: w.dir, writer: "look", members: false }));
const at = (doc, s, t) => `sha256:${doc}#s${s}t${t}:written`, put = (w, by, cell, kind, addr, body, of = []) => { const h = P.open("reading", { dir: w.dir, writer: by, members: false }); if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } }); return P.weave(h, { cell, kind, addr, of, body }); };
/** a talk: doings [[verb key, doer, done-to]]; a one is a letter, "?" the pointing word. shares: for the letters. It plants what reader, khôra and janus would have written, then holds and links. */
function talk(w, doc, doings, shares, nothing) {
  const id = new Map(), first = new Map(), slots = [], links = []; let open = null; const read = put(w, "panini", "INS·Figure", "panini.read", `read:${doc}`, { source: doc }), held = put(w, "khora", "NUL·Ground", "held_text", `held:${doc}`, { source: doc }, [read.id]), obs = put(w, "khora", "INS·Figure", "observation", `obs:${doc}`, { source: doc, held: held.id, doc }, [held.id]);
  doings.forEach(([key, a, b], s) => [[a, 1, "kartṛ"], [b, 3, "karman"]].forEach(([one, t, karaka]) => { if (!one) return; const p = at(doc, s, t); id.set(p, put(w, "khora", "INS·Figure", "khora.mention", p, { standing: "possible", kind: "written" }).id); slots.push({ s, key, karaka, p, one }); if (one === "?") open = { p, s, t }; else if (first.has(one)) links.push([p, first.get(one)]); else first.set(one, p); }));
  for (const [p, q] of links) put(w, "janus", "CON·Figure", "janus.mention_link", `link:${id.get(p)}~${id.get(q)}`, { doc, standing: "proposed", from: id.get(p), to: id.get(q), type: "same-lemma" }, [id.get(p), id.get(q)]);
  const on = Object.entries(shares).map(([one, belief]) => ({ p: first.get(one), belief })); put(w, "janus", "CON·Ground", "janus.possibilities", `possible:${id.get(open.p)}`, { doc, who: "third", candidates: on.map((x) => ({ to: id.get(x.p) })) }, [id.get(open.p)]);
  const r = P.open("reading", { dir: w.dir, writer: "panini", members: false }), where = (p) => { const [, s, t] = /#s(\d+)t(\d+):/.exec(p); return { s: Number(s), row: Number(t) }; };
  put(w, "panini", "SIG·Ground", OFFERED, `links:${doc}`, { table: "t", reader: "planted", links: P.putBlob(r, Buffer.from(JSON.stringify([{ s: open.s, row: open.t, nothing, possible: on.map((x) => ({ ...where(x.p), belief: x.belief })) }]))) }, [read.id]);
  w.talks.set(doc, { slots, obs: obs.id, id }); holdEntities({ P, dir: w.dir, doc }, { seed: SEED }); link(w, doc); return { doc, word: open.p, of: (one) => idOf(first.get(one)) }; }
/** janus's links for a talk, as his link step writes them: each slot with the loan as it stands, an open one with every candidate, resting on mention, loan and call */
function link(w, doc) { const T = w.talks.get(doc), h = P.open("reading", { dir: w.dir, writer: "look", members: false }), L = layerIn(P, h, doc), stood = new Map(linksOn(P, h).map((l) => [l.addr, l]));
  for (const s of new Set(T.slots.map((x) => x.s))) { const of = new Set([T.obs]), mine = T.slots.filter((x) => x.s === s), out = mine.map((x) => { const l = L.loans.get(x.p), b = L.beliefs.get(x.p); of.add(T.id.get(x.p)); of.add(l.id); if (b) of.add(b.id); return { karaka: x.karaka, rel: "r", mention: x.p, referent: l.body.referent, basis: l.body.basis, open: l.body.basis === "open", ...(b ? { possible: b.body.possible, nothing: b.body.nothing } : {}) }; });
    const addr = `link:${doc}#s${s}t2`, body = { doc, sentence: s, standing: "proposed", doing: { place: `sha256:${doc}#s${s}t2`, alias_key: mine[0].key, frame: "karman+kartṛ", polarity: null }, slots: out, unfilled: [] }, prior = stood.get(addr); if (!prior || P.canonical(prior.body) !== P.canonical(body)) put(w, "janus", "CON·Figure", "janus.link", addr, body, [...of, ...(prior ? [prior.id] : [])]); }
  if (!all(w).some((e) => e.kind === "janus.link_fold" && e.body.doc === doc)) put(w, "janus", "CON·Pattern", "janus.link_fold", `links:${doc}`, { doc }); }
const BACK = [["v", "A", "B"], ["w", "B", "?"]], ON = [["v", "A", "B"], ["w", "C", "?"]], sB = { A: 0.21, B: 0.33 }, sO = { A: 0.23, B: 0.22, C: 0.06 };
const name = (i) => `d${String(i).padStart(3, "0")}`, tell = (w, t, one, by = "someone") => { tellEntity({ P, dir: w.dir, doc: t.doc }, { mention: t.word, referent: t.of(one), by }); link(w, t.doc); };
/** a history in which someone said who was meant: whoever did it has it done back; or it is done again to the one it was done to. `right(i, shape)` may deal the answers */
function history(w, n, right = (i, back) => (back ? "A" : "B")) { for (let i = 0; i < n; i++) { const back = i % 2 === 0, t = talk(w, name(i), back ? BACK : ON, back ? sB : sO, back ? 0.46 : 0.49); tell(w, t, right(i, back)); } }
const beliefAt = (w, t) => all(w).filter((e) => e.kind === "penelope.entity_belief" && e.addr === `belief:${t.word}`).at(-1), linkAt = (w, t, s = 1) => all(w).filter((e) => e.kind === "janus.link" && e.addr === `link:${t.doc}#s${s}t2`).at(-1), run = async (w, ...ts) => { const a = await atNeeds({ P, dir: w.dir, seed: SEED }); for (const t of ts) link(w, t.doc); return a; };

test("a need is formed at, settled, and what follows changes; a later telling again shows it right; run again it adds nothing", kit, async () => {
  const w = world(); history(w, 30); const t = talk(w, "x", [...BACK, ["v", "C", "D"], ["w", "B", "A"]], sB, 0.46); const b0 = beliefAt(w, t); assert.equal(b0.body.standing, "open"); assert.deepEqual(b0.body.need, { waits: "janus.link", stake: "not worked", ruled_out: [] }); assert.equal(linkAt(w, t).body.slots[1].open, true);
  const a = await run(w, t); assert.deepEqual([a.needs, a.settled, a.formed > 0], [1, 1, true]);
  const c = all(w).find((e) => e.kind === "reason-collapse"), k = all(w).find((e) => e.kind === "penelope.kind" && e.body.id === c.body.kind); assert.equal(c.body.chosen.value, t.of("A")); assert.equal(c.body.without.leaning, t.of("B")); assert.equal(c.body.changed, true); assert.equal(c.body.rule.giver, "penelope"); assert.equal(c.body.forWhom, `link:${t.doc}#s1t2`, "who waits, not who decided");
  assert.equal(c.body.cases.slots, 30, "what is told later in the same text is not among the cases"); assert.ok(c.of.includes(b0.id) && c.of.includes(k.id)); assert.equal(k.body.formed_at, b0.id); assert.ok(!JSON.stringify(k.body.contexts).includes('"v"') && k.body.contexts.every((x) => x.key.startsWith("r|")), "how the roles run, and no doing's name");
  assert.equal(all(w).filter((e) => e.kind === "reason-credit").length, 0, "using a kind credits nothing"); assert.deepEqual([beliefAt(w, t).body.standing, beliefAt(w, t).body.to], ["held", t.of("A")]); const l = linkAt(w, t); assert.deepEqual([l.body.slots[1].open, l.body.slots[1].referent], [false, t.of("A")], "a named later entry changed");
  const d = await run(w); assert.deepEqual(d.credited.map((x) => x.outcome), ["borne"]); assert.deepEqual(all(w).filter((e) => e.kind === "reason-credit").map((e) => [e.body.shape.split("|")[0] === "no kind", e.body.ok]).sort(), [[false, true], [true, false]]);
  const n = all(w).length; await run(w); assert.equal(all(w).length, n); assert.equal(kindsOn(P, P.open("reading", { dir: w.dir, writer: "look", members: false })).length >= 1, true);
});

test("met again in another talk the kind is tried first and nothing forms; the asker naming another shows it wrong; one who only agrees shows nothing", kit, async () => {
  const w = world(); history(w, 30); const x = talk(w, "x", BACK, sB, 0.46); await run(w, x); const y = talk(w, "y", BACK, sB, 0.46), z = talk(w, "z", BACK, sB, 0.46), a = await run(w, y, z); assert.deepEqual([a.settled, a.formed], [2, 0]);
  tell(w, y, "B"); tell(w, z, "A"); const b = await run(w); assert.deepEqual(b.credited.map((c) => [c.need.includes("sha256:y"), c.outcome]), [[true, "failed"]]);
});

test("a later telling again that names another one shows it wrong, and the word stands open again with that one ruled out", kit, async () => {
  const w = world(); history(w, 30); const t = talk(w, "x", [["u", "D", "E"], ["v", "A", "B"], ["w", "B", "?"], ["v", "E", "D"], ["w", "B", "D"]], { ...sB, D: 0.02 }, 0.44); const a = await run(w, t); assert.equal(a.settled, 1); assert.equal(beliefAt(w, t).body.to, t.of("A"));
  const b = await run(w, t); assert.equal(b.credited[0].outcome, "failed"); const now = beliefAt(w, t).body; assert.equal(now.standing, "open"); assert.equal(now.need.ruled_out[0].candidate, t.of("A")); assert.equal(linkAt(w, t, 2).body.slots[1].open, true);
});

test("answers dealt, or shown in one text only, form nothing that settles; with cuts over three things in ten starting no join, nothing forms at all", kit, async () => {
  let settled = 0; for (let q = 0; q < 6; q++) { const w = world(), r = dealer(`dealt|${q}`); history(w, 30, () => (r() < 0.5 ? "A" : "B")); const t = talk(w, "x", BACK, sB, 0.46); settled += (await run(w, t)).settled; } assert.equal(settled, 0, 'a true regularity may form (the newcomer is never meant); it settles nothing');
  const w = world(); history(w, 30); const links = linksOn(P, P.open("reading", { dir: w.dir, writer: "look", members: false })), U = new Map(links.flatMap((l) => l.body.slots.filter((s) => s.basis === "told").flatMap((s) => waysOf(links, s.mention))).map((u) => [u.id, u])); assert.equal(formKinds(U, { seed: SEED, family: "r" }).kinds.length, 0); assert.ok(formKinds(U, { seed: SEED, family: "r", bound: 1 }).kinds.length > 0);
  const one = world(), many = []; for (let i = 0; i < 12; i++) many.push(["v", `A${i}`, `B${i}`], [`w${i}`, `B${i}`, i === 11 ? "?" : `A${i}`]); const t = talk(one, "x", many, { A11: 0.21, B11: 0.33 }, 0.46); assert.equal((await run(one, t)).settled, 0);
});

test("no difference, no need; janus's step not run yet is another thing and is said apart", kit, async () => {
  const w = world(), t = talk(w, "x", BACK, sB, 0.46), h = P.open("reading", { dir: w.dir, writer: "janus", members: false }); const l = linkAt(w, t); P.weave(h, { cell: l.cell, kind: l.kind, addr: l.addr, of: [l.id], body: { ...l.body, slots: l.body.slots.filter((s) => !s.open) } }); assert.deepEqual([(({ needs, no_difference, not_worked }) => [needs, no_difference, not_worked])(await atNeeds({ P, dir: w.dir, seed: SEED }))], [[0, 1, 0]]);
  const v = world(), u = talk(v, "x", BACK, sB, 0.46), f = all(v).find((e) => e.kind === "janus.link_fold"); P.weave(P.open("reading", { dir: v.dir, writer: "janus", members: false }), { cell: "NUL·Figure", kind: "retract", addr: `retract:${f.id}`, of: [f.id], body: { why: "planted" } }); const a = await atNeeds({ P, dir: v.dir, seed: SEED }); assert.deepEqual([a.needs, a.no_difference, a.not_worked], [0, 0, 1]); assert.ok(u);
});

test("she may not bear herself out: what shows a call may not rest on it", kit, async () => {
  const w = world(); history(w, 30); const t = talk(w, "x", BACK, sB, 0.46); await run(w, t); const h = P.open("reading", { dir: w.dir, writer: "penelope", members: false }), c = all(w).find((e) => e.kind === "reason-collapse"), by = new Map(all(w).map((e) => [e.id, e])), l = linkAt(w, t); assert.ok(restsOn(by, l.id, c.id));
  assert.deepEqual(creditShown(P, h, { collapse: c.id, shown: t.of("A"), by: l.id }), { refused: "what shows it rests on it" }); assert.deepEqual(creditShown(P, h, { collapse: c.id, shown: t.of("A") }), { refused: "no entry shows it" }); assert.equal(shownLater(linksOn(P, h), t.word), null);
});

test("same log, same answer: two copies of one log give the same kinds, calls and credits, whatever the clock says", kit, async () => {
  // (`of` is compared as a set: the log library keeps it in the order of entry ids, and an id hashes the clock)
  const w = world(); history(w, 30); talk(w, "x", [...BACK, ["v", "C", "D"], ["w", "B", "A"]], sB, 0.46); talk(w, "y", ON, sO, 0.49); const two = [0, 1].map(() => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "need-copy-")); fs.cpSync(w.dir, d, { recursive: true }); return { ...w, dir: d }; }), said = [];
  for (const c of two) { await run(c); await run(c); await new Promise((r) => setTimeout(r, 15)); const E = all(c), name = new Map(E.map((e) => [e.id, `${e.kind} ${e.addr}`])); said.push(E.filter((e) => ["penelope.kind", "reason-collapse", "reason-credit", "reason-standing"].includes(e.kind)).map((e) => JSON.stringify([e.addr, e.body, e.of.map((x) => name.get(x)).sort()]).replace(/[0-9a-f]{64}/g, (x) => name.get(x) ?? x)).sort()); }
  assert.ok(said[0].length > 5); assert.deepEqual(said[0], said[1]);
});

test("a pattern right only jointly: each context alone is common, the two together are what was right; coincidence among contexts does not find it", async () => {
  const { patternsOf } = await import("./kind.mjs"), r = dealer("joint"), ways = [], way = (doc, i, ks, right) => ({ id: `${doc}|${i}`, work: doc, right, ctx: new Map(ks.map((k) => [k, { w: 1 }])) });
  for (let d = 0; d < 60; d++) { const good = r() < 0.5 ? ["a", "b"] : ["c", "e"]; ways.push(way(`t${d}`, 0, good, true), way(`t${d}`, 1, good[0] === "a" ? (r() < 0.5 ? ["a", "e"] : ["c", "b"]) : (r() < 0.5 ? ["a", "e"] : ["c", "b"]), false)); }
  const found = patternsOf(ways, { seed: SEED }).map((k) => k.contexts.join("+")).sort(); assert.deepEqual(found, ["a+b", "c+e"]);
  const flat = ways.map((w, i) => ({ ...w, right: i % 2 === (r() < 0.5 ? 0 : 1) })); assert.equal(patternsOf(flat, { seed: SEED }).length, 0, "dealt answers: nothing");
});

test("a need nothing settled is worked again when there is more to use, and not otherwise; the same contexts are one kind with one id", kit, async () => {
  const w = world(); history(w, 2); const t = talk(w, "x", BACK, sB, 0.46); const a = await run(w, t); assert.deepEqual([a.needs, a.settled], [1, 0]);
  const n = all(w).length; const b = await run(w, t); assert.deepEqual([b.settled, all(w).length], [0, n], "nothing new: nothing written");
  for (let i = 2; i < 32; i++) { const back = i % 2 === 0, u = talk(w, name(i), back ? BACK : ON, back ? sB : sO, back ? 0.46 : 0.49); tell(w, u, back ? "A" : "B"); }
  const c = await run(w, t); assert.deepEqual([c.retried >= 1, c.settled], [true, 1]); assert.equal(beliefAt(w, t).body.to, t.of("A"));
  for (let i = 0; i < 4; i++) { const u = talk(w, `y${i}`, BACK, sB, 0.46); await run(w, u); }
  const kinds = all(w).filter((e) => e.kind === "penelope.kind"), ids = new Set(kinds.map((e) => e.body.id)), sets = new Set(kinds.map((e) => e.body.contexts.map((x) => x.key).sort().join(" "))); assert.equal(ids.size, sets.size);
});

test("agreement, switched on: a telling that only agrees is a case and counts as borne", kit, async () => {
  const w = world(); history(w, 30); const t = talk(w, "x", BACK, sB, 0.46); await run(w, t); tell(w, t, "A"); const off = await atNeeds({ P, dir: w.dir, seed: SEED }); assert.equal(off.credited.length, 0);
  const on = await atNeeds({ P, dir: w.dir, seed: SEED, agree: true }); assert.deepEqual(on.credited.map((c) => c.outcome), ["borne"]);
});

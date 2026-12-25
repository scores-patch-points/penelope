// organs/kind.test.mjs — kinds of referents formed from links: a planted pair of contexts is found when it holds across works and not when it lives in one;
// dealing the referents inside each work forms none of it; identity is formation (renaming every alias key changes no id); Link feeds Kind and nothing else
// does; and her step on the log writes kinds that walk down to link entries, adds nothing on a second run, and runs alone. Log tests need PHAROS_LIB.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { unitsOf, formKinds, tableOf, describe, under, slotKey, TYPE } from "./kind.mjs";
import { formOnLog, kindsOn, linksOn } from "./kind-step.mjs";
import { over, dealer } from "./form.mjs";
import { wire } from "./typed-neurons.mjs";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" }, SEED = "kind-test";

/** a made-up reading as link entries: `works` works of `per` referents, each filling three slots of doings drawn by a seeded lot; in the first `plantIn` works
 *  `times` referents also do PA and undergo PB (the planted kind). One link a filling. */
function world({ works = 20, per = 30, plantIn = 0, times = 2, seed = "w", rename = (k) => k } = {}) { const r = dealer(seed), L = []; let n = 0;
  const link = (w, ref, key, karaka) => L.push({ id: `l${n++}`, body: { doc: `w${String(w).padStart(2, "0")}`, sentence: n, standing: "proposed", doing: { place: `p${n}`, alias_key: rename(key), frame: karaka }, slots: [{ karaka, rel: karaka === "kartṛ" ? "nsubj" : "obj", mention: `m${n}`, unwritten: false, referent: `ent:${w}:${ref}`, basis: "anchor", open: false }], unfilled: [] } });
  for (let w = 0; w < works; w++) for (let i = 0; i < per; i++) { for (let j = 0; j < 3; j++) link(w, i, `d${Math.floor(r() * 30)}`, r() < 0.5 ? "kartṛ" : "karman"); if (w < plantIn && i < times) { link(w, i, "PA", "kartṛ"); link(w, i, "PB", "karman"); } }
  return L; }
const planted = (F, rename = (k) => k) => F.kinds.find((k) => k.contexts.includes(`x|${rename("PA")}@kartṛ`) && k.contexts.includes(`x|${rename("PB")}@karman`)), form = (L, o = {}) => formKinds(unitsOf(L), { seed: SEED, family: "x", ...o });

test("a pair of contexts planted across works forms a kind at ten works or fewer; planted ten times in one work it does not", () => {
  let smallest = null; for (const n of [2, 3, 5, 8, 10, 15]) if (planted(form(world({ plantIn: n })))) { smallest = n; break; }
  assert.ok(smallest !== null && smallest <= 10, `found at ${smallest} works`);
  const K = planted(form(world({ plantIn: 10 }))); assert.equal(K.core.length, 20); assert.ok(K.id.startsWith("n") && K.groups.length >= 1);
  assert.equal(planted(form(world({ plantIn: 1, times: 10 }))), undefined, "one work's own pairing is not a kind");
});

test("the referent-deal control: referents dealt among the fillings of their own work form none of the plant", () => {
  const L = world({ plantIn: 10 }), r = dealer("deal"), by = new Map(); for (const l of L) (by.get(l.body.doc) ?? by.set(l.body.doc, []).get(l.body.doc)).push(l);
  for (const ls of by.values()) { const refs = ls.map((l) => l.body.slots[0].referent); for (let i = refs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [refs[i], refs[j]] = [refs[j], refs[i]]; } ls.forEach((l, i) => { l.body.slots[0].referent = refs[i]; }); }
  const real = form(world({ plantIn: 10 })), dealt = form(L); assert.equal(planted(dealt), undefined); assert.ok(dealt.kinds.length < real.kinds.length);
});

test("identity is formation: renaming every alias key one-to-one leaves ids, members and joins unchanged", () => {
  const rename = (k) => `q${[...k].reverse().join("")}z`, a = form(world({ plantIn: 10 })), b = form(world({ plantIn: 10, rename }));
  assert.deepEqual(a.kinds.map((k) => [k.id, k.groups, k.core]), b.kinds.map((k) => [k.id, k.groups, k.core])); assert.ok(planted(b, rename)); assert.notDeepEqual(a.kinds.map((k) => k.contexts), b.kinds.map((k) => k.contexts));
});

test("Link feeds Kind; an entity does not, and a kind does not feed a link", () => {
  const link = { id: "janus.link", type: { in: "Entity", out: "Link" } }, kind = { id: "penelope.kind", type: TYPE }, entity = { id: "penelope.entity", type: { in: "Mention", out: "Entity" } };
  assert.deepEqual(wire(link, kind), { from: "janus.link", to: "penelope.kind" }); assert.throws(() => wire(entity, kind)); assert.throws(() => wire(kind, link)); assert.deepEqual(wire(entity, link), { from: "penelope.entity", to: "janus.link" });
});

test("an open pointing word's possible referents carry its context by their share; forming needs half a share", () => {
  const L = [{ id: "l1", body: { doc: "w", doing: { alias_key: "k", frame: "kartṛ" }, slots: [{ karaka: null, rel: "nsubj", mention: "m1", unwritten: true, referent: "ent:open", basis: "open", open: true, possible: [{ referent: "ent:a", share: 0.6 }, { referent: "ent:b", share: 0.3 }] }] } }];
  const U = unitsOf(L); assert.deepEqual([...U.keys()], ["ent:a", "ent:b"]); assert.equal(U.get("ent:a").ctx.get("x|k@~nsubj").w, 0.6); assert.equal(slotKey({ karaka: null, rel: "nsubj" }), "~nsubj"); assert.equal(slotKey({ karaka: "karman", rel: "obj" }, "rel"), "obj");
  assert.equal(unitsOf(L, { joins: false }).size, 0, "with joins undone an open word lends nothing");
  const held = [{ id: "l2", body: { doc: "w", doing: { alias_key: "k", frame: "kartṛ" }, slots: [{ karaka: "kartṛ", rel: "nsubj", mention: "m2", referent: "ent:a", basis: "held", open: false }] } }]; assert.deepEqual([...unitsOf(held, { joins: false }).keys()], ["solo:m2"]);
});

test("what a kind takes: its members fill a context outside it beyond their share; a dealt membership and a left-out unit change the count", () => {
  const L = world({ plantIn: 10 }); let n = 9000; for (let w = 0; w < 10; w++) for (let i = 0; i < 2; i++) L.push({ id: `t${n++}`, body: { doc: `w${String(w).padStart(2, "0")}`, doing: { alias_key: "PC", frame: "karman" }, slots: [{ karaka: "karman", rel: "obj", mention: `m${n}`, referent: `ent:${w}:${i}`, basis: "anchor", open: false }] } });
  const units = unitsOf(L), F = formKinds(units, { seed: SEED, family: "x" }), K = planted(F), k = F.kinds.indexOf(K), tab = tableOf(units, F.kinds, { m: 1 }), c = "x|PC@karman";
  assert.ok(tab.take(k, c) > 2, "the planted kind's members fill PC far beyond their share"); assert.ok(Math.abs(tab.take(k, "x|never-met@kartṛ")) === 0); assert.equal(tab.fit(k, ["x|PA@kartṛ", "x|d1@kartṛ"]), 1);
  const none = { member: new Uint8Array(tab.N), base: tab.members[k] }; assert.ok(tab.take(k, c, none) < 0, "dealt away from the fillers, the kind takes nothing"); const i = tab.list.findIndex((u) => u.id === "ent:0:0"); assert.ok(tab.take(k, c, null, i) < tab.take(k, c));
  const said = describe(F.kinds, F.strands, { line: F.info.threshold })[k]; assert.ok(K.contexts.includes(c) || said.takes.some((t) => t.context === c), "PC is the kind's own context (it joined) or one it takes"); assert.ok(said.slot_share.share > 0 && said.slot_share.base > 0 && typeof said.slot_share.slot === "string");
  assert.ok(Math.abs(Math.exp(-under(40, 10, 12, 3)) + Math.exp(-over(40, 10, 12, 4)) - 1) < 1e-9, "the low tail and the high tail are one chance"); assert.ok(under(1000, 300, 300, 0) > 50);
});

const onLog = (L) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "penelope-kind-")), j = P.open("reading", { dir, writer: "janus" }); P.weave(j, { cell: "DEF·Figure", kind: "kind", addr: "kind:janus.link", body: { name: "janus.link", cell: "CON·Figure" } });
  P.weaveMany(j, L.map((l, i) => ({ cell: "CON·Figure", kind: "janus.link", addr: `link:${l.body.doc}#${i}`, body: l.body }))); return dir; };
const hers = (dir) => P.entries(P.open("reading", { dir, writer: "penelope" })).filter((e) => e.by === "penelope" && e.kind !== "kind"), bytes = (dir) => hers(dir).map((e) => P.canonical({ cell: e.cell, kind: e.kind, addr: e.addr, body: e.body })).sort();

test("her step on the log: kinds with members that walk down to link entries; a second run adds nothing; two fresh logs give the same bytes", needs, () => {
  const L = world({ plantIn: 10 }), dir = onLog(L), out = formOnLog({ P, dir, seed: SEED }); assert.ok(out.kinds >= 1 && out.works === 20 && out.links === L.length);
  const h = P.open("reading", { dir, writer: "penelope" }), all = new Map(P.entries(h).map((e) => [e.id, e])), kinds = kindsOn(P, h); assert.equal(kinds.length, out.kinds);
  for (const k of kinds) { assert.deepEqual(k.body.type, TYPE); assert.equal(k.body.terrain, "Kind"); assert.equal(k.members.length, k.body.members); assert.ok(k.body.works >= 2, "a kind rests on two or more works");
    for (const m of k.members) { assert.ok(all.get(k.entry).of.includes(m.entry), "the kind rests on its member"); assert.ok(m.of.length >= 2);
      for (const id of m.of) { const l = all.get(id); assert.equal(l.kind, "janus.link"); assert.ok(l.body.slots.some((s) => s.referent === m.body.referent && m.body.carries.includes(`${k.body.family}|${k.body.family === "x" ? l.body.doing.alias_key : l.body.doing.frame}@${slotKey(s)}`)), "the member fills one of the kind's contexts in that link"); } } }
  assert.ok(kinds.some((k) => k.body.contexts.some((c) => c.key === "x|PA@kartṛ") && k.body.contexts.some((c) => c.key === "x|PB@karman")));
  const run = hers(dir).find((e) => e.kind === "penelope.kind_run"); assert.ok(run.body.gaps.some((g) => g.gap === "typed_dials") && run.body.families.x.line > 0);
  const n = hers(dir).length, again = formOnLog({ P, dir, seed: SEED }); assert.deepEqual([again.added, again.ended], [0, 0]); assert.equal(hers(dir).length, n);
  const dir2 = onLog(world({ plantIn: 10 })); formOnLog({ P, dir: dir2, seed: SEED }); assert.deepEqual(bytes(dir), bytes(dir2)); assert.equal(linksOn(P, h).length, L.length);
  assert.throws(() => formOnLog({ P, dir, seed: "" }), "the null is dealt: no seed, no forming"); for (const d of [dir, dir2]) fs.rmSync(d, { recursive: true, force: true });
});

test("its own command runs alone: copies of kind.mjs, kind-step.mjs and form.mjs in an empty folder, handed the log library and a seed and nothing of any other part", needs, () => {
  const dir = onLog(world({ plantIn: 10 })), alone = fs.mkdtempSync(path.join(os.tmpdir(), "penelope-kind-alone-")), trap = path.join(alone, "trap.mjs"); fs.writeFileSync(trap, 'throw new Error("another part was loaded");\n');
  for (const f of ["kind.mjs", "kind-step.mjs", "form.mjs"]) fs.copyFileSync(fileURLToPath(new URL(`./${f}`, import.meta.url)), path.join(alone, f));
  const env = { PATH: process.env.PATH, PHAROS_LIB: process.env.PHAROS_LIB, PENELOPE_KIT: trap, KHORA_PRIORS_DIR: trap, KHORA_JANUS_HOME: trap, PANINI_HOME: trap }, run = (verb, e = env) => execFileSync(process.execPath, [path.join(alone, "kind-step.mjs"), dir, verb], { env: e, cwd: alone, encoding: "utf8", stdio: "pipe" });
  const out = JSON.parse(run("form", { ...env, KIND_SEED: SEED }).trim().split("\n").at(-1)); assert.equal(out.penelope, "kinds formed"); assert.ok(out.kinds >= 1 && out.added > 0);
  assert.ok(run("show").includes("members")); assert.throws(() => run("form"), "with no seed it refuses"); assert.throws(() => run("form", { PATH: process.env.PATH, KIND_SEED: SEED }), "with no log library it refuses");
  for (const d of [dir, alone]) fs.rmSync(d, { recursive: true, force: true });
});

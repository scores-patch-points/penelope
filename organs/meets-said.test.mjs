// what is said to her is something met, by its marks alone, in whatever language
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const P = await handed("PHAROS_LIB"), { openPenelope, experience } = await import("./beliefs.mjs"), { meetsSaid, saidEvents, spokenOf } = await import("./meets-said.mjs"), { worded } = await import("./worded.mjs");
// A clause as janus's step leaves it on the log: referents and roles with the names taken out (`split`), and beside it janus's own entry of its reading with words (`janus.worded`).
// Written here by hand as a fixture: no code of janus's is loaded.
const unnamed = (m) => ({ ...m, nodes: m.nodes.map(({ lemma, ...n }, i) => ({ ...n, ref: `r${i}` })) });
const writeClause = (h, body, at) => { const c = P.weave(h, { ...at, body: { ...body, key: `ref:${body.key}`, meaning: unnamed(body.meaning), split: true } }); P.weave(h, { cell: "SIG·Figure", kind: "janus.worded", addr: `worded:${c.id}`, of: [c.id], body: { clause: c.id, key: body.key, meaning: body.meaning } }); return c; }, J = { writeClause: (_P, h, body, at) => writeClause(h, body, at) };
const fresh = () => { const h = openPenelope(mkdtempSync(join(tmpdir(), "said-")), "reading"); for (const [name, cell] of [["clause", "SEG·Figure"], ["observation", "INS·Figure"], ["janus.worded", "SIG·Figure"]]) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); return h; };
// the keys are places in the sentence, so the first of these puts its doing last and the second in the middle: the events must not differ for that
const M = (doing, doer, done, keys = ["n2", "n0", "n1"]) => ({ nodes: [[doing, "VERB"], [doer, "NOUN"], [done, "NOUN"]].map(([lemma, upos], i) => ({ key: keys[i], lemma, upos, markers: [], feats: [] })), markers: [], arcs: [{ from: null, to: keys[0], rel: "root", panini: "kriyā" }, { from: keys[0], to: keys[1], rel: "nsubj", karaka: "kartṛ", panini: "kartṛ" }, { from: keys[0], to: keys[2], rel: "obj", karaka: "karman", panini: "karman" }] });
const say = (h, source, list) => { const o = P.weave(h, { cell: "INS·Figure", kind: "observation", addr: `obs:${source}:${Math.random()}`, of: [], body: { source, records: list } }); list.forEach((m, i) => J.writeClause(P, h, { source, observation: o.id, record: i, polarity: "affirm", asserted: true, key: m.nodes.map((n) => n.lemma).join(" "), meaning: m }, { cell: "SEG·Figure", kind: "clause", addr: `clause:${o.id}:${i}:0`, of: [o.id] })); return o; };
test("the things spoken of come by role, whatever order the language puts them in", () => assert.deepEqual(spokenOf(M("a", "b", "c")).map((n) => n.lemma), spokenOf(M("a", "b", "c", ["n1", "n2", "n0"])).map((n) => n.lemma)));
test("clauses janus split from their names are met by those names, once each, and only what is new is met again", () => {
  const h = fresh(), lines = [M("sow", "bonde", "korn"), M("sell", "bonde", "korn")]; say(h, "ann", lines); assert.ok(P.entries(h).some((e) => e.kind === "clause" && e.body.split), "the log holds them split, as in the chat");
  assert.equal(saidEvents(worded(P.entries(h)), { source: "ann" }).length, 4); const a = meetsSaid(h, { source: "ann", as: "talk 1", whose: "ann" }); assert.deepEqual(a.wrote.map((e) => e.body.what), ["korn", "bonde", "korn", "bonde"].map((_, i) => spokenOf(lines[i >> 1])[i % 2].lemma)); assert.equal(a.takes, null);
  assert.equal(meetsSaid(h, { source: "ann", as: "talk 1", whose: "ann" }).wrote.length, 0); say(h, "ann", [M("eat", "bonde", "korn")]); const more = meetsSaid(h, { source: "ann", as: "talk 1", whose: "ann" }).wrote; assert.deepEqual(more.map((e) => [e.body.hearing, e.body.i]), [[1, 4], [1, 5]]);
  // another talk, about other things: without one she has nothing to set the first against, and does not decide
  say(h, "ann too", [M("open", "lege", "brev"), M("pay", "lege", "bank")]); assert.equal(meetsSaid(h, { source: "ann too", as: "talk 2", whose: "ann" }).takes, null);
  say(h, "ann", lines); assert.equal(meetsSaid(h, { source: "ann", as: "talk 3", whose: "ann" }).takes.source, "talk 1"); assert.equal(experience(h).filter((e) => e.medium === "said").length, 14);
});
test("one person's talk is never known by another's, nor surprises less for it", () => {
  const h = fresh(), story = [M("sow", "bonde", "korn"), M("sell", "bonde", "korn")], other = [M("open", "lege", "brev"), M("pay", "lege", "bank")], hear = (source, list, whose) => { say(h, source, list); return meetsSaid(h, { source, whose }); };
  hear("a1", story, "ann"); hear("a2", other, "ann"); const bo = hear("b1", story, "bo"), alone = (() => { const g = fresh(); say(g, "b1", story); return meetsSaid(g, { source: "b1", whose: "bo" }); })();
  assert.equal(bo.takes, null); assert.ok(bo.wrote.every((e) => e.body.awake.length === 0)); assert.deepEqual(bo.wrote.map((e) => e.body.surprisalBits), alone.wrote.map((e) => e.body.surprisalBits), "as if nobody else had spoken");
  assert.equal(hear("x1", story).takes, null, "with nobody named, it is compared with nobody's"); assert.equal(hear("a3", story, "ann").takes.source, "a1", "her own is known");
  hear("book", other, null); assert.equal(hear("b2", other, "bo").takes.source, "book", "a book is nobody's, and may be known by anyone");
});
test("a story told again in another language is known when the dictionary ties the words, and not without it", () => {
  const tied = { bonde: "farmer", korn: "grain", bauer: "farmer", getreide: "grain", lege: "doctor", brev: "letter", bank: "bank" }, ties = (w) => new Set([w, tied[w]].filter(Boolean)), go = (ties) => { const h = fresh(), hear = (source, list) => { say(h, source, list); return meetsSaid(h, { source, whose: "ann", ties }); };
    hear("a", [M("sow", "bonde", "korn"), M("sell", "bonde", "korn")]); hear("b", [M("open", "lege", "brev"), M("pay", "lege", "bank")]); return hear("c", [M("saen", "bauer", "getreide"), M("verkaufen", "bauer", "getreide")]); };
  const w = go(ties); assert.equal(w.takes.source, "a"); assert.deepEqual([...new Set(w.wrote.map((e) => e.body.called.word))].sort(), ["bauer", "getreide"]); assert.equal(go(null).takes, null);
});
test("what brought a talk back is given in the words that were kept, once, and only to the one who said them", () => {
  const h = fresh(); P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:held_text", body: { name: "held_text", cell: "NUL·Ground" } });
  const tell = (source, whose, list) => { for (const [text, m] of list) { const k = P.weave(h, { cell: "NUL·Ground", kind: "held_text", addr: `held:${source}:${text}`, of: [], body: { blob: P.putBlob(h, Buffer.from(text)), source } }), o = P.weave(h, { cell: "INS·Figure", kind: "observation", addr: `obs:${source}:${text}`, of: [], body: { source, held: k.id, records: [m] } });
    J.writeClause(P, h, { source, observation: o.id, record: 0, polarity: "affirm", asserted: true, key: text, meaning: m }, { cell: "SEG·Figure", kind: "clause", addr: `clause:${o.id}:0:0`, of: [o.id] }); } return meetsSaid(h, { source, whose }); };
  const story = [["Bonden sådde kornet.", M("sow", "bonde", "korn")], ["Bonden solgte kornet!", M("sell", "bonde", "korn")]], other = [["Legen åpnet brevet.", M("open", "lege", "brev")], ["Legen betalte banken.", M("pay", "lege", "bank")]], again = [["x", M("eat", "bonde", "korn")], ["y", M("see", "bonde", "korn")]];
  assert.equal(tell("a", "ann", story).recalls, null); assert.equal(tell("b", "ann", other).recalls, null); assert.equal(tell("bo1", "bo", again).recalls ?? null, null);
  const r = tell("c", "ann", again).recalls; assert.equal(r.text, "Bonden sådde kornet."); assert.equal(r.source, "a"); assert.equal(r.at, P.entries(h).find((e) => e.addr === "held:a:Bonden sådde kornet.").at); assert.equal(P.entries(h).filter((e) => e.kind === "recognised").length, 1);
  const more = tell("c", "ann", [["z", M("cut", "bonde", "korn")]]); assert.equal(more.takes.source, "a"); assert.equal(more.recalls, null, "said once in a talk");
});
test("what she took for one thing stays one: asking about it again and again, in one talk or in new ones, is known every time", () => {
  const h = fresh(), hear = (source, list, whose = "ann") => { say(h, source, list); return meetsSaid(h, { source, whose }); }, q = () => [M("sell", "bonde", "korn")];
  hear("a", [M("sow", "bonde", "korn"), M("sell", "bonde", "korn")]); hear("b", [M("open", "lege", "brev"), M("pay", "lege", "bank")]);
  for (const s of ["q1", "q2", "q3", "q1", "q4", "q2"]) { const t = hear(s, q()).takes; assert.ok(t, s); assert.ok(t.rests.includes(P.entries(h).find((e) => e.kind === "hearing" && e.body.source === "a").id), s); }
  assert.equal(hear("bo1", q(), "bo").takes, null); assert.equal(hear("d", [M("open", "lege", "brev")]).takes?.source, "b");
});

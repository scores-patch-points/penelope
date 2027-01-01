// a talk between others: "you" is the one spoken to, what one tells the other is told and never seen, and a saying said to her is as it was
import test from "node:test"; import assert from "node:assert/strict";
import { knowsOf, recordOfTalk, SELF, SPEAKER } from "./mind-in-talk.mjs"; import { joinNew } from "./talk-referents.mjs"; import { between, mindsOf, observationsWith, partiesOf, sayingsWith } from "./between.mjs";
const rec = (rows) => ({ surface: { lines: rows.map((r, i) => [i + 1, r[0], r[1], r[2], "_", r[5] ?? "_", r[3], r[4]].join("\t")), keyOfId: Object.fromEntries(rows.map((_, i) => [i + 1, `n${i + 1}`])) }, meaning: { nodes: rows.map((r, i) => ({ key: `n${i + 1}`, lemma: r[1] })), arcs: [] } });
const pron = (w, p) => [w, w.toLowerCase(), "PRON", 2, "nsubj", `Person=${p}|PronType=Prs`];
const put = (who, where) => rec([who, ["put", "put", "VERB", 0, "root"], ["key", "key", "NOUN", 2, "obj"], ["in", "in", "ADP", 5, "case"], [where, where, "NOUN", 2, "obl"]]);
const saying = (who, to, talk = "t") => ({ kind: "instance.saying", id: `s-${who}`, body: { who, source: `asker:${who}`, ...(talk ? { talk, to } : {}) } });
const knows = (s, records) => { const k = knowsOf({ records, count: records.length, tells: () => true, parties: partiesOf(s, { name: "Elinor" }) }); return { kind: "penelope.knows", body: { saying: s.id, source: s.body.source, ...(s.body.talk ? { talk: s.body.talk, to: s.body.to } : {}), events: k.events, forms: k.forms, told: records.map((_, i) => ({ observation: `${s.id}-o${i}`, text: `t${i}`, lemmas: [] })) } }; };

test("what A tells B, B has been told by A, and holds from A; she saw nothing of it", () => {
  const T = recordOfTalk([knows(saying("Ana", ["Ben"]), [put(pron("I", 1), "drawer")])], "asker:Ana", { talk: "t" }), h = T.record.holds("ben", "key");
  assert.equal(h.place, "drawer"); assert.equal(h.basis, "told"); assert.equal(T.record.holds("ana", "key").basis, "said to hold"); assert.equal(T.record.holds("elinor", "key"), null);
});
test("the later telling is what the other one holds now, whoever spoke", () => {
  const T = recordOfTalk([knows(saying("Ana", ["Ben"]), [put(pron("I", 1), "drawer")]), knows({ ...saying("Ben", ["Ana"]), id: "s2" }, [put(pron("I", 1), "car")])], "asker:Ana", { talk: "t" });
  assert.equal(T.record.holds("ana", "key").place, "car"); assert.equal(T.record.holds("ana", "key", 0).place, "drawer");
});
test("said to the chatbot, it is one of the two like anybody: it has been told, holds it from the one who spoke, and they take it to hold it", () => {
  const s = saying("Ana", [], null), T = recordOfTalk([knows(s, [put(pron("I", 1), "drawer")])], "asker:Ana", { parties: partiesOf(s, { name: "Elinor" }) }), h = T.record.holds("elinor", "key");
  assert.deepEqual(partiesOf(s, { name: "Elinor" }), { me: "ana", you: "elinor", to: ["elinor"] }); assert.equal(between(s), false); assert.deepEqual([h.place, h.basis, h.via], ["drawer", "told", ["ana"]]);
  assert.equal(T.record.thinks("ana", "elinor", "key").place, "drawer"); assert.ok(T.events.every((e) => ![e.by, e.being, ...(e.to ?? [])].some((x) => x === SPEAKER || x === SELF)));
});
test("a story told in a talk keeps who in it saw what, apart from who was told it", () => {
  const P = (w) => [w, w, "PROPN", 2, "nsubj"], left = { ...rec([P("Sally"), ["goes", "go", "VERB", 0, "root"], ["room", "room", "NOUN", 2, "obl"]]), }; left.meaning.arcs = [{ from: "n2", karaka: "kartṛ", to: "n1" }, { from: "n2", karaka: "apādāna", to: "n3" }];
  for (const s of [saying("Ana", ["Ben"]), saying("Ana", [], null)]) { const T = recordOfTalk([knows(s, [put(P("Sally"), "basket"), left, put(P("Anne"), "box")])], "asker:Ana", { talk: s.body.talk ?? null, parties: partiesOf(s, { name: "Elinor" }) }), other = s.body.talk ? "ben" : "elinor";
    assert.equal(T.record.holds("sally", "key").place, "basket"); assert.equal(T.record.holds(other, "key").place, "box"); assert.ok(!T.beings.includes(other)); }
});
test("an entry written before the parties had names is read with them", () => {
  const old = { kind: "penelope.knows", body: { saying: "s", source: "asker:Ana", events: [{ n: 0, kind: "at", thing: "key", place: "drawer", by: SPEAKER }], forms: {}, told: [{ observation: "o", text: "t", lemmas: [] }] } };
  assert.equal(recordOfTalk([old], "asker:Ana", { parties: partiesOf(saying("Ana", [], null), { name: "Elinor" }) }).record.holds("ana", "key").place, "drawer");
});
test("with two spoken to, 'you' is nobody in particular, and both have been told", () => {
  const p = partiesOf(saying("Ana", ["Ben", "Cy"])); assert.equal(p.you, null);
  const T = recordOfTalk([knows(saying("Ana", ["Ben", "Cy"]), [put(pron("I", 1), "drawer")])], null, { talk: "t" }); for (const x of ["ben", "cy"]) assert.equal(T.record.holds(x, "key").place, "drawer");
});
test("a talk between others and what the same one says to her stay apart", () => {
  const a = saying("Ana", ["Ben"]), b = { ...saying("Ben", ["Ana"]), id: "s-b" }, hers = { ...saying("Ana", [], null), id: "s-h" }, other = { ...saying("Ana", ["Cy"], "u"), id: "s-u" }, E = [a, b, hers, other];
  assert.deepEqual([...sayingsWith(E, b)], [a.id, b.id]); assert.deepEqual([...sayingsWith(E, hers)], [hers.id]);
  assert.equal(recordOfTalk([knows(a, [put(pron("I", 1), "drawer")])], "asker:Ana").texts.length, 0);
  const L = [a, { kind: "panini.sentence_read", id: "r", body: { saying: a.id } }, { kind: "held_text", id: "h", of: ["r"] }, { kind: "observation", id: "o", body: { held: "h", source: a.body.source } }, { kind: "observation", id: "p", body: { source: a.body.source } }];
  assert.deepEqual(observationsWith(L, a).map((e) => e.id), ["o"]); assert.deepEqual(observationsWith(L, hers).map((e) => e.id), ["p"], "her own talk with Ana is found by who asked, as ever, without what Ana told Ben");
});
test("'you' said to one person is the one their own 'I' is on, in either order", () => {
  const I = { person: "1", number: "Sing", quoted: false }, YOU = { person: "2", number: null, quoted: false }, go = (place, says, speaker, listener, voices = new Map()) => joinNew({ mentions: [place], weights: new Map(), held: new Map(), says: new Map([[place, says]]), speaker, listener, voices });
  const a = go("i", I, "Ben", "Ana"), b = go("y", YOU, "Ana", "Ben", a.voices); assert.equal(b.referents.y, a.referents.i);
  const c = go("y", YOU, "Ana", "Ben"), d = go("i", I, "Ben", "Ana", c.voices); assert.equal(d.referents.i, c.referents.y);
  const q = go("y", { ...YOU, quoted: true }, "Ana", "Ben", a.voices); assert.notEqual(q.referents.y, a.referents.i); // quoted: somebody else's "you"
  const alone = go("y", YOU, "Ana", null, a.voices); assert.notEqual(alone.referents.y, a.referents.i); // to her: as before
});
test("each one's side: what they said, were told, and asked, as of any point", () => {
  const E = []; const add = (who, to, act, text) => { const id = `s${E.length}`; E.push({ kind: "instance.saying", id, body: { who, to, talk: "t", source: `asker:${who}` } }, { kind: "penelope.before", body: { saying: id, n: 0, act, text } }, { kind: "penelope.knows", body: { saying: id, told: [{ observation: `o-${id}` }] } }); };
  add("Ana", ["Ben"], "statement", "the ramp is closed"); add("Ben", ["Ana"], "question", "until when?"); const early = mindsOf(E, "t"); add("Ana", ["Ben"], "statement", "Friday");
  assert.deepEqual(early.get("Ben").asked, [{ of: ["Ana"], text: "until when?", since: [] }]); assert.deepEqual(mindsOf(E, "t").get("Ben").asked[0].since, ["Ana"]);
  assert.deepEqual(mindsOf(E, "t").get("Ben").told.map((x) => [x.by, x.text]), [["Ana", "the ramp is closed"], ["Ana", "Friday"]]); assert.equal(mindsOf(E, "t", 1).get("Ben").asked.length, 0); assert.equal(mindsOf(E, "t").get("Ana").told.length, 0);
});
test("a talk with her is a talk with a chatbot: what the person takes it to have comes from what they told it, heard from it and asked it", () => {
  const E = [{ kind: "instance.record", body: { name: "Elinor", can: "- Work a sum.\n- Look in the library." } }], add = (act, text, back = []) => { const id = `s${E.length}`; E.push({ kind: "instance.saying", id, body: { who: "Ana", source: "asker:Ana" } }, { kind: "penelope.before", body: { saying: id, n: 0, act, text } }, { kind: "penelope.said", body: { saying: id, said: back.map((t) => ({ own: { text: t } })) } }); };
  add("statement", "my dog is Rex", ["I see"]); add("question", "who was Zola?");
  const M = mindsOf(E, { source: "asker:Ana" }), T = M.get("Ana").takes.get("Elinor"), by = (k) => T.filter((x) => x.by === k).map((x) => x.text);
  assert.equal(M.get("Elinor").kind, "chatbot"); assert.equal(M.get("Ana").kind, null);
  assert.deepEqual([by("told"), by("heard"), by("asked"), by("offered")], [["my dog is Rex"], ["I see"], ["who was Zola?"], ["Work a sum.", "Look in the library."]]);
  assert.ok(T.every((x) => x.sure === (x.by !== "offered"))); assert.deepEqual(M.get("Elinor").told.map((x) => x.text), ["my dog is Rex"]); assert.deepEqual(M.get("Ana").asked[0].since, []);
});
test("two people are modelled the same way, and nobody is taken to know what was only said to a third", () => {
  const E = [], add = (who, to, act, text) => { const id = `s${E.length}`; E.push({ kind: "instance.saying", id, body: { who, to, talk: "t", source: `asker:${who}` } }, { kind: "penelope.before", body: { saying: id, n: 0, act, text } }); };
  add("Ana", ["Ben"], "statement", "the ramp is closed"); add("Ana", ["Cy"], "question", "is the lot open?"); const M = mindsOf(E, "t");
  assert.deepEqual(M.get("Ana").takes.get("Ben"), [{ sure: true, by: "told", text: "the ramp is closed" }]); assert.deepEqual(M.get("Ana").takes.get("Cy"), [{ sure: true, by: "asked", text: "is the lot open?" }]);
  assert.deepEqual(M.get("Ben").takes.get("Ana"), [{ sure: true, by: "heard", text: "the ramp is closed" }]); assert.equal(M.get("Cy").told.length, 0);
});

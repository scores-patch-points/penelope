// took-back.test.mjs — that a teller takes back what they told her. The records are made by hand. Run: node --test organs/took-back.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict"; import { signsTookBack, noteTookBack } from "./took-back.mjs";
const f = (o = {}) => Object.entries(o).map(([name, value]) => ({ name, value })), n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: f(feats) });
// one saying: [no,] [I meant] the rod conducts
const rec = ({ no = false, meant = false, who = "1" } = {}) => ({ meaning: { nodes: [n("c", "conduct", "VERB", { VerbForm: "Fin" }), n("r", "rod", "NOUN"), ...(meant ? [n("m", "mean", "VERB", { VerbForm: "Fin" }), n("i", "I", "PRON", { Person: who, PronType: "Prs" })] : []), ...(no ? [n("x", "no", "INTJ", { Polarity: "Neg" })] : [])], markers: [],
  arcs: [{ from: null, to: meant ? "m" : "c", rel: "root" }, { from: "c", to: "r", rel: "nsubj", karaka: "kartṛ" }, ...(meant ? [{ from: "m", to: "i", rel: "nsubj", karaka: "kartṛ" }, { from: "m", to: "c", rel: "ccomp" }] : []), ...(no ? [{ from: meant ? "m" : "c", to: "x", rel: "discourse" }] : [])] } });
const obs = (id, source, records) => ({ id, kind: "observation", body: { source, act: "statement", records } });
const clause = (o, j, key, polarity, { relation = "root", act = "statement", asserted = relation === "root" && act === "statement", source = "asker:a", record = 0 } = {}) => ({ id: `${o}c${j}`, kind: "clause", addr: `clause:${o}:${record}:${j}`, body: { observation: o, source, record, act, relation, asserted, key, polarity } });
const P = { takenBack: (list) => { const gone = new Set(); for (let i = list.length - 1; i >= 0; i--) if (list[i].kind === "retract" && !gone.has(list[i].id)) for (const t of list[i].of ?? []) gone.add(t); return gone; } };
const told = [obs("o1", "asker:a", [rec()]), clause("o1", 0, "K", "deny")];

test("a denial that stands alone, and the opposite of what the same teller told: she holds that it is taken back", () => {
  const plain = signsTookBack(P, [...told, obs("o2", "asker:a", [rec({ no: true })]), clause("o2", 0, "K", "affirm")], "o2");
  assert.equal(plain.state, "held"); assert.deepEqual(plain.signs, ["opening_denial", "opposite_of_own_telling"]); assert.deepEqual(plain.takes.map((t) => t.observation), ["o1"]);
  const meant = signsTookBack(P, [...told, obs("o2", "asker:a", [rec({ no: true, meant: true })]), clause("o2", 0, "M", "affirm"), clause("o2", 1, "K", "affirm", { relation: "ccomp" })], "o2");
  assert.equal(meant.state, "held", "what the speaker says they meant is what they put forward"); assert.equal(meant.takes[0].clause, "o1c0");
});
test("FALSIFIER: one sign takes nothing back", () => {
  assert.equal(signsTookBack(P, [...told, obs("o2", "asker:a", [rec()]), clause("o2", 0, "K", "affirm")], "o2").state, "waiting", "the opposite with no denial before it: told both ways");
  assert.equal(signsTookBack(P, [...told, obs("o2", "asker:a", [rec({ no: true })]), clause("o2", 0, "OTHER", "affirm")], "o2").state, null, "a denial before a claim that is the opposite of nothing told");
  assert.equal(signsTookBack(P, [...told, obs("o2", "asker:a", [rec({ no: true })]), clause("o2", 0, "K", "deny")], "o2").state, null, "the same thing said again");
});
test("FALSIFIER: another teller's telling, another's meaning, a denied main clause, and a telling already taken back are left alone", () => {
  assert.equal(signsTookBack(P, [...told, obs("o2", "asker:b", [rec({ no: true })]), clause("o2", 0, "K", "affirm", { source: "asker:b" })], "o2").state, null);
  assert.equal(signsTookBack(P, [...told, obs("o2", "asker:a", [rec({ no: true, meant: true, who: "3" })]), clause("o2", 0, "M", "affirm"), clause("o2", 1, "K", "affirm", { relation: "ccomp" })], "o2").state, null, "what someone else meant");
  assert.equal(signsTookBack(P, [...told, obs("o2", "asker:a", [rec({ no: true, meant: true })]), clause("o2", 0, "M", "deny"), clause("o2", 1, "K", "affirm", { relation: "ccomp" })], "o2").state, null, "\"I never meant ...\"");
  assert.equal(signsTookBack(P, [...told, { id: "r1", kind: "retract", of: ["o1"] }, obs("o2", "asker:a", [rec({ no: true })]), clause("o2", 0, "K", "affirm")], "o2").state, null);
});
test("held: written on her log with the taking back; waiting: written, and nothing taken back", () => {
  const log = (entries) => { const wove = []; return { wove, P: { ...P, hasKind: () => true, entries: () => entries, weave: (h, e) => { const x = { id: `w${wove.length}`, ...e }; wove.push(x); return x; } } }; };
  const a = log([...told, obs("o2", "asker:a", [rec({ no: true })]), clause("o2", 0, "K", "affirm")]), r = noteTookBack(a.P, {}, { observation: "o2" });
  assert.deepEqual(r.took, ["o1"]); assert.deepEqual(a.wove.map((e) => e.kind), ["took_back_test", "took_back", "retract"]); assert.deepEqual(a.wove[2].of, ["o1"]); assert.equal(a.wove[2].body.by, "o2");
  const b = log([...told, obs("o2", "asker:a", [rec()]), clause("o2", 0, "K", "affirm")]), w = noteTookBack(b.P, {}, { observation: "o2" });
  assert.deepEqual(w.took, []); assert.deepEqual(b.wove.map((e) => e.kind), ["took_back_test", "took_back"]); assert.equal(b.wove[1].body.state, "waiting");
  const c = log([obs("o1", "asker:a", [rec(), rec()]), clause("o1", 0, "K", "deny"), obs("o2", "asker:a", [rec({ no: true })]), clause("o2", 0, "K", "affirm")]), g = noteTookBack(c.P, {}, { observation: "o2" });
  assert.deepEqual(g.took, [], "a telling that came with others in one saying is not taken back whole"); assert.equal(c.wove[1].body.gaps[0].gap, "said_with_others");
  assert.equal(noteTookBack(log(told).P, {}, { observation: "o1" }), null);
});
test("FALSIFIER: a question takes nothing back, though its clause has the key of the telling and a denial opens it", () => {
  const asked = (cs) => [...told, { ...obs("o2", "asker:a", [rec({ no: true })]), body: { source: "asker:a", act: "question", records: [rec({ no: true })] } }, ...cs];
  assert.equal(signsTookBack(P, asked([clause("o2", 0, "K", "affirm", { act: "question" })]), "o2").state, null, "\"No, does the rod conduct?\"");
  assert.equal(signsTookBack(P, asked([clause("o2", 0, "M", "affirm", { act: "question" }), clause("o2", 1, "K", "affirm", { relation: "ccomp", act: "question" })]), "o2").state, null, "what a question says was meant");
  const wove = []; assert.equal(noteTookBack({ ...P, hasKind: () => true, entries: () => asked([clause("o2", 0, "K", "affirm", { act: "question" })]), weave: (h, e) => (wove.push(e), e) }, {}, { observation: "o2" }), null); assert.deepEqual(wove, [], "nothing is written, nothing retracted");
  assert.equal(signsTookBack(P, [...told, obs("o2", "asker:a", [rec({ no: true })]), { ...clause("o2", 0, "K", "affirm"), body: { ...clause("o2", 0, "K", "affirm").body, act: undefined } }], "o2").state, "held", "a clause with no act named is a statement, as janus has it");
});

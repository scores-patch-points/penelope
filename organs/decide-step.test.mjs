// decide-step.test.mjs — she calls only where something was open, names the rule, and may decline.
// janus's sayings are PLANTED BY HAND (she never imports him, rule 15). Needs PHAROS_LIB (no default).
import test from "node:test"; import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";

const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const S = P ? await import("./decide-step.mjs") : null;
const NS = P ? await import("./note-standing.mjs") : null;
const MEASURED = { on: "CD2CR train, 20,551 pairs", split: "reused", stamp: "55fcf126bc3e844d5a76" };

function world() {
  const dir = mkdtempSync(join(tmpdir(), "decide-"));
  const j = P.open("beliefs", { dir, writer: "janus", members: false });
  const p = P.open("beliefs", { dir, writer: "penelope", members: false });
  for (const [k, c] of [["same_referent", "CON·Figure"], ["own_note", "SEG·Figure"]])
    P.weave(j, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell: c } });
  const say = (a, b, by, polarity = "affirm") => P.weave(j, { cell: "CON·Figure", kind: "same_referent",
    addr: `same:${a}~${b}:${by}`, body: { a, b, by, polarity } });
  return { dir, j, p, say, entries: () => P.entries(p) };
}
const me = (entries, trusted) => ({ who: "penelope", trusted });

test("a pair only one trusted source affirms is HELD: she writes no call, because reason settled it", needs, () => {
  const w = world(); w.say("a", "b", "janus");
  const c = S.callOne(w.entries(), { a: "a", b: "b", person: me(w.entries(), ["janus"]) });
  assert.equal(c.state, "held"); assert.equal(c.called, null);
  assert.equal(S.decide(P, w.p, { entries: w.entries(), person: me(w.entries(), ["janus"]) }).length, 0);
  assert.equal(w.entries().filter((e) => e.kind === "penelope.same_call").length, 0);
});

test("a pair nobody she trusts has spoken of is UNSAID: she writes NO call, and says what she would need", needs, () => {
  const w = world(); w.say("a", "b", "a-stranger");
  const c = S.callOne(w.entries(), { a: "a", b: "b", person: me(w.entries(), ["janus"]) });
  assert.equal(c.state, "unsaid"); assert.equal(c.called, null, "nothing was open, so there is nothing to decide among");
  assert.match(c.reopens_if, /a-stranger/, "what she would need is still said, for whoever asks");
});

test("silence reaches NO reply: a log where nobody she trusts has spoken gets no entry at all", needs, () => {
  const w = world(); w.say("a", "b", "a-stranger");
  const wrote = S.decide(P, w.p, { entries: w.entries(), person: me(w.entries(), ["janus"]) });
  assert.deepEqual(wrote, [], "a `none` on every pair the log has mentioned would say the same thing about each, and would carry a mention address into a reply");
});

test("CONTESTED with no reading of each thing alone: she DECLINES rather than guess", needs, () => {
  const w = world(); w.say("a", "b", "janus"); w.say("a", "b", "another", "deny");
  const person = me(w.entries(), ["janus", "another"]);
  const c = S.callOne(w.entries(), { a: "a", b: "b", person });
  assert.equal(c.state, "contested"); assert.equal(c.called, "none");
  assert.match(c.rule, /declines rather than guess/);
});

test("CONTESTED where an admitted note stands against it: she calls other and says what she set aside", needs, () => {
  const w = world();
  w.say("a", "b", "a-proposer");
  w.say("a", "b", `${NS.DENIER}:Number`, "deny");
  NS.standFrom(P, w.p, { property: "Number", admitted: true, measured: MEASURED });
  const person = me(w.entries(), ["a-proposer"]);
  const c = S.callOne(w.entries(), { a: "a", b: "b", person });
  assert.equal(c.state, "contested"); assert.equal(c.called, "other");
  assert.match(c.rule, /needs nothing shared/);
  assert.deepEqual(c.set_aside.map((x) => x.by), ["a-proposer"]);
  assert.match(c.reopens_if, /standing is withdrawn/);
});

test("an UNADMITTED note does not decide anything: without a standing the pair is simply held", needs, () => {
  const w = world();
  w.say("a", "b", "a-proposer");
  w.say("a", "b", `${NS.DENIER}:Number`, "deny");
  const c = S.callOne(w.entries(), { a: "a", b: "b", person: me(w.entries(), ["a-proposer"]) });
  assert.equal(c.state, "held"); assert.equal(c.called, null);
});

test("the call lands at EVA·Figure, rests on what it weighed, and a second run adds nothing", needs, () => {
  const w = world(); w.say("a", "b", "janus"); w.say("a", "b", "another", "deny");
  const person = me(w.entries(), ["janus", "another"]);
  const first = S.decide(P, w.p, { entries: w.entries(), person });
  assert.equal(first.length, 1);
  assert.equal(first[0].cell, "EVA·Figure");
  assert.ok(first[0].of.length, "a call rests on the sayings it weighed");
  assert.equal(S.decide(P, w.p, { entries: w.entries(), person }).length, 0, "run again and nothing is added");
});

test("two perspectives reading ONE log may call differently, and neither is averaged away", needs, () => {
  const w = world();
  w.say("a", "b", "janus"); w.say("a", "b", "another", "deny");
  const trustsBoth = S.callOne(w.entries(), { a: "a", b: "b", person: { who: "both", trusted: ["janus", "another"] } });
  const trustsOne = S.callOne(w.entries(), { a: "a", b: "b", person: { who: "one", trusted: ["janus"] } });
  assert.equal(trustsBoth.state, "contested");
  assert.equal(trustsOne.state, "held");
  const wrote = [S.decide(P, w.p, { entries: w.entries(), person: { who: "both", trusted: ["janus", "another"] } })];
  assert.equal(wrote[0].length, 1);
  assert.equal(wrote[0][0].body.for, "both", "a call carries whose it is");
});

test("she decides nothing about a pair she was never told of", needs, () => {
  const w = world(); w.say("a", "b", "janus");
  assert.deepEqual(S.pairsOn(w.entries()), [["a", "b"]]);
});

// ── HER OWN JOINS, MADE CONTESTABLE. talk-referents decides a word points back; until now nothing could argue with it.
const talkRef = (h, { saying, referents, held, firmer }) => {
  if (!P.hasKind(h, "penelope.talk_referents")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:penelope.talk_referents", body: { name: "penelope.talk_referents", cell: "REC·Figure" } });
  return P.weave(h, { cell: "REC·Figure", kind: "penelope.talk_referents", addr: `talk_referents:${saying}`, body: { source: "ada", saying, referents, held, ...(firmer ? { firmer } : {}) } });
};

test("a weighed join becomes a saying by penelope-points-back, carrying its share in the body not its name", needs, () => {
  const w = world();
  talkRef(w.p, { saying: "s1", referents: { m1: "ref_a" }, held: [] });
  talkRef(w.p, { saying: "s2", referents: { m2: "ref_a" }, held: [{ mention: "m2", referent: "ref_a", share: 0.9792 }] });
  const said = S.joinsSaid(w.entries()).filter((e) => e.body.a === "m2" || e.body.b === "m2");
  assert.equal(said.length, 1, "one pair per decision she made, not every pair under a referent");
  assert.equal(said[0].body.by, S.POINTS_BACK);
  assert.equal(said[0].body.from, 0.9792, "the share goes in the body: in the name, .9792 and .9793 would be two different givers");
  assert.deepEqual([said[0].body.a, said[0].body.b].sort(), ["m1", "m2"], "joined to the first mention that referent was ever on");
});

test("a speaker join carries NO share: share 1 means not weighed, never certain", needs, () => {
  const w = world();
  talkRef(w.p, { saying: "s1", referents: { i1: "ref_i" }, held: [] });
  talkRef(w.p, { saying: "s2", referents: { i2: "ref_i" }, held: [{ mention: "i2", referent: "ref_i", share: 1, by: "speaker" }] });
  const said = S.joinsSaid(w.entries()).find((e) => e.body.a === "i2");
  assert.equal(said.body.by, S.SPEAKER);
  assert.equal(said.body.from, undefined, "a share of 1 dressed as a belief would outrank every weighed join by construction");
  assert.equal(said.body.rests, "who said it");
});

test("nothing is written: her joins reach the ruling without an entry in janus's cell", needs, () => {
  const w = world();
  const before = w.entries().length;
  talkRef(w.p, { saying: "s1", referents: { m1: "ref_a" }, held: [] });
  talkRef(w.p, { saying: "s2", referents: { m2: "ref_a" }, held: [{ mention: "m2", referent: "ref_a", share: 0.8 }] });
  S.joinsSaid(w.entries()); S.pairsOn(w.entries());
  const after = P.entries(w.p).filter((e) => e.kind === "same_referent");
  assert.equal(after.filter((e) => String(e.body.by).startsWith("penelope-")).length, 0,
    "same_referent is CON·Figure and janus's: she may hold a join, not file one there");
  assert.ok(w.entries().length > before);
});

test("her join is a pair she can be asked about, and it is NOT trusted by default", needs, () => {
  const w = world();
  talkRef(w.p, { saying: "s1", referents: { m1: "ref_a" }, held: [] });
  talkRef(w.p, { saying: "s2", referents: { m2: "ref_a" }, held: [{ mention: "m2", referent: "ref_a", share: 0.8 }] });
  const es = w.entries();
  assert.ok(S.pairsOn(es).some(([a, b]) => [a, b].sort().join("~") === "m1~m2"), "the pair is now hers to be asked about");
  const stranger = S.callOne(es, { a: "m1", b: "m2", person: me(es, []) });
  assert.equal(stranger.state, "unsaid", "nobody trusts her points-back by default");
  const trusting = S.callOne(es, { a: "m1", b: "m2", person: me(es, [S.POINTS_BACK]) });
  assert.equal(trusting.state, "held", "and for one who does trust it, reason settles it and she writes no call");
  assert.equal(trusting.called, null);
});

test("a join nobody contested is never a call, so publishing adds nothing to a reply by itself", needs, () => {
  const w = world();
  talkRef(w.p, { saying: "s1", referents: { m1: "ref_a" }, held: [] });
  talkRef(w.p, { saying: "s2", referents: { m2: "ref_a" }, held: [{ mention: "m2", referent: "ref_a", share: 0.9 }] });
  const es = w.entries();
  assert.deepEqual(S.decide(P, w.p, { entries: es, person: me(es, [S.POINTS_BACK]) }).filter((e) => e.body.pair.join("~") === "m1~m2"), []);
});

test("a WRONG join can now be denied: a note on each thing alone contests what she pointed back to", needs, () => {
  const w = world();
  w.say("a", "b", `${NS.DENIER}:Number`, "deny");            // janus: a note on each thing alone, and they clash on Number
  NS.standFrom(P, w.p, { property: "Number", admitted: true, measured: MEASURED });
  talkRef(w.p, { saying: "s1", referents: { a: "ref_d" }, held: [] });
  talkRef(w.p, { saying: "s2", referents: { b: "ref_d" }, held: [{ mention: "b", referent: "ref_d", share: 0.979 }] });
  const es = w.entries();
  const c = S.callOne(es, { a: "a", b: "b", person: { who: "ada", trusted: ["ada", S.POINTS_BACK, `${NS.DENIER}:Number`] } });
  assert.equal(c.state, "contested", "her join and a note on each thing alone now disagree, which is the point of publishing it");
  assert.equal(c.called, "other");
  assert.deepEqual(c.set_aside.map((x) => x.by), [S.POINTS_BACK], "what she did not follow is named: her own earlier join");
});

// ── WHICH MENTION SHE IS PAIRED WITH. Her decision was about a referent; the partner is a projection, so it must be the one she leaned on.
const PL = (doc, order, row, kind = "name") => `sha256:${doc}#s${order}t${row}:${kind}`;
const links = (h, { saying, words }) => {
  if (!P.hasKind(h, "panini.talk_links")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:panini.talk_links", body: { name: "panini.talk_links", cell: "CON·Ground" } });
  return P.weave(h, { cell: "CON·Ground", kind: "panini.talk_links", addr: `talk_links:${saying}`, body: { saying, words } });
};

test("the partner is the mention THE READER WEIGHED HIGHEST in that referent, not the referent's first", needs, () => {
  const w = world();
  const a = PL("d", 0, 1), b = PL("d", 1, 1), c = PL("d", 2, 1);
  talkRef(w.p, { saying: "s1", referents: { [a]: "ref_a" }, held: [] });
  talkRef(w.p, { saying: "s2", referents: { [b]: "ref_a" }, held: [{ mention: b, referent: "ref_a", share: 0.8 }] });
  links(w.p, { saying: "s3", words: [{ at: { doc: "d", order: 2, row: 1, kind: "name" },
    possible: [{ doc: "d", order: 0, row: 1, kind: "name", belief: 0.2 }, { doc: "d", order: 1, row: 1, kind: "name", belief: 0.7 }] }] });
  talkRef(w.p, { saying: "s3", referents: { [c]: "ref_a" }, held: [{ mention: c, referent: "ref_a", share: 0.9 }] });
  const said = S.joinsSaid(w.entries()).find((e) => e.body.a === c);
  assert.equal(said.body.b, b, "once a group is spoiled, pairing with the first mention reads as wrong even where the word sits with its right partner");
  assert.match(said.body.partner, /weighed highest/);
});

test("with nothing offered inside the referent, the first mention is the fallback and says so", needs, () => {
  const w = world();
  const a = PL("d", 0, 1), b = PL("d", 1, 1);
  talkRef(w.p, { saying: "s1", referents: { [a]: "ref_a" }, held: [] });
  talkRef(w.p, { saying: "s2", referents: { [b]: "ref_a" }, held: [{ mention: b, referent: "ref_a", share: 0.8 }] });
  const said = S.joinsSaid(w.entries()).find((e) => e.body.a === b);
  assert.equal(said.body.b, a);
  assert.match(said.body.partner, /first mention/);
});

test("a speaker join keeps the first: a speaker's earlier I is the one theirs is on, and no weight says otherwise", needs, () => {
  const w = world();
  const i1 = PL("d", 0, 1, "pronoun"), i2 = PL("d", 1, 1, "pronoun"), i3 = PL("d", 2, 1, "pronoun");
  talkRef(w.p, { saying: "s1", referents: { [i1]: "ref_i" }, held: [] });
  talkRef(w.p, { saying: "s2", referents: { [i2]: "ref_i" }, held: [{ mention: i2, referent: "ref_i", share: 1, by: "speaker" }] });
  links(w.p, { saying: "s3", words: [{ at: { doc: "d", order: 2, row: 1, kind: "pronoun" },
    possible: [{ doc: "d", order: 1, row: 1, kind: "pronoun", belief: 0.9 }] }] });
  talkRef(w.p, { saying: "s3", referents: { [i3]: "ref_i" }, held: [{ mention: i3, referent: "ref_i", share: 1, by: "speaker" }] });
  const said = S.joinsSaid(w.entries()).find((e) => e.body.a === i3);
  assert.equal(said.body.b, i1, "it rests on who said it, not on a weight");
  assert.equal(said.body.partner, undefined);
  assert.equal(said.body.from, undefined);
});

test("where the reader said enough for a firmer set, that is what she publishes, and the body says so", needs, () => {
  const w = world();
  const a = PL("d", 0, 1), b = PL("d", 1, 1), c = PL("d", 2, 1);
  talkRef(w.p, { saying: "s1", referents: { [a]: "ref_a" }, held: [],
    firmer: { referents: { [a]: "ref_a" }, held: [] } });
  talkRef(w.p, { saying: "s2", referents: { [b]: "ref_a", [c]: "ref_a" }, held: [{ mention: b, referent: "ref_a", share: 0.8 }, { mention: c, referent: "ref_a", share: 0.55 }],
    firmer: { referents: { [b]: "ref_a" }, held: [{ mention: b, referent: "ref_a", share: 0.6 }] } });
  const said = S.joinsSaid(w.entries());
  assert.deepEqual(said.map((e) => e.body.a), [b], "the leaned-on join c is not published: without the lean the reader left it open");
  assert.equal(said[0].body.from, 0.6);
  assert.match(said[0].body.set, /without the reader's lean/);
});

test("with no firmer set she publishes her guesses and says they are guesses", needs, () => {
  const w = world();
  const a = PL("d", 0, 1), b = PL("d", 1, 1);
  talkRef(w.p, { saying: "s1", referents: { [a]: "ref_a" }, held: [] });
  talkRef(w.p, { saying: "s2", referents: { [b]: "ref_a" }, held: [{ mention: b, referent: "ref_a", share: 0.8 }] });
  const said = S.joinsSaid(w.entries());
  assert.equal(said.length, 1);
  assert.match(said[0].body.set, /guesses/);
});

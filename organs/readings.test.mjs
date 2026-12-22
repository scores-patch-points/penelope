import { test } from "node:test";
import assert from "node:assert/strict";
import { openReadings, choose } from "./readings.mjs";
import { atmsFromEntries } from "./atms.mjs";

const arcs = (role) => [{ form: "she", head: 2, karaka: role }, { form: "read", head: 0, karaka: null }];
const reading = (of, codec, guess, role) => ({ id: `${of}-${codec}`, kind: "reading", addr: `reading:${of}:${codec}`, body: { of, codec, guess, text: "t", arcs: arcs(role) } });
const log = [reading("d:0", "eng", true, "kartṛ"), reading("d:0", "fra", false, "karman"), reading("d:1", "eng", true, "kartṛ"), reading("d:1", "fra", false, "kartṛ")];

test("rivals stay open with the guess on record; the same claims are no difference", () => {
  const [a, b] = openReadings(log);
  assert.deepEqual([a.standing, a.guess, a.chosen, a.codecs], ["open", "eng", null, ["eng", "fra"]]);
  assert.equal(b.standing, "no_difference");
});

test("rivals of one sentence cannot be stood on together, and are nobody's saying", () => {
  const { atms, trustsAll, sources } = atmsFromEntries(log);
  assert.equal(atms.holds("reading:d:0:eng", ["read:d:0:eng", "read:d:1:fra"]).holds, true);
  assert.equal(atms.holds("reading:d:0:eng", ["read:d:0:eng", "read:d:0:fra"]).holds, null);
  assert.deepEqual(trustsAll(sources()), []);
});

test("a choice is one more entry: it decides, and the guess and the rival remain", () => {
  const entries = [...log];
  const P = { entries: () => entries, hasKind: () => true, weave: (h, e) => (entries.push(e), e) };
  choose(P, null, { of: "d:0", codec: "fra", source: "tester", why: "the next sentence binds to it" });
  const [a] = openReadings(entries);
  assert.deepEqual([a.standing, a.chosen, a.guess, a.codecs.length], ["decided", "fra", "eng", 2]);
  assert.throws(() => choose(P, null, { of: "d:0", codec: "rus", source: "tester", why: "x" }), /holds no rus/);
});

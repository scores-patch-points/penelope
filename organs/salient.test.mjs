// salient.test.mjs — she believes only what a change touches, and what she writes matches a judgement over the whole log. Needs a pharos with the referent
// index (lib/scoped.mjs pick) and the janus sibling; without the index the test says so and is skipped.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const LIB = process.env.PHAROS_LIB ?? new URL("../../pharos/lib/pharos.mjs", import.meta.url).href;
const scoped = new URL("./scoped.mjs", LIB.startsWith("file:") ? LIB : `file://${LIB}`);
const S = existsSync(fileURLToPath(scoped)) ? await import(scoped.href) : null;
const skip = !S?.pick && "this pharos has no referent index (lib/scoped.mjs pick)";

test("only what a change touches is read and weighed, and it agrees with the whole log", { skip }, async () => {
  const { openPenelope, judgeKey } = await import("./beliefs.mjs"), { considerWhatChanged, bearing } = await import("./salient.mjs"), { worded } = await import("./worded.mjs");
  const J = await import("../../janus/native/organs/aliases.mjs"), P = await import(LIB);
  const h = openPenelope(mkdtempSync(join(tmpdir(), "salient-")), "reading");
  for (const [name, cell] of [["clause", "SEG·Figure"], ["retraction", "NUL·Figure"]]) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const M = (v, d, t) => ({ nodes: [{ key: "v", lemma: v, upos: "VERB", markers: [], feats: [] }, { key: "d", lemma: d, upos: "NOUN", markers: [] }, { key: "t", lemma: t, upos: "NOUN", markers: [] }], markers: [], arcs: [{ from: null, to: "v", rel: "root" }, { from: "v", to: "d", rel: "nsubj", karaka: "kartṛ" }, { from: "v", to: "t", rel: "obj", karaka: "karman" }] });
  let n = 0; const tell = (source, ...words) => { n++; return J.writeClause(P, h, { source, observation: `o${n}`, record: 0, polarity: "affirm", asserted: true, key: words.join(" "), meaning: M(...words) }, { cell: "SEG·Figure", kind: "clause", addr: `clause:o${n}:0:0`, of: [] }); };
  const wait = () => new Promise((r) => setTimeout(r, 5));   // the cursor is a time: what is told after it must be later
  const agrees = () => { const E = worded(P.entries(h)); for (const k of new Set(E.filter((e) => e.kind === "belief_state").map((e) => e.body.key))) assert.equal(E.filter((e) => e.kind === "belief_state" && e.body.key === k).at(-1).body.to, judgeKey(E, k).state, k); };
  const stands = (c) => worded(P.entries(h)).filter((e) => e.kind === "belief_state" && e.body.key === c.body.key).at(-1)?.body.to;

  const one = tell("clerk", "sign", "clerk", "budget");
  assert.match(considerWhatChanged(h).mode, /first time/);
  for (let i = 0; i < 6; i++) tell(`s${i}`, `verb${i}`, `doer${i}`, `thing${i}`);
  await wait(); considerWhatChanged(h); await wait();
  const two = tell("neighbour", "sign", "clerk", "budget"); await wait();
  const added = considerWhatChanged(h);
  assert.equal(added.mode, "what changed"); assert.ok(added.entriesRead < P.entries(h).length / 2, `${added.entriesRead} of ${P.entries(h).length}`);
  assert.equal(stands(two), "waiting"); agrees();
  const view = bearing(h, [P.entries(h).findLast((e) => e.kind === "clause")]).entries;
  assert.equal(view.filter((e) => e.kind === "clause").length, 1, "claims about other referents are not read");

  await wait(); for (const k of ["v", "d", "t"]) J.sameReferent(P, h, { a: one.body.claim.nodes.find((x) => x.key === k).referent, b: two.body.claim.nodes.find((x) => x.key === k).referent, by: "W" });
  await wait(); considerWhatChanged(h); assert.equal(stands(one), "held", "the earlier claim too"); assert.equal(stands(two), "held"); agrees();
  await wait(); J.sameReferent(P, h, { a: one.body.claim.nodes.find((x) => x.key === "d").referent, b: two.body.claim.nodes.find((x) => x.key === "d").referent, by: "R", polarity: "deny" });
  await wait(); considerWhatChanged(h); assert.equal(stands(one), "waiting"); agrees();
  await wait(); const quiet = considerWhatChanged(h); assert.deepEqual([quiet.mode, quiet.wrote.length, quiet.entriesRead], ["what changed", 0, 0]);
  await wait(); P.weave(h, { cell: "NUL·Figure", kind: "retraction", addr: "retraction:o1:0", body: { observation: two.body.observation, record: 0 } });
  await wait(); assert.equal(considerWhatChanged(h).mode, "what changed"); agrees();
  assert.equal(bearing(h, [{ kind: "meaning_choice", body: {} }]).whole, "meaning_choice");
});

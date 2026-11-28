// role-decision.test.mjs — the three frames over REAL khora roles (organs/fixtures/khora-text-roles.fixture.json: 'Please trim this clip. The storm sank the ship. Make the pacing better.', where khora's own check
// contested the karman of sentence 2 between tokens 3 and 4). The role-claims are hand-built to the contract's shape: no real asker exists. Each test names how it could be false.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { defOf, evaOf, recOf, marksFor, framesOfNomination, parseAddr, roleAddr, claimAddr, KINDS, DEF_KIND, EVA_KIND, REC_KIND, ROLE_SCHEMA } from "./role-decision.mjs";
const FIX = JSON.parse(fs.readFileSync(new URL("./fixtures/khora-text-roles.fixture.json", import.meta.url), "utf8")), roles = { id: "e-roles", addr: FIX.addr, body: FIX.body }, SHA = FIX.sha;
const claim = (s, body, addr = claimAddr(SHA, s)) => ({ id: `e-claim-${s}`, addr, body });
test("FALSE IF a role is treated as a fact: RF1 holds three frames with their holders; observer says it is not independent of intended; with no claim the asker frame is null and says why", () => {
  const d = defOf({ roles, s: 0 }).body; assert.equal(d.schema, ROLE_SCHEMA); assert.deepEqual(d.frames.intended.roles, [{ role: "karman", id: 4 }]); assert.equal(d.frames.intended.holder, "speaker"); assert.equal(d.frames.intended.by, "penelope");
  assert.equal(d.frames.observer.holder, "penelope"); assert.equal(d.frames.observer.independent, false); assert.equal(d.frames.asker, null); assert.equal(d.asker_absent, "not_observed"); assert.equal(d.action, 2);
});
test("FALSE IF a contested role is picked: in 'Make the pacing better.' khora contested karman between 3 and 4; both frames HOLD it with both candidates and list no karman", () => {
  const d = defOf({ roles, s: 2 }).body; assert.deepEqual(d.frames.intended.held, [{ role: "karman", ids: [3, 4] }]); assert.ok(!d.frames.intended.roles.some((r) => r.role === "karman")); assert.deepEqual(d.frames.observer.held, d.frames.intended.held);
});
test("FALSE IF agreement is claimed from one frame: with no asker RF2 abstains and RF3 has nothing to order", () => {
  const d = defOf({ roles, s: 1 }).body, e = evaOf({ def: d }); assert.equal(e.body, null); assert.equal(e.gap, "eva_abstains:no_asker"); assert.equal(recOf({ def: d, eva: null, defId: "a", evaId: "b" }).gap, "no_rec:no_eva");
});
test("FALSE IF the asker's frame is overridden or merged: same token -> agree -> use the asker's roles; another token -> differs -> ASK, naming both readings; never 'use' with the observer's", () => {
  const same = defOf({ roles, s: 1, claim: claim(1, { giver: "asker:mina", roles: [{ role: "kartṛ", id: 2 }, { role: "karman", id: 5 }] }) }).body, e1 = evaOf({ def: same }).body; assert.equal(e1.standing, "agree");
  const r1 = recOf({ def: same, eva: e1, defId: "d", evaId: "e" }).body; assert.equal(r1.act, "use"); assert.equal(r1.frame, "asker"); assert.equal(r1.for_whom, "asker:mina"); assert.equal(r1.applies, false);
  const other = defOf({ roles, s: 1, claim: claim(1, { giver: "asker:mina", roles: [{ role: "kartṛ", id: 5 }] }) }).body, e2 = evaOf({ def: other }).body; assert.equal(e2.standing, "differ");
  const r2 = recOf({ def: other, eva: e2, defId: "d", evaId: "e" }).body; assert.equal(r2.act, "ask"); assert.deepEqual(r2.about, [{ role: "kartṛ", asker: { id: 5 }, observer: { id: 2 }, why: "differs" }]); assert.equal(r2.roles, undefined);
  assert.ok(e2.roles.some((p) => p.role === "karman" && p.verdict === "unstated"));
});
test("FALSE IF a held role cannot be re-entered: the asker naming one of the held candidates SETTLES it (standing settled, order use, the held set still in the DEF); a token outside the held set differs", () => {
  const d = defOf({ roles, s: 2, claim: claim(2, { giver: "asker:mina", roles: [{ role: "karman", id: 3 }] }) }).body, e = evaOf({ def: d }).body; assert.equal(e.standing, "settled"); assert.deepEqual(e.roles[0], { role: "karman", verdict: "settles", asker: { id: 3 }, observer: { held: [3, 4] } });
  const r = recOf({ def: d, eva: e, defId: "d", evaId: "e" }).body; assert.equal(r.act, "use"); assert.deepEqual(r.settled, ["karman"]); assert.deepEqual(d.frames.observer.held, [{ role: "karman", ids: [3, 4] }]);
  assert.equal(evaOf({ def: defOf({ roles, s: 2, claim: claim(2, { giver: "g", roles: [{ role: "karman", id: 2 }] }) }).body }).body.standing, "differ");
});
test("FALSE IF a selection is taken for a word: an asker role that points outside the text ({ ref }) is unlinked, the standing is differ and the order is ask", () => {
  const d = defOf({ roles, s: 0, claim: claim(0, { giver: "asker:mina", roles: [{ role: "karman", ref: "selection:clip-7" }] }) }).body, e = evaOf({ def: d }).body; assert.equal(e.roles[0].verdict, "unlinked"); assert.equal(e.standing, "differ");
  assert.equal(recOf({ def: d, eva: e, defId: "d", evaId: "e" }).body.act, "ask");
});
test("FALSE IF a malformed or misplaced claim becomes a frame: no giver, wrong address, a token not in the sentence, empty roles each leave asker null with the typed reason; no roles entry / unknown sentence refuse the DEF", () => {
  const why = (c) => defOf({ roles, s: 0, claim: c }).body.asker_absent;
  assert.equal(why(claim(0, { giver: " ", roles: [{ role: "karman", id: 4 }] })), "claim_no_giver"); assert.equal(why(claim(0, { giver: "g", roles: [{ role: "karman", id: 4 }] }, claimAddr(SHA, 1))), "claim_address_mismatch");
  assert.equal(why(claim(0, { giver: "g", roles: [{ role: "karman", id: 99 }] })), "claim_token_not_in_sentence"); assert.equal(why(claim(0, { giver: "g", roles: [] })), "claim_no_roles"); assert.equal(why(claim(0, { giver: "g", roles: [{ role: "karman" }] })), "claim_roles_malformed");
  assert.equal(defOf({ roles: null, s: 0 }).gap, "no_def:no_roles"); assert.equal(defOf({ roles, s: 9 }).gap, "no_def:no_sentence");
  const noRoot = structuredClone(roles); noRoot.body.sentences[0].unknown.root = true; assert.equal(defOf({ roles: noRoot, s: 0 }).gap, "no_def:root_unknown");
});
test("marks: one per kind at role:<sha16>#<s>, at DEF, EVA, REC cells, only with a whole chain; addresses parse; the organ reads no text and uses no pattern", () => {
  const d = defOf({ roles, s: 1, claim: claim(1, { giver: "g", roles: [{ role: "kartṛ", id: 2 }] }) }).body, e = evaOf({ def: d }).body, r = recOf({ def: d, eva: e, defId: "D", evaId: "E" }).body;
  const md = marksFor({ kind: DEF_KIND, sha: SHA, s: 1, body: d, prev: "e-roles", of: ["e-roles", "e-claim-1"], log: "fold" }), me = marksFor({ kind: EVA_KIND, sha: SHA, s: 1, body: e, prev: "D", of: ["D"], log: "fold" }), mr = marksFor({ kind: REC_KIND, sha: SHA, s: 1, body: r, prev: "E", of: ["E", "D"], log: "fold" });
  assert.deepEqual([md[0].cell, me[0].cell, mr[0].cell], ["DEF·Figure", "EVA·Figure", "REC·Figure"]); assert.ok([md, me, mr].every((m) => m.length === 1 && m[0].addr === roleAddr(SHA, 1)));
  assert.deepEqual(marksFor({ kind: REC_KIND, sha: SHA, s: 1, body: r, prev: "E", of: ["E"], log: "fold" }), []); assert.deepEqual(marksFor({ kind: EVA_KIND, sha: SHA, s: 1, body: e, prev: "D", of: [], log: "fold" }), []);
  assert.deepEqual(parseAddr(roleAddr(SHA, 3), "role"), { sha: SHA, s: 3 }); assert.deepEqual(parseAddr(FIX.addr, "roles"), { sha: SHA }); assert.equal(parseAddr("roleclaim:x", "roleclaim"), null); assert.equal(Object.keys(KINDS).length, 3);
  const src = fs.readFileSync(new URL("./role-decision.mjs", import.meta.url), "utf8"); assert.ok(!src.includes(".match(") && !src.includes(".test(") && !src.includes("RegExp") && !src.includes(".replace("));
  assert.ok(framesOfNomination(FIX.body, 0).tokens.length === 5);
});

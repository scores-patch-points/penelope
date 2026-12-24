// what was lived comes first, her own before another's (the owner, 2026-12-23)
import test from "node:test"; import assert from "node:assert/strict"; import { judge, testimony } from "./beliefs.mjs";
const c = (source, polarity, how) => ({ id: source + polarity, body: { source, polarity, how, observation: source } }), of = (...l) => judge(testimony(l));
test("once lived is held", () => { const j = of(c("me", "affirm", "mine")); assert.equal(j.state, "held"); assert.equal(j.basis, "mine"); });
test("nobody else's no removes what she lived", () => { const j = of(c("me", "affirm", "mine"), ...["a", "b", "c"].map((s) => c(s, "deny"))); assert.equal(j.state, "held"); assert.equal(j.against.length, 3); });
test("another's life denying it does not remove hers", () => assert.equal(of(c("me", "affirm", "mine"), c("a", "deny", "theirs")).state, "held"));
test("it happened, and not every time", () => { const j = of(c("me", "affirm", "mine"), c("me", "deny", "mine")); assert.equal(j.state, "held"); assert.equal(j.notAlways, true); });
test("what another lived is held as theirs", () => { const j = of(c("a", "affirm", "theirs")); assert.equal(j.state, "held"); assert.equal(j.basis, "theirs"); });
test("what is only told goes by the old test: one teller waits, two hold, both ways is contested", () => { assert.equal(of(c("a", "affirm")).state, "waiting"); assert.equal(of(c("a", "affirm"), c("b", "affirm")).state, "held"); assert.equal(of(c("a", "affirm"), c("b", "deny")).state, "contested"); });

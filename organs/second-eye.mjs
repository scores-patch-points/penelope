// second-eye.mjs — THE SMALL MODEL AS A SECOND EYE ON WHICH DOOR TO TAKE (owner 2026-12-05: "lets treat the small model as a second eye that a vote on which
// door to take if content is not too large and wont delay response. if it is large, it gets a folded version of the content as a summary").
// It casts one vote. It decides nothing: the mechanical side chose a door; where the eye disagrees AND what that door brought back misses who was asked
// about, the eye's door is tried, and its answer stands only if it holds them. Long content is never cut to fit: it is FOLDED mechanically into who did what
// (referent-ID claims, the ones sharing a being with the question, newest first), and where it cannot be folded there is no vote. Every vote is logged.
// DECLARED, typed in: the size that counts as large, the claims a fold keeps, how long a vote may add to a reply.
export const DIALS = Object.freeze({ large: 400, foldKeeps: 12, addsAtMostMs: 1200 });
export const EYE_KINDS = Object.freeze({ eye_vote: "EVA·Figure" });
const low = (w) => String(w ?? "").toLowerCase();

/** fold(claims, about) -> lines "who did what". claims: [{ pred, deny, says, refs }], about: the beings of the question */
export function fold(claims, about = [], keeps = DIALS.foldKeeps) {
  const mine = new Set(about), bears = claims.filter((c) => !mine.size || (c.refs ?? []).some((r) => mine.has(r)));
  return (bears.length ? bears : claims).slice(-keeps).map((c) => `${Object.values(c.says ?? {}).join(", ")}: ${c.deny ? "not " : ""}${c.pred}`);
}
const words = (s) => new Set(low(s).split(/[^a-z]+/).filter((w) => w.length > 3)); // regex-ok: letters of a door's own description and the model's reply
const NONE = "I cannot tell which place.";
/** intentOf(reply, doors, near) -> the door the reply means, or null. No format is asked of the model (owner 2026-12-05: "dont require json out, take the intent
 *  of the output"): a door it names; else the one door whose description shares most of its words; else the nearest in meaning (near(reply, texts) -> scores,
 *  handed in), unless saying it cannot tell is nearer than every door. */
export async function intentOf(reply, doors, near = null) {
  const r = low(reply); if (!r.trim()) return null;
  const named = doors.map((d) => ({ d, at: r.split(/[^a-z]+/).indexOf(low(d.name)) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at)[0]; // regex-ok: words of the reply
  if (named) return named.d.name;
  const said = words(r), shared = doors.map((d) => ({ d, n: [...words(d.about)].filter((w) => said.has(w)).length })).sort((a, b) => b.n - a.n);
  if (shared[0]?.n > (shared[1]?.n ?? 0)) return shared[0].d.name;
  if (!near) return null;
  const scores = await near(reply, [...doors.map((d) => `${d.name}: ${d.about}`), NONE]), best = scores.indexOf(Math.max(...scores));
  return doors[best]?.name ?? null;
}
/** vote({ question, content, doors: [{ name, about }], model(messages), near, gary }) -> { voted: a door's name or null, said } */
export async function vote({ question, content = [], doors, model, near = null, gary = null }) {
  const messages = [{ role: "system", content: ["A person asked a question. These are the places an answer can be looked for:", ...doors.map((d) => `${d.name}: ${d.about}`), ...(content.length ? ["What was said so far:", ...content] : []), "In a few words, say where you would look."].join("\n") }, { role: "user", content: question }];
  if (gary?.check(messages, {}).findings.some((f) => f.severity === "refuse")) return { voted: null, said: null };
  const said = String((await model(messages)) ?? "").trim();
  return { voted: await intentOf(said, doors, near), said };
}
/** holds(text, names) — does an answer hold who was asked about? null where the question named nobody */
export const holds = (text, names) => (names.length ? names.every((n) => low(text).includes(low(n))) : null);

/** decide({ mechanical, out, voted, names, tryDoor(name) }) -> { door, out, why } */
export async function decide({ mechanical, out, voted, names, tryDoor }) {
  if (!voted) return { door: mechanical, out, why: "no vote in time" };
  if (voted === mechanical) return { door: mechanical, out, why: "the eye agrees" };
  if (out.ok && holds(out.text, names) !== false) return { door: mechanical, out, why: `the eye said ${voted}; the answer holds who was asked about` };
  const alt = await tryDoor(voted);
  if (alt?.ok && holds(alt.text, names) === true) return { door: voted, out: alt, why: `${mechanical} missed who was asked about; the eye's door holds them` };
  return { door: mechanical, out, why: `the eye said ${voted}; its door did no better` };
}
export function logVote(P, h, body) { if (!P) return; if (!P.hasKind(h, "eye_vote")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:eye_vote", body: { name: "eye_vote", cell: EYE_KINDS.eye_vote } }); P.weave(h, { cell: EYE_KINDS.eye_vote, kind: "eye_vote", addr: `eye:${body.question}`, body }); }

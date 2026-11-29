// organs/derive-say-reasoned.mjs — premises that CONFLICT are settled by argumentation before anything is derived from them.
// deriveSay (frozen, stamped, DS-1/DS-2) says what follows from the premises it is given; when two premises loop it vetoes the whole closure and says nothing. This wrapper takes a
// DECLARED attack relation between premise sentences (the caller's, or a giver's: nothing here decides that one sentence defeats another), asks janus's grounded extension which sentences
// STAND, and runs deriveSay on those alone. Three states, each typed in the result: standing (in the grounded extension), defeated (attacked by a standing sentence), undecided (neither:
// a mutual attack the skeptical reading will not settle). Indices stay the ORIGINAL sentence indices, so every provenance address still points at the sentence a reader wrote.
// The grounded step may go through the ants' router (reasoner-router.mjs): the answer is identical on any arm, which is the permutation law kept end to end.
//   attacks: [[i, j], ...]   sentence i defeats sentence j
import { deriveSay } from "./derive-say.mjs";
import { janusReasoners } from "./janus-reasoners.mjs";

export async function deriveSayReasoned({ sentences, attacks = [], router = null, arm = "learned", ...rest } = {}) {
  const R = await janusReasoners();
  const n = (sentences ?? []).length, id = (i) => "s" + i;
  for (const [a, b] of attacks) if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b >= 0 && a < n && b < n)) throw new TypeError(`deriveSayReasoned: an attack names a sentence that is not in the list: ${a} -> ${b}`);
  const af = { args: Array.from({ length: n }, (_, i) => id(i)), attacks: attacks.map(([a, b]) => [id(a), id(b)]) };
  const solved = router ? router.solve("grounded", { af }, { arm }) : null;
  if (solved && !solved.resolved) throw new RangeError("deriveSayReasoned: the router could not resolve the grounded extension within its budget");
  const standing = new Set(router ? solved.answer : R.argumentation.grounded(af));
  const defeatersOf = (x) => af.attacks.filter(([a, b]) => b === x && standing.has(a)).map(([a]) => a);
  const defeated = af.args.filter((x) => !standing.has(x) && defeatersOf(x).length > 0), undecided = af.args.filter((x) => !standing.has(x) && defeatersOf(x).length === 0);
  const masked = sentences.map((s, i) => (standing.has(id(i)) ? s : ""));
  const r = await deriveSay({ sentences: masked, ...rest });
  const held = new Set([...defeated, ...undecided]);
  const refused = r.refused.filter((x) => !(x.type === "unreadable" && held.has(id(x.index)))); // the blanks we made are not reader failures
  for (const x of defeated) refused.push({ type: "defeated", index: Number(x.slice(1)), by: defeatersOf(x).map((y) => Number(y.slice(1))), why: "a standing sentence defeats this one, so nothing is derived from it" });
  for (const x of undecided) refused.push({ type: "undecided", index: Number(x.slice(1)), why: "it is neither in the grounded extension nor defeated by it (a mutual attack): the skeptical reading derives nothing from it" });
  return { ...r, refused, standing: [...standing].sort(), defeated, undecided, attacks, routedBy: solved ? { method: solved.method, work: solved.work, arm } : null };
}

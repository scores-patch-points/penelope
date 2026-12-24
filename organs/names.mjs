// penelope/organs/names.mjs — WHAT DO THEY CALL IT? A belief about one source's name for a referent, from that source's own earlier sayings only. Measured on
// the Hawkins tangrams (2026-12-04, scored once): a pair's own history 1660 of 2552, everyone else's 443; blending everyone in did worse (1573), so there is
// no fallback to others: nothing from them is a typed gap. It is her guess, never their saying; it is written before the word is heard.
export const NAME_KINDS = Object.freeze({ name_guess: "DEF·Figure", name_reveal: "EVA·Figure" });

/** commonest(heard) -> the alias used most; ties go to the one used latest. heard: [alias] in the order said. */
export function commonest(heard) {
  const n = new Map(), last = new Map(); heard.forEach((a, i) => { n.set(a, (n.get(a) ?? 0) + 1); last.set(a, i); });
  return [...n.keys()].sort((a, b) => n.get(b) - n.get(a) || last.get(b) - last.get(a))[0] ?? null;
}
/** aliasesFrom(entries, source, address, same, upTo) -> every word that source used for that referent (any address held one with it), in order */
export function aliasesFrom(entries, source, address, same, upTo = null) {
  return (upTo == null ? entries : entries.slice(0, upTo)).filter((e) => e.kind === "aliases" && e.body.source === source).flatMap((e) => e.body.aliases.filter((a) => a.item === "node" && same(a.address, address)).map((a) => a.lemma));
}
/** guessName(P, h, { source, address, same }) -> { alias, from } or { gap }. The guess is written to the log before anything is revealed. */
export function guessName(P, h, { source, address, same }) {
  const heard = aliasesFrom(P.entries(h), source, address, same);
  if (!heard.length) return { gap: "no_name_from_them" };
  for (const [kind, cell] of Object.entries(NAME_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const alias = commonest(heard);
  const e = P.weave(h, { cell: NAME_KINDS.name_guess, kind: "name_guess", addr: `name:${source}:${address}`, body: { about: source, referent: address, alias, heard: heard.length, holder: "penelope" } });
  return { alias, from: heard.length, entry: e.id ?? e };
}
/** reveal(P, h, guess, said[]) */
export function reveal(P, h, guess, said) {
  return P.weave(h, { cell: NAME_KINDS.name_reveal, kind: "name_reveal", addr: `name-heard:${guess.entry}`, of: [guess.entry], body: { said, right: said.includes(guess.alias) } });
}

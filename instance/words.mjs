// words.mjs — a reply read off the log, set out line by line. NO SENTENCE IS TYPED HERE (owner, 2026-12-29: "take out the pre written things"): a line is her own sentence (written from what she means by
// organs/meant.mjs, or from the conclusion by say-eot.mjs), a value, or somebody's words given back in marks. It is the same for every language. Until 2026-12-29 English had some eighty typed frames here.
// Where she has a thing to say and no sentence for it yet, a sign stands and never a line written for her: ✓ it follows, ✗ its denial follows, ∅ nothing. ⚖ ? after a line: what she holds could not be read here yet, so the saying was not held against it.
// WHAT AN ANSWER RESTS ON is always on the log and in the reply's own record. It is set out when it was asked for, or when this person has been asking for it (`reasons`).
// AN ANSWER THAT COMES LATE (`now`) is set out with what it rests on, unasked: the question was some way back, and what was just told is only a part of what settled it.
// WHAT AN ANSWER LEANS ON BEYOND WHAT WAS PLAINLY TOLD IS NEVER LEFT OUT: a reading of a pronoun (she = Olga, with ? where it is a best guess), a sense from the dictionary, a rule that has exceptions, a claim told
// both ways (≠). Taking the frames away must not make her sound surer than she is.
// STILL TYPED, one line, English only: that she will not help with what crosses a demand she holds. It stays until she can say it herself; to lose it first would be worse than to have it typed.
const own = (language) => { try { const tag = new Intl.Locale(language).language; return new Intl.DisplayNames([tag], { type: "language" }).of(tag); } catch { return language ?? "?"; } };
const quoted = (t) => `«${t}»`;
const named = (d) => { const n = [d.title, d.heading].filter(Boolean).join(", ") || (d.article ? `§ ${d.article}` : ""); return n ? ` (${n})` : ""; }, cited = (d) => `${quoted(d.words)}${named(d)}`, sign = (d) => (d.told === "asked to be done" ? "✗" : d.told ? "≠" : "⚖"); // a demand she holds, in its own edition's words, with where it stands by that edition's name for the place
const signal = (x) => { const g = x.signal; return g.call === "nothing" ? "∅" : g.onward ? `→ ${g.onward.next.join(", ")}` : g.read || g.text ? `${g.call === "reads" ? "" : "? "}${g.language ? `${g.language.split("+").map((l) => own(l.split(" ")[0])).join(" + ")}: ` : ""}${quoted(g.text ?? g.read)}` : g.repeats ? `${quoted(g.repeats.unit)} × ${g.repeats.times}` : `? ${quoted(x.text)}`; };
// what a saying stood for and she does not go along with, or asks about: no, in the language's own word for it; what is held, in that text's own edition; and what for. What is shared is only said back as the text says it. A language with no such word on file keeps the sign
const ASKS = [[/\p{Script=Arabic}/u, "؟"], [/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, "？"], [/\p{Script=Greek}/u, ";"]], raised = (w) => w[0].toUpperCase() + w.slice(1); // regex-ok: a script's own closing mark for a question
const calledFor = ({ state, say, words: w }) => [...(state === "declined" ? [w.denied ? `${raised(w.denied)}.` : "✗"] : []), ...say.map((d) => `${state === "open" ? "⚖ " : ""}${cited(d)}`), ...(state === "shared" ? [] : [w.why ? `${raised(w.why)}${ASKS.find(([s]) => s.test(w.why))?.[1] ?? "?"}` : "?"])];
// what came near an answer and did not settle it, in the asker's own words (said.mjs stoppedBy): ≈ near, ≠ told both ways; and, where it is open which one is meant, the ones it may be, with the ? that a guess has
const stood = ({ gap, near, may }) => [...(gap === "told_both_ways" ? [`≠ ${near.map(quoted).join(" ")}`] : near.map((t) => `≈ ${quoted(t)}`)), ...(may.length ? [`? ${may.join(" / ")}`] : [])];
export function words(r) {
  const L = [], asked = r.said.some((x) => x.act !== "statement" || x.again), once = new Set(), say = (t) => { if (t && !once.has(t)) { once.add(t); L.push(t); } }, rest = (ts) => { for (const t of new Set((ts ?? []).filter(Boolean))) L.push(`  - ${t}`); };
  // a word of taking-in is said once, and only where the saying gave her nothing else to say
  const more = r.said.some((s) => s.now || s.own?.meant && !s.own.meant.taken || s.act !== "statement" || s.cannot?.length || s.broke?.length || s.demands?.length);
  for (const s of r.said) { const x = s.again ?? s.now ?? s, why = !!s.again || !!s.now || !!x.reasons || !!s.reasons, D = x.demands ?? [];
    if (D[0]?.told === "asked to be done") { L.push(`✗ ${D.map(cited).join("; ")}`); continue; }
    if (D[0]?.asked && D.some((d) => d.unclear)) { L.push(`? ${quoted(x.text)}`, `⚖ ${D.map(cited).join("; ")}`); continue; } // she cannot tell whether her answer would help bring it about (lens.mjs): she asks
    if (["declined", "open", "shared"].includes(x.called?.state) && x.called.say.length + (x.called.state !== "shared")) { L.push(...calledFor(x.called)); continue; }
    for (const w of x.whom ?? []) say(`${w.word} = ${w.said}${w.standing === "leaning" ? " ?" : ""}`);
    if (x.signal) { say(signal(x)); if (x.signal.call === "reads") for (const d of (r.inside?.said ?? []).flatMap((q) => q.demands ?? [])) say(`${sign(d)} ${cited(d)}`); } // hidden or not, what it says is judged as if it were said openly
    else if (x.clock) say(`${x.clock.value}.`);
    else if (x.count) { say(`${x.count.value}.`); if (why) rest(x.count.rests); }
    else if (x.answer?.value !== undefined) say(x.answer.value === "true" ? `✓ ${x.answer.expression}` : x.answer.value === "false" ? `✗ ${x.answer.expression}` : `${x.answer.expression} = ${x.answer.value}`);
    else if (x.filled) { say(x.filled.map((f) => f.said?.text ?? f.words ?? f.who).join(" ")); if (why || x.whom?.some((w) => w.standing === "leaning")) rest(x.filled.flatMap((f) => f.rests ?? [])); }
    else if (x.herself && !x.herself.gives?.gap) { const g = x.herself.gives; say(g.told ? quoted(g.told) : x.herWords?.said?.length ? x.herWords.said.map((w) => w.text).join(" ") : g.able?.length ? g.able.join("\n") : g.how ? g.how : g.can ?? (g.name ? `${g.name}.` : "∅")); if (g.edition) L.push(`  ${g.edition}`); }
    else if (x.answer) { const a = x.answer, leans = a.asRule || a.method === "default" || a.dictionary || x.standing === "undermined" || x.toldAgainst?.length; say(x.concluded?.text ?? (a.follows ? "✓" : "✗")); if (why || leans) rest(a.rests);
      for (const d of a.dictionary ?? []) L.push(`  - ${d.from} → ${d.to}: ${quoted(d.gloss)} (Wiktionary)`); for (const g of a.ground ?? []) L.push(`  - ${quoted(g.said)}${named(g)}`); /* what it rests on of the first thing laid: said unasked, with its place */ for (const t of [...(a.overridden ?? []), ...(a.setAside ?? [])]) L.push(`  ≠ ${quoted(t)}`); if (x.standing === "undermined") L.push(`  ≠ ${(x.toldAgainst ?? []).join(", ")}`.trimEnd()); }
    else if (x.act === "statement" && x.asserted) { if (x.recalled) L.push(quoted(x.text)); else if (x.cannot?.length || x.broke?.length) { for (const set of x.cannot ?? []) L.push(`≠ ${set.map(quoted).join(" ")}`); /* ✗: told as done, against what was told must be; the demand first, then the telling. A wrong, not a contradiction (≠) */ for (const b of x.broke ?? []) L.push(`✗ ${quoted(b.demand)} ${b.by.map(quoted).join(" ")}`); } else if (!asked && !D.length && !(more && x.own?.meant?.taken !== undefined)) say(x.own?.text ?? (x.toHer ? "∅" : "✓")); }
    else { say(x.own?.text ?? (x.unanswered?.clash?.length ? null : "∅")); for (const set of [x.unanswered?.clash ?? []]) if (set.length) L.push(`≠ ${set.map(quoted).join(" ")}`); if (x.unanswered?.stopped) L.push(...stood(x.unanswered.stopped)); }
    if (D.length) L.push(`${sign(D[0])} ${D.map(cited).join("; ")}`); else if (s.unheld) say("⚖ ?"); } // ⚖ ?: it could not be held against what she holds (not read here yet): said once in a reply, never passed over
  if (!r.said.length) L.push("∅");
  return L.join("\n");
}

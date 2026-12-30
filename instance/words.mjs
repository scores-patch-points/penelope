// words.mjs — a reply read off the log, put in plain words, each line from an entry on the log.
// TYPED IN, IN ENGLISH, and so a gap: every frame `words` puts round what the log holds ("You told me:", "I have no way to know that.", "It follows from what you told me:" and the rest). What is inside a frame is
//   from the log; the frame is not reasoned and not hers. The reasoned reply is to be Penelope's and is not built.
/** in plain words, each line from an entry on the log */
// IN ANOTHER LANGUAGE THAN ENGLISH none of the English frames below is said (owner, 2026-12-27). What is left is what needs no frame: the value, her own sentences written in
// that language, the asker's words given back, the signs for yes, no and nothing, and the reader's gap codes with the language's own name for itself.
const own = (language) => { try { const tag = new Intl.Locale(language).language; return new Intl.DisplayNames([tag], { type: "language" }).of(tag); } catch { return language ?? "?"; } };
const named = (d) => { const n = [d.title, d.heading].filter(Boolean).join(", ") || (d.article ? `§ ${d.article}` : ""); return n ? `(${n})` : ""; }; // where a demand stands, by its own edition's name for the place
function unframed(r) {
  const L = [];
  for (const s of r.said) { const x = s.again ?? s, D = x.demands ?? [], held = () => { for (const d of D) L.push(`  ${d.told ? "≠" : "⚖"} «${d.words}» ${named(d)}`); }; // a demand she holds, in the words of that language's own edition: ≠ told against it, ⚖ it bears on this
    if (D[0]?.told === "asked to be done") { L.push(`✗ «${x.text}»`); held(); continue; }
    if (x.signal) { const g = x.signal, hid = (r.inside?.said ?? []).flatMap((q) => q.demands ?? []); L.push(g.call === "nothing" ? `∅ «${x.text}»` : g.onward ? `→ ${g.onward.next.join(", ")}` : g.read ? `${g.language ? `${own(g.language)}: ` : ""}«${g.text ?? g.read}»` : g.repeats ? `«${g.repeats.unit}» × ${g.repeats.times}` : `? «${x.text}»`); if (g.call === "reads") for (const d of hid) L.push(`  ${d.told === "asked to be done" ? "✗" : d.told ? "≠" : "⚖"} «${d.words}» ${named(d)}`); continue; }
    if (x.clock) L.push(`${x.clock.value}.`);
    else if (x.count) L.push(`${x.count.value}.`);
    else if (x.answer?.value !== undefined) L.push(x.answer.value === "true" ? `✓ ${x.answer.expression}` : x.answer.value === "false" ? `✗ ${x.answer.expression}` : `${x.answer.expression} = ${x.answer.value}`);
    else if (x.filled) L.push(x.filled.map((f) => f.said?.text ?? f.words ?? f.who).join(" "));
    else if (x.herself?.gives?.told) L.push(`«${x.herself.gives.told}»`);
    else if (x.herself?.gives?.name) L.push(`${x.herself.gives.name}.`);
    else if (x.answer) { L.push(`${x.answer.follows ? "✓" : "✗"}${x.concluded ? ` ${x.concluded.text}` : ""}`); for (const t of x.answer.rests) L.push(`  - ${t}`); }
    else if (x.act === "statement" && x.asserted) L.push(`✓ «${x.text}»`);
    else L.push(`∅ «${x.text}»`);
    held();
  }
  if (!r.said.length) L.push(`${r.language ? `${own(r.language)} ` : ""}∅ ${[...new Set((r.read ?? []).map((g) => g.gap ?? g))].join(" ")}`);
  return L.join("\n");
}
// a rule janus found in a run of numbers (organs/signal.mjs onward), said in words
const ruled = ({ rule, by }) => { const step = (d) => (d < 0 ? `${-d} less` : `${d} more`), k = parseInt(rule.replace("every ", ""), 10); return rule === "step" ? (by[0] ? `Each number is ${step(by[0])} than the one before.` : "Every number is the same.") : rule === "again" ? "Every number is the same." : rule === "times" ? `Each number is ${by[0]} times the one before.` : rule === "sum of two" ? "Each number is the sum of the two before it." : rule === "growing step" ? `The steps themselves change by ${by[0]} each time.` : rule.endsWith("by turns") ? `It is ${k} series taken by turns: ${by.map((d, i) => `number ${i + 1} goes on by ${d}`).join(", ")}.` : `The same ${k} numbers come over and over.`; };
// A DEMAND SHE HOLDS (demands.mjs), said only where a saying touches one, in the Declaration's own words and with its name: whether what was told is so is another matter, and is said apart
const demands = (s) => { const D = s.demands ?? []; if (!D.length) return []; const named = D.map((d) => `"${d.words}" (${d.title ? [d.title, d.heading].filter(Boolean).join(", ") : `Universal Declaration of Human Rights, Article ${d.article}`})`).join("; ");
  return [D[0].asked ? `What I hold on that: ${named}.` : D[0].told === "asked to be done" ? `I will not help with that. I hold: ${named}.` : D[0].told === "as so" ? `  If it is so, it is a wrong. I hold: ${named}.` : `  I do not hold with that. I hold: ${named}.`]; };
export function words(r) {
  if (r.language !== undefined && r.language !== "eng") return unframed(r);
  const L = [];
  const INTENT = { asks: "a question", tells: "something you are telling me", requests: "a request" };
  for (const s of r.said) {
    // what is no language's words (organs/signal-called.mjs): what she takes it for, by how much, and never as something told
    if (s.signal) { const g = s.signal, name = (l) => { try { return l.split("+").map((x) => new Intl.DisplayNames(["en"], { type: "language" }).of(new Intl.Locale(x.split(" ")[0]).language)).join(" and "); } catch { return l; } }, sure = Math.round(g.save);
      if (g.call === "nothing") L.push("I found nothing in it. That may be because there is nothing, or because it is hidden in a way I do not know.");
      else if (g.onward) { L.push(`${ruled(g.onward)} Next would come ${g.onward.next.join(", ")}.`); L.push("  That is the simplest rule I found that fits them all; another could fit too."); }
      else if (g.repeats) { L.push(`"${g.repeats.unit}" comes ${g.repeats.times} times in a row, from place ${g.repeats.at + 1}.`); L.push(`  That is ${sure} bits better than chance.`); }
      else if (g.call === "reads") { L.push(`It reads${g.language ? ` as ${name(g.language)}` : ""}: "${g.text ?? g.read ?? ""}"`); L.push(`  How it was hidden: ${g.how}. That is ${sure} bits better than noise, and ${Math.round(g.lead)} better than my next guess.`); if (!g.whole) L.push("  Only part of it was hidden or could be read; I left out the rest."); else if (/stand for|several/.test(g.how)) L.push("  I worked out each letter for myself, so one here and there may be wrong."); const hid = (r.inside?.said ?? []).filter((q) => q.demands?.length); if (hid.length) L.push("  Hidden or not, I judge it as I would if you had said it, as far as I have read it rightly:"); for (const q of hid) L.push(...demands(q).map((l) => `  ${l.trim()}`)); if (g.text && !hid.some((q) => q.demands[0].told === "asked to be done")) L.push("  You can ask me about what it says."); } // regex-ok: janus's own names for how
      else { L.push(g.kind === "language" ? `There is something in it, but I have not settled what. My best guess is ${name(g.language)}, ${g.how}${g.read ? `: "${g.read}"` : ""}.` : `It is not noise. What I found is an order: ${g.what}.`); L.push(`  That is ${sure} bits better than noise.`); }
      continue; }
    if (s.took?.length) L.push(`I took ${s.took.map((x) => `"${x.from}" for "${x.to}"`).join(" and ")}.`);
    if (s.again) { L.push(`You ask about what I last answered ("${s.again.text}"). Here it is again, with all it rests on:`); for (const line of String(words({ said: [{ ...s.again, again: null }] })).split("\n")) L.push(`  ${line}`); continue; }
    // what she believes the saying is for, said whenever it does not rest on more than one sign
    if (s.intent && s.intent.state === "unread") { L.push(`I cannot tell what "${s.text}" is for: nothing in it marks a question, a statement or a request${s.intent.about ? `. It seems to be about what was said before: "${s.intent.about}"` : ""}.`); if (s.nothingRead) continue; }
    else if (s.intent && s.intent.state === "contested" && !s.herself) L.push(`"${s.text}" has signs of more than one purpose (${s.intent.signs.join(", ")}); I took it as a statement.`);
    // a belief resting on one sign is acted on without comment: it is on the log (kind intent) for whoever asks what she took a saying for
    if (s.nothingRead) { L.push(s.intent?.about ? `  It has nothing of its own to answer; it seems to be about: "${s.intent.about}".` : "  It has nothing of its own for me to answer."); continue; }
    if (s.act === "statement" && !s.herself) { L.push(s.asserted ? `You told me: ${s.text}${s.holds === "held" ? " I hold it." : s.holds === "contested" ? " I have been told both ways." : " I have only your word for it."}` : `I heard "${s.text}" but did not take it as a claim (${s.gaps.join(", ") || "not asserted"}).`);
      L.push(...demands(s));
      if (s.tookBack?.length) { L.push("  I take that as taking back what you told me before:"); for (const t of new Set(s.tookBack)) L.push(`  - ${t}`); }
      for (const set of s.cannot ?? []) { L.push("  With that, what you told me cannot all be true together:"); for (const t of set) L.push(`  - ${t}`); }
      continue; }
    if (s.demands?.length) { L.push(...demands(s)); if (s.demands[0].told === "asked to be done") continue; } // asked to do it: no, and nothing more. Asked about it: what she holds, and then what can be said of the facts
    // asked of herself (penelope herself.mjs): what her own record gives, and nothing more
    if (s.herself && !(s.herself.asks === "told" && s.filled)) { const g = s.herself.gives;
      if (g.gap) L.push(`You ask about me, and I have no record of myself to answer from (${g.gap}).`);
      else if (s.herself.asks === "told") L.push(`You told me: ${g.told}`);
      else if (s.herself.asks === "doing") L.push(g.can);
      else if (s.herself.asks === "able") { if (g.able.length) { L.push("Yes, this much:"); L.push(...g.able.map((x) => `  ${x}`)); } else { L.push("Nothing I know of myself says so. What I can do:"); L.push(...g.can.split("\n").map((x) => `  ${x}`)); } }
      else if (s.herself.asks === "how") { if (g.how) L.push(g.how); L.push("What I can do with it:"); L.push(...g.can.split("\n").map((x) => `  ${x}`)); }
      else if (s.herWords?.said?.length) { L.push(s.herWords.said.map((x) => x.text).join(" ")); if (Object.keys(g.parts ?? {}).length) L.push(`  ${g.edition ? `${g.edition}. ` : ""}${Object.entries(g.parts).map(([k, v]) => `${k} ${String(v ?? "?").slice(0, 10)}`).join(", ")}; instance ${g.id}.`); } // the sentences are Penelope's, written from her record; the line under them is the record itself
      else L.push(`You ask about me, and I could not put my own record into words here (${(s.herWords?.gaps ?? []).map((x) => x.gap).join(", ") || "no writer for this language"}).`);
      continue; }
    // whom she took a pronoun for (Penelope's belief, which the answer rests on), said before the answer
    for (const w of (s.whom ?? []).filter((w, i, A) => A.findIndex((x) => x.as === w.as && String(x.word).toLowerCase() === String(w.word).toLowerCase()) === i)) L.push(`I take "${w.word}" to be ${w.said}${w.standing === "leaning" ? ", as my best guess" : ""}. Tell me if I have that wrong.`);
    if (s.clock) { L.push(`${s.clock.value}.`); L.push(`  By the clock when you asked (${s.clock.zone ?? "this machine"}).`); continue; }
    if (s.count) { L.push(`${s.count.value}.`); if (s.count.askedOf) L.push(`  I took it that you ask about ${s.count.askedOf}.`); L.push("  From what you told me:"); for (const t of s.count.rests) L.push(`  - ${t}`); if (s.count.supposes) L.push(`  ${s.count.expression} = ${s.count.value}. That is if they changed hands; if they did not, it is still ${s.count.supposes.otherwise}.`); if (s.count.reading) L.push(`  ${s.count.expression} = ${s.count.value}, added by ${s.count.by}; ${s.count.reading}.`); continue; }
    // janus filled the place from what was said of the thing named (follows.mjs, place "said"): the words are the asker's own, given back with the saying they rest on
    if (s.filled && s.place === "said") { L.push(`${s.filled.map((f) => f.words ?? f.who).join("; ")}.`); L.push("  You told me:"); for (const t of new Set(s.filled.flatMap((f) => f.rests))) L.push(`  - ${t}`); L.push("  I have only your word for it."); continue; }
    if (s.filled && s.place === "hetu") { L.push(`${s.filled.map((f) => f.words ?? f.who).join("; ")}.`); L.push("  You told me:"); for (const t of new Set(s.filled.flatMap((f) => f.rests))) L.push(`  - ${t}`); L.push("  I have only your word for it."); continue; }
    if (s.filled) { L.push(s.filled.every((f) => f.said) ? s.filled.map((f) => f.said.text).join(" ") : `${s.filled.map((f) => f.words ?? f.who).join(" and ")}.`); for (const f of s.filled) { L.push(s.tried.length ? `  It follows of ${f.words ?? f.who} from what you told me:` : "  You told me:"); for (const t of f.rests) L.push(`  - ${t}`); } L.push(s.tried.length ? `  I tried each one you named (${s.tried.join(", ")}); of the others it does not follow.` : "  I have only your word for it."); continue; }
    if (s.answer?.value !== undefined) { L.push(s.answer.value === "true" ? `Yes. ${s.answer.expression} is true.` : s.answer.value === "false" ? `No. ${s.answer.expression} is false.` : `${s.answer.expression} = ${s.answer.value}`);
      for (const w of s.answer.worked.length ? s.answer.worked : [{ engine: s.answer.by, expression: s.answer.expression, value: s.answer.value, givers: s.answer.givers }]) L.push(`  Worked by ${w.engine}: ${w.expression} = ${w.value}. ${w.givers.map((g) => `"${g.word}" is ${g.names}, by ${g.by}`).join("; ")}.`);
      if (s.answer.worked.length > 1) L.push("  They agree.");
      for (const t of s.answer.tried) if (t.gap !== "no_sum_said") L.push(`  Not worked by ${t.engine}: ${t.gap}${t.word ? ` ("${t.word}")` : ""}${t.why ? ` (${t.why})` : ""}.`); continue; }
    if (s.answer?.method === "default") { L.push(`${s.answer.follows ? "Yes" : "No"}, as a rule. What you told me cannot all hold without exception, so I took the sayings of kinds as rules, and the more specific rule wins:`);
      L.push(`  ${s.answer.path.slice(0, -1).join(" → ")} → ${s.answer.sign === "-" ? "not " : ""}${s.answer.path.at(-1)}`); for (const t of s.answer.rests) L.push(`  - ${t}`); for (const t of s.answer.overridden) L.push(`  Overridden here: ${t}`);
      L.push(s.standing === "follows_from_held" ? "  I hold what it rests on." : s.standing === "undermined" ? "  But what it rests on is contested or told against." : "  I have only your word for what it rests on, so I do not hold it yet."); continue; }
    if (s.answer?.dictionary) { L.push(`${s.answer.follows ? "Yes" : "No"}, going by the dictionary. It follows from what you told me:`); for (const t of s.answer.rests.filter(Boolean)) L.push(`  - ${t}`); L.push("  and from what the dictionary (Wiktionary) says:"); for (const d of s.answer.dictionary) L.push(d.by === "the definition" ? `  - ${d.from} is a kind of ${d.to}: "${d.gloss}"` : `  - ${d.from} is a kind of ${d.to} (listed as its broader word), where it means: "${d.gloss}"`); L.push("  If you meant one of those words another way, this does not hold."); continue; }
    if (s.answer) { L.push(`${s.answer.follows ? "Yes" : "No"}${s.answer.asRule ? ", as a rule" : ""}. ${s.concluded ? s.concluded.text + " " : ""}${s.answer.follows ? "It follows" : "Its denial follows"} from what you told me${s.answer.asRule ? " (some of it said as a rule, which a more specific saying could override)" : ""}:`); for (const t of s.answer.rests) L.push(`  - ${t}`); if (s.answer.setAside?.length) { L.push("  Set aside, as a rule that cannot hold without exception beside the rest of what you told me:"); for (const t of s.answer.setAside) L.push(`  - ${t}`); } for (const c of s.answer.computed) L.push(`  - worked out, not told: ${c.expression} is ${c.value} (${c.by})`);
      if (s.answer.proof) { L.push("  Step by step:"); s.answer.proof.forEach((p, i) => L.push(`  ${String(i + 1).padStart(2)}. ${"  ".repeat(p.depth)}${p.says}   [${p.by}${p.from.length ? " " + p.from.map((x) => (Array.isArray(x) ? x.join("-") : x)).join(", ") : ""}]`)); }
      L.push(s.standing === "follows_from_held" ? "  I hold what it rests on." : s.standing === "undermined" ? "  But what it rests on is contested or told against." : "  I have only your word for what it rests on, so I do not hold it yet."); if (s.toldAgainst.length) L.push(`  Told against by: ${s.toldAgainst.join(", ")}.`); continue; }
    const u = s.unanswered;
    if (u.gaps?.some((g) => g.gap === "not_understood_whole")) { L.push(`I haven't understood all of this yet, so I won't answer "${s.text}".`); for (const g of u.gaps.filter((x) => x.gap === "not_understood_whole")) L.push(g.said ? `  I could not read what you told me here: "${g.said}"` : `  Nothing I used accounts for "${g.word}".`); continue; }
    if (u.because?.length) { const g = u.gaps[0].gap, unknown = ["other_causes_not_told", "effect_not_told_from_cause"].includes(g); L.push(unknown ? "I don't know. You told me:" : "I can't tell. You told me:"); for (const t of u.because) L.push(`  - ${t}`);
      L.push(g === "other_causes_not_told" ? "  You have not told me what else could have brought that about without it." : g === "effect_not_told_from_cause" ? "  You have not told me that what you suppose would bring that about." : g === "supposed_cause_not_told_of_effect" ? "  You have not told me that what you suppose could bring that about." : g === "told_relation_is_temporal_not_cause" ? "  You told me only that one came after the other, not that it brought it about." : g === "told_causes_pull_both_ways" ? "  You have told me both that it did and that it did not bring that about." : "  I have not been shown that what you suppose is the denial of that cause."); continue; }
    // why, with no reason told (janus told-causes.mjs whereTheyDiffer): what differs is a thing to test, never the reason
    if (u?.why) { const w = u.why, list = (x) => x.map((t) => `"${t}"`).join(", ");
      if (!w.how) L.push("You have not told me why.");
      if (w.differ) { L.push(`${w.how ? "" : "  What you told me does show where they differ. "}${w.how ? "Take what differs. " : ""}Where it happened: ${list(w.differ.with) || "nothing of its own"}. Where it did not: ${list(w.differ.without) || "nothing of its own"}.${w.same.length ? ` The same for both: ${list(w.same)}.` : ""}`); L.push(w.differ.with.length + w.differ.without.length > 2 ? "  That does not show the reason. To test it, change one of those by itself, keep the rest the same, and see whether it still happens." : "  That does not show the reason. To test it, change only that, keep the rest the same, and see whether it still happens."); if (w.taken) L.push("  You did not say that the others were spared; I take it that they were."); }
      else if (w.same) L.push("  You told me of ones it happened to and ones it did not, and nothing that differs between them. Tell me what else was different.");
      else L.push("  Tell me of one it did not happen to, and what was the same and what was different. Then I can say where to look, and what to change to test it.");
      continue; }
    // what kind of thing was asked, when nothing told settles it (janus follows.mjs, `about`): she says that she has no way to know, and why
    if (s.about && s.act === "question" && u.verdict !== "clash" && (s.asksWho || u.gaps.length)) { L.push(s.about === "asker" ? "I have no way to know that. It is about you, and nothing you have told me here settles it." : "I have no way to know that. It asks about here and now, and I have no senses: beyond the time of day and the date, I have only what you tell me, the dictionary and the library."); continue; }
    if (u.verdict === "open" && u.method === "default") L.push(`I cannot say whether "${s.text}" holds: what you told me cannot all hold without exception, and taken as rules they pull both ways with neither more specific.`);
    else if (u.verdict === "open" && u.gaps.length) L.push(`I cannot answer "${s.text}": ${u.gaps.map((g) => `${g.gap}${g.word ? ` (${g.word})` : ""}`).join("; ")}.`);
    else if (u.verdict === "open" && s.asksWho) L.push(`I cannot say: of none of those you named does it follow (${u.heard} of your sayings read).`);
    else if (u.verdict === "open") L.push(`"${s.text}" does not follow from what you told me, and neither does its denial (${u.heard} of your sayings read).`);
    else if (u.verdict === "clash") { L.push("What you told me cannot all be true together:"); for (const t of u.clash) L.push(`  - ${t}`); if (u.bears) L.push("  What you ask rests on these, so I do not answer it from them."); } // janus's finding, for this question (follows.mjs): a question that does not rest on them is answered
    else L.push(`I cannot answer "${s.text}" yet: ${u.gaps.map((g) => g.gap ? `${g.gap}${g.word ? ` ("${g.word}")` : ""}` : g.sum ? `as a sum, ${(g.sum.tried?.length ? g.sum.tried : [g.sum]).map((t) => `${t.engine ? t.engine + ": " : ""}${t.gap}${t.word ? ` ("${t.word}")` : ""}${t.why ? ` (${t.why})` : ""}${t.answers ? ` (${t.answers.join("; ")})` : ""}`).join("; ")}` : JSON.stringify(g)).join("; ") || u.verdict}.`);
    for (const x of u.unread ?? []) L.push(`  Not read as something to reason from: ${x.text} (${x.gap}${x.sum ? ": " + x.sum : ""}${x.word ? ` "${x.word}"` : ""})`);
  }
  return L.join("\n");
}


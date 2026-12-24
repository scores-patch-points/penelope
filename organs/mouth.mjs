// penelope/organs/mouth.mjs — THE MECHANICAL SIDE DECIDES, A LOCAL MODEL MAY SPEAK, AND THE MECHANICAL SIDE GATES WHAT IT SAYS. (owner 2026-12-04: "the
// mechanical system behind going ALL the way until it needs to speak or have a flexible thought" ... "but even then the mechanical system gates".)
//   say     the verdict (yes | no) and the sentences it rests on are handed to the model through Gary; its reply is read back into claims and kept only if
//           it opens with the verdict and every claim in it is one that was told: same predicate, same participants, same polarity. Else the system's own words.
//   unsaid  "not told" is never put in a model's mouth: measured, small models turn it into "no" or invent. The system says it itself.
//   think   when nothing told answers but something told has the same participants under another predicate, the model may say whether the one could count as
//           the other. A "yes" reaches the person only if a giver that is no model also ties the two (a dictionary or WordNet, handed in), and then only as a
//           guess, in a question about their words. It never changes a verdict.
// Everything offered, what the gate found, and what was said are entries in the log. This organ reads no text itself: the reader is handed in (read), and so are
// the model (model), the ties (tie) and Gary.
export const MOUTH_KINDS = Object.freeze({ mouth_offered: "DEF·Figure", mouth_checked: "EVA·Figure", mouth_said: "REC·Figure" });

const head = (w) => String(w ?? "").toLowerCase();
/** a claim as the gate compares it: { pred, roles: { kartṛ, karman, ... } (lemmas), deny } */
export const meets = (said, told) => head(said.pred) === head(told.pred) && !!said.deny === !!told.deny
  && Object.entries(said.roles).every(([r, w]) => told.roles[r] !== undefined && head(told.roles[r]) === head(w)) && Object.keys(said.roles).length > 0;

/** gateSpeech({ reply, verdict, told, read }) -> { passes, why } */
export function gateSpeech({ reply, verdict, told, read }) {
  const r = String(reply ?? "").trim(), opens = head(r).startsWith(verdict === "yes" ? "yes" : "no");
  if (!opens) return { passes: false, why: `does not open with the verdict (${verdict})` };
  const rest = r.slice(verdict === "yes" ? 3 : 2).replace(/^[\s,.:;!-]+/, ""); // regex-ok: the protocol word and its punctuation are cut from the model's reply, no language is read
  if (!rest) return { passes: true, why: "the verdict alone" };
  const claims = read(rest);
  if (!claims.length) return { passes: false, why: "no claim could be read in it" };
  // nothing may be added around the claim either ("... yesterday"): every content word the reader found in the reply was in what was told or handed over
  const known = new Set(told.flatMap((t) => (t.words ?? []).map(head)));
  const added = known.size ? claims.flatMap((c) => c.words ?? []).find((w) => !known.has(head(w))) : null;
  if (added) return { passes: false, why: `adds a word that was not told: ${added}` };
  const stray = claims.find((c) => !told.some((t) => meets(c, t)));
  return stray ? { passes: false, why: `says something not told: ${stray.deny ? "not " : ""}${stray.pred} ${Object.values(stray.says ?? stray.roles).join(", ")}` } : { passes: true, why: "every claim in it was told" };
}

// FREER SPEECH, SAME GATE. For "not told" and for being told something, the model may phrase freely; what is gated is what it ASSERTS. A sentence ending in a
// question mark asserts nothing. Every other claim must be one that was told, or one of the frame's own. A claim hung inside another ("it sounds like ...") is
// held to the same, unless its sentence says she does not know. A question may bring a new noun or adverb (c.open: what is asked about), never a new verb,
// adjective, name or number. Any other content word that was not told passes only if a giver that is no model lists it with a told one (synonym). DECLARED, typed in: the frame's verbs, and that a reply to "not told"
// may not open with yes or no. Several tries are drawn and the first that passes stands (low is possible, the gate decides).
export const FRAME = Object.freeze(["know", "tell", "hear", "say", "mention", "mean", "sound", "understand", "seem"]);
const YES_NO = ["do", "does", "did", "is", "are", "was", "were", "can", "could", "will", "would", "have", "has", "had", "should", "may", "might", "am"], OPEN = ["what", "why", "how", "where", "when", "who", "which"];
const sentencesOf = (text) => String(text).replace(/([.!?])\s+/g, "$1\u0001").split("\u0001").map((x) => x.trim()).filter(Boolean); // regex-ok: sentence marks of the model's own reply
// SPEAKING AS THE PERSON is held: a reply that says "my" or "our", or gives their own sentence back ("My boss moved the deadline again."). DECLARED, English.
const lettersOf = (s) => low2(s).split(/[^a-z]+/).filter(Boolean); // regex-ok: letters of the two sentences
const low2 = (s) => String(s ?? "").toLowerCase();
export const speaksAsThem = (reply, message) => lettersOf(reply).some((w) => w === "my" || w === "our") ? "speaks as the person" : message && sentencesOf(reply).some((x) => !x.endsWith("?") && lettersOf(message).join(" ").includes(lettersOf(x).join(" ")) && lettersOf(x).length > 2) ? "only gives their words back" : null;
export async function gateFree({ reply, kind, told, read, known = [], synonym = null, message = null }) {
  const r = String(reply ?? "").trim(); if (!r) return { passes: false, why: "the model did not answer" };
  const theirs = speaksAsThem(r, message); if (theirs) return { passes: false, why: theirs };
  if (kind === "unsaid" && (head(r).startsWith("yes") || head(r).startsWith("no,") || head(r).startsWith("no."))) return { passes: false, why: "answers yes or no to what was not told" };
  const ok = new Set([...known, ...FRAME, ...told.flatMap((t) => t.words ?? [])].map(head)); let framed = false;
  for (const s of sentencesOf(r)) {
    const claims = read(s), asks = s.endsWith("?"), unsure = claims.some((c) => c.deny && FRAME.includes(head(c.pred)));
    // NEVER A YES-OR-NO QUESTION (the owner's rule); an open one may bring any word but a name. A reaction ("that sounds tough") may bring its adjective.
    // DECLARED, English: the words that open each.
    const first = head(s).split(/[^a-z]+/).filter(Boolean)[0] ?? ""; // regex-ok: the first word of the model's own sentence
    if (asks && YES_NO.includes(first)) return { passes: false, why: "a yes-or-no question" };
    const open = asks && OPEN.includes(first), reaction = claims.some((c) => ["sound", "seem"].includes(head(c.pred)));
    for (const c of claims) {
      if (reaction && (c.adj ?? []).includes(c.pred)) continue;
      for (const w of c.words ?? []) { if (ok.has(head(w)) || (asks && (c.open ?? []).includes(w)) || (open && !(c.names ?? []).includes(w)) || (reaction && (c.adj ?? []).includes(w))) continue; if (!synonym || !(await synonym(head(w), [...ok]))) return { passes: false, why: `adds a word that was not told: ${w}` }; }
      if (FRAME.includes(head(c.pred))) { if (c.deny) framed = true; continue; }
      if (asks || (unsure && c.asserted === false)) continue;
      if (!told.some((t) => meets(c, t))) return { passes: false, why: `asserts something not told: ${c.deny ? "not " : ""}${c.pred} ${Object.values(c.says ?? c.roles).join(", ")}` };
    }
  }
  if (kind === "unsaid" && !framed) return { passes: false, why: "does not say that it does not know" };
  return { passes: true, why: "asserts only what was told" };
}

/** freely({ kind: "unsaid" | "told", message, sources, near, hint, fallback, told, read, known, synonym, model(messages, seed), tries, gary, P, h }) -> { text, by, why } */
// A REACTION, THEN AT MOST ONE OPEN QUESTION (owner 2026-12-05: "Yes, do that", to "a short real reaction, then at most one open question"): being told
// something is answered the way a person would, not with a bare "why". The two are asked of the model apart and gated apart.
// The reaction says how it lands, never what happened: one short sentence, no name or number nobody told, no new thing or doing; a new quality ("that's
// rough") is let through only where it is not said OF a being that was told. DECLARED, typed in: its length, the tries each of the two gets.
export const REACTION = Object.freeze({ words: 14, tries: 3 });
// HOW FAR EACH PART OF A REPLY MAY VARY (the owner, 2026-12-07: "one sentence at a time if needed with different temperatures on each bit").
// A reaction claims nothing, so it may vary; a question is plain; a "nobody told me" restates facts and may not vary at all.
// TYPED GAP: starting values typed in, not measured. FOLD_MOUTH_TEMPS (JSON) overrides them. The temperature that made each sentence is written in the log beside it.
export const TEMPS = Object.freeze({ reaction: 0.8, question: 0.3, unsaid: 0, free: 0.3, ...(() => { try { return JSON.parse(process.env.FOLD_MOUTH_TEMPS || "{}"); } catch { return {}; } })() });
// at temperature 0 a second try would be the same sentence again, so only the first try is held to it
const tempFor = (kind, seed) => { const t = TEMPS[kind] ?? TEMPS.free; return t === 0 && seed > 1 ? TEMPS.free : t; };
const wordCount = (s) => String(s).split(/\s+/).filter(Boolean).length; // regex-ok: white space of the model's own sentence
export async function gateReaction({ reply, told, read, known = [], synonym = null, message = null }) {
  const r = String(reply ?? "").trim(); if (!r) return { passes: false, why: "the model did not answer" };
  if (r.endsWith("?")) return { passes: false, why: "a question, not a reaction" };
  if (wordCount(r) > REACTION.words) return { passes: false, why: "too long for a reaction" };
  const theirs = speaksAsThem(r, message); if (theirs) return { passes: false, why: theirs };
  const ok = new Set([...known, ...FRAME, "be", ...told.flatMap((t) => t.words ?? [])].map(head));
  for (const c of read(r)) {
    const quality = (c.adj ?? []).includes(c.pred), ofToldBeing = String(c.roles?.["kartṛ"] ?? "").startsWith("ref:");
    for (const w of c.words ?? []) { if (ok.has(head(w)) || ((c.adj ?? []).includes(w) && !ofToldBeing)) continue; if (!synonym || !(await synonym(head(w), [...ok]))) return { passes: false, why: `brings something nobody told: ${w}` }; }
    if (FRAME.includes(head(c.pred)) || head(c.pred) === "be" || (quality && !ofToldBeing) || c.asserted === false) continue;
    if (!told.some((t) => meets(c, t))) return { passes: false, why: `says something happened that was not told: ${c.pred}` };
  }
  return { passes: true, why: "a reaction that claims nothing new" };
}
async function reactThenAsk({ shown = null, message, sources, told, read, known, synonym, model, gary, P, h, style, fallback, open = undefined, onPart = null }) {
  const addr = `mouth:told:${String(message).slice(0, 200)}`, ask = async (kind, lines, pick, gate) => {
    const p = handed(gary, [system([...manners(style), "A person just told you this:", ...sources, ...lines]), { role: "user", content: shown ?? message }]); if (p.refused) return { why: `Gary refused the prompt: ${p.refused.join(", ")}` };
    let why = "";
    for (let seed = 1; seed <= REACTION.tries; seed++) {
      const temperature = tempFor(kind, seed);
      const reply = await model(p.messages, seed, temperature).catch(() => null), offered = log(P, h, "mouth_offered", addr, { kind, seed, temperature, reply, prompt: p.messages });
      let s = pick(sentencesOf(String(reply ?? "").split("*").join(""))) ?? "";   // the model's emphasis marks are not words
      if ((s.split('"').length - 1) % 2 === 1) s = s.split('"').join("");   // nor is a quotation mark it opened and never closed
      const v = await gate(s); why = v.why;
      const checked = log(P, h, "mouth_checked", addr, { kind, seed, passes: v.passes, why }, offered ? [offered] : []);
      if (v.passes) { onPart?.(s); return { text: s, why, seed, checked }; }   // shown now, one sentence at a time; the check is already in the log
    }
    return { why };
  };
  const reaction = await ask("reaction", ["Reply with one short sentence that reacts to it, the way a friend would."], (ss) => ss.find((x) => !x.endsWith("?")), (s) => gateReaction({ reply: s, told, read, known, synonym, message }));
  // ASK ONLY WHERE SOMETHING IS OPEN (found 2026-12-07: a question after every statement asked about what had just been said). A caller that knows what the sentence leaves empty names it in
  // `open`, or passes null for nothing; a caller that does not say gets the one open question as before.
  const question = open !== null ? await ask("question", [open ? `The sentence does not say ${open} did it. Ask that in one short question starting with ${open}.` : "Ask one short open question about it, starting with what, why or how."], (ss) => ss.find((x) => x.endsWith("?")), (s) => gateFree({ reply: s, kind: "told", told, read, known, synonym, message })) : { why: "nothing was left open" };
  const text = [reaction.text, question.text].filter(Boolean).join(" ");
  log(P, h, "mouth_said", addr, { text: text || fallback, by: text ? "model" : "system" }, [reaction.checked, question.checked].filter(Boolean));
  return { text: text || fallback, by: text ? "model" : "system", why: `reaction: ${reaction.why}; question: ${question.why}`, tries: (reaction.seed ?? REACTION.tries) + (question.seed ?? REACTION.tries), reacted: !!reaction.text, asked: !!question.text };
}

/** how a chosen persona says to reply: information handed to the model beside what was told; what is said is gated the same */
const manners = (style) => (style?.lines?.length ? [`The way you answer follows these notes from ${style.from}:`, ...style.lines] : []);
export async function freely({ shown = null, style = null, kind, message, sources = [], hint = null, fallback, told = [], read, known = [], synonym = null, model, tries = 3, gary = null, P = null, h = null, open = undefined, onPart = null }) {
  if (!model) return { text: fallback, by: "system", why: "no model" };
  if (kind === "told") return reactThenAsk({ shown, message, sources, told, read, known, synonym, model, gary, P, h, style, fallback, open, onPart });
  const lines = kind === "unsaid"
    ? ["The answer to their question is unknown to you: nobody told you.", "What you were told that comes closest:", ...sources, ...(hint ? [hint] : []), "Start your reply with the words “I don't know”, then say what you were told that bears on it, in one or two natural sentences." + (hint ? " Then ask them, in your own words, whether that is what they mean." : "")]
    : ["A person just told you this:", ...sources, "Reply in one or two natural sentences: show what you took from it, in the words they used, then ask one thing you would like to know about it, starting with what, why or how."];
  const p = handed(gary, [system([...manners(style), ...lines]), { role: "user", content: message }]);
  if (p.refused) return { text: fallback, by: "system", why: `Gary refused the prompt: ${p.refused.join(", ")}` };
  const addr = `mouth:${kind}:${message}`; let why = ""; const offers = [];
  for (let seed = 1; seed <= tries; seed++) {
    const temperature = tempFor(kind, seed);
    const reply = await model(p.messages, seed, temperature).catch(() => null);
    const offered = log(P, h, "mouth_offered", addr, { kind, seed, temperature, reply, prompt: p.messages });
    const gate = await gateFree({ reply, kind, told, read, known, synonym, message: kind === "told" ? message : null }); why = gate.why; if (reply) offers.push({ reply, offered });
    const checked = log(P, h, "mouth_checked", addr, { seed, passes: gate.passes, why }, offered ? [offered] : []);
    if (gate.passes) { onPart?.(reply); log(P, h, "mouth_said", addr, { text: reply, by: "model" }, checked ? [checked] : []); return { text: reply, by: "model", why, tries: seed }; }
  }
  // being told something: where no whole reply passed, the sentences of one that each pass are kept and the rest dropped. Not for "not told": what is left
  // of such a reply may point back at a sentence that is gone.
  if (kind === "told") for (const o of offers) {
    const kept = []; for (const s of sentencesOf(o.reply)) if ((await gateFree({ reply: s, kind, told, read, known, synonym, message })).passes) kept.push(s);
    if (!kept.length) continue; const text = kept.join(" ");
    const checked = log(P, h, "mouth_checked", addr, { kept, passes: true, why: "the sentences that passed" }, o.offered ? [o.offered] : []);
    log(P, h, "mouth_said", addr, { text, by: "model" }, checked ? [checked] : []); return { text, by: "model", why: "the sentences that passed, the rest dropped", tries };
  }
  log(P, h, "mouth_said", addr, { text: fallback, by: "system" });
  return { text: fallback, by: "system", why, tries };
}

const system = (lines) => ({ role: "system", content: lines.join("\n") });
const log = (P, h, kind, addr, body, of = []) => { if (!P) return null; if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell: MOUTH_KINDS[kind] } }); const e = P.weave(h, { cell: MOUTH_KINDS[kind], kind, addr, body, of }); return e.id ?? e; };
/** what Gary hands over; a prompt he refuses is not sent */
function handed(gary, messages) { const found = gary ? gary.check(messages, {}).findings.filter((f) => f.severity === "refuse") : []; return found.length ? { refused: found.map((f) => f.rule) } : { messages }; }

/** speak({ question, verdict, sources, fallback, told, read, model, gary, who, P, h }) -> { text, by: "model" | "system", why } */
export async function speak({ style = null, question, verdict, sources = [], fallback, told = [], read, model, gary = null, who = [], P = null, h = null }) {
  if (!["yes", "no"].includes(verdict) || !model) return { text: fallback, by: "system", why: !model ? "no model" : "not a told yes or no" };
  const p = handed(gary, [system([...manners(style), "A person told you this:", ...sources, ...who, `The answer to their question is ${verdict}.`, "Say it in one short sentence that starts with the answer."]), { role: "user", content: question }]);
  if (p.refused) return { text: fallback, by: "system", why: `Gary refused the prompt: ${p.refused.join(", ")}` };
  const reply = await model(p.messages).catch((e) => null), addr = `mouth:${question}`;
  const offered = log(P, h, "mouth_offered", addr, { kind: "speech", question, verdict, reply, prompt: p.messages });
  const gate = reply ? gateSpeech({ reply, verdict, told, read }) : { passes: false, why: "the model did not answer" };
  const checked = log(P, h, "mouth_checked", addr, { passes: gate.passes, why: gate.why }, offered ? [offered] : []);
  const out = gate.passes ? { text: reply, by: "model", why: gate.why } : { text: fallback, by: "system", why: gate.why };
  log(P, h, "mouth_said", addr, { text: out.text, by: out.by }, checked ? [checked] : []);
  return out;
}

/** think({ asked, told, model, tie, gary, P, h }) -> { guess: { text, from } } | { guess: null, why }. asked: the question's claim; told: claims told. */
export async function think({ asked, told, model, tie, gary = null, P = null, h = null }) {
  if (!model || !tie) return { guess: null, why: "no model or no giver to gate it" };
  const roles = Object.entries(asked.roles);
  const near = told.find((t) => !t.deny && head(t.pred) !== head(asked.pred) && roles.length && roles.every(([r, w]) => head(t.roles[r]) === head(w)));
  if (!near) return { guess: null, why: "nothing told has the same participants" };
  const p = handed(gary, [system([`Someone did this: “${near.pred}”.`, `The question is whether that can count as “${asked.pred}” here.`, `Participants: ${roles.map(([r, w]) => asked.says?.[r] ?? w).join(", ")}.`, "Answer with one word: yes, maybe or no."]), { role: "user", content: `Can “${near.pred}” count as “${asked.pred}” here?` }]);
  if (p.refused) return { guess: null, why: `Gary refused the prompt: ${p.refused.join(", ")}` };
  const reply = await model(p.messages).catch(() => null), addr = `mouth:think:${near.pred}:${asked.pred}`;
  const offered = log(P, h, "mouth_offered", addr, { kind: "thought", near: near.pred, asked: asked.pred, reply });
  const likes = head(reply).startsWith("yes") || head(reply).startsWith("maybe"), tied = likes ? await tie(near.pred, asked.pred) : null;
  const passes = likes && !!tied, why = !likes ? "the model did not think so" : tied ? `also tied by ${tied}` : "only the model ties them";
  const checked = log(P, h, "mouth_checked", addr, { passes, why }, offered ? [offered] : []);
  if (!passes) return { guess: null, why };
  const guess = { text: `When you ask whether they “${asked.pred}” it: you told me “${near.sentence ?? near.pred}”. Do you count that as the same?`, from: tied };
  log(P, h, "mouth_said", addr, { text: guess.text, by: "system", guess: true }, checked ? [checked] : []);
  return { guess, why, near: near.pred };
}

#!/usr/bin/env node
// ignorance-run.mjs — the ratchet (answer-level). For each regression: feed the premises to the live chat,
// ask the question, PASS if the reply states the expected answer; for a gap entry, PASS if the reply is an
// honest typed gap (not a confident wrong answer). A FAIL is the measured worklist.  Server:
//   node ~/nexus/the-fold/bin/chat.mjs   (127.0.0.1:4861)
// (The ignorance HYPOTHESIS belongs to khora's question-void/void-hunt; this file only measures answers.)
import fs from 'node:fs';
const API = process.env.CHAT || 'http://127.0.0.1:4861';
const rows = JSON.parse(fs.readFileSync(new URL('./ignorance-regressions.json', import.meta.url), 'utf8'));
const post = async (path, body) => (await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
const GAP = /haven't|couldn'|cannot|didn'|doesn'|no source|not sure|nothing/i;
let pass = 0;
for (const t of rows) {
  let got = '', kind = '', ok = false;
  try {
    await post('/api/new', {});
    for (const p of t.premises ?? []) await post('/api/chat', { message: p });
    const r = await post('/api/chat', { message: t.question }); got = r.text ?? ''; kind = r.kind ?? '';
    ok = t.expect?.answer ? norm(got).includes(norm(t.expect.answer)) : (kind !== 'answer' || GAP.test(got));
  } catch (e) { got = 'ERROR ' + e.message; }
  if (ok) pass += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${t.name.padEnd(14)} ${kind ? '[' + kind + '] ' : ''}${norm(got).slice(0, 92)}`);
}
console.log(`\n${pass}/${rows.length} pass`);

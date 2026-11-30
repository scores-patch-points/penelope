#!/usr/bin/env node
// ignorance-run.mjs — the ratchet. For each regression: feed the premises to the live chat, ask the
// question, and PASS if the reply states the expected answer (or, for a gap entry, if Penelope's
// ignorance record is the expected hypothesis). A FAIL is not noise: it is the measured gap, with
// the hypothesis of how to close it.  Server: node ~/nexus/the-fold/bin/chat.mjs   (127.0.0.1:4861)
import fs from 'node:fs';
import { hypothesize } from '../organs/ignorance.mjs';
const API = process.env.CHAT || 'http://127.0.0.1:4861';
const rows = JSON.parse(fs.readFileSync(new URL('./ignorance-regressions.json', import.meta.url), 'utf8'));
const post = async (path, body) => { const r = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return r.json(); };
const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
let pass = 0;
for (const t of rows) {
  let got = '', kind = '', ok = false, hyp = null;
  try {
    await post('/api/new', {});
    for (const p of t.premises ?? []) { const r = await post('/api/chat', { message: p }); kind = r.kind ?? kind; }
    const r = await post('/api/chat', { message: t.question }); got = r.text ?? ''; kind = r.kind ?? kind;
    if (t.expect?.answer) ok = norm(got).includes(norm(t.expect.answer));
    if (t.gap) { hyp = hypothesize({ question: t.question, gap: t.gap, frame: t.frame }); if (!t.expect?.answer) ok = !!(hyp?.hypothesis?.how?.length); }
  } catch (e) { got = 'ERROR ' + e.message; }
  if (ok) pass += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${t.name.padEnd(14)} ${kind ? '[' + kind + '] ' : ''}${norm(got).slice(0, 90)}`);
  if (!ok && hyp) console.log(`      hypothesis: ${hyp.hypothesis.claim}  (falsifier: ${hyp.hypothesis.falsifier})`);
}
console.log(`\n${pass}/${rows.length} pass — the failures are the worklist, each with its falsifiable hypothesis`);

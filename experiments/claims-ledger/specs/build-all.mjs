import fs from 'node:fs';
import { buildRow, glauca, linesOf, trim300, ROOT } from '/home/user/penelope/experiments/claims-ledger/extract-helpers.mjs';
const here = new URL('.', import.meta.url).pathname;
const rows = []; let bad = 0;
for (const f of fs.readdirSync(here).filter((x) => /^[ko]\d+\.mjs$/.test(x)).sort()) { // regex-ok: spec file names
  const mod = await import(here + f);
  for (const r of mod.rows) { try { rows.push(buildRow({ repo: mod.repo, ...r }, mod.aliases)); } catch (e) { bad++; console.error(f, e.message); } }
}
// ---- GLAUCA
const G = 'penelope/GLAUCA-EOT.md';
const ents = glauca(ROOT + '/' + G); const byLine = new Map(ents.map((e) => [e.line, e]));
const firstLineOf = {}; for (const e of ents) firstLineOf[e.id] ??= e.line;
const gid = (e) => (firstLineOf[e.id] === e.line ? e.id : `${e.id}@${e.line}`);
const idAt = (key) => { const [id, ln] = key.split('@'); const e = byLine.get(Number(ln)); if (!e || e.id !== id) throw new Error('no entry ' + key); return e; };
const dateRe = /\((\d{4}-\d{2}-\d{2})\)\s*$/; // regex-ok: date in the entry heading format
for (const line of fs.readFileSync(here + 'gl-labels.txt', 'utf8').trim().split('\n')) {
  const [key, out, kind, sc, pre, rev, n, note, , vline, vw] = line.split('|');
  try {
    const e = idAt(key); const F = e.fields; const law = F.law || F.claim || F.measured; const fc = F['falsifying control'];
    if (!law) throw new Error('no law ' + key);
    const all = Object.values(F).map((x) => x.text).join(' ') + ' ' + e.title;
    if (n && !all.includes(n)) throw new Error(`${key}: numbers not verbatim: ${n}`);
    let vsrc, vwords;
    if (vline) { const t = linesOf(G)[Number(vline) - 1]; if (!t.includes(vw)) throw new Error(`${key}: vw not at ${vline}`); vsrc = `${G}:${vline}`; vwords = vw; }
    else if (F.status) { vsrc = `${G}:${F.status.line}`; vwords = F.status.text.length > 160 ? F.status.text.slice(0, 159) + '…' : F.status.text; }
    else { vsrc = `${G}:${e.line}`; vwords = e.title.length > 160 ? e.title.slice(0, 159) + '…' : e.title; }
    const revE = rev ? ents.filter((x) => x.id === rev).pop() : null; if (rev && !revE) throw new Error('rev missing ' + rev);
    rows.push({ id: gid(e), repo: 'penelope', source: `${G}:${law.line}`, date: (dateRe.exec(e.title) || [])[1] || null, round: null,
      claim: trim300(law.text), falsifier: fc ? trim300(fc.text) : null, falsifier_source: fc ? `${G}:${fc.line}` : null,
      claim_stated_before_run: pre === 'T', falsifier_stated_before_run: fc ? false : null,
      split: sc === 'test-suite' ? 'unit tests and mutants (no data split)' : null, reader_split_class: sc,
      verdict_source: vsrc, verdict_words: vwords, numbers: n || null, reader_outcome: out, reader_claim_kind: kind,
      revised_by: revE ? gid(revE) : null, deviations: null, reader_note: note || null });
  } catch (err) { bad++; console.error(err.message); }
}
// ---- BRIEF (claim and result from the generated brief line; the fuller result cell and the stamp from the ledger row)
const B = 'penelope/BRIEF.md', LG = 'penelope/experiments/zero-overlap/LEDGER.md';
const bl = linesOf(B), ll = linesOf(LG);
const refused = new Set(bl.slice(bl.findIndex((t) => t.startsWith('## Tried and refused'))).map((t) => (/^- #(\d+) /.exec(t) || [])[1]).filter(Boolean)); // regex-ok: list item format
const labels = Object.fromEntries(fs.readFileSync(here + 'brief-labels.txt', 'utf8').trim().split('\n').map((t) => { const p = t.split('|'); return [p[0], p]; }));
const SC = { 'HELD-OUT': 'held-out', 'FRESH': 'fresh', 'DEV': 'dev', 'REUSED': 'reused', 'EXPLORATORY': 'exploratory', 'HELD-OUT + DEV': 'held-out+dev', 'FRESH + DEV': 'fresh+dev', 'REUSED + DEV': 'dev+reused', 'DEV + REUSED': 'dev+reused' };
for (const [i, t] of bl.entries()) {
  const m = /^- #(\d+) \[([^\]]+)\] (.*) → (.*)$/.exec(t); if (!m) continue; // regex-ok: the brief's generated row format
  const [, num, label, claim, result] = m; const lab = labels[num]; if (!lab) { bad++; console.error('no label for brief row', num); continue; }
  const li = ll.findIndex((x) => x.startsWith(`| ${num} |`)); const cells = li >= 0 ? ll[li].split('|').map((x) => x.trim()) : [];
  const rev = (lab.find((x) => x.startsWith('rev=')) || '').slice(4) || null; const note = lab.slice(3).filter((x) => !x.startsWith('rev=')).join(' ');
  if (!(label in SC)) { bad++; console.error('split label', label); continue; }
  rows.push({ id: `BRIEF:${num}`, repo: 'penelope', source: `${B}:${i + 1}`, date: null, round: null, claim: trim300(claim), falsifier: null, falsifier_source: null,
    claim_stated_before_run: null, falsifier_stated_before_run: null, split: `${label} · stamp ${cells[6] || 'unknown'}`, reader_split_class: SC[label],
    verdict_source: `${B}:${i + 1}`, verdict_words: trim300(result), numbers: cells[3] ? trim300(cells[3]) : null, reader_outcome: lab[1], reader_claim_kind: lab[2],
    revised_by: rev, deviations: null, reader_note: [note, refused.has(num) ? 'listed under "Tried and refused"' : '', li >= 0 ? `full row: ${LG}:${li + 1}` : ''].filter(Boolean).join('; ') || null });
}
if (bad) { console.error(bad + ' failures'); process.exit(1); }
const out = process.argv[2]; fs.writeFileSync(out, rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); console.log(rows.length, 'rows ->', out);

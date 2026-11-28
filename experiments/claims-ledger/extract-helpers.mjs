#!/usr/bin/env node
// extract-helpers.mjs: the helpers the reading agent used to build ledger.jsonl.
// They locate STRUCTURE IN THE FILE FORMAT only (headings, bold hypothesis markers, list
// field names, table pipes) and copy text verbatim by line number. They decide nothing
// about what a sentence claims: every reader_* field was assigned by the agent reading.
//
//   node extract-helpers.mjs markers <file.md> [...]     candidate hypothesis and verdict lines, with line numbers
//   node extract-helpers.mjs glauca <GLAUCA-EOT.md>      one JSON object per entry: id, title, date, field -> {line, text}
//   node extract-helpers.mjs build <out.jsonl> <spec.mjs> [...]   build ledger rows from quote specs (see below)
//   node extract-helpers.mjs validate <ledger.jsonl>     every line parses, ids unique, every path:line exists
//
// A quote spec is "ALIAS:start-end|from|to": the lines start..end of the aliased file, each
// trimmed and joined by one space; then the span from the first occurrence of `from` to the end
// of the first later occurrence of `to` (both optional). The text is therefore always the
// file's own words. A quote longer than 300 characters is cut at 299 and given an ellipsis.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const ROOT = process.env.LEDGER_ROOT || '/home/user'; // sibling checkouts sit beside each other here
const cache = new Map();
export function linesOf(rel) {
  if (!cache.has(rel)) cache.set(rel, fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n'));
  return cache.get(rel);
}
export function trim300(s) { return s.length > 300 ? s.slice(0, 299) + '…' : s; }

export function joined(rel, s, e) {
  const L = linesOf(rel);
  if (s < 1 || e > L.length || e < s) throw new Error(`line range ${s}-${e} outside ${rel} (${L.length} lines)`);
  return L.slice(s - 1, e).map((x) => x.trim()).filter(Boolean).join(' ');
}

export function quote(spec, aliases) {
  const [loc, from, to] = spec.split('|');
  const i = loc.indexOf(':');
  const alias = loc.slice(0, i);
  const rel = aliases[alias];
  if (!rel) throw new Error(`unknown alias ${alias} in ${spec}`);
  const [s, e] = loc.slice(i + 1).split('-').map(Number);
  let text = joined(rel, s, e || s);
  if (from) {
    const a = text.indexOf(from);
    if (a < 0) throw new Error(`"${from}" not found at ${spec}`);
    text = text.slice(a);
  }
  if (to) {
    const b = text.indexOf(to, from ? from.length - 1 : 0);
    if (b < 0) throw new Error(`"${to}" not found at ${spec}`);
    text = text.slice(0, b + to.length);
  }
  return { rel, line: s, end: e || s, text };
}

// A literal the agent typed must be present, word for word, in the cited lines.
function mustContain(lit, rel, s, e, what, id) {
  const hay = joined(rel, s, e);
  if (!hay.includes(lit)) throw new Error(`${id}: ${what} "${lit}" is not verbatim in ${rel}:${s}-${e}`);
}

export function buildRow(r, aliases) {
  const c = quote(r.c, aliases);
  const f = r.f ? quote(r.f, aliases) : null;
  const v = r.v ? quote(r.v, aliases) : null;
  if (r.vw) mustContain(r.vw, v.rel, v.line, v.end, 'verdict_words', r.id);
  if (r.n) {
    const nr = r.nr ? quote(r.nr, aliases) : v;
    for (const part of r.n.split(' … ')) mustContain(part, nr.rel, nr.line, nr.end, 'numbers', r.id);
  }
  let deviations = null;
  if (r.dev) { const d = quote(r.dev, aliases); deviations = `${trim300(d.text)} (${d.rel}:${d.line})`; }
  return {
    id: r.id,
    repo: r.repo,
    source: `${c.rel}:${c.line}`,
    date: r.date ?? null,
    round: r.round ?? null,
    claim: trim300(c.text),
    falsifier: f ? trim300(f.text) : null,
    falsifier_source: f ? `${f.rel}:${f.line}` : null,
    claim_stated_before_run: r.prereg ?? null,
    falsifier_stated_before_run: r.pre ?? null,
    split: r.split ?? null,
    reader_split_class: r.sc ?? 'none',
    verdict_source: v ? `${v.rel}:${v.line}` : null,
    verdict_words: r.vw ?? null,
    numbers: r.n ?? null,
    reader_outcome: r.out,
    reader_claim_kind: r.kind,
    revised_by: r.rev ?? null,
    deviations,
    reader_note: r.note ?? null,
  };
}

const OUTCOMES = new Set(['survived', 'falsified', 'inconclusive', 'not_run', 'unknown']);

export function validate(file) {
  const ids = new Set(); const problems = []; let n = 0;
  for (const [i, line] of fs.readFileSync(file, 'utf8').split('\n').entries()) {
    if (!line.trim()) continue;
    let o; try { o = JSON.parse(line); } catch { problems.push(`line ${i + 1}: does not parse`); continue; }
    n++;
    if (ids.has(o.id)) problems.push(`duplicate id ${o.id}`); ids.add(o.id);
    if (!OUTCOMES.has(o.reader_outcome)) problems.push(`${o.id}: outcome ${o.reader_outcome}`);
    for (const k of ['source', 'verdict_source', 'falsifier_source']) {
      if (o[k] == null) { if (k === 'source') problems.push(`${o.id}: no source`); continue; }
      const j = o[k].lastIndexOf(':'); const rel = o[k].slice(0, j); const ln = Number(o[k].slice(j + 1));
      if (!fs.existsSync(path.join(ROOT, rel))) { problems.push(`${o.id}: ${k} path missing ${rel}`); continue; }
      if (!(ln >= 1 && ln <= linesOf(rel).length)) problems.push(`${o.id}: ${k} line ${ln} outside ${rel}`);
    }
    for (const k of ['claim', 'falsifier']) if (o[k] && o[k].length > 300) problems.push(`${o.id}: ${k} longer than 300`);
  }
  return { rows: n, unique: ids.size, problems, ids };
}

// File-format markers only: headings, bold lead-ins, "- H1," / "H1." list items, table rows that open with a label.
const MARK = /^(#{1,4} |- \*\*|\*\*|- [A-Z]{1,2}[0-9]+[a-z]?[.,:) ]|[A-Z]{1,2}[0-9]+[a-z]?[.,:)] |\| *\**[A-Z][0-9])/; // regex-ok: markdown structure of the record files, not language
export function markers(file) {
  return fs.readFileSync(file, 'utf8').split('\n').map((t, i) => [i + 1, t]).filter(([, t]) => MARK.test(t));
}

// GLAUCA-EOT.md: "### GL-XX-NN — title (date)" then "- field: text" items (continuation lines indented).
export function glauca(file) {
  const L = fs.readFileSync(file, 'utf8').split('\n'); const out = []; let cur = null; let fld = null;
  const head = /^### (GL-[A-Z0-9]+-[0-9A-Za-z.]+)\s+\S\s+(.*)$/; // regex-ok: entry heading format
  const item = /^- ([a-z][a-z ]{1,30}):\s?(.*)$/;                 // regex-ok: field-name format
  for (const [i, t] of L.entries()) {
    const h = head.exec(t);
    if (h) { cur = { id: h[1], line: i + 1, title: h[2], fields: {} }; out.push(cur); fld = null; continue; }
    if (t.startsWith('## ') || t.startsWith('### ')) { cur = null; fld = null; continue; }
    if (!cur) continue;
    const m = item.exec(t);
    if (m) { fld = { line: i + 1, end: i + 1, text: m[2].trim() }; cur.fields[m[1]] = cur.fields[m[1]] || fld; if (cur.fields[m[1]] !== fld) fld = null; continue; }
    if (fld && t.trim() && !t.startsWith('- ')) { fld.text += ' ' + t.trim(); fld.end = i + 1; } else if (!t.trim()) fld = null;
  }
  return out;
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'markers') {
    for (const f of args) { console.log(`== ${f}`); for (const [n, t] of markers(f)) console.log(`${n}\t${t.slice(0, 160)}`); }
  } else if (cmd === 'glauca') {
    for (const e of glauca(args[0])) console.log(JSON.stringify(e));
  } else if (cmd === 'build') {
    const [out, ...specs] = args; const rows = []; let bad = 0;
    for (const s of specs) {
      const mod = await import(pathToFileURL(path.resolve(s)).href);
      for (const r of mod.rows) {
        try { rows.push(buildRow({ repo: mod.repo, ...r }, mod.aliases)); } catch (e) { bad++; console.error(String(e.message)); }
      }
    }
    if (bad) { console.error(`${bad} rows failed; nothing written`); process.exit(1); }
    fs.writeFileSync(out, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    console.log(`${rows.length} rows -> ${out}`);
  } else if (cmd === 'validate') {
    const r = validate(args[0]);
    console.log(`rows ${r.rows}, unique ids ${r.unique}, problems ${r.problems.length}`);
    for (const p of r.problems) console.log('  ' + p);
    process.exit(r.problems.length ? 1 : 0);
  } else console.log('usage: markers | glauca | build | validate (see the head of this file)');
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();

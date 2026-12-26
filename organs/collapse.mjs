#!/usr/bin/env node
// penelope/organs/collapse.mjs — run her nine assertions over one instance's log. The log is the only interface: a reader (Panini) wrote the rival readings there,
// and this appends what she asserts about them through her one writer (weave-mark.mjs). Nothing is removed.
//   node organs/collapse.mjs [--log khora] [--for penelope]
// Handed in, with no default here: PENELOPE_KIT (a module exporting `undecided`), PHAROS_LIB (the log library) and PENELOPE_PHAROS_JSON ({ sha256 }, the bytes it must be; or pharos.json in this checkout),
// PHAROS (the instance's log folder, read by the pharos library).
import { openLoom, marks } from "./weave-mark.mjs";
import { assertReadings, openReadings } from "./readings.mjs";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const fail = (why) => { console.error(`penelope refused: ${why}`); process.exit(2); };
if (!process.env.PHAROS) fail("set PHAROS to the instance's log folder");
const loom = await openLoom();
if (!loom.on) fail(loom.why);
const log = arg("log", "khora"), forWhom = arg("for", "penelope"), entries = marks({ log });
if (!entries.some((e) => e.kind === "reading")) { console.log(JSON.stringify({ log, forWhom, sentences: 0, note: "no rival readings on this log" })); process.exit(0); }
const out = assertReadings({ log, entries, forWhom });
const stands = openReadings(marks({ log }), { forWhom }).reduce((a, x) => ((a[x.standing] = (a[x.standing] ?? 0) + 1), a), {});
console.log(JSON.stringify({ log, forWhom, asserted: out.written, refused: out.refused.length, stands }));
if (out.refused.length) process.exit(1);

#!/usr/bin/env node
// step.mjs: PENELOPE'S STEP IN THE FROZEN READING CHECK. The reader leaves its reads of a fixed set of texts on a log (`panini.frozen_read`); she puts each parsed sentence into a meaning record and
// writes it again in its own language, asking the reader for both on the log (organs/say-eot.mjs askBy), and writes `penelope.frozen_probe` { read, probe: "say", value: blob }, one for each read
// that asks for it and has no answer. While the reader still owes an answer she writes nothing for that read: the hub has the reader answer (chain/saying-read.mjs <logdir> words) and starts her
// again. She loads no other part.
//   node eval/frozen/step.mjs <logdir>          prints { penelope: "say", wrote, waiting }          env: PHAROS_LIB (the log library's module), KHORA_PRIORS_DIR (the grammar files); no default
import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url"; import { pharos as P } from "../../organs/outside.mjs"; import { askBy, loadWriter, recordOf, write } from "../../organs/say-eot.mjs";
const dir = process.argv[2]; if (!dir || !process.env.PHAROS_LIB || !process.env.KHORA_PRIORS_DIR) { console.error("refused: set PHAROS_LIB and KHORA_PRIORS_DIR, and name the log's folder"); process.exit(2); }
const KIND = "penelope.frozen_probe", h = P.open("khora", { dir: path.resolve(dir), writer: "penelope", members: false }), all = P.entries(h), json = (b) => JSON.parse(P.getBlob(h, b).toString("utf8"));
if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: "EVA·Figure" } });
let commit = null; try { commit = execFileSync("git", ["-C", path.dirname(fileURLToPath(import.meta.url)), "rev-parse", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { /* not a checkout with git: the entry names no commit */ }
const done = new Set(all.filter((e) => e.kind === KIND).map((e) => e.body.read)), threw = (x) => ({ threw: x?.name ?? "Error", message: String(x?.message ?? x) }); let wrote = 0, waiting = 0;
for (const e of all) { if (e.kind !== "panini.frozen_read" || !e.body.wanted.includes("say") || done.has(e.id)) continue; const owed = askBy({ P, h, saying: e.id }); let value;
  try { const code = json(e.body.records)[0]?.language ?? e.body.language, W = await loadWriter(code);
    if (W.gap) value = { gap: W.gap };
    else { value = []; for (const s of json(e.body.parse)) { if (!s.rows?.length) continue; try { value.push(await write(await recordOf(s.rows, { text: s.text, language: code }), W)); } catch (x) { if (!x.pending) value.push(threw(x)); } } }
  } catch (x) { value = { ...threw(x), code: x?.code ?? null }; }
  if (owed()) { waiting += owed(); continue; }
  P.weave(h, { cell: "EVA·Figure", kind: KIND, addr: `frozen:${e.body.id}:say`, of: [e.id], body: { read: e.id, probe: "say", commit, value: P.putBlob(h, Buffer.from(JSON.stringify(value))) } }); wrote++; }
console.log(JSON.stringify({ penelope: "say", wrote, waiting }));

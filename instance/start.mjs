#!/usr/bin/env node
// what penelope must have done with the start's one sentence, read off the log
const told = (o) => { console.log(JSON.stringify(o)); process.exit(0); }, must = (ok, why) => { if (!ok) throw new Error(why); };
const P = await import(process.env.PHAROS_LIB), dir = process.env.STARTED_CHAIN, saying = process.env.STARTED_SAYING, source = process.env.STARTED_SOURCE, stopped = process.env.STARTED_STOPPED || null;
const h = P.open("khora", { dir, writer: "start", members: false }), entries = P.entries(h); must(saying, "no sentence was said");
const s = entries.filter((e) => e.kind === "belief_state").at(-1); must(s && entries.some((e) => e.kind === "penelope.said" && e.body.saying === saying), stopped ?? "she landed no belief, or had no reply");
told({ said: `told once: "${s.body.to}"` });

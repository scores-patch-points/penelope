// penelope/organs/given.mjs — FOR TESTS ONLY. penelope holds no log library, kernel or priors (outside.mjs). A test that reaches for one that was not handed
// in is SKIPPED with its name; with it handed in (an environment variable, no default) the same test runs. Nothing here stands in for another repo's work.
import { test as nodeTest } from "node:test";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { NotGiven } from "./outside.mjs";

let running = false;
// what a test file holds in place of a library it was not given: it can be named while the file loads, and refuses when a running test calls it
const absent = (name) => new Proxy(function () {}, {
  get: (_, member) => (member === "then" ? undefined : absent(name)),
  apply: () => { if (running) throw new NotGiven(name, `set ${name} to run this test`); return absent(name); },
});

export function test(name, options, fn) {
  if (typeof options === "function") [fn, options] = [options, {}];
  return nodeTest(name, options, async (t) => {
    running = true;
    try { await fn(t); } catch (e) { if (e?.code !== "NOT_GIVEN") throw e; t.skip(e.message); }
  });
}

const url = (at) => (at.startsWith("file:") ? at : pathToFileURL(path.resolve(at)).href);
/** the module an environment variable names, or one beside it in the same library (beside: "./writers.mjs") */
export async function handed(name, beside = null) {
  const at = process.env[name];
  if (!at) return absent(name);
  return import(beside ? new URL(beside, url(at)).href : url(at));
}

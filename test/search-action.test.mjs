import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFile } from "node:fs/promises";

// "Search transcripts" is a Paseo action on 0.20+ (addAction): it shows in Settings → Shortcuts with no default key,
// so the user can give it one, and its Command Center row runs the action. Older Paseo keeps the plain row.
async function load() {
  const built = await build({ entryPoints: ["client/search-action.ts"], bundle: true, write: false, platform: "node", format: "cjs" });
  const m = { exports: {} };
  new Function("module", "exports", built.outputFiles[0].text)(m, m.exports);
  return m.exports;
}
function host(withActions) {
  const calls = [];
  const add = kind => value => { const r = { kind, value, live: true }; calls.push(r); return () => { r.live = false; }; };
  const h = { addCommandCenterItem: add("item") };
  if (withActions) { h.addAction = add("action"); h.addKeybinding = add("binding"); }
  return { h, calls };
}

test("on Paseo 0.20+ the search is an action with no default key, and its Command Center row runs it", async () => {
  const { contributeSearchCommand } = await load();
  const { h, calls } = host(true);
  const opened = [];
  const stop = contributeSearchCommand(h, "search");
  const action = calls.find(c => c.kind === "action").value;
  assert.equal(action.id, "search-transcripts");
  assert.equal(action.title, "Search all session transcripts");
  assert.equal(action.context, "global");
  assert.equal(calls.filter(c => c.kind === "binding").length, 0, "no default key: the user picks one in Settings → Shortcuts");
  const item = calls.find(c => c.kind === "item").value;
  assert.deepEqual([item.id, item.action, "title" in item, "onSelect" in item], ["search-transcripts", "search-transcripts", false, false]);
  assert.ok(item.keywords.includes("transcript"));
  action.run({ openScreen: t => opened.push(t) });
  assert.deepEqual(opened, [{ screenId: "search" }]);
  stop();
  assert.ok(calls.every(c => !c.live), "cleanup removes the row and the action");
});

test("older Paseo keeps the plain Command Center row", async () => {
  const { contributeSearchCommand } = await load();
  const { h, calls } = host(false);
  const opened = [];
  contributeSearchCommand(h, "search");
  assert.deepEqual(calls.map(c => c.kind), ["item"]);
  const item = calls[0].value;
  assert.equal(item.title, "Search all session transcripts");
  item.onSelect({ openScreen: t => opened.push(t) });
  assert.deepEqual(opened, [{ screenId: "search" }]);
});

test("the entry registers the search through contributeSearchCommand", async () => {
  const entry = await readFile("index.client.tsx", "utf8");
  assert.match(entry, /contributeSearchCommand\(client, SEARCH_SCREEN\)/);
  assert.doesNotMatch(entry, /id: "search-transcripts"/);
});

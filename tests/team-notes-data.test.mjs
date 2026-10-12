import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { createDashboardDemo } from "../scripts/dashboard-demo-data.mjs";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const bundle = await build({ entryPoints: ["src/features/team-notes/notesData.ts"], bundle: true, write: false, platform: "node", format: "esm" });
const { parseNoteAmount, readTeamNotes, summarizeNotes } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
test("note money uses exact minor units and keeps IDR and SAR separate", () => {
  assert.equal(parseNoteAmount("50.25"), 5025);
  assert.equal(parseNoteAmount("100000"), 10000000);
  const notes = readTeamNotes({ notes: createDashboardDemo("2026-10-12").notes });
  assert.deepEqual(summarizeNotes(notes), { IDR: { incoming: 100000000, outgoing: 15000000 }, SAR: { incoming: 50000, outgoing: 17525 } });
  assert.equal(notes.find(note => note.id === "note-other").transactions.length, 0);
});
test("invalid amounts and incomplete note responses do not silently become zero", () => {
  for (const value of ["0", "-1", "1,000", "1.234", "NaN", "1e6", "", "100000000000000"]) assert.throws(() => parseNoteAmount(value));
  assert.throws(() => readTeamNotes({}));
  const input = createDashboardDemo("2026-10-12"); input.notes[0].transactions[0].currency = "USD";
  assert.throws(() => readTeamNotes({ notes: input.notes }));
});

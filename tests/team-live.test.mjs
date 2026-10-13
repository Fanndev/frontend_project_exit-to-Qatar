import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const bundle = await build({
  entryPoints: ["src/features/team-notes/teamData.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
});
const {
  reportInput,
  noteInput,
  reportQuery,
  readPage,
  readReport,
  readStaffNote,
  readCount,
  mergeNotes,
} = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`
);
const report = {
  id: "report-1",
  title: "Laporan",
  body: "Kegiatan",
  report_date: "2026-10-12",
  package_label: "Qatar",
  author: null,
  author_name: "Staff",
  created_at: "2026-10-12T10:00:00Z",
};
const note = {
  id: "note-1",
  title: "Catatan",
  body: "Air minum",
  sender: 1,
  sender_name: "Admin",
  recipient: 2,
  recipient_name: "Staff",
  sent_at: "2026-10-12T10:00:00Z",
  read_at: null,
};
test("reports trim, restrict payload, validate limits and real calendar dates", () => {
  assert.deepEqual(reportInput({ ...report, title: " Judul ", author: 99 }), {
    title: "Judul",
    body: "Kegiatan",
    report_date: "2026-10-12",
    package_label: "Qatar",
  });
  for (const patch of [
    { title: " " },
    { title: "x".repeat(121) },
    { body: " " },
    { body: "x".repeat(8001) },
    { package_label: "x".repeat(121) },
    { report_date: "2026-02-30" },
    { report_date: "invalid" },
  ])
    assert.throws(() => reportInput({ ...report, ...patch }));
  assert.equal(
    reportInput({
      ...report,
      title: "x".repeat(120),
      body: "x".repeat(8000),
      package_label: "x".repeat(120),
      report_date: "2028-02-29",
    }).body.length,
    8000,
  );
});
test("notes require one positive real account ID, trimmed content and no task workflow payload", () => {
  assert.deepEqual(
    noteInput({ ...note, title: " Note ", deadline: "2026-12-01" }),
    { title: "Note", body: "Air minum", recipient: 2 },
  );
  for (const patch of [
    { recipient: 0 },
    { recipient: 1.5 },
    { title: " " },
    { body: " " },
    { title: "x".repeat(121) },
    { body: "x".repeat(1001) },
  ])
    assert.throws(() => noteInput({ ...note, ...patch }));
});
test("queries omit blank filters and staff author filter; invalid ranges rejected", () => {
  assert.deepEqual(
    reportQuery(
      { search: " air ", date_from: "", date_to: "", author_id: "4", page: 2 },
      "staff",
    ),
    { search: "air", page: 2, page_size: 12 },
  );
  assert.equal(reportQuery({ author_id: "4", page: 1 }, "admin").author_id, 4);
  assert.throws(() =>
    reportQuery(
      { date_from: "2026-10-12", date_to: "2026-10-01", page: 1 },
      "admin",
    ),
  );
});
test("malformed envelopes and counts fail instead of becoming successful empty data", () => {
  for (const value of [
    {},
    { status: false, data: [] },
    { status: true, data: [], pagination: { count: 0, num_pages: 0 } },
  ])
    assert.throws(() => readPage(value, readReport));
  assert.equal(
    readPage(
      {
        status: true,
        data: [report],
        pagination: { count: 30, num_pages: 3, next: "next", previous: null },
      },
      readReport,
    ).count,
    30,
  );
  assert.equal(readReport(report).author, null);
  assert.throws(() => readStaffNote({ ...note, read_at: "not a date" }));
  for (const value of [
    {},
    { status: true, data: { unread_count: -1 } },
    { status: true, data: { unread_count: "0" } },
  ])
    assert.throws(() => readCount(value));
  assert.equal(readCount({ status: true, data: { unread_count: 0 } }), 0);
});
test("stale list response never reverts confirmed read or decreases it a second time", () => {
  const confirmed = { ...note, read_at: "2026-10-12T11:00:00Z" };
  assert.equal(
    mergeNotes({ [note.id]: confirmed }, [note])[note.id].read_at,
    confirmed.read_at,
  );
  assert.equal(mergeNotes({}, [note])[note.id].read_at, null);
});

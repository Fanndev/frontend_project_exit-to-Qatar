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
const data = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`
);
const legacy = {
  id: "saved-1",
  title: "Catatan",
  body: "Isi",
  report_date: "2026-10-01",
  package_label: "Visa by name only",
  author: 2,
  author_name: "Staff",
  created_at: "2026-10-03T08:00:00Z",
};

test("combined filters use official package/type and never send author for Staff", () => {
  const input = {
    page: 3,
    search: " air ",
    package_id: "12",
    report_type: "hotel",
    author_id: "2",
    date_from: "2026-10-01",
    date_to: "2026-10-15",
  };
  assert.deepEqual(data.reportQuery(input, "admin"), {
    page: 3,
    page_size: 12,
    search: "air",
    package_id: 12,
    report_type: "hotel",
    author_id: 2,
    date_from: "2026-10-01",
    date_to: "2026-10-15",
  });
  assert.equal(data.reportQuery(input, "staff").author_id, undefined);
  for (const patch of [
    { package_id: "0" },
    { package_id: "NaN" },
    { report_type: "guessed" },
    { date_from: "2026-10-30", date_to: "2026-10-01" },
  ]) {
    assert.throws(() => data.reportQuery({ ...input, ...patch }, "admin"));
  }
});

test("structured report metadata and frozen content survive parsing, legacy is not inferred from name", () => {
  const structured = {
    ...legacy,
    report_type: "hotel",
    package: 12,
    schema_version: 1,
    report_data: { hotel: "Ajwa Al Hutaim", rooms: [] },
    context_snapshot: { package: { name: "Saved" } },
    source_snapshot: {},
    result: { people_count: 0 },
  };
  assert.deepEqual(data.readReport(structured), structured);
  assert.equal(data.readReport(legacy).report_type, undefined);
  assert.equal(data.readReport(legacy).report_date, "2026-10-01");
  for (const patch of [
    { report_type: "fake" },
    { schema_version: 9 },
    { report_data: [] },
    { package: 0 },
  ])
    assert.throws(() => data.readReport({ ...structured, ...patch }));
});

test("URL restores only list filters and role-safe author while malformed pages start at one", () => {
  const params = new URLSearchParams(
    "view=team&tab=notes&search=air&package_id=12&report_type=hotel&author_id=2&page=4&report=saved-1",
  );
  assert.deepEqual(data.readReportFilters(params, "admin"), {
    page: 4,
    search: "air",
    package_id: "12",
    report_type: "hotel",
    author_id: "2",
  });
  assert.equal(data.readReportFilters(params, "staff").author_id, undefined);
  assert.equal(
    data.readReportFilters(new URLSearchParams("page=-4"), "staff").page,
    1,
  );
});

test("filter changes reset page, remove detail/editor, preserve unrelated route context", () => {
  const params = new URLSearchParams(
    "view=team&tab=notes&search=air&package_id=12&page=5&report=saved-1&compose=1",
  );
  const next = data.updateReportFilters(
    params,
    { report_type: "visa" },
    "admin",
  );
  assert.equal(next.get("page"), null);
  assert.equal(next.get("report"), null);
  assert.equal(next.get("compose"), null);
  assert.equal(next.get("search"), "air");
  assert.equal(next.get("package_id"), "12");
  assert.equal(next.get("view"), "team");
  assert.equal(params.get("page"), "5");
  assert.equal(
    data.updateReportFilters(next, { page: 2 }, "admin").get("page"),
    "2",
  );
});

test("reset clears all owned filters and navigation preserves the exact list context", () => {
  const params = new URLSearchParams(
    "view=team&tab=notes&search=air&package_id=12&report_type=hotel&author_id=2&date_from=2026-10-01&date_to=2026-10-15&page=3",
  );
  const detail = data.reportNavigation(params, "saved-2");
  assert.equal(detail.get("report"), "saved-2");
  assert.equal(detail.get("page"), "3");
  assert.equal(data.reportNavigation(detail).toString(), params.toString());
  const composer = data.reportNavigation(params, undefined, true);
  assert.equal(composer.get("compose"), "1");
  assert.equal(data.reportNavigation(composer).toString(), params.toString());
  assert.equal(
    data.resetReportFilters(params).toString(),
    "view=team&tab=notes",
  );
});

test("calendar date formatting does not shift report_date to a different day", () => {
  assert.match(data.reportDate("2026-10-01"), /1.*Okt.*2026/);
});

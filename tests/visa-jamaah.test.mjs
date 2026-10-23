import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
let model = {};
const path = "src/features/team-notes/visa/visaApi.ts";
if (existsSync(path)) {
  const compiled = await build({
    entryPoints: [path],
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
  });
  model = await import(
    "data:text/javascript;base64," +
      Buffer.from(compiled.outputFiles[0].text).toString("base64")
  );
}
const row = (id, extra = {}) => ({
  id,
  package: 9,
  full_name: "Jamaah " + id,
  service_type: "visa_only",
  status: "active",
  visa_status: "visa_processing",
  ...extra,
});
const envelope = (data, count = data.length, pages = 1) => ({
  status: true,
  data,
  pagination: { count, num_pages: pages },
});

test("Visa tabs distinguish official pending/issued/unknown and exclude cancelled, deleted and other services", () => {
  assert.equal(typeof model.classifyVisaJamaah, "function");
  const groups = model.classifyVisaJamaah([
    row(1),
    row(2, { visa_status: "visa_issued" }),
    row(3, { visa_status: null }),
    row(4, { status: "cancelled" }),
    row(5, { is_deleted: true }),
    row(6, { service_type: "full_package" }),
    row(7, { visa_status: "approved" }),
  ]);
  assert.deepEqual(
    groups.pending.map((r) => r.id),
    [1],
  );
  assert.deepEqual(
    groups.issued.map((r) => r.id),
    [2],
  );
  assert.deepEqual(
    groups.unknown.map((r) => r.id),
    [3, 7],
  );
});
test("Visa API reads all source pages with package constraint; no failed request becomes empty success", async () => {
  assert.equal(typeof model.createVisaApi, "function");
  const calls = [];
  const api = model.createVisaApi(async (method, url, data, params) => {
    calls.push({ method, url, params });
    return params.page === 1
      ? envelope([row(1)], 2, 2)
      : envelope([row(2)], 2, 2);
  });
  assert.deepEqual(
    (await api.list(9)).map((r) => r.id),
    [1, 2],
  );
  assert.deepEqual(
    calls.map((c) => c.params),
    [
      { package_id: 9, page: 1, page_size: 100 },
      { package_id: 9, page: 2, page_size: 100 },
    ],
  );
  await assert.rejects(
    model
      .createVisaApi(async () => {
        throw new Error("Offline");
      })
      .list(9),
    /Offline/,
  );
  await assert.rejects(
    model
      .createVisaApi(async () => envelope([row(1, { package: 10 })]))
      .list(9),
    /paket/,
  );
});
test("Visa edits send only editable jamaah fields, preserving status and report snapshots", async () => {
  assert.equal(typeof model.createVisaApi, "function");
  const calls = [];
  const api = model.createVisaApi(async (method, url, data) => {
    calls.push({ method, url, data });
    return { data: row(1, { full_name: "Nama baru" }) };
  });
  const saved = await api.update(9, 1, {
    full_name: " Nama baru ",
    passport_number: " DEMO-1 ",
    phone: "",
    visa_number: " DEMO-VISA ",
    author: 99,
    role: "admin",
    visa_status: "visa_issued",
  });
  assert.equal(saved.full_name, "Nama baru");
  assert.equal(calls[0].method, "patch");
  assert.equal(calls[0].url, "/v1/jamaah/1/");
  assert.deepEqual(
    [...calls[0].data.entries()],
    [
      ["full_name", "Nama baru"],
      ["passport_number", "DEMO-1"],
      ["phone", ""],
      ["visa_number", "DEMO-VISA"],
    ],
  );
});
test("Visa issuance uses existing endpoint with validated explicit dates/duration, never a report POST", async () => {
  assert.equal(typeof model.createVisaApi, "function");
  const calls = [];
  const api = model.createVisaApi(async (method, url, data) => {
    calls.push({ method, url, data });
    return { data: row(1, { visa_status: "visa_issued" }) };
  });
  await assert.rejects(api.issue(9, 1, "2026-02-30", "90"), /Tanggal/);
  await assert.rejects(api.issue(9, 1, "2026-10-21", "0"), /Durasi/);
  assert.equal(calls.length, 0);
  assert.equal(
    (await api.issue(9, 1, "2026-10-21", "90")).visa_status,
    "visa_issued",
  );
  assert.deepEqual(calls, [
    {
      method: "patch",
      url: "/v1/jamaah/1/visa-issued/",
      data: { departure_date: "2026-10-21", visa_days: 90 },
    },
  ]);
});

test("Invalid package IDs never cause a read or mutation request", async () => {
  let calls = 0;
  const api = model.createVisaApi(async () => {
    calls++;
    return { data: row(1) };
  });
  await assert.rejects(api.detail(0, 1), /ID/);
  await assert.rejects(api.update(0, 1, { full_name: "Nama" }), /ID/);
  await assert.rejects(api.issue(0, 1, "2026-10-21", "90"), /ID/);
  assert.equal(calls, 0);
});

test("Correcting a Visa report PATCHes the same ID with only deposits, notes and the conflict precondition", async () => {
  const calls = [];
  const saved = {
    id: "report-1",
    title: "Visa",
    body: "",
    report_date: "2026-10-21",
    package_label: "Paket Visa",
    author: 2,
    author_name: "Staff",
    created_at: "2026-10-21T01:00:00Z",
    report_type: "visa",
    schema_version: 2,
    package: 9,
    report_data: {
      passport_al_hatim: 15,
      passport_al_mudhef: 7,
      notes: "Koreksi",
    },
    context_snapshot: {},
    source_snapshot: {},
    result: {},
  };
  const api = model.createVisaApi(async (method, url, data) => {
    calls.push({ method, url, data });
    return { status: true, data: saved };
  });
  assert.equal(typeof api.correctReport, "function");
  const previous = {
    passport_al_hatim: 12,
    passport_al_mudhef: 7,
    notes: "Lama",
  };
  assert.equal(
    (
      await api.correctReport(
        "report-1",
        {
          passport_al_hatim: "15",
          passport_al_mudhef: "7",
          notes: "Koreksi",
          author: 99,
        },
        previous,
      )
    ).id,
    "report-1",
  );
  assert.deepEqual(calls, [
    {
      method: "patch",
      url: "/v1/admin/reports/team-reports/report-1/",
      data: {
        report_data: {
          passport_al_hatim: 15,
          passport_al_mudhef: 7,
          notes: "Koreksi",
        },
        previous_report_data: previous,
      },
    },
  ]);
  await assert.rejects(
    api.correctReport(
      "report-1",
      { passport_al_hatim: "", passport_al_mudhef: "0", notes: "" },
      previous,
    ),
  );
  assert.equal(calls.length, 1);
});

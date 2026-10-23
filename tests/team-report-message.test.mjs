import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
async function load(path) {
  if (!existsSync(path)) return {};
  const compiled = await build({
    entryPoints: [path],
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString("base64")}`
  );
}
const model = await load("src/features/team-notes/reportMessage.ts");
const downloads = await load("src/features/team-notes/reportDownloads.ts");
const team = await load("src/features/team-notes/teamData.ts");
const report = {
  id: "saved-1",
  title: "Judul server",
  body: "",
  package_label: "Qatar · Batch tersimpan",
  report_date: "2026-10-16",
  author: 2,
  author_name: "Staff tersimpan",
  created_at: "2026-10-16T01:00:00Z",
  schema_version: 1,
  report_type: "hotel",
  context_snapshot: { package: { departure_date: "2026-11-01" } },
  report_data: {
    hotel: "Ajwa Al Hutaim",
    rooms: [
      {
        number: "101",
        beds: 2,
        people: 3,
        names: ["Nama A", "Nama B", "Nama C"],
        notes: "Kamar pertama",
      },
      { number: "102", beds: 1, people: 1, names: ["Nama D"], notes: "" },
    ],
    notes: "Baris satu\nBaris dua",
  },
  source_snapshot: {},
  result: { room_count: 2, people_count: 4, bed_count: 3 },
};
test("Visa v2 snapshot parses and copies both saved passport deposits without a bus or false legacy narrative", () => {
  const saved = team.readReport({ ...report, package: 12, report_type: "visa", schema_version: 2,
    report_data: { passport_al_hatim: 12, passport_al_mudhef: 0, notes: "Setoran manual" },
    result: { pending_count: 30, unknown_count: 0 }, source_snapshot: { pending: [], unknown: [] } });
  const message = model.formatReportMessage(saved).text;
  for (const text of ["Al Hatim: 12 jamaah", "Al Mudhef: 0 jamaah", "Setoran manual", "Staff tersimpan"])
    assert.ok(message.includes(text), text);
  assert.ok(!message.includes("Bus:"));
  assert.ok(!message.includes("Versi laporan belum didukung"));
  assert.ok(!message.includes("Al Hatim: 30"));
});
test("Hotel whole and per-room copy retain saved context, numbering, people/beds and multiline notes", () => {
  const message = model.formatReportMessage(report);
  for (const text of [
    "Qatar · Batch tersimpan",
    "16 Okt 2026",
    "Staff tersimpan",
    "1. Nama A\n2. Nama B\n3. Nama C",
    "Kasur: 2",
    "Orang: 3",
    "Baris satu\nBaris dua",
  ])
    assert.ok(message.text.includes(text), text);
  assert.equal(message.parts.length, 2);
  assert.ok(message.parts[1].text.includes("Kamar 102"));
  assert.ok(message.parts[1].text.includes("Qatar · Batch tersimpan"));
  assert.ok(!message.parts[1].text.includes("Nama A"));
  assert.ok(message.parts[1].text.includes("1. Nama D"));
});
test("dated Hotel snapshot copies server rental/stay values per room without mixing other rooms", () => {
  const saved = team.readReport({ ...report, schema_version: 2, package: null,
    context_snapshot: { reference_date: "2026-01-11", timezone: "Asia/Riyadh" },
    report_data: { rooms: [
      { hotel: "Hotel Baru", number: "504", beds: 1, people: 2, added_people: 1,
        rental_start_date: "2026-01-01", rental_end_date: "2026-01-14",
        occupants: [{ name: "Lama", start_date: "2026-01-01", end_date: "2026-04-01", days_remaining: 80 },
          { name: "Baru", start_date: "2026-01-11", end_date: "2026-04-11", days_remaining: 90 }] },
      { hotel: "Hotel Lain", number: "505", beds: 2, people: 1, added_people: 1,
        rental_start_date: "2026-01-01", rental_end_date: "2026-02-01",
        occupants: [{ name: "Terpisah", start_date: "2026-01-11", end_date: "2026-02-01", days_remaining: 21 }] },
    ] }, result: { room_count: 2, people_count: 3, bed_count: 3, added_people_count: 2 } });
  const message = model.formatReportMessage(saved);
  for (const text of ["Hotel Baru", "Kasur: 1", "Orang: 2", "14 Jan 2026", "1 Apr 2026", "11 Apr 2026", "80 hari", "90 hari"])
    assert.ok(message.parts[0].text.includes(text), text);
  assert.ok(!message.parts[0].text.includes("Terpisah"));
  assert.ok(!message.parts[0].text.includes("505"));
  assert.ok(message.text.includes("Terpisah"));
  assert.equal(saved.package, null);
});
test("Visa, Full Paket and variants use saved sources/counts, preserve unknown groups and all names", () => {
  const names = Array.from({ length: 125 }, (_, i) => ({
    id: i + 1,
    full_name: `Nama ${i + 1}`,
  }));
  const visa = model.formatReportMessage({
    ...report,
    report_type: "visa",
    report_data: { activity_summary: "Kegiatan", issues: "Kendala" },
    source_snapshot: {
      pending: names,
      unknown: [{ full_name: "Status asing" }],
    },
    result: { pending_count: 125, unknown_count: 1 },
  });
  assert.ok(visa.text.includes("125. Nama 125"));
  assert.ok(visa.text.includes("Belum terbit: 125"));
  assert.ok(visa.text.includes("Status asing"));
  const full = model.formatReportMessage({
    ...report,
    report_type: "full_package",
    report_data: { activity_summary: "Berangkat", follow_up: "Hubungi tim" },
    source_snapshot: { jamaah: names },
    result: { jamaah_count: 125, checked_in_count: 101 },
  });
  assert.ok(full.text.includes("Sudah check-in: 101"));
  assert.ok(full.text.includes("Hubungi tim"));
  const variants = model.formatReportMessage({
    ...report,
    report_type: "field_2",
    report_data: { notes: "Catatan" },
    source_snapshot: {
      groups: [
        {
          variant_id: null,
          variant_name: "Varian tidak dikenal",
          count: 125,
          jamaah: names,
        },
      ],
    },
    result: { jamaah_count: 125 },
  });
  assert.ok(variants.parts[0].text.includes("Subtotal: 125"));
  assert.ok(variants.parts[0].text.includes("16 Okt 2026"));
  const missing = model.formatReportMessage({
    ...report,
    report_type: "field_2",
    source_snapshot: { groups: [{ variant_name: "Lama", jamaah: names }] },
    result: {},
  });
  assert.ok(missing.text.includes("Subtotal: Tidak tersimpan"));
  assert.ok(!missing.text.includes("Subtotal: 125"));
});
test("Visa schema2 copy preserves unknown-status jamaah and never invents a departure from the report date", () => {
  const message=model.formatReportMessage({...report,report_type:"visa",schema_version:2,
    context_snapshot:{package:{departure_date:null}},
    report_data:{passport_al_hatim:12,passport_al_mudhef:7,notes:""},
    source_snapshot:{pending:[],unknown:[{id:9,full_name:"Periksa status saya",visa_status:null}]},
    result:{pending_count:0,unknown_count:1}});
  assert.ok(message.text.includes("Periksa status saya"));
  assert.ok(message.text.includes("Periksa status: 1"));
  assert.ok(message.text.includes("Tanggal paket belum tersedia"));
  assert.ok(!message.text.includes("🗓️ 16 OKTOBER 2026"));
});

test("expenses copy uses result line totals and currency balances without recalculating or combining them", () => {
  const message = model.formatReportMessage({
    ...report,
    report_type: "field_1",
    report_data: {
      expenses: [{ quantity: 99, unit_price: "999" }],
      balances: [{ currency: "SAR", discrepancy_note: "Kas belum dihitung" }],
      notes: "",
    },
    result: {
      jamaah_count: 5,
      expenses: [
        {
          item: "Air",
          basis: "kardus",
          quantity: 3,
          unit_price: "0.10",
          currency: "SAR",
          line_total: "0.30",
        },
      ],
      currencies: {
        SAR: {
          opening_balance: "1.00",
          additional_funds: "0.00",
          expenses_total: "0.30",
          remaining: "0.70",
          cash_on_hand: null,
          discrepancy: null,
        },
        IDR: { expenses_total: "500000.00", remaining: "0.00" },
      },
    },
  });
  assert.ok(message.text.includes("0,30 SAR"));
  assert.ok(message.text.includes("500.000 IDR"));
  assert.ok(message.text.includes("Tidak dicatat"));
  assert.ok(!message.text.includes("999"));
  assert.ok(!message.text.includes("500000.30"));
  const incomplete = model.formatReportMessage({
    ...report,
    report_type: "field_1",
    result: {},
    source_snapshot: {},
  });
  assert.ok(incomplete.text.includes("Rincian pengeluaran tidak tersimpan"));
  assert.ok(!incomplete.text.includes("Tidak ada pengeluaran tercatat"));
  const legacy = model.formatReportMessage({
    ...report,
    report_type: "legacy",
    body: "Laporan lama\nTetap asli",
  });
  assert.ok(legacy.text.includes("Laporan lama\nTetap asli"));
});
test("unsaved preview is explicitly provisional and incomplete quantities never become a false zero", () => {
  const input = model.previewReportMessage(
    { id: 12, name: "Paket", group: "Batch", departure_date: null },
    "field_1",
    "2026-10-16",
    {
      expenses: [
        {
          item: "Air",
          basis: "kardus",
          quantity: "",
          unit_price: "",
          currency: "SAR",
        },
      ],
      balances: { SAR: {}, IDR: {} },
      rooms: [],
      notes: "",
      bus: "",
    },
  );
  assert.ok(input.text.includes("Belum disimpan"));
  assert.ok(input.text.includes("Belum lengkap"));
  assert.ok(!input.text.includes("SAR 0.00"));
});
test("export scope excludes pagination and Staff author filters; response requires real bytes and safe filename", async () => {
  assert.deepEqual(
    downloads.exportParams(
      {
        page: 3,
        search: "Hotel",
        author_id: "9",
        package_id: "12",
        date_from: "2026-10-01",
      },
      "staff",
      "xlsx",
    ),
    {
      search: "Hotel",
      package_id: 12,
      date_from: "2026-10-01",
      file_type: "xlsx",
    },
  );
  const valid = {
    data: new Blob(["%PDF-1.7\nexample"], { type: "application/pdf" }),
    headers: {
      "content-type": "application/pdf",
      "content-disposition": 'attachment; filename="laporan-tim-saved-1.pdf"',
    },
  };
  const parsed = await downloads.readReportDownload(valid, "pdf");
  assert.equal(parsed.filename, "laporan-tim-saved-1.pdf");
  await assert.rejects(
    downloads.readReportDownload(
      { ...valid, data: new Blob(['{"detail":"Gagal"}']) },
      "pdf",
    ),
  );
  await assert.rejects(
    downloads.readReportDownload({ ...valid, data: new Blob([]) }, "pdf"),
  );
  await assert.rejects(
    downloads.readReportDownload(
      {
        ...valid,
        headers: {
          ...valid.headers,
          "content-disposition": 'attachment; filename="../../report.pdf"',
        },
      },
      "pdf",
    ),
  );
  assert.equal(
    await downloads.reportDownloadError({
      response: {
        data: new Blob(['{"detail":"Tidak ada hasil filter."}'], {
          type: "application/json",
        }),
      },
    }),
    "Tidak ada hasil filter.",
  );
});

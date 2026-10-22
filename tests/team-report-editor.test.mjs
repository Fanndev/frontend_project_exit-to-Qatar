import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
let model = {};
if (existsSync("src/features/team-notes/report-editor/editorData.ts")) {
  const compiled = await build({
    entryPoints: ["src/features/team-notes/report-editor/editorData.ts"],
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
  });
  model = await import(
    `data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString("base64")}`
  );
}
const pkg = {
  id: 12,
  name: "Paket Asli",
  group: "Batch 2",
  departure_date: "2026-11-01",
  is_archived: false,
  variants: [
    { id: 1, name: "Visa", variant_type: "visa_only", is_active: false },
  ],
  buses: [],
};
test("Visa account uses only official Visa Only packages and submits manual deposits without bus or narrative fields", () => {
  const visa = { ...pkg, package_type: "visa_only", variants: [] };
  const assignments = [{ package: pkg.id, is_active: true, report_type: "visa" }];
  assert.deepEqual(model.availableFormats(visa, assignments, "staff", "visa"), ["visa"]);
  for (const package_type of [null, "full_package", "reactivation_visa", "land_arrangement"])
    assert.deepEqual(model.availableFormats({ ...pkg, package_type }, assignments, "staff", "visa"), []);
  const draft = { ...model.newDraft("visa"), passport_al_hatim: "12", passport_al_mudhef: "0",
    activity_summary: "Must not be sent", bus: "99" };
  assert.deepEqual(model.structuredInput(12, "visa", "2026-10-19", draft, "real-preview"), {
    package: 12, report_type: "visa", report_date: "2026-10-19", preview_token: "real-preview",
    report_data: { passport_al_hatim: 12, passport_al_mudhef: 0, notes: "" },
  });
});
test("Visa count validation retains blank as missing, accepts zero, rejects negative/fractional/overflow values with field errors", () => {
  for (const field of ["passport_al_hatim", "passport_al_mudhef"])
    for (const value of ["", "-1", "1.5", "1000001"])
      assert.throws(() => model.structuredInput(12, "visa", "2026-10-19", {
        ...model.newDraft("visa"), passport_al_hatim: "0", passport_al_mudhef: "0", [field]: value,
      }, "preview"), error => !!error.fields[`report_data.${field}`]);
});
test("official variants and active package assignments, never names/prices, determine available formats", () => {
  assert.deepEqual(model.availableFormats(pkg, [], "admin"), [
    "hotel",
    "field_1",
    "field_2",
  ]);
  assert.deepEqual(
    model.availableFormats(
      pkg,
      [
        { package: 12, report_type: "hotel", is_active: true },
        { package: 99, report_type: "visa", is_active: true },
      ],
      "staff",
      "hotel",
    ),
    ["hotel"],
  );
  assert.deepEqual(
    model.availableFormats(
      { ...pkg, name: "Full Paket", visa_price: 100, variants: [] },
      [],
      "staff",
    ),
    [],
  );
  assert.deepEqual(
    model.availableFormats({ ...pkg, variants: [] }, [], "admin"),
    ["hotel", "field_1", "field_2"],
  );
});
test("Hotel payload follows people, not beds; trims inputs and never accepts client title/author", () => {
  const draft = model.newDraft("hotel");
  draft.hotel = "Ajwa Al Hutaim";
  draft.rooms = [
    {
      number: " 101 ",
      beds: "2",
      people: "3",
      names: [" A ", "B", "C"],
      notes: "",
    },
  ];
  const payload = model.structuredInput(12, "hotel", "2026-10-16", {
    ...draft,
    author: 99,
    title: "Forged",
  });
  assert.deepEqual(payload, {
    package: 12,
    report_type: "hotel",
    report_date: "2026-10-16",
    report_data: {
      hotel: "Ajwa Al Hutaim",
      rooms: [
        {
          number: "101",
          beds: 2,
          people: 3,
          names: ["A", "B", "C"],
          notes: "",
        },
      ],
      notes: "",
    },
  });
  assert.throws(
    () =>
      model.structuredInput(12, "hotel", "2026-10-16", {
        ...draft,
        rooms: [{ ...draft.rooms[0], names: ["A", "B"] }],
      }),
    (error) => !!error.fields["report_data.rooms.0.names"],
  );
  assert.throws(() =>
    model.structuredInput(12, "hotel", "2026-10-16", {
      ...draft,
      rooms: [draft.rooms[0], { ...draft.rooms[0], number: "101" }],
    }),
  );
});
test("money preview uses exact decimal minor units and keeps SAR/IDR balances separate", () => {
  const draft = model.newDraft("field_1");
  draft.expenses = [
    {
      item: "Air",
      basis: "kardus",
      quantity: "3",
      unit_price: "0.10",
      currency: "SAR",
    },
    {
      item: "Transport",
      basis: "bus",
      quantity: "1",
      unit_price: "500000",
      currency: "IDR",
    },
  ];
  draft.balances = {
    SAR: {
      opening_balance: "1",
      additional_funds: "0",
      cash_on_hand: "",
      discrepancy_note: "",
    },
    IDR: {
      opening_balance: "500000",
      additional_funds: "0",
      cash_on_hand: "0",
      discrepancy_note: "",
    },
  };
  const summary = model.expensePreview(draft);
  assert.deepEqual(summary.lines, ["0.30", "500000.00"]);
  assert.equal(summary.currencies.SAR.remaining, "0.70");
  assert.equal(summary.currencies.SAR.discrepancy, null);
  assert.equal(summary.currencies.IDR.discrepancy, "0.00");
  assert.equal(summary.total, undefined);
  const input = model.structuredInput(
    12,
    "field_1",
    "2026-10-16",
    draft,
    "server-token",
  );
  assert.equal(input.report_data.balances[0].cash_on_hand, null);
  assert.equal(input.preview_token, "server-token");
  assert.equal(input.report_data.expenses[0].quantity, 3);
});
test("precision, overflow, negative remaining without explanation and missing context token are rejected", () => {
  const draft = model.newDraft("field_1");
  draft.expenses = [
    {
      item: "Tip",
      basis: "supir",
      quantity: "1",
      unit_price: "5",
      currency: "SAR",
    },
  ];
  draft.balances.SAR = {
    opening_balance: "0",
    additional_funds: "0",
    cash_on_hand: "",
    discrepancy_note: "",
  };
  assert.throws(
    () => model.structuredInput(12, "field_1", "2026-10-16", draft, "token"),
    (error) => !!error.fields["report_data.balances.0.discrepancy_note"],
  );
  draft.balances.SAR.discrepancy_note = "Dana pribadi";
  for (const value of ["NaN", "1e2", "-1", "0.001", "10000000000000"])
    assert.throws(() => model.moneyMinor(value));
  assert.throws(
    () => model.structuredInput(12, "field_1", "2026-10-16", draft),
    (error) => !!error.fields.preview_token,
  );
  draft.expenses[0].quantity = "1000000";
  draft.expenses[0].unit_price = "9999999999999.99";
  assert.throws(() => model.expensePreview(draft));
});
test("format-specific payloads do not leak fields across forms or invent automatic names/quantities", () => {
  const visa = model.newDraft("visa");
  visa.activity_summary = " Kegiatan ";
  visa.bus = "7";
  visa.rooms = [{ names: ["fake"] }];
  assert.throws(() => model.structuredInput(12, "visa", "2026-10-16", visa, "token"), error => !!error.fields["report_data.passport_al_hatim"]);
  const full = model.newDraft("full_package");
  full.activity_summary = "Berangkat";
  full.bus = "7";
  assert.equal(
    model.structuredInput(12, "full_package", "2026-10-16", full).report_data
      .bus,
    7,
  );
  const field = model.structuredInput(
    12,
    "field_2",
    "2026-10-16",
    model.newDraft("field_2"),
    "token",
  );
  assert.deepEqual(field.report_data, { notes: "" });
});
test("nested API errors stay linked to their field paths including array rows", () => {
  assert.deepEqual(
    model.fieldErrors({
      response: {
        data: {
          "balances.0.additional_funds": "Saldo tersedia melampaui batas.",
          "expenses.0.quantity": ["Kuantitas tidak valid."],
        },
      },
    }),
    {
      "report_data.balances.0.additional_funds":
        "Saldo tersedia melampaui batas.",
      "report_data.expenses.0.quantity": "Kuantitas tidak valid.",
    },
  );
  assert.deepEqual(
    model.fieldErrors({
      response: {
        data: {
          report_data: {
            rooms: [{ names: ["Jumlah nama salah."] }],
            balances: [{ cash_on_hand: ["Nominal invalid."] }],
          },
          preview_token: ["Token kedaluwarsa."],
        },
      },
    }),
    {
      "report_data.rooms.0.names": "Jumlah nama salah.",
      "report_data.balances.0.cash_on_hand": "Nominal invalid.",
      preview_token: "Token kedaluwarsa.",
    },
  );
});
test("source parser preserves complete backend groups and rejects malformed or cross-context data", () => {
  const rows = Array.from({ length: 125 }, (_, i) => ({
    id: i + 1,
    full_name: "Jamaah " + i,
    variant_id: 1,
    variant__name: "Asli",
    status: "active",
    visa_status: null,
    is_checked_in: false,
  }));
  const context = {
    package: pkg,
    buses: [],
    selected_bus: null,
    source_snapshot: {
      groups: [
        {
          variant_id: 1,
          variant_name: "Asli",
          is_unknown: false,
          count: 125,
          jamaah: rows,
        },
        {
          variant_id: null,
          variant_name: "Belum ditentukan",
          is_unknown: true,
          count: 1,
          jamaah: [{ ...rows[0], id: 126, full_name: "Varian belum dikenal", variant_id: null, variant__name: null }],
        },
      ],
    },
    result: { jamaah_count: 126 },
    quantity_basis: {
      jamaah_count: 126,
      bus_count: 0,
      scope: { package_id: 12, bus_id: null },
      jamaah_statuses: ["active"],
      bus_definition: "Bus nyata",
    },
    preview_token: "signed",
    preview_expires_in: 1800,
  };
  const parsed = model.readContext(context, 12, "field_2", "");
  assert.equal(parsed.source_snapshot.groups[0].jamaah.length, 125);
  assert.equal(parsed.source_snapshot.groups[1].is_unknown, true);
  assert.equal(parsed.source_snapshot.groups[1].jamaah[0].full_name, "Varian belum dikenal");
  assert.equal(parsed.quantity_basis.bus_count, 0);
  assert.throws(() => model.readContext(context, 99, "field_2", ""));
  assert.throws(() =>
    model.readContext(
      { ...context, result: { jamaah_count: 124 } },
      12,
      "field_2",
      "",
    ),
  );
});

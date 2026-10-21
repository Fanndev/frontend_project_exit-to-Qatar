import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const compiled = await build({
  stdin: { contents: `export * from './src/features/team-notes/teamData';
    export * from './src/features/team-notes/report-editor/editorData';
    export * from './src/features/team-notes/reportMessage';
    export * from './src/features/team-notes/reportAmount';`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: "node", format: "esm",
});
const model = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString("base64")}`);
const requestId = "680c184b-f872-4f56-92ea-e463cd86bdbc";
const entryId = "1d8c61ab-b151-4365-93f2-3ff7497d6601";
const expense = (changes = {}) => ({ transaction_id: entryId, kind: "operational_expense",
  occurred_on: "2026-10-20", currency: "SAR", description: "Air penugasan",
  item: "Air Mineral", basis: "dus", quantity: "2", unit_price: "25.10", ...changes });
const financeDraft = (changes = {}) => ({ request_id: requestId, transactions: [expense()],
  opening_balances: [{ currency: "SAR", amount: "0", as_of: "2026-10-19" }],
  cash_checks: [{ currency: "SAR", cash_on_hand: "", discrepancy_note: "Belum dihitung" }], ...changes });
const draft = (finance = financeDraft()) => ({ ...model.newDraft("field_2"), notes: " Catatan penugasan ", bus: "3", finance });
const input = (finance, kind = "field_2") => model.structuredInput(12, kind, "2026-10-21", draft(finance), "preview");
const saved = (kind = "field_1") => ({ id: "saved-field", title: "Judul server", body: "",
  report_date: "2026-10-21", package_label: "Paket tersimpan", package: 12, author: 2,
  author_name: "Staff tersimpan", created_at: "2026-10-21T00:00:00Z", schema_version: 2, report_type: kind,
  report_data: { notes: "Catatan penugasan", bus: 3, opening_balances: [], cash_checks: [] },
  context_snapshot: { package: { departure_date: "2026-11-01" }, selected_bus: { bus_number: 3 } },
  source_snapshot: { groups: [{ variant_name: "Varian A", count: 1, jamaah: [{ full_name: "Jamaah A" }] }] },
  result: { jamaah_count: 1, finance: {
    transactions: [
      { ...expense(), quantity: 2, amount: "50.25", status: "recorded", identity: `field:${entryId}` },
      { transaction_id: "9925bef6-9d45-46d4-b1c3-1b3bfc8435a7", kind: "payment_link", occurred_on: "2026-10-20",
        currency: "IDR", description: "Pembayaran tertaut", amount: "100000.30", status: "pending",
        identity: "payment:21", invoice_id: 11, payment_history_id: 21 },
    ],
    by_currency: { SAR: { operational_expenses: "80.25", internal_transfer_in: "100.00", internal_transfer_out: "0.00" },
      IDR: { operational_expenses: "0.00", internal_transfer_in: "0.00", internal_transfer_out: "0.00" } },
    cash_balances: { SAR: { amount: "19.75", known_amount: "19.75", status: "complete", reasons: [], cash_on_hand: null, discrepancy: null },
      IDR: { amount: null, known_amount: "0.00", status: "unresolved", reasons: ["opening_missing"], cash_on_hand: null, discrepancy: null } },
    calculated_at: "2026-10-21T00:00:00Z",
  } },
});

for (const kind of ["field_1", "field_2"]) {
  test(`${kind} v2 input keeps UUIDs, decimals and source fields without posting legacy balance snapshots`, () => {
    const result = input(financeDraft(), kind);
    assert.deepEqual(result, { package: 12, report_type: kind, report_date: "2026-10-21", preview_token: "preview",
      input_version: 2, request_id: requestId, report_data: { bus: 3, notes: "Catatan penugasan",
        transactions: [{ ...expense(), quantity: 2, unit_price: "25.10" }],
        opening_balances: [{ currency: "SAR", amount: "0.00", as_of: "2026-10-19" }],
        cash_checks: [{ currency: "SAR", cash_on_hand: null, discrepancy_note: "Belum dihitung" }] } });
    assert.equal(Object.hasOwn(result.report_data.transactions[0], "amount"), false);
    assert.equal(Object.hasOwn(result.report_data, "expenses"), false);
    assert.equal(Object.hasOwn(result.report_data, "balances"), false);
  });

  test(`${kind} v2 saved messages preserve server values, source context and unresolved cash`, () => {
    const report = model.readReport(saved(kind));
    const message = model.formatReportMessage(report);
    for (const text of ["Staff tersimpan", "Paket tersimpan", "Catatan penugasan", "Air Mineral", "50,25 SAR",
      "2 dus × 25,10 SAR", "Pembayaran tertaut", "100.000,30 IDR", "pending", "80,25 SAR", "19,75 SAR", "opening_missing"])
      assert.ok(message.text.includes(text), text);
    assert.ok(!message.text.includes("Versi laporan belum didukung"));
    assert.ok(!message.text.includes("Sisa dana hitungan: 0 IDR"));
    assert.ok(message.text.includes("Tidak dicatat"));
    if (kind === "field_1") {
      assert.ok(message.text.includes("LAPORAN KEBERANGKATAN EXIT QATAR"));
      assert.equal(model.fieldOneSummary(report).SAR, "80,25");
    } else {
      assert.ok(message.text.includes("Jamaah A"));
      assert.ok(message.parts[0].text.includes("Varian A"));
    }
  });
}

test("finance input uses only kind-specific fields and distinguishes funding, returns, existing payments and new SAR cash", () => {
  const common = { transaction_id: entryId, occurred_on: "2026-10-20", currency: "SAR", description: "Keuangan penugasan" };
  for (const [kind, fields, expected] of [
    ["operational_funding", { amount: "100.10" }, { amount: "100.10" }],
    ["operational_return", { amount: "30" }, { amount: "30.00" }],
    ["payment_link", { amount: "100.10", invoice_id: "11", payment_history_id: "21" }, { amount: "100.10", invoice_id: 11, payment_history_id: 21 }],
    ["cash_payment", { amount: "100.10", invoice_id: "11", cash_payment_address: " Petugas A " },
      { amount: "100.10", invoice_id: 11, cash_payment_address: "Petugas A", payment_type: "full" }],
  ]) {
    const transaction = { ...common, kind, ...fields, item: "stale expense", quantity: "999", author: 99 };
    assert.deepEqual(input(financeDraft({ transactions: [transaction] })).report_data.transactions[0], { ...common, kind, ...expected });
  }
});

test("invalid finance identity, currency, dates, duplicates and zero amounts remain reachable field errors", () => {
  for (const [finance, path] of [
    [financeDraft({ request_id: "new-on-each-retry" }), "request_id"],
    [financeDraft({ transactions: [expense({ transaction_id: "invalid" })] }), "report_data.transactions.0.transaction_id"],
    [financeDraft({ transactions: [expense({ currency: "USD" })] }), "report_data.transactions.0.currency"],
    [financeDraft({ transactions: [expense({ occurred_on: "2026-10-22" })] }), "report_data.transactions.0.occurred_on"],
    [financeDraft({ transactions: [expense({ quantity: "0" })] }), "report_data.transactions.0.quantity"],
    [financeDraft({ transactions: [expense({ unit_price: "0" })] }), "report_data.transactions.0.unit_price"],
    [financeDraft({ transactions: [expense({ unit_price: "1.001" })] }), "report_data.transactions.0.unit_price"],
    [financeDraft({ transactions: [expense({ quantity: "1000000", unit_price: "9999999999999.99" })] }), "report_data.transactions.0.unit_price"],
    [financeDraft({ transactions: [expense({ kind: "cash_payment", currency: "IDR", amount: "50", invoice_id: "11", cash_payment_address: "Petugas" })] }), "report_data.transactions.0.currency"],
    [financeDraft({ transactions: [expense(), expense()] }), "report_data.transactions.1.transaction_id"],
    [financeDraft({ transactions: [], opening_balances: [], cash_checks: [] }), "report_data"],
    [financeDraft({ opening_balances: [{ currency: "SAR", amount: "0", as_of: "2026-10-22" }] }), "report_data.opening_balances.0.as_of"],
    [financeDraft({ cash_checks: [{ currency: "IDR", cash_on_hand: "1.001", discrepancy_note: "" }] }), "report_data.cash_checks.0.cash_on_hand"],
  ]) assert.throws(() => input(finance), error => !!error.fields?.[path], path);
});

test("finance error paths map backend calculation errors back to the same form rows", () => {
  assert.deepEqual(model.fieldErrors({ response: { data: { transactions: { 0: { currency: ["Currency mismatch"] } } } } }),
    { "report_data.transactions.0.currency": "Currency mismatch" });
  assert.deepEqual(model.fieldErrors({ response: { data: { report_data: { cash_checks: { SAR: "Jelaskan selisih" } } } } }),
    { "report_data.cash_checks.SAR": "Jelaskan selisih" });
});

test("version guards keep legacy fields readable and reject unknown or incomplete field finance snapshots", () => {
  for (const kind of ["field_1", "field_2"]) {
    const legacy = { ...saved(kind), schema_version: 1, result: {} };
    assert.equal(model.readReport(legacy).schema_version, 1);
    assert.throws(() => model.readReport({ ...saved(kind), schema_version: 3 }));
    assert.throws(() => model.readReport({ ...saved(kind), result: {} }));
  }
  assert.throws(() => model.readReport({ ...saved(), report_type: "full_package" }));
});

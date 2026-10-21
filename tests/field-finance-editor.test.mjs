import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const output = await build({ stdin: { contents: `export * from './src/features/team-notes/report-editor/editorData';
  export * from './src/features/team-notes/reportMessage';`, resolveDir: process.cwd() }, bundle: true,
  write: false, platform: "node", format: "esm" });
const model = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString("base64")}`);

test("fresh field drafts keep nine ordered expense templates and stable distinct UUIDs without copying old balances", () => {
  const draft = model.newFieldDraft("field_1", "2026-10-22");
  assert.equal(draft.finance.transactions.length, 9);
  assert.deepEqual(draft.finance.transactions.map(row => row.item), model.field1DefaultExpenses.map(row => row.item));
  assert.equal(new Set(draft.finance.transactions.map(row => row.transaction_id)).size, 9);
  assert.ok(draft.finance.transactions.every(row => row.occurred_on === "2026-10-22" && row.description === row.item && row.quantity === "" && row.unit_price === ""));
  assert.deepEqual(draft.finance.opening_balances, []);
  assert.deepEqual(draft.finance.cash_checks, []);
  assert.equal(model.dirtyDraft(draft, "field_1", "2026-10-22"), false);
  draft.finance.transactions[0].quantity = "2";
  assert.equal(model.dirtyDraft(draft, "field_1", "2026-10-22"), true);
  assert.notEqual(model.newFieldDraft("field_1", "2026-10-22").finance.request_id, draft.finance.request_id);
  assert.deepEqual(model.newFieldDraft("visa", "2026-10-22"), model.newDraft("visa"));
});

test("field preview never confirms a payment or guesses missing opening cash, and keeps currencies separate", () => {
  const draft = model.newFieldDraft("field_2", "2026-10-22");
  draft.finance.transactions = [
    { transaction_id: crypto.randomUUID(), kind: "operational_expense", occurred_on: "2026-10-22", description: "Air", currency: "SAR", item: "Air", quantity: "2", unit_price: "25.10", basis: "dus" },
    { transaction_id: crypto.randomUUID(), kind: "cash_payment", occurred_on: "2026-10-22", description: "Cash", currency: "SAR", amount: "100.00", invoice_id: "11", cash_payment_address: "Petugas" },
  ];
  const message = model.previewReportMessage({ id: 12, name: "Paket", group: "A", departure_date: "2026-11-01" }, "field_2", "2026-10-22", draft).text;
  for (const text of ["Belum disimpan", "50,20 SAR", "100 SAR", "Belum diverifikasi", "Belum lengkap"])
    assert.ok(message.includes(text), text);
  assert.ok(!message.includes("Saldo kas petugas: 49,80"));
});

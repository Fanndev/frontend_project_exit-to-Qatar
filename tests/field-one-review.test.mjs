import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
async function load(path) {
  const result = await build({
    entryPoints: [path],
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`
  );
}
const editor = await load(
  "src/features/team-notes/report-editor/editorData.ts",
);
const messages = await load("src/features/team-notes/reportMessage.ts");
const list = await load("src/features/team-notes/reportAmount.ts");
const rendered = await build({
  entryPoints: ["src/features/team-notes/report-editor/ExpensesReportForm.tsx"],
  bundle: true,
  packages: "external",
  write: false,
  platform: "node",
  format: "cjs",
  jsx: "automatic",
});
const wrapper = { exports: {} };
new Function("require", "module", "exports", rendered.outputFiles[0].text)(
  require,
  wrapper,
  wrapper.exports,
);
const React = require("react"),
  { renderToStaticMarkup } = require("react-dom/server");
test("IDR-only expenses bind balance errors to payload index zero with a reachable discrepancy input", () => {
  const draft = editor.newDraft();
  draft.expenses = [
    {
      item: "eSIM",
      basis: "orang",
      quantity: "2",
      unit_price: "100000",
      currency: "IDR",
    },
  ];
  const html = renderToStaticMarkup(
    React.createElement(wrapper.exports.ExpensesReportForm, {
      draft,
      change() {},
      confirm() {},
      errors: {
        "report_data.balances.0.discrepancy_note": "Jelaskan selisih IDR",
        "report_data.expenses.0.currency": "Mata uang salah",
      },
    }),
  );
  assert.match(html, /id="report_data\.balances\.0\.discrepancy_note"/);
  assert.match(html, /Jelaskan selisih IDR/);
  assert.match(
    html,
    /aria-describedby="report_data\.expenses\.0\.currency-error"/,
  );
  assert(!html.includes("Saldo dalam SAR"));
});
test("Field 1 template supplies nine distinct bases, never universal prices or assumed quantities", () => {
  const draft = editor.newDraft("field_1");
  assert.deepEqual(
    draft.expenses.map((e) => e.item),
    [
      "Bus Abu Ziad",
      "Bakhsis Supir",
      "Air Mineral",
      "Nasi Qatar",
      "Snack",
      "Nasi Saudi",
      "Gaji Ketua Bus",
      "Kuota eSIM",
      "Kopi dan Rokok",
    ],
  );
  assert(draft.expenses.every((e) => e.unit_price === "" && e.quantity === ""));
  assert.equal(editor.dirtyDraft(draft, "field_1"), false);
  draft.expenses[6].quantity = "2";
  assert.equal(editor.dirtyDraft(draft, "field_1"), true);
  assert.equal(editor.newDraft("field_1").expenses[6].quantity, "");
});
const report = {
  id: "r1",
  title: "Titre server",
  body: "",
  package_label: "Qatar Batch A",
  report_date: "2026-10-16",
  author: 2,
  author_name: "Rina",
  created_at: "2026-10-16T00:00:00Z",
  report_type: "field_1",
  schema_version: 1,
  context_snapshot: { package: { name: "Qatar Batch A" }, selected_bus: null },
  source_snapshot: {},
  report_data: { bus: null, balances: [] },
  result: {
    jamaah_count: 125,
    expenses: [
      {
        item: "Bus Abu Ziad",
        basis: "bus",
        quantity: 2,
        unit_price: "13000.00",
        line_total: "26001.25",
        currency: "SAR",
      },
      {
        item: "Gaji Ketua Bus",
        basis: "orang",
        quantity: 1,
        unit_price: "1000000.00",
        line_total: "1000000.00",
        currency: "IDR",
      },
    ],
    currencies: {
      SAR: {
        opening_balance: "30000.00",
        additional_funds: "500.00",
        expenses_total: "26001.25",
        remaining: "4498.75",
        cash_on_hand: null,
        discrepancy: null,
      },
      IDR: {
        opening_balance: "2000000.00",
        additional_funds: "0.00",
        expenses_total: "1000000.00",
        remaining: "1000000.00",
        cash_on_hand: null,
        discrepancy: null,
      },
    },
  },
};
test("Field 1 copy never invents a bus or substitutes computed remaining for unrecorded physical cash", () => {
  const text = messages.formatReportMessage(report).text;
  assert(!text.includes("🚌 BUS ABU ZIAD"));
  assert.match(text, /TOTAL UANG REAL: (?:Tidak dicatat|Belum dicatat)/);
  assert(!text.includes("Uang fisik akhir: IDR 1000000.00"));
  assert.match(text, /26\.001,25 SAR/);
  assert(!text.includes("26.001.25"));
  assert(!text.includes("26.001,25 SAR (SAR"));
});
test("Field 1 saved copy takes the recorded cash verbatim, preserves selected bus and separates currencies", () => {
  const saved = structuredClone(report);
  saved.context_snapshot.selected_bus = { id: 19, bus_number: 3 };
  saved.result.currencies.SAR.cash_on_hand = "4400.50";
  const text = messages.formatReportMessage(saved).text;
  assert.match(text, /🚌 BUS 3/);
  assert.match(text, /TOTAL UANG REAL: 4\.400,50 SAR/);
  assert.match(text, /1\.000\.000 IDR/);
  assert.equal((text.match(/26\.001,25 SAR/g) || []).length, 1);
  assert(!text.includes("BUS 19"));
});
test("Field 1 list uses stored totals rather than deriving revenue from expense rows", () => {
  const saved = structuredClone(report);
  saved.result.currencies.SAR.expenses_total = "19.25";
  const summary = list.fieldOneSummary(saved);
  assert.equal(summary.SAR, "19,25");
  assert.equal(summary.IDR, "1.000.000");
  assert.equal(summary.jamaah, "125 jamaah");
  assert.equal(summary.bus, "Seluruh paket / Semua bus");
});
test("Changing an item currency never relabels a SAR example as an IDR tariff", () => {
  const draft = editor.newDraft();
  draft.expenses = [
    {
      item: "Bus Abu Ziad",
      basis: "bus",
      quantity: "1",
      unit_price: "",
      currency: "IDR",
    },
  ];
  const html = renderToStaticMarkup(
    React.createElement(wrapper.exports.ExpensesReportForm, {
      draft,
      change() {},
      confirm() {},
      errors: {},
    }),
  );
  assert(!html.includes("13.000 IDR"));
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const bundle = await build({
  entryPoints: ["src/utils/currency.ts", "src/utils/formatRupiah.ts"],
  bundle: true,
  write: false,
  outdir: "unused",
  platform: "node",
  format: "esm",
});
const modules = await Promise.all(bundle.outputFiles.map(file => import(
  "data:text/javascript;base64," + Buffer.from(file.text).toString("base64"),
)));
const money = modules[0];
const rupiah = modules[1];
globalThis.localStorage = { getItem: () => null };

test("currency accepts only the explicit SAR/IDR server codes", () => {
  for (const [input, expected] of [
    ["SAR", "SAR"], ["IDR", "IDR"], [null, null], [undefined, null],
    ["", null], ["sar", null], ["RP", null], ["REAL", null],
    ["USD", null], [123, null], [{ currency: "SAR" }, null],
  ]) {
    assert.equal(money.readCurrency?.(input), expected, String(input));
  }
});

test("server currency wins over stale browser currency and payment hints", t => {
  t.mock.property(globalThis, "localStorage", {
    getItem: () => "SAR",
  });
  assert.equal(money.detectPaymentCurrency({
    id: 1, currency: "IDR", payment_method: "cash", note: "DP 300 SAR",
    payment_histories: [{ currency: "SAR", payment_method: "cash" }],
  }), "IDR");
});

test("unresolved histories never acquire a currency from methods, notes or cache", t => {
  t.mock.property(globalThis, "localStorage", { getItem: () => "IDR" });
  for (const row of [
    { id: 1, currency: null, payment_method: "cash" },
    { currency: undefined, payment_method: "bank_transfer" },
    { payment_method: "manual_qris", note: "IDR" },
    { currency: "REAL", payment_method: "cash" },
    { payment_currency: "SAR", paid_currency: "IDR" },
    { payment_histories: [{ currency: "SAR", payment_method: "cash" }] },
  ]) assert.equal(money.detectPaymentCurrency(row), "UNSPECIFIED");
});

test("nested invoice currency is used only when the record has no currency field", () => {
  assert.equal(money.detectPaymentCurrency({ invoice: { currency: "SAR" } }), "SAR");
  assert.equal(money.detectPaymentCurrency({ currency: "IDR", invoice: { currency: "SAR" } }), "IDR");
  assert.equal(money.detectPaymentCurrency({ currency: null, invoice: { currency: "SAR" } }), "UNSPECIFIED");
  assert.equal(money.detectPaymentCurrency({ currency: "USD", invoice: { currency: "SAR" } }), "UNSPECIFIED");
  assert.equal(money.detectPaymentCurrency("cash"), "UNSPECIFIED");
  assert.equal(money.detectPaymentCurrency(null), "UNSPECIFIED");
});

test("money keeps original decimals and currency without converting the amount", () => {
  for (const [amount, currency, expected] of [
    ["475000.25", "IDR", "Rp 475.000,25"],
    ["1500.25", "SAR", "SAR 1.500,25"],
    ["1500.20", "SAR", "SAR 1.500,2"],
    ["0", "IDR", "Rp 0"],
    ["0.00", "SAR", "SAR 0"],
    ["9999999999999.99", "IDR", "Rp 9.999.999.999.999,99"],
    ["-1500.25", "SAR", "SAR -1.500,25"],
  ]) assert.equal(money.formatMoney?.(amount, currency), expected);
});

test("unresolved display preserves the amount without inventing a currency label", () => {
  assert.equal(money.formatMoney?.("475000.25", null), "475.000,25 (Mata uang belum terverifikasi)");
  assert.equal(money.formatMoney?.("1500.25", undefined), "1.500,25 (Mata uang belum terverifikasi)");
  assert.equal(money.formatMoney?.("1500.25", "USD"), "1.500,25 (Mata uang belum terverifikasi)");
});

test("missing or malformed money is unavailable rather than a fabricated zero", () => {
  for (const amount of [null, undefined, "", "abc", "1.500,25", "1500 SAR", "1e3", "1500.251", "10000000000000", NaN, Infinity]) {
    assert.equal(money.formatMoney?.(amount, "IDR"), "—", String(amount));
    assert.equal(money.formatRupiah(amount), "—", String(amount));
    assert.equal(rupiah.formatRupiah(amount), "—", String(amount));
    assert.equal(money.formatSar(amount), "—", String(amount));
  }
});

test("existing formatter entry points preserve cents and legitimate zero values", () => {
  for (const format of [money.formatRupiah, rupiah.formatRupiah]) {
    assert.equal(format("475000.25").replace(/\u00a0/g, " "), "Rp 475.000,25");
    assert.equal(format(475000.25).replace(/\u00a0/g, " "), "Rp 475.000,25");
    assert.equal(format(0).replace(/\u00a0/g, " "), "Rp 0");
  }
  assert.equal(money.formatSar("1500.25"), "SAR 1.500,25");
});

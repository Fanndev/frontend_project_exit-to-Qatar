import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const bundle = await build({
  entryPoints: ["src/features/package-catalog/packageCatalog.ts"],
  bundle: true, write: false, platform: "node", format: "esm",
});
const pricing = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const input = { price_sar: "1500.25", price_idr: "7200000.50", dp_sar: "300.25", dp_idr: "1500000.50" };

test("package prices remain independent decimal strings and never include legacy fields", () => {
  assert.equal(typeof pricing.catalogPricePayload, "function");
  assert.deepEqual(pricing.catalogPricePayload({ ...input, price: 1, dp: 2, visa_price: 3 }, "full_package"), input);
  assert.deepEqual(pricing.catalogPricePayload({ price_sar: "1500.25" }, "full_package"), {
    price_sar: "1500.25", price_idr: null, dp_sar: null, dp_idr: null,
  });
});

test("editing SAR submits only its change and retains the original IDR and legacy values", () => {
  const original = { ...input, price: "1234567.89" };
  assert.deepEqual(pricing.catalogPricePayload({ ...input, price_sar: "1600.25" }, "full_package", false, original), { price_sar: "1600.25" });
  assert.equal(original.price_idr, "7200000.50");
  assert.equal(original.price, "1234567.89");
  assert.deepEqual(pricing.catalogPricePayload(input, "full_package", false, original), {});
});

test("legacy metadata edit needs no invented modern tariff, but creating or clearing all rates is rejected", () => {
  assert.deepEqual(pricing.catalogPricePayload({}, "full_package", false, { price: "475000.25" }), {});
  assert.throws(() => pricing.catalogPricePayload({ price: "475000.25" }, "full_package"), error => !!error.fieldErrors.price_sar);
  assert.throws(() => pricing.catalogPricePayload({ ...input, price_sar: "", price_idr: "", dp_sar: "", dp_idr: "" }, "full_package", false, input), error => !!error.fieldErrors.price_idr);
});

test("currency rates reject zero, malformed amounts, excess decimals and out-of-contract precision", () => {
  for (const value of ["0", "-1", "1500.251", "1.500,25", "1e3", "10000000000000", "abc"]) {
    assert.throws(() => pricing.catalogPricePayload({ price_sar: value, price_idr: "100.00" }, "full_package"), error => !!error.fieldErrors.price_sar, value);
  }
  assert.equal(pricing.catalogPricePayload({ price_sar: "9999999999999.99" }, "full_package").price_sar, "9999999999999.99");
});

test("DP is positive and below the base tariff in its own currency", () => {
  for (const patch of [{ dp_sar: "1500.25" }, { dp_sar: "1500.26" }, { dp_sar: "0" }, { price_sar: "", dp_sar: "1" }]) {
    assert.throws(() => pricing.catalogPricePayload({ ...input, ...patch }, "full_package"), error => !!error.fieldErrors.dp_sar);
  }
});

test("Visa Only and Reactivation submit no DP despite stale inputs from another service", () => {
  assert.deepEqual(pricing.catalogPricePayload({ visa_price_sar: "1000.25", dp_sar: "300", price_idr: "9000000" }, "visa_only"), {
    visa_price_sar: "1000.25", visa_price_idr: null, dp_sar: null, dp_idr: null,
  });
  assert.deepEqual(pricing.catalogPricePayload({ ...input }, "reactivation_visa"), {
    price_sar: "1500.25", price_idr: "7200000.50", dp_sar: null, dp_idr: null,
  });
});

test("Visa variants use price fields and hotel tariffs require a matching base currency", () => {
  assert.deepEqual(pricing.catalogPricePayload({ price_sar: "1500.25", hotel_aziziyyah_price_sar: "150.25" }, "visa_only", true), {
    price_sar: "1500.25", price_idr: null, dp_amount_sar: null, dp_amount_idr: null,
    hotel_aziziyyah_price_sar: "150.25", hotel_aziziyyah_price_idr: null,
  });
  for (const hotel of ["0", "-1", "1.001"]) {
    assert.throws(() => pricing.catalogPricePayload({ price_sar: "1500.25", hotel_aziziyyah_price_sar: hotel }, "visa_only", true), error => !!error.fieldErrors.hotel_aziziyyah_price_sar);
  }
  assert.throws(() => pricing.catalogPricePayload({ price_sar: "1500.25", hotel_aziziyyah_price_idr: "100" }, "visa_only", true), error => !!error.fieldErrors.hotel_aziziyyah_price_idr);
});

test("catalog price display never labels legacy values as a verified SAR/IDR rate", () => {
  assert.equal(pricing.catalogPriceText({ ...input }, "price"), "SAR 1.500,25 · Rp 7.200.000,5");
  assert.equal(pricing.catalogPriceText({ price: "475000.25", price_sar: null, price_idr: null }, "price"), "Tarif SAR/IDR belum tersedia");
});

test("catalog remaining after DP preserves each currency's cents without using legacy values", () => {
  assert.equal(pricing.catalogRemainingText(input), "SAR 1.200 · Rp 5.700.000");
  assert.equal(pricing.catalogRemainingText({ price_sar: "1500.25", dp_sar: "300.20", price: "1234567.89", dp: "1" }), "SAR 1.200,05");
  assert.equal(pricing.catalogRemainingText({ price: "1234567.89", dp: "1" }), "—");
});

test("catalog errors retain field and initial-variant paths from server responses", () => {
  assert.deepEqual(pricing.catalogFormErrors({ response: { data: { price_sar: ["Tarif ditolak"], initial_variants: [{ price_idr: ["Harga wajib diisi"] }] } } }), {
    price_sar: "Tarif ditolak", "initial_variants.0.price_idr": "Harga wajib diisi",
  });
  assert.deepEqual(pricing.catalogFormErrors({ response: { data: { detail: "Akses ditolak" } } }), { form: "Akses ditolak" });
});

test("price sorting compares one explicit currency and places unavailable tariffs last", () => {
  const row = (id, extra) => ({ id, name: "Paket " + id, group: "A", package_type: "full_package", is_active: true, has_visa_only: false, ...extra });
  const rows = [row(1, { price_sar: "2000.25", price_idr: "5000000.50" }), row(2, { price_sar: "1500.25", price_idr: "8000000.50" }), row(3, { price: "1", price_sar: null, price_idr: null })];
  assert.deepEqual(pricing.filterPackages(rows, { ...pricing.defaultPackageFilters(), sort: "price_sar_asc" }, "2026-10-21").map(row => row.id), [2, 1, 3]);
  assert.deepEqual(pricing.filterPackages(rows, { ...pricing.defaultPackageFilters(), sort: "price_desc" }, "2026-10-21").map(row => row.id), [2, 1, 3]);
});

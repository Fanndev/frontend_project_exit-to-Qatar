import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { createRequire } from "node:module";
import { realpath } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
let server, browser, base;
before(async () => {
  server = await createServer({ logLevel: "error", server: { host: "127.0.0.1", port: 0, fs: { allow: [process.cwd(), await realpath("node_modules")] } } });
  await server.listen();
  base = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : { channel: "msedge" }) });
});
after(async () => { await browser?.close(); await server?.close(); });
const fixture = () => ({
  id: 42, name: "Paket Uji", group: "Gelombang A", description: "Paket fixture untuk pengujian", package_type: "full_package", has_visa_only: false,
  is_active: true, is_archived: false, is_open: true, is_registration_closed: false, package_stage: "preparation",
  departure_date: "2026-12-20", registration_start_date: null, registration_end_date: null, quota: 34, max_bus: 3,
  whatsapp_group: "", terms_and_conditions: "<p>Ketentuan fixture pengujian</p>",
  price: "1234567.89", dp: "100000.25", visa_price: null, visa_dp: null,
  price_sar: "1500.25", price_idr: "7200000.50", dp_sar: "300.25", dp_idr: "1500000.50", visa_price_sar: null, visa_price_idr: null,
  variants: [{ id: 7, name: "Program Uji", variant_type: "full_package", price: "1234567.89", dp_amount: "100000.25", price_sar: "1500.25", price_idr: "7200000.50", dp_amount_sar: "300.25", dp_amount_idr: "1500000.50", hotel_aziziyyah_price_sar: null, hotel_aziziyyah_price_idr: null, benefits: [], is_active: true }],
});
async function open(t, view, width = 1280, overrides = {}) {
  const context = await browser.newContext({ viewport: { width, height: 1000 } });
  t.after(() => context.close());
  await context.addInitScript(() => {
    const accessToken = "e30." + btoa(JSON.stringify({ user_id: 1, exp: Math.floor(Date.now() / 1000) + 3600 })) + ".fixture";
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("adminSession", JSON.stringify({ accessToken, role: "admin" }));
  });
  const state = { item: fixture(), writes: [], fail: false, delay: 0, ...overrides };
  await context.route("**/api/**", async route => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    const send = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (request.method() !== "GET") {
      state.writes.push({ method: request.method(), pathname, data: request.postDataJSON() });
      if (state.delay) await new Promise(resolve => setTimeout(resolve, state.delay));
      return state.fail ? send({ price_sar: ["Tarif SAR ditolak oleh server fixture."] }, 400) : send({ ...state.item, ...request.postDataJSON() });
    }
    if (/\/paket\/42\/?$/.test(pathname)) return send(state.item);
    if (/\/paket\/$/.test(pathname)) return send([state.item]);
    if (pathname.endsWith("/accounts/me/")) return send({ id: 1, username: "Operator Uji", role: "admin", is_active: true });
    return send({ status: true, data: [], results: [] });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  await page.goto(`${base}/tests/catalog-pricing.html?view=${view}&id=42`);
  return { page, state };
}

test("standalone package form preserves failed edits and PATCHes only changed SAR pricing", async t => {
  const { page, state } = await open(t, "form");
  assert.equal(await page.getByLabel("Harga SAR", { exact: true }).getAttribute("type"), "number");
  assert.equal(await page.getByLabel("Harga SAR", { exact: true }).getAttribute("step"), "0.01");
  await page.getByLabel("Harga SAR", { exact: true }).fill("1600.25");
  assert.equal(await page.getByLabel("Harga IDR", { exact: true }).inputValue(), "7200000.50");
  state.fail = true;
  await page.getByRole("button", { name: "Update Data", exact: true }).click();
  await page.getByText("Tarif SAR ditolak oleh server fixture.", { exact: false }).first().waitFor();
  assert.equal(await page.getByLabel("Harga SAR", { exact: true }).inputValue(), "1600.25");
  assert.equal(state.writes.length, 1);
  assert.equal(state.writes[0].method, "PATCH");
  assert.equal(state.writes[0].data.price_sar, "1600.25");
  for (const key of ["price", "dp", "visa_price", "visa_dp", "price_idr", "dp_idr"]) assert.equal(key in state.writes[0].data, false, key);
});

test("variant edit preserves independent prices, uses PATCH, and blocks double submit", async t => {
  const { page, state } = await open(t, "variant");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Harga SAR", { exact: true }).fill("1700.25");
  assert.equal(await page.getByLabel("Harga IDR", { exact: true }).inputValue(), "7200000.50");
  state.delay = 200;
  await page.locator("form").evaluate(form => { form.requestSubmit(); form.requestSubmit(); });
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(state.writes.length, 1);
  assert.equal(state.writes[0].method, "PATCH");
  assert.equal(state.writes[0].data.price_sar, "1700.25");
  assert.equal("price_idr" in state.writes[0].data, false);
  assert.equal("price" in state.writes[0].data, false);
});

test("variant errors keep both original-currency inputs and associate the server field error", async t => {
  const { page, state } = await open(t, "variant");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Harga SAR", { exact: true }).fill("1750.25");
  state.fail = true;
  await page.getByRole("button", { name: "Simpan Pilihan" }).click();
  await page.getByRole("dialog").getByRole("alert").first().waitFor();
  assert.equal(await page.getByLabel("Harga SAR", { exact: true }).getAttribute("aria-invalid"), "true");
  assert.equal(await page.getByLabel("Harga SAR", { exact: true }).inputValue(), "1750.25");
  assert.equal(await page.getByLabel("Harga IDR", { exact: true }).inputValue(), "7200000.50");
});

test("variant deletion uses an in-page confirmation and does not delete on cancel", async t => {
  const { page, state } = await open(t, "variant", 390);
  const nativeDialogs = [];
  page.on("dialog", dialog => { nativeDialogs.push(dialog.type()); void dialog.dismiss(); });
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByText("Program Uji").waitFor();
  await dialog.getByRole("button", { name: "Kembali" }).click();
  assert.equal(state.writes.length, 0);
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Ya, Hapus" }).click();
  await dialog.waitFor({ state: "hidden" });
  assert.deepEqual(nativeDialogs, []);
  assert.equal(state.writes.filter(write => write.method === "DELETE" && write.pathname.endsWith("/variants/7/")).length, 1);
});

test("Visa variants offer hotel tariffs while Reactivation has no DP or hotel editor", async t => {
  for (const type of ["visa_only", "reactivation_visa"]) {
    const item = fixture();
    item.package_type = type;
    item.variants[0].variant_type = type;
    const { page } = await open(t, "variant", 390, { item });
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    assert.equal(await page.getByLabel("DP SAR", { exact: true }).count(), 0);
    assert.equal(await page.getByLabel("DP IDR", { exact: true }).count(), 0);
    assert.equal(await page.getByLabel("Hotel Aziziyyah SAR", { exact: true }).count(), type === "visa_only" ? 1 : 0);
  }
});

test("changing account during a variant save discards the old draft and permits a fresh edit", async t => {
  const { page, state } = await open(t, "variant");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Harga SAR", { exact: true }).fill("1750.25");
  state.delay = 300;
  await page.getByRole("button", { name: "Simpan Pilihan" }).click();
  await page.evaluate(() => {
    const accessToken = "e30." + btoa(JSON.stringify({ user_id: 99, exp: Math.floor(Date.now() / 1000) + 3600 })) + ".fixture";
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("adminSession", JSON.stringify({ accessToken, role: "staff" }));
    window.dispatchEvent(new StorageEvent("storage", { key: "adminSession" }));
  });
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Harga SAR", { exact: true }).fill("1800.25");
  assert.equal(await page.getByLabel("Harga IDR", { exact: true }).inputValue(), "7200000.50");
});

test("list package dialog offers independent decimal tariffs on mobile and retains server errors", async t => {
  const { page, state } = await open(t, "catalog", 390);
  await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
  await page.locator('input[name="name"]').fill("Paket Baru");
  await page.locator('input[name="group"]').fill("Grup Baru");
  await page.getByLabel("Pilih tanggal keberangkatan...").fill("2026-12-31");
  await page.locator(".ql-editor").fill("Syarat paket untuk pengujian.");
  await page.getByLabel("Harga SAR", { exact: true }).fill("1800.25");
  await page.getByLabel("Harga IDR", { exact: true }).fill("8000000.50");
  state.fail = true;
  await page.getByRole("button", { name: /Simpan/ }).last().click();
  await page.getByText("Tarif SAR ditolak oleh server fixture.", { exact: false }).first().waitFor();
  assert.equal(await page.getByLabel("Harga SAR", { exact: true }).inputValue(), "1800.25");
  assert.equal(await page.getByLabel("Harga IDR", { exact: true }).inputValue(), "8000000.50");
  assert.equal(state.writes[0].data.price_sar, "1800.25");
  assert.equal(state.writes[0].data.price_idr, "8000000.50");
  assert.equal("price" in state.writes[0].data, false);
  const dialog = page.getByRole("dialog");
  assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth));
  for (let index = 0; index < 8; index++) {
    await page.keyboard.press("Tab");
    assert.ok(await dialog.evaluate(element => element.contains(document.activeElement)));
  }
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
});

test("initial variant tariffs must match the parent per currency before one create request", async t => {
  const { page, state } = await open(t, "catalog");
  await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
  await page.locator('input[name="name"]').fill("Paket Dengan Varian");
  await page.locator('input[name="group"]').fill("Grup Baru");
  await page.getByLabel("Pilih tanggal keberangkatan...").fill("2026-12-31");
  await page.locator(".ql-editor").fill("Syarat paket untuk pengujian.");
  await page.getByLabel("Harga SAR", { exact: true }).fill("1800.25");
  await page.getByLabel("Harga IDR", { exact: true }).fill("8000000.50");
  await page.getByRole("button", { name: "Tambah Pilihan", exact: false }).click();
  await page.getByPlaceholder("e.g. Exit Qatar + Visa Umrah BRN 85 Hari", { exact: true }).fill("Varian Baru");
  const rates = page.locator("fieldset").filter({ has: page.getByText("Tarif SAR dan IDR", { exact: true }) }).last();
  await rates.getByLabel("Harga SAR", { exact: true }).fill("1900.25");
  await rates.getByLabel("Harga IDR", { exact: true }).fill("8000000.50");
  await page.getByRole("button", { name: "Simpan Paket", exact: true }).click();
  await page.getByText("Harga dan DP SAR varian pertama harus sama dengan paket.", { exact: false }).first().waitFor();
  assert.equal(state.writes.length, 0);
  await rates.getByLabel("Harga SAR", { exact: true }).fill("1800.25");
  state.delay = 200;
  await page.getByRole("dialog").locator("form").evaluate(form => { form.requestSubmit(); form.requestSubmit(); });
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(state.writes.length, 1);
  assert.equal(state.writes[0].data.initial_variants[0].price_sar, "1800.25");
  assert.equal(state.writes[0].data.initial_variants[0].price_idr, "8000000.50");
  assert.equal("price" in state.writes[0].data.initial_variants[0], false);
});

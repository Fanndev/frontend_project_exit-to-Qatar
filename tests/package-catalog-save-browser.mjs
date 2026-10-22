import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "vite";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const base = "http://127.0.0.1:5278";
const server = await createServer({ server: { host: "127.0.0.1", port: 5278, strictPort: true } });
await server.listen();
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "msedge", headless: true });
const item = (extra = {}) => ({
  id: 901, name: "Review Package", group: "Batch Test", description: "Review description",
  price: "7500000.00", dp: null, visa_price: null, has_visa_only: false,
  package_type: "full_package", departure_date: "2027-12-01", terms_and_conditions: "Ketentuan review",
  is_active: true, is_archived: false, is_registration_closed: false,
  package_stage: "in_journey", variants: [], quota: 34, bus_count: 1, ...extra,
});
let failures = 0;
async function check(name, run) {
  console.log("RUN", name);
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const state = { requests: [], reject: false, rows: [item()], delay: 0 };
  const token = "h." + Buffer.from(JSON.stringify({ user_id: 1, role: "staff", exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url") + ".s";
  await context.addInitScript(token => {
    if (location.protocol !== "http:") return;
    localStorage.setItem("accessToken", token);
    localStorage.setItem("adminSession", JSON.stringify({ accessToken: token, role: "staff" }));
  }, token);
  await context.route("**/api/**", async route => {
    const request = route.request(), url = new URL(request.url());
    const send = (json, status = 200) => route.fulfill({ status, json });
    if (url.pathname.includes("/accounts/me")) return send({ id: 1, username: "QA", role: "staff", is_active: true });
    if (url.pathname.includes("/unread-count")) return send({ status: true, data: { unread_count: 0 } });
    if (request.method() !== "GET") {
      state.requests.push({ path: url.pathname, method: request.method(), body: request.postDataJSON() });
      if (state.delay) await new Promise(resolve => setTimeout(resolve, state.delay));
      if (state.reject) return send({ initial_variants: [{ price: ["Harga varian ditolak server."] }] }, 400);
      return send({ ...state.rows[0], ...request.postDataJSON(), id: 902 }, 201);
    }
    if (url.pathname === "/api/v1/paket/") return send(state.rows);
    if (url.pathname.startsWith("/api/v1/paket/901")) return send(state.rows[0]);
    return send({ status: true, data: [], pagination: { count: 0, num_pages: 1 } });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  try { await run(page, state); console.log("PASS", name); }
  catch (error) { failures++; console.error("FAIL", name, error.message); }
  finally { await context.unrouteAll({ behavior: "ignoreErrors" }); await context.close(); }
}
const go = (page, path) => page.goto(base + path, { waitUntil: "domcontentloaded" });

try {
  for (const service of ["full_package", "visa_only"]) {
    await check(`Metadata edit preserves ${service} operational stage`, async (page, state) => {
      if (service === "visa_only") state.rows = [item({ package_type: service, price: "0", visa_price: "2000000", has_visa_only: true, package_stage: "visa_counting" })];
      await go(page, "/admin/services");
      await page.getByRole("button", { name: "Tambah Data", exact: true }).waitFor();
      await go(page, "/admin/services/form?id=901");
      await page.getByRole("button", { name: "Update Data", exact: true }).waitFor();
      await Promise.all([
        page.waitForResponse(response => response.request().method() === "PATCH"),
        page.getByRole("button", { name: "Update Data", exact: true }).click(),
      ]);
      assert.equal(state.requests.length, 1);
      assert.ok(!("package_stage" in state.requests[0].body), "Metadata edit must not request an operational transition");
    });
  }

  await check("Failed atomic create retains all input; retry saves matching Visa variants once", async (page, state) => {
    await go(page, "/admin/services");
    await page.getByRole("table").getByText("Review Package", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
    await page.getByRole("button", { name: /Tambah Pilihan/ }).click();
    await page.locator('input[placeholder="e.g. Exit Qatar + Visa Umrah BRN 85 Hari"]').fill("Review Variant");
    await page.locator('input[placeholder="e.g. 5200000"]').fill("2000000");
    await page.locator('input[placeholder="Kosongkan = Tanpa DP"]').fill("500000");
    await page.locator('input[name="package_type"][value="visa_only"]').check();
    await page.locator('input[name="name"]').fill("Review Visa");
    await page.locator('input[name="group"]').fill("Test Group");
    await page.locator('textarea[name="description"]').fill("Review description");
    await page.locator('input[name="visa_price"]').fill("2000000");
    state.reject = true;
    await Promise.all([
      page.waitForResponse(response => response.request().method() === "POST"),
      page.getByRole("button", { name: "Simpan Paket", exact: true }).click(),
    ]);
    await page.getByRole("button", { name: "Simpan Paket", exact: true }).waitFor();
    assert.equal(state.requests.length, 1);
    assert.equal(state.requests[0].path, "/api/v1/paket/");
    assert.deepEqual(state.requests[0].body.initial_variants, [{
      name: "Review Variant", price: 2000000, dp_amount: null, variant_type: "visa_only", benefits: [], is_active: true,
    }]);
    assert.equal(await page.locator('input[name="name"]').inputValue(), "Review Visa");
    assert.equal(await page.locator('input[placeholder="e.g. Exit Qatar + Visa Umrah BRN 85 Hari"]').inputValue(), "Review Variant");
    assert.equal(await page.getByText("Paket berhasil ditambahkan.", { exact: true }).count(), 0);
    state.reject = false;
    state.delay = 400;
    await page.getByRole("button", { name: "Simpan Paket", exact: true }).click();
    assert.equal(await page.getByRole("button", { name: /Menyimpan/ }).isDisabled(), true);
    await page.locator('input[name="name"]').waitFor({ state: "detached" });
    assert.equal(state.requests.length, 2);
    assert.ok(state.requests.every(request => request.path === "/api/v1/paket/"));
  });

  await check("Abandoned new variants cannot block editing an existing package", async (page, state) => {
    await go(page, "/admin/services");
    await page.getByRole("table").getByText("Review Package", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
    await page.getByRole("button", { name: /Tambah Pilihan/ }).click();
    await page.getByRole("button", { name: "Batal", exact: true }).click();
    await page.getByRole("button", { name: "Aksi lainnya Review Package", exact: true }).click();
    await page.getByRole("menuitem", { name: "Edit Paket", exact: true }).click();
    await Promise.all([
      page.waitForResponse(response => response.request().method() === "PATCH"),
      page.getByRole("button", { name: "Simpan Paket", exact: true }).click(),
    ]);
    await page.locator('input[name="name"]').waitFor({ state: "detached" });
    assert.equal(state.requests.length, 1);
    assert.equal(state.requests[0].method, "PATCH");
    assert.ok(!("initial_variants" in state.requests[0].body));
  });

  await check("LA history is reachable by keyboard without new package or variant forms", async (page, state) => {
    state.rows = [item({ package_type: "land_arrangement", name: "Histori LA", package_stage: "preparation" })];
    await go(page, "/admin/services");
    await page.getByRole("tab", { name: /Full Paket/ }).focus();
    await page.keyboard.press("End");
    const laTab = page.getByRole("tab", { name: /Paket LA/ });
    assert.equal(await laTab.getAttribute("aria-selected"), "true");
    await page.getByRole("table").getByText("Histori LA", { exact: true }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Tambah Data", exact: true }).count(), 0);
    await page.getByRole("button", { name: /Detail Histori LA/ }).click();
    await page.getByRole("heading", { name: "Histori LA", exact: true }).waitFor();
    assert.equal(await page.getByRole("button", { name: /Tambah Pilihan|Edit Paket/ }).count(), 0);
    await go(page, "/admin/services/form?id=901");
    await page.getByRole("button", { name: "Lihat Riwayat Paket", exact: true }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Update Data", exact: true }).count(), 0);
  });

  await check("Public registration excludes Reactivation and LA but retains existing Full Package", async (page, state) => {
    state.rows = [
      item({ name: "Full Public", package_stage: "preparation", is_open: true }),
      item({ id: 902, name: "Reactivation Hidden", package_type: "reactivation_visa", package_stage: "preparation", is_open: false }),
      item({ id: 903, name: "LA Hidden", package_type: "land_arrangement", package_stage: "preparation", is_open: false }),
    ];
    await go(page, "/jadwal-bus");
    await page.getByRole("heading", { name: "Full Public", exact: true }).waitFor();
    assert.equal(await page.getByRole("heading", { name: "Reactivation Hidden", exact: true }).count(), 0);
    assert.equal(await page.getByRole("heading", { name: "LA Hidden", exact: true }).count(), 0);
  });
} finally { await browser.close(); await server.close(); }
if (failures) process.exitCode = 1;

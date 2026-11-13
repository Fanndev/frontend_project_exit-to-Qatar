import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { createRequire } from "node:module";
import { mkdir, realpath } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
let server, browser, base;
const evidence = "docs/qa/company-ipaymu";
const full = {
  id: 42, name: "Jadwal Sintetis Desember", group: "QA", description: "Rute uji Makkah–Doha–Makkah",
  package_type: "full_package", is_active: true, is_archived: false, is_open: true,
  is_registration_closed: false, package_stage: "preparation", departure_date: "2026-12-20",
  terms_and_conditions: "Persyaratan sintetis: paspor berlaku 6 bulan. Bagasi tambahan di luar paket.",
  variants: [{ id: 7, package: 42, name: "Varian Sintetis IDR", variant_type: "full_package", is_active: true,
    price_idr: "7200000.50", price_sar: "1500.25", dp_amount_idr: "1500000.50", dp_amount_sar: "300.25", benefits: ["Bus uji", "Visa uji"] }],
};
const visa = { ...full, id: 43, name: "Visa Sintetis", package_type: "visa_only", variants: [
  { id: 8, package: 43, name: "Visa Sintetis 30 Hari", variant_type: "visa_only", is_active: true, duration_days: 30,
    price_idr: "1200000.00", price_sar: null, benefits: ["Pengajuan visa sintetis"] },
  { id: 9, package: 43, name: "Visa Sintetis SAR 60 Hari", variant_type: "visa_only", is_active: true, duration_days: 60,
    price_idr: null, price_sar: "480.25", benefits: ["Pengajuan visa sintetis kedua"] },
] };
before(async () => {
  await mkdir(evidence, { recursive: true });
  server = await createServer({ logLevel: "error", server: { host: "127.0.0.1", port: 0, fs: { allow: [process.cwd(), await realpath("node_modules")] } } });
  await server.listen();
  base = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({ headless: true, channel: "msedge" });
});
after(async () => { await browser?.close(); await server?.close(); });
async function open(t, path, width = 1280, options = {}) {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width, height: 900 } });
  t.after(() => context.close());
  // Install test-only motion settings for every document, including Vite's initial dependency reload.
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = "*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; scroll-behavior: auto !important; }";
      document.head.append(style);
    }, { once: true });
  });
  const writes = [];
  await context.route("**/*", async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.pathname.startsWith("/api/")) {
      if (req.method() !== "GET") {
        writes.push({ path: url.pathname, body: req.postData() });
        if (url.pathname.endsWith("/exit-qatar-eligibility/")) return route.fulfill({ contentType: "application/json", body: '{"eligible":true}' });
        return route.fulfill({ status: 404, contentType: "application/json", body: '{}' });
      }
      // Deliberately exclude selected full package from page one: regression case.
      const body = /\/paket\/42\/$/.test(url.pathname) ? full
        : /\/paket\/43\/$/.test(url.pathname) ? visa
        : /\/paket\/$/.test(url.pathname) ? { results: options.catalog ? [full, visa] : [visa], next: null }
        : { status: true, data: [], results: [] };
      return route.fulfill({ contentType: "application/json", body: JSON.stringify(body) });
    }
    if (url.origin !== base) return route.abort();
    return route.continue();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  await page.goto(base + path);
  return { page, writes };
}
for (const width of [1280, 390]) {
  test(`selected schedule survives reload outside catalog first page (${width})`, async t => {
    const { page, writes } = await open(t, "/register?package=42", width);
    await page.getByRole("region", { name: "Rincian layanan sebelum mengisi data" }).waitFor();
    const preview = page.getByRole("region", { name: "Rincian layanan sebelum mengisi data" });
    assert.match(await preview.innerText(), /Jadwal Sintetis Desember/);
    assert.match(await preview.innerText(), /20 Desember 2026/);
    assert.match(await preview.innerText(), /7\.200\.000,5/);
    assert.match(await preview.innerText(), /1\.500\.000,5/);
    const boxes = page.locator('input[type="checkbox"]');
    assert.ok(await boxes.count() >= 2);
    for (const box of await boxes.all()) assert.equal(await box.isChecked(), false);
    await page.screenshot({ path: `${evidence}/register-${width}.png`, fullPage: true });
    await preview.screenshot({ path: `${evidence}/preview-${width}.png` });
    await page.reload();
    await preview.waitFor();
    assert.match(await preview.innerText(), /20 Desember 2026/);
    assert.equal(writes.length, 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  });
  test(`public company contact and FAQ navigation (${width})`, async t => {
    const { page, writes } = await open(t, "/kontak", width);
    const contact = page.getByRole("region", { name: "Kontak perusahaan" });
    await contact.waitFor();
    assert.match(await contact.innerText(), /PT LENTERA MAKKAH MADINAH/);
    assert.match(await contact.innerText(), /Kopang Rembiga/);
    assert.equal(await contact.getByRole("link", { name: "support@exitbymisykat.com" }).getAttribute("href"), "mailto:support@exitbymisykat.com");
    assert.equal(await contact.getByRole("link", { name: "+62 878-2411-1114", exact: true }).getAttribute("href"), "https://wa.me/6287824111114");
    await page.screenshot({ path: `${evidence}/contact-${width}.png`, fullPage: true });
    await contact.screenshot({ path: `${evidence}/company-contact-${width}.png` });
    await page.locator("footer").getByRole("link", { name: "FAQ", exact: true }).click();
    await page.waitForURL("**/#faq");
    await page.locator("#faq").waitFor();
    await page.waitForFunction(() => { const y = document.querySelector('#faq')?.getBoundingClientRect().top; return y != null && y >= -30 && y < innerHeight; });
    assert.equal(writes.length, 0);
  });
}
test("Visa Only restores the explicit schedule and never silently substitutes another", async t => {
  const { page, writes } = await open(t, "/daftar-visa?package=43", 390);
  await page.getByRole("region", { name: "Rincian layanan sebelum mengisi data" }).waitFor();
  assert.match(await page.getByRole("region", { name: "Rincian layanan sebelum mengisi data" }).innerText(), /Visa Sintetis 30 Hari/);
  await page.reload();
  await page.getByRole("region", { name: "Rincian layanan sebelum mengisi data" }).waitFor();
  assert.equal(await page.locator('input[type="checkbox"]').first().isChecked(), false);
  assert.equal(writes.length, 0);
});

for (const width of [1280, 390]) test(`catalog → preview → synthetic identity → payment choices (${width})`, async t => {
  const { page, writes } = await open(t, "/jadwal-bus", width, { catalog: true });
  await page.getByRole("button", { name: "Lihat detail Jadwal Sintetis Desember", exact: true }).click();
  await page.getByRole("button", { name: "Daftar Sekarang", exact: true }).click({ timeout: 30000 });
  await page.waitForURL("**/register?package=42");
  await page.getByRole("region", { name: "Rincian layanan sebelum mengisi data" }).waitFor();
  await page.getByPlaceholder("CONTOH: A12345678").fill("QA123456");
  await page.getByPlaceholder("16 digit NIK sesuai KTP").fill("1234567890123456");
  await page.getByPlaceholder("Contoh: MUHAMMAD FARHAN RIYADI").fill("JAMAAH SINTETIS QA");
  await page.getByLabel("Tempat lahir sesuai identitas").fill("Kota QA");
  await page.locator('input[type="date"]').fill("1996-01-02");
  await page.getByRole("button", { name: "Perempuan", exact: true }).click();
  await page.getByPlaceholder("812-3456-7890").fill("81234567890");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jp1sAAAAASUVORK5CYII=", "base64");
  for (const field of await page.locator('input[type="file"]').all()) await field.setInputFiles({ name: "sintetis-qa.png", mimeType: "image/png", buffer: png });
  for (const box of await page.locator('input[type="checkbox"]').all()) await box.check();
  await page.getByRole("button", { name: "Lanjutkan ke Pemilihan Paket", exact: true }).click();
  await page.getByRole("button", { name: "Ya, Sudah Sesuai", exact: true }).click();
  await page.waitForURL(/step=2/);
  await page.getByRole("radio", { name: "Varian Sintetis IDR", exact: true }).click();
  await page.getByRole("button", { name: /Lanjut.*Pembayaran/ }).click();
  await page.getByRole("button", { name: "Ya, Sudah Sesuai", exact: true }).click();
  await page.waitForURL(/step=3/);
  await page.locator('input[name="registration-currency"][value="IDR"]').check();
  await page.waitForURL(/currency=IDR/);
  assert.equal(await page.locator('input[type="checkbox"]').first().isChecked(), false);
  assert.match(page.url(), /package=42/);
  assert.match(page.url(), /variant=7/);
  assert.match(page.url(), /currency=IDR/);
  await page.screenshot({ path: `${evidence}/payment-${width}.png`, fullPage: true });
  // Back/forward preserve draft and choices; reload preserves only public selection, not personal data or consent.
  await page.goBack();
  assert.equal(await page.getByRole("radio", { name: "Varian Sintetis IDR", exact: true }).getAttribute("aria-checked"), "true");
  await page.goForward();
  await page.waitForURL(/currency=IDR/);
  await page.waitForFunction(() => document.querySelector('input[name="registration-currency"][value="IDR"]')?.checked);
  await page.reload();
  await page.getByRole("region", { name: "Rincian layanan sebelum mengisi data" }).waitFor();
  await page.waitForFunction(() => document.querySelector('input[name="registration-currency"][value="IDR"]')?.checked);
  assert.equal(await page.locator('input[name="registration-currency"][value="IDR"]').isChecked(), true);
  assert.equal(await page.locator('input[type="checkbox"]').first().isChecked(), false);
  assert.equal(writes.filter(item => !item.path.endsWith("/exit-qatar-eligibility/") && !item.path.endsWith("/jamaah-detail/")).length, 0);
});

test("all information pages are public, share the operator identity and refund terms", async t => {
  const { page, writes } = await open(t, "/tentang-kami");
  for (const path of ["/tentang-kami", "/kontak", "/syarat-ketentuan", "/kebijakan-privasi", "/kebijakan-pembatalan", "/refund"]) {
    await page.goto(base + path);
  await page.addStyleTag({ content: "*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; scroll-behavior: auto !important; }" });
    await page.locator("footer").waitFor();
    assert.match(await page.locator("footer").innerText(), /PT LENTERA MAKKAH MADINAH/);
    assert.doesNotMatch(await page.locator("body").innerText(), /PT NURIS|3–5 Hari|non-refundable|Misykat Group/i);
    assert.doesNotMatch(page.url(), /login/);
    if (["/syarat-ketentuan", "/kebijakan-pembatalan", "/refund"].includes(path)) {
      assert.match(await page.locator("body").innerText(), /1×24 jam/);
      assert.match(await page.locator("body").innerText(), /100%/);
    }
  }
  assert.equal(writes.length, 0);
});

test("invalid or wrong-service schedule IDs never substitute an available package", async t => {
  const { page, writes } = await open(t, "/register?package=43");
  await page.getByRole("alert").first().waitFor();
  assert.equal(await page.getByRole("region", { name: "Rincian layanan sebelum mengisi data" }).count(), 0);
  await page.goto(base + "/daftar-visa?package=42");
  await page.getByRole("heading", { name: "Pilih Layanan Visa Only", exact: true }).waitFor();
  assert.equal(await page.getByRole("region", { name: "Rincian layanan sebelum mengisi data" }).count(), 0);
  await page.goto(base + "/daftar-visa");
  await page.getByRole("heading", { name: "Pilih Layanan Visa Only", exact: true }).waitFor();
  assert.equal(writes.length, 0);
});

test("changing Visa variant preserves the new variant and its own currency on reload", async t => {
  const { page, writes } = await open(t, "/daftar-visa?package=43", 390);
  await page.getByRole("radio", { name: "Visa Sintetis SAR 60 Hari", exact: true }).click();
  await page.waitForURL(/variant=9/);
  await page.getByRole("button", { name: /SAR/ }).click();
  await page.waitForURL(/currency=SAR/);
  await page.reload();
  assert.equal(await page.getByRole("radio", { name: "Visa Sintetis SAR 60 Hari", exact: true }).isChecked(), true);
  assert.match(page.url(), /variant=9/);
  assert.match(page.url(), /currency=SAR/);
  assert.equal(writes.length, 0);
});

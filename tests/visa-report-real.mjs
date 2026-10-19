// Explicit opt-in: real local Django/PostgreSQL, synthetic demo accounts only, no API fixtures.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
assert.equal(process.env.VISA_REPORT_QA, "1", "Set VISA_REPORT_QA=1 for the isolated Docker demo.");
const base = process.env.VISA_REPORT_BASE || "http://127.0.0.1:5181";
assert.equal(new URL(base).hostname, "127.0.0.1");
const api = `${base}/api/v1`;
const password = "Demo-Local!2026#QA";
async function login(username) {
  const response = await fetch(`${api}/accounts/login/`, { method: "POST",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
  assert.equal(response.status, 200);
  const { access } = await response.json();
  const headers = { Authorization: `Bearer ${access}` };
  const identity = await (await fetch(`${api}/accounts/me/`, { headers })).json();
  assert.equal(identity.username, username);
  return { token: access, headers, identity };
}
const staff = await login("demo_visa_1019");
assert.equal(staff.identity.report_format, "visa");
const list = await (await fetch(`${api}/admin/reports/team-reports/`, { headers: staff.headers })).json();
const seed = list.data.find(r => r.report_data?.notes === "[DEMO-VISA-z8qu5d5bxr]");
assert(seed, "Run seed_visa_report_demo first.");
const out = ".qa_runtime/z8qu5d5bxr";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: "msedge" });
try {
  const context = await browser.newContext({ viewport: { width: 375, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"] });
  await context.addInitScript(({ token }) => {
    localStorage.setItem("accessToken", token);
    localStorage.setItem("adminSession", JSON.stringify({ accessToken: token, role: "staff" }));
  }, { token: staff.token });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const posts = [];
  page.on("request", request => {
    if (request.method() === "POST" && request.url().endsWith("/team-reports/")) posts.push(request);
  });
  await page.goto(`${base}/admin/reports?view=team&tab=notes&compose=1`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Laporan Visa Only", exact: true }).waitFor();
  await page.getByLabel("Paket laporan *", { exact: true }).selectOption(String(seed.package));
  await page.getByText("32 jamaah belum terbit", { exact: true }).waitFor();
  assert.equal(await page.getByLabel("Bus laporan", { exact: true }).count(), 0);
  await page.getByLabel("Setor paspor ke Al Hatim (jamaah) *", { exact: true }).fill("11");
  await page.getByLabel("Setor paspor ke Al Mudhef (jamaah) *", { exact: true }).fill("4");
  await page.getByLabel("Catatan tambahan", { exact: true }).fill(`[QA-VISA-REAL] ${Date.now()}`);
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const rect = await page.getByLabel("Setor paspor ke Al Hatim (jamaah) *", { exact: true }).boundingBox();
    assert(rect && rect.x >= 0 && rect.x + rect.width <= width, `Input clipped at ${width}px`);
    await page.screenshot({ path: `${out}/visa-editor-${width}.png`, fullPage: true });
  }
  const responsePromise = page.waitForResponse(r => r.request().method() === "POST" && r.url().endsWith("/team-reports/"));
  await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
  const response = await responsePromise;
  assert.equal(response.status(), 201, await response.text());
  const saved = (await response.json()).data;
  assert.equal(saved.schema_version, 2);
  assert.equal(saved.report_data.passport_al_hatim, 11);
  assert.equal(saved.report_data.passport_al_mudhef, 4);
  assert.equal(saved.result.pending_count, 32);
  const message = page.getByLabel("Teks pesan laporan", { exact: true });
  await message.waitFor();
  assert.match(await message.inputValue(), /Al Hatim: 11 jamaah/);
  assert.match(await message.inputValue(), /Al Mudhef: 4 jamaah/);
  assert.equal(await page.getByText("Jumlah bus", { exact: true }).count(), 0);
  assert.equal(await page.getByText("buses", { exact: true }).count(), 0);
  await page.getByRole("button", { name: "Salin Lagi", exact: true }).click();
  await page.getByText("Pesan tersalin · Seluruh laporan.", { exact: true }).waitFor();
  assert.equal(posts.length, 1, "Copy retry must not POST again");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(copied, /Al Hatim: 11 jamaah/);
  for (const extension of ["pdf", "xlsx"]) {
    const download = await fetch(`${api}/admin/reports/team-reports/${saved.id}/export/?file_type=${extension}`,
      { headers: staff.headers });
    assert.equal(download.status, 200);
    const bytes = Buffer.from(await download.arrayBuffer());
    assert(bytes.length > 100);
    assert.equal(bytes.subarray(0, extension === "pdf" ? 5 : 2).toString(), extension === "pdf" ? "%PDF-" : "PK");
    await writeFile(`${out}/visa-report.${extension}`, bytes);
  }
  const other = await login("demo_hotel_1019");
  const denied = await fetch(`${api}/admin/reports/team-reports/${saved.id}/`, { headers: other.headers });
  assert.equal(denied.status, 404);
  const admin = await login("demo_admin_1019");
  const filtered = await (await fetch(`${api}/admin/reports/team-reports/?author_id=${staff.identity.id}&report_type=visa`,
    { headers: admin.headers })).json();
  assert(filtered.data.every(r => r.author === staff.identity.id && r.report_type === "visa"));
  await writeFile(`${out}/result.json`, JSON.stringify({ status: "PASS", report: saved.id,
    widths: [375, 768, 1024, 1440], singlePost: true, realClipboard: true, exports: ["pdf", "xlsx"],
    otherAccountStatus: denied.status, filteredCount: filtered.pagination.count }, null, 2));
  console.log("PASS real PostgreSQL: Visa create/copy, four widths, PDF/XLSX, Staff isolation and Admin account filter.");
} finally {
  await browser.close();
}

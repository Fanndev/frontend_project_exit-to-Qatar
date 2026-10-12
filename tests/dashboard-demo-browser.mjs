import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createDashboardDemo } from "../scripts/dashboard-demo-data.mjs";
import { startDashboardDemo } from "../scripts/preview-dashboard-demo.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const output = "docs/qa/dashboard-demo";
await mkdir(output, { recursive: true });
const seedPath = path.join(await mkdtemp(path.join(tmpdir(), "exit-dashboard-browser-")), "seed.json");
await writeFile(seedPath, JSON.stringify(createDashboardDemo("2026-10-12")));
const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : {}) });
const results = [], requests = [], errors = [];
try {
  for (const [role, port] of [["admin", 5201], ["staff", 5202]]) {
    const server = await startDashboardDemo({ role, port, seedPath });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    try {
      const page = await context.newPage();
      page.on("pageerror", error => errors.push(error.message));
      page.on("requestfailed", request => console.error(`Preview ${role} request failed: ${request.url()} ${request.failure()?.errorText}`));
      page.on("request", request => { if (request.url().includes("/api/")) requests.push({ role, url: request.url(), method: request.method() }); });
      await context.route("**/*", route => route.request().url().startsWith(`http://127.0.0.1:${port}`) ? route.continue() : route.abort());
      await page.goto(`http://127.0.0.1:${port}/admin/dashboard`, { waitUntil: "domcontentloaded" });
      await page.getByTestId("dashboard-summary-card").first().waitFor();
      assert.ok(await page.getByRole("note").getByText(/DATA DEMO/).isVisible());
      const labels = await page.getByTestId("dashboard-summary-card").locator("h2").allTextContents();
      assert.deepEqual(labels, role === "admin" ? ["Total Jamaah", "Total Batal", "Bus Aktif", "Paket Aktif", "Pendapatan Bulanan"] : ["Total Jamaah", "Total Batal", "Bus Aktif", "Paket Aktif"]);
      assert.ok((await page.getByTestId("dashboard-summary-card").filter({ hasText: "Total Batal" }).innerText()).includes("55"));
      assert.equal(await page.getByRole("heading", { name: "Pekerjaan Prioritas", exact: true }).count(), 0);
      assert.ok(await page.getByText("617", { exact: true }).isVisible());
      assert.ok(await page.getByText("Lewat 3 hari", { exact: true }).isVisible());
      assert.ok(await page.getByText("Berakhir hari ini", { exact: true }).isVisible());
      for (const [label, value] of [["Visa Only", "370"], ["Reactivation Visa", "140"], ["Paket LA", "40"], ["Exit Qatar", "1.250"]]) {
        await page.getByLabel("Kategori layanan").getByRole("button", { name: label, exact: true }).click();
        assert.ok(await page.getByText(value, { exact: true }).first().isVisible());
      }
      await page.getByRole("button", { name: "Notifikasi", exact: true }).click();
      const priceTask = page.getByRole("menuitem").filter({ hasText: "Perbarui harga paket" });
      assert.ok((await priceTask.innerText()).includes("4 juta menjadi 5 juta"));
      await priceTask.click();
      if (role === "staff") await priceTask.getByText(/Dibaca \(demo tersimpan\)/).waitFor();
      else assert.ok((await priceTask.innerText()).includes("Belum dibaca"), "Admin viewing must not mark the recipient task read");
      assert.ok(!requests.some(request => request.role === role && request.method !== "GET" && request.url.includes("/api/")), "reading a demo task never writes to the real API");
      await page.keyboard.press("Escape");
      const before = await page.getByTestId("dashboard-updated").getAttribute("datetime");
      await page.getByRole("button", { name: "Segarkan Data", exact: true }).click();
      await page.waitForFunction(value => document.querySelector('[data-testid="dashboard-updated"]')?.getAttribute("datetime") !== value, before);
      if (role === "staff") {
        assert.equal(await page.getByTestId("dashboard-finance").count(), 0);
        assert.ok(!requests.some(request => request.role === "staff" && /reports\/(revenue|packages\/performance)/.test(request.url)));
      } else {
        await page.getByTestId("dashboard-finance").getByText("Exit Qatar — Oktober", { exact: true }).waitFor();
        assert.ok((await page.getByTestId("dashboard-summary-card").last().innerText()).includes("690.000.000"));
      }
      await page.screenshot({ path: `${output}/${role}-desktop.png`, fullPage: true });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 1);
      await page.getByTestId("dashboard-hero").waitFor();
      await page.getByTestId("dashboard-summary-card").first().waitFor();
      await page.getByTestId("dashboard-updated").waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await page.screenshot({ path: `${output}/${role}-mobile.png`, fullPage: true });
      assert.ok(await page.getByTestId("dashboard-hero").isVisible(), "mobile evidence must capture a rendered dashboard, not an intermediate reload");
      const write = await context.request.post(`http://127.0.0.1:${port}/api/v1/paket/101/`, { data: { price: 5000000 } });
      assert.equal(write.status(), 405);
      const finance = await context.request.get(`http://127.0.0.1:${port}/api/v1/admin/reports/revenue/`);
      assert.equal(finance.status(), role === "staff" ? 403 : 200);
      results.push({ role, status: "PASS", assertions: "summary/monitoring/countdown/services/tasks/read-only/refresh/responsive/finance" });
      console.log(`PASS preview dashboard ${role}`);
    } catch (error) {
      results.push({ role, status: "FAIL", error: String(error) });
      console.error(`FAIL preview dashboard ${role}: ${error.message}`);
      process.exitCode = 1;
    } finally { await context.close(); await server.close(); }
  }
  assert.deepEqual(errors, []);
} finally {
  await writeFile(output + "/browser-results.json", JSON.stringify({ results, requests, errors }, null, 2));
  await browser.close();
}

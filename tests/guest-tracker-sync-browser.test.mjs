import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { createServer } from "vite";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");

test("tracker refresh keeps the result visible and adopts updated API stages and registration status", async () => {
  const server = await createServer({ logLevel: "error", server: { host: "127.0.0.1", port: 0 } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, channel: "msedge" });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    let lookups = 0;
    await page.route("**/v1/core/public-settings/", (route) => route.fulfill({ status: 200, contentType: "application/json", body: '{"data":{}}' }));
    await page.route("**/v1/guest/departure-checklist/**", (route) => route.fulfill({ status: 404, contentType: "application/json", body: '{"status":false}' }));
    await page.route("**/v1/guest/jamaah-detail/", async (route) => {
      lookups += 1;
      if (lookups > 1) await new Promise((resolve) => setTimeout(resolve, 200));
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
        type: "full_package",
        data: {
          id: 72, full_name: "Jamaah Uji", package_name: "Paket Uji", passport_number: "TEST12345",
          status: lookups > 1 ? "pending_approval" : "registered",
          status_display: lookups > 1 ? "Menunggu Persetujuan" : "Disetujui (Approve)",
          invoice_status: lookups > 1 ? "pending" : "dp_paid",
          package_stage: "departure_preparation", package_stage_display: "Persiapan Keberangkatan",
          departure_information_stage: lookups > 1 ? "meeting_point" : "registration",
          departure_information_stage_display: lookups > 1 ? "Info Titik Kumpul" : "Masa Pendaftaran",
          scheduled_departure_date: "2027-01-01", tracking_timezone: "Asia/Riyadh",
          server_time: "2026-11-07T08:00:00Z",
        },
      }) });
    });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/calculator?passport=TEST12345`);
    await page.getByText("Tahapan Informasi Keberangkatan").waitFor();
    assert.equal(await page.getByText("Tahap 1 dari 5 · Masa Pendaftaran").count(), 1);
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.getByText("Memperbarui data dari server…").waitFor();
    assert.equal(await page.getByText("Tahapan Informasi Keberangkatan").count(), 1);
    await page.getByText("Tahap 3 dari 5 · Titik Kumpul").waitFor();
    await page.getByText("Pendaftaran: Menunggu Persetujuan", { exact: true }).waitFor();
    assert.ok(lookups >= 2);
  } finally {
    await browser.close();
    await server.close();
  }
});

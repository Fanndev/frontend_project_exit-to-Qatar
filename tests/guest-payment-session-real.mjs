import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { createServer } from "vite";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");

test("seeded DP jamaah can verify invoice ownership and open remaining payment", async () => {
  const server = await createServer({ logLevel: "error", server: { host: "127.0.0.1", port: 0 } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, channel: "msedge" });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const url = `http://127.0.0.1:${server.httpServer.address().port}`;
    await page.goto(`${url}/calculator?passport=DEMO010001`);
    await page.getByRole("button", { name: "Bayar Sisa Tagihan Sekarang" }).click();
    const dialog = page.getByRole("dialog", { name: "Verifikasi Pembayaran" });
    await dialog.getByRole("button", { name: "Kirim Kode ke WhatsApp Saya" }).click();
    const code = (await dialog.getByText(/Kode pengujian lokal:/).innerText()).match(/\d{6}/)?.[0];
    assert.match(code ?? "", /^\d{6}$/);
    await dialog.getByLabel("Kode verifikasi 6 angka").fill(code);
    await dialog.getByRole("button", { name: "Buka Pembayaran" }).click();
    await page.waitForURL(/\/package-payment\/DEMO-ALL-TODAY-002$/);
    await page.getByText("DEMO-ALL-TODAY-002").first().waitFor();
    await page.getByText(/Rp 5[.]000[.]000/).first().waitFor();
    assert.equal(await page.getByText("Sesi pemilik invoice tidak tersedia.").count(), 0);
  } finally {
    await browser.close();
    await server.close();
  }
});

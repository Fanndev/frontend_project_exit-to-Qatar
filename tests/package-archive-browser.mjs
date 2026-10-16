import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const base = "http://127.0.0.1:5275";
const row = (id, extra = {}) => ({
  id, name: `Paket ${id}`, group: `Batch ${id}`, description: "",
  price: 7500000, dp: 1500000, visa_price: null, has_visa_only: false,
  is_active: true, is_archived: false, package_stage: "preparation",
  departure_date: "2026-10-20", created_at: "2026-10-01T00:00:00Z",
  bus_count: 1, total_jamaah: 0, checked_in_count: 0, sisa_quota: 20,
  terms_and_conditions: "", whatsapp_group: "", variants: [], buses: [], ...extra,
});
const items = [row(1), row(2, { is_active: false }), row(3, { is_active: false, is_archived: true }), row(4, { has_visa_only: true, visa_price: 2000000 }), row(5, { has_visa_only: true, visa_price: 2000000, is_archived: true, is_active: false })];
const server = await createServer({ server: { host: "127.0.0.1", port: 5275, strictPort: true } });
await server.listen();
const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : {}) });
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 950 }, reducedMotion: "reduce" });
    const token = "header." + Buffer.from(JSON.stringify({ user_id: 1, role: "admin", exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url") + ".signature";
    await context.addInitScript((token) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem("adminSession", JSON.stringify({ accessToken: token, role: "admin" }));
    }, token);
    await context.route("**/api/**", async route => {
      const url = new URL(route.request().url());
      const detail = url.pathname.match(/\/paket\/(\d+)\/?$/);
      const body = url.pathname.includes("/accounts/me/") ? { id: 1, username: "QA", role: "admin", is_active: true }
        : url.pathname === "/api/v1/paket/" ? items
        : detail ? items.find(x => x.id === Number(detail[1]))
        : { status: true, data: [], pagination: { count: 0, num_pages: 1 } };
      await route.fulfill({ json: body });
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(5000);
    await page.goto(base + "/admin/services");
    await page.getByRole("button", { name: "Detail Paket 1", exact: true }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Detail Paket 2", exact: true }).count(), 1);
    assert.equal(await page.getByRole("button", { name: "Detail Paket 3", exact: true }).count(), 0);
    await page.getByRole("button", { name: "Tampilan paket", exact: true }).click();
    await page.getByRole("menuitemradio", { name: "Arsip", exact: true }).click();
    await page.getByRole("button", { name: "Detail Paket 3", exact: true }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Detail Paket 1", exact: true }).count(), 0);
    assert.match(await page.locator("[data-package-badges]:visible").innerText(), /Diarsipkan/);
    await page.getByRole("tab", { name: /Visa Only/ }).click();
    await page.getByRole("button", { name: "Detail Paket 5", exact: true }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Detail Paket 4", exact: true }).count(), 0);
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await page.getByRole("button", { name: "Detail Paket 4", exact: true }).waitFor();
    await page.goto(base + "/admin/services/3");
    await page.getByText("Diarsipkan", { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(`PASS archive catalog and detail at ${width}px`);
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}

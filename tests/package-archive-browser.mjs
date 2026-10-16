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
  for (const [role, width] of [["admin", 1440], ["admin", 390], ["staff", 1440]]) {
    const original = structuredClone(items);
    const writes = [];
    let failure = false;
    let release;
    const context = await browser.newContext({ viewport: { width, height: 950 }, reducedMotion: "reduce" });
    const token = "header." + Buffer.from(JSON.stringify({ user_id: 1, role, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url") + ".signature";
    await context.addInitScript(({ token, role }) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem("adminSession", JSON.stringify({ accessToken: token, role }));
    }, { token, role });
    await context.route("**/api/**", async route => {
      const url = new URL(route.request().url());
      const action = url.pathname.match(/\/paket\/(\d+)\/(archive|unarchive)\/$/);
      if (action && route.request().method() === "POST") {
        writes.push({ path: url.pathname, method: route.request().method(), auth: route.request().headers().authorization });
        if (failure) return route.fulfill({ status: 400, json: { detail: "Paket sedang diproses. Coba lagi." } });
        await new Promise(resolve => { release = resolve; });
        const item = items.find(x => x.id === Number(action[1]));
        item.is_archived = action[2] === "archive";
        item.is_active = !item.is_archived;
        return route.fulfill({ json: item });
      }
      const detail = url.pathname.match(/\/paket\/(\d+)\/?$/);
      const body = url.pathname.includes("/accounts/me/") ? { id: 1, username: "QA", role, is_active: true }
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
    await page.goto(base + "/admin/services");
    const chooseArchiveView = async (name) => {
      await page.getByRole("button", { name: "Tampilan paket", exact: true }).click();
      await page.getByRole("menuitemradio", { name, exact: true }).click();
    };
    const openAction = async (id, label) => {
      await page.getByRole("button", { name: `Aksi lainnya Paket ${id}`, exact: true }).click();
      await page.getByRole("menuitem", { name: label, exact: true }).click();
    };
    for (const id of [1, 4]) {
      const writesBefore = writes.length;
      if (id === 4) await page.getByRole("tab", { name: /Visa Only/ }).click();
      await openAction(id, "Arsipkan Paket");
      let dialog = page.getByRole("dialog", { name: "Arsipkan Paket?" });
      await dialog.waitFor();
      const bounds = await dialog.boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width);
      assert.match(await dialog.innerText(), /tidak menghapus jamaah maupun transaksi/i);
      await dialog.getByRole("button", { name: "Batal", exact: true }).click();
      assert.equal(writes.length, writesBefore);
      await openAction(id, "Arsipkan Paket");
      if (id === 1) {
        failure = true;
        await dialog.getByRole("button", { name: "Ya, Arsipkan", exact: true }).click();
        await dialog.getByRole("alert").waitFor();
        assert.match(await dialog.getByRole("alert").innerText(), /Paket sedang diproses/);
        assert.equal(await page.locator('button[aria-label="Detail Paket 1"]:visible').count(), 1);
        failure = false;
      }
      await dialog.getByRole("button", { name: "Ya, Arsipkan", exact: true }).click();
      await dialog.getByRole("button", { name: "Memproses…", exact: true }).waitFor();
      assert.equal(await dialog.getByRole("button", { name: "Memproses…", exact: true }).isDisabled(), true);
      assert.equal(await dialog.getByRole("button", { name: "Batal", exact: true }).isDisabled(), true);
      const before = writes.length;
      await page.keyboard.press("Escape");
      assert.equal(await dialog.isVisible(), true);
      release();
      await page.getByRole("button", { name: `Detail Paket ${id}`, exact: true }).waitFor({ state: "detached" });
      await page.getByText("Paket berhasil diarsipkan.", { exact: true }).last().waitFor();
      assert.equal(await page.locator("#package-catalog-heading").evaluate(el => el === document.activeElement), true);
      assert.equal(writes.length, before);
      assert.equal(writes.at(-1).path, `/api/v1/paket/${id}/archive/`);
      assert.equal(writes.at(-1).auth, `Bearer ${token}`);
      await chooseArchiveView("Arsip");
      await openAction(id, "Pulihkan Paket");
      dialog = page.getByRole("dialog", { name: "Pulihkan Paket?" });
      assert.match(await dialog.innerText(), /aktif kembali/i);
      if (id === 1) {
        failure = true;
        await dialog.getByRole("button", { name: "Ya, Pulihkan", exact: true }).click();
        await dialog.getByRole("alert").waitFor();
        assert.match(await dialog.getByRole("alert").innerText(), /Paket sedang diproses/);
        failure = false;
      }
      await dialog.getByRole("button", { name: "Ya, Pulihkan", exact: true }).click();
      await dialog.getByRole("button", { name: "Memproses…", exact: true }).waitFor();
      release();
      await page.getByRole("button", { name: `Detail Paket ${id}`, exact: true }).waitFor({ state: "detached" });
      await page.getByText("Paket berhasil dipulihkan.", { exact: true }).first().waitFor();
      assert.equal(writes.at(-1).path, `/api/v1/paket/${id}/unarchive/`);
      await chooseArchiveView("Operasional");
      await page.getByRole("button", { name: `Detail Paket ${id}`, exact: true }).waitFor();
    }
    await page.reload();
    await openAction(1, "Arsipkan Paket");
    await page.getByRole("dialog").getByRole("button", { name: "Ya, Arsipkan", exact: true }).click();
    await page.getByRole("button", { name: "Memproses…", exact: true }).waitFor();
    await page.evaluate(async () => {
      const { useAuthStore } = await import("/src/stores/authStore.ts");
      useAuthStore.getState().clearSession();
    });
    const completed = page.waitForResponse(response => response.url().endsWith("/paket/1/archive/"));
    release();
    await completed;
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'));
    assert.equal(await page.getByText("Paket berhasil diarsipkan.", { exact: true }).count(), 0);
    assert.deepEqual(errors, []);
    console.log(`PASS archive catalog, detail, actions, failure, pending, focus and session guard for ${role} at ${width}px`);
    await context.close();
    items.splice(0, items.length, ...original);
  }
} finally {
  await browser.close();
  await server.close();
}

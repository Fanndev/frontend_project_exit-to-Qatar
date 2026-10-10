import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
// Use a local or externally supplied Playwright installation; no production dependency.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const browser = await chromium.launch({
  headless: true,
  ...(process.env.SIDEBAR_QA_BROWSER_PATH
    ? { executablePath: process.env.SIDEBAR_QA_BROWSER_PATH }
    : { channel: "msedge" }),
});
const baseUrl = process.env.SIDEBAR_QA_BASE_URL || "http://127.0.0.1:5173";
const viewports = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 600 },
  { width: 767, height: 600 },
  { width: 375, height: 667 },
  { width: 667, height: 375 },
];

try {
  for (const role of ["super_admin", "staff"]) {
    const context = await browser.newContext();
    // UI fixtures stay in this isolated browser and never reach the backend.
    await context.route("**/api/**", route => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(route.request().url().includes('/accounts/me/') ? { id: 1, role: role === 'super_admin' ? 'admin' : 'staff', is_active: true } : { results: [], count: 0, data: [] }),
    }));
    await context.addInitScript(isSuper => {
      const claims = {
        exp: Math.floor(Date.now() / 1000) + 3600,
        username: isSuper ? "QA Super Admin" : "QA Staff",
        user_id: 1,
      };
      const accessToken = `${btoa("{}")}.${btoa(JSON.stringify(claims))}.test`;
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("adminSession", JSON.stringify({ accessToken, role: isSuper ? "admin" : "staff" }));
    }, role === "super_admin");
    const page = await context.newPage();
    page.setDefaultTimeout(60000);

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await page.goto(`${baseUrl}/admin/feedback`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("header");
      const mobile = viewport.width < 768;
      if (mobile) {
        await page.locator('[data-sidebar="trigger"]').click();
        await page.locator('[data-mobile="true"]').waitFor();
        await page.waitForFunction(() => document.querySelector('[data-mobile="true"]').getBoundingClientRect().x === 0);
      }

      const shell = page.locator(mobile ? '[data-mobile="true"]' : '[data-slot="sidebar-container"]');
      const content = shell.locator('[data-slot="sidebar-content"]');
      const geometry = await shell.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const body = el.querySelector('[data-slot="sidebar-content"]');
        return { x: rect.x, y: rect.y, width: rect.width, client: body.clientWidth, scroll: body.scrollWidth };
      });
      assert.equal(geometry.x, 0);
      assert.equal(geometry.y, 0);
      assert.ok(geometry.width <= viewport.width);
      assert.ok(geometry.scroll <= geometry.client + 1, `Horizontal overflow: ${role} ${JSON.stringify(viewport)}`);
      assert.equal(await shell.getByRole("link", { name: "Staff & Akses", exact: true }).count(), role === "super_admin" ? 1 : 0);
      assert.equal(await shell.getByRole("link", { name: "Pembayaran", exact: true }).count(), role === "super_admin" ? 1 : 0);
      assert.equal(await shell.getByRole("link", { name: "Laporan Kwitansi", exact: true }).count(), role === "super_admin" ? 1 : 0);
      for (const name of ["Blacklist", "Kwitansi", "Refund", "Pengaturan"]) {
        const link = shell.getByRole("link", { name, exact: true });
        await link.scrollIntoViewIfNeeded();
        assert.ok(await link.isVisible(), `${name} must stay reachable at ${viewport.width}x${viewport.height}`);
      }

      // A closed financial group must never strand its links in the icon rail.
      const financeToggle = shell.getByRole("button", { name: "Keuangan", exact: true });
      assert.equal(await financeToggle.count(), role === "super_admin" ? 1 : 0, "Only Super Admin has the financial disclosure");
      if (role === "super_admin") {
        assert.equal(await financeToggle.getAttribute("aria-expanded"), "true");
        const panelId = await financeToggle.getAttribute("aria-controls");
        assert.ok(panelId);
        const panel = page.locator(`[id="${panelId}"]`);
        assert.equal(await panel.getByRole("link").count(), 4);
        await financeToggle.click();
        assert.equal(await financeToggle.getAttribute("aria-expanded"), "false");
        assert.equal(await panel.isVisible(), false);
        await financeToggle.press("Enter");
        assert.equal(await panel.isVisible(), true);
        await financeToggle.press("Space");
        assert.equal(await panel.isVisible(), false);
        await financeToggle.press("Space");
        assert.equal(await panel.isVisible(), true);
        await financeToggle.press("Tab");
        await page.keyboard.press("Shift+Tab");
        assert.ok(await financeToggle.evaluate(el => {
          const style = getComputedStyle(el);
          const hasOutline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
          const hasRing = / 0px 0px 0px [1-9][\d.]*px/.test(style.boxShadow);
          return el.matches(":focus-visible") && (hasOutline || hasRing);
        }), "Keyboard disclosure focus must be visible");
      }

      await shell.getByRole("link", { name: "Pengaturan", exact: true }).scrollIntoViewIfNeeded();
      await content.evaluate(el => { el.scrollLeft = 100; });
      assert.equal(await content.evaluate(el => el.scrollLeft), 0, "Horizontal drag must not move the menu");
      await page.evaluate(() => window.scrollTo(0, 300));
      assert.equal(await shell.evaluate(el => el.getBoundingClientRect().x), 0);
      assert.equal(await shell.evaluate(el => el.getBoundingClientRect().y), 0);

      if (!mobile) {
        if (role === "super_admin") await financeToggle.click();
        await shell.getByRole("button", { name: "Tutup sidebar", exact: true }).click();
        await page.waitForFunction(() => {
          const rail = document.querySelector('[data-slot="sidebar-container"]');
          const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
          return Math.abs(rail.getBoundingClientRect().width - rem * 3.5) < 1;
        });
        for (const name of ["Kwitansi", "Refund", "Blacklist", "Pengaturan"]) {
          const link = shell.getByRole("link", { name, exact: true });
          await link.scrollIntoViewIfNeeded();
          assert.ok(await link.isVisible());
        }
        const toggle = shell.getByRole("button", { name: "Buka sidebar", exact: true });
        const bounds = await toggle.boundingBox();
        const railBounds = await shell.boundingBox();
        assert.ok(bounds.x >= railBounds.x && bounds.x + bounds.width <= railBounds.x + railBounds.width + 1);
        await toggle.click();
        if (role === "super_admin") {
          await financeToggle.waitFor({ state: "visible" });
          assert.equal(await financeToggle.getAttribute("aria-expanded"), "false", "Expanding the sidebar preserves the group preference");
          assert.equal(await shell.getByRole("link", { name: "Kwitansi", exact: true }).isVisible(), false);
          await financeToggle.click();
        }
      } else {
        await shell.getByRole("button", { name: "Tutup sidebar", exact: true }).click();
        await shell.waitFor({ state: "hidden" });
        await page.locator('[data-sidebar="trigger"]').click();
        await page.keyboard.press("Escape");
        await shell.waitFor({ state: "hidden" });
        await page.locator('[data-sidebar="trigger"]').click();
        await shell.getByRole("link", { name: "Pesan dan Kesan", exact: true }).click();
        await shell.waitFor({ state: "hidden" });
      }
      console.log(`PASS ${role} ${viewport.width}x${viewport.height}`);
    }

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`${baseUrl}/admin/feedback`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-slot="sidebar-container"]').waitFor();
    const expectedMenus = [
      ["Dashboard", "/admin/dashboard"],
      ["Laporan Tim", "/admin/reports?view=team"],
      ["Pesan dan Kesan", "/admin/feedback"],
      ["Paket", "/admin/services"],
      ["Info Terkini", "/admin/infoterkini"],
      ["Jamaah", "/admin/customers"],
      ["Bus", "/admin/buses"],
      ["Jadwal Keberangkatan", "/admin/departures"],
      ["Blacklist", "/admin/blacklist"],
      ...(role === "super_admin" ? [["Pembayaran", "/admin/payments"]] : []),
      ["Kwitansi", "/admin/invoices"],
      ["Refund", "/admin/refunds"],
      ...(role === "super_admin" ? [
        ["Laporan Kwitansi", "/admin/reports?view=receipts"],
      ] : []),
      ...(role === "super_admin" ? [["Staff & Akses", "/admin/staffs"]] : []),
      ["Pengaturan", "/admin/settings"],
    ];
    const renderedMenus = await page.locator('[data-slot="sidebar-container"] a').evaluateAll(links =>
      links.map(link => [link.textContent.trim(), link.getAttribute("href")]),
    );
    assert.deepEqual(renderedMenus, expectedMenus, "All menu labels and destinations match the approved role configuration");
    if (role === "staff") {
      // Exercise every drawer link, including lower groups that require vertical scrolling.
      await page.setViewportSize({ width: 375, height: 667 });
      for (const [label, route] of expectedMenus) {
        await page.locator('[data-sidebar="trigger"]').click();
        const drawer = page.locator('[data-mobile="true"]');
        await drawer.waitFor();
        await drawer.getByRole("link", { name: label, exact: true }).click({ noWaitAfter: true });
        await page.waitForURL(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
        await drawer.waitFor({ state: "hidden" });
        await page.locator('[data-sidebar="trigger"]').click();
        // URL updates can precede the lazy destination's React commit.
        await drawer.locator(`a[aria-current="page"][href="${route}"]`).waitFor();
        assert.equal(await drawer.getByRole("link", { name: label, exact: true }).getAttribute("aria-current"), "page", `Active drawer destination: ${label} ${route}`);
        for (const forbidden of ["Pembayaran", "Laporan Kwitansi", "Staff & Akses"]) {
          assert.equal(await drawer.getByRole("link", { name: forbidden, exact: true }).count(), 0);
        }
        await drawer.getByRole("button", { name: "Tutup sidebar", exact: true }).click();
        await drawer.waitFor({ state: "hidden" });
      }
      console.log("PASS staff all drawer destinations and active routes after navigation");
      await page.setViewportSize({ width: 1280, height: 720 });
    }
    for (const [route, label] of [
      ...expectedMenus.map(([label, route]) => [route, label]),
      ["/admin/reports", "Laporan Tim"],
      ["/admin/reports?page=2&view=team", "Laporan Tim"],
      ...(role === "super_admin" ? [["/admin/reports?view=receipts&page=2", "Laporan Kwitansi"]] : []),
    ]) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
      const sidebar = page.locator('[data-slot="sidebar-container"]');
      await sidebar.waitFor();
      assert.equal(await sidebar.locator('[data-active="true"]').count(), 1, `Active menu: ${route}`);
      assert.equal(await sidebar.getByRole("link", { name: label, exact: true }).getAttribute("aria-current"), "page");
      assert.equal(await sidebar.locator('[aria-current="page"]').count(), 1);
      if (role === "super_admin" && ["Kwitansi", "Laporan Kwitansi"].includes(label)) {
        const disclosure = sidebar.getByRole("button", { name: "Keuangan", exact: true });
        await disclosure.click();
        assert.equal(await disclosure.getAttribute("data-contains-active"), "true");
        await disclosure.click();
        assert.equal(await sidebar.getByRole("link", { name: label, exact: true }).getAttribute("aria-current"), "page", "Opening the group preserves the active route");
      }
    }
    await page.goto(`${baseUrl}/admin/dashboard`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-slot="sidebar-container"]').waitFor();
    await page.evaluate(() => window.scrollTo(0, 400));
    assert.ok(await page.evaluate(() => window.scrollY > 0), "Dashboard must scroll for the fixed-position check");
    assert.equal(await page.locator('[data-slot="sidebar-container"]').evaluate(el => el.getBoundingClientRect().y), 0);
    console.log(`PASS ${role} active routes and fixed position during page scroll`);
    await context.close();
  }

  // Preserve the existing session guard without adding a new role/permission policy.
  const unauthenticated = await browser.newContext();
  await unauthenticated.route("**/api/**", route => route.fulfill({
    status: 401, contentType: "application/json", body: JSON.stringify({ detail: "Authentication credentials were not provided." }),
  }));
  const guestPage = await unauthenticated.newPage();
  await guestPage.goto(`${baseUrl}/admin/staffs`, { waitUntil: "domcontentloaded" });
  await guestPage.waitForURL(`${baseUrl}/admin/login`, { waitUntil: "domcontentloaded" });
  await guestPage.locator('[data-slot="sidebar-container"]').waitFor({ state: "detached" });
  assert.equal(await guestPage.locator('[data-slot="sidebar-container"]').count(), 0);
  console.log("PASS unauthenticated direct admin URL returns to login");
  await unauthenticated.close();
} finally {
  await browser.close();
}

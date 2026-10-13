import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const browser = await chromium.launch({
  headless: true,
  ...(process.env.SIDEBAR_QA_BROWSER_PATH ? { executablePath: process.env.SIDEBAR_QA_BROWSER_PATH } : { channel: "msedge" }),
});
const baseUrl = process.env.SIDEBAR_QA_BASE_URL || "http://127.0.0.1:5173";

try {
  for (const role of ["admin", "staff"]) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const token = `e30.${Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, user_id: 2 })).toString("base64url")}.fixture`;
    await context.route("**/api/**", route => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(route.request().url().includes("/accounts/login/")
        ? { access: token, token_type: "Bearer", expires_in: 86400, role }
        : route.request().url().includes('/accounts/me/') ? { id: 2, role, is_active: true } : { results: [], count: 0, data: [] }),
    }));
    const page = await context.newPage();
    await page.goto(`${baseUrl}/admin/login`, { waitUntil: "domcontentloaded" });
    await page.getByLabel("Username", { exact: true }).fill("qa-navigation");
    await page.getByLabel("Password", { exact: true }).fill("isolated-fixture-password");
    await page.getByRole("button", { name: "Masuk ke Dashboard", exact: true }).click();
    await page.waitForURL(`${baseUrl}/admin/dashboard`, { waitUntil: "domcontentloaded" });
    await page.goto(`${baseUrl}/admin/feedback`, { waitUntil: "domcontentloaded" });
    const sidebar = page.locator('[data-slot="sidebar-container"]');
    await sidebar.waitFor();
    assert.equal(await sidebar.getByRole("link", { name: "Staff & Akses", exact: true }).count(), role === "admin" ? 1 : 0, "Only Super Admin has account management");
    await page.reload({ waitUntil: "domcontentloaded" });
    await sidebar.waitFor();
    assert.equal(await sidebar.getByRole("link", { name: "Staff & Akses", exact: true }).count(), role === "admin" ? 1 : 0, "Role-restricted account navigation survives refresh");

    await page.goto(`${baseUrl}/admin/customers`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Gender", exact: true }).click();
    await page.getByRole("button", { name: /Laki-laki/ }).click();
    await page.getByRole("searchbox", { name: "Cari di workspace admin", exact: true }).fill("qa-search");
    const searchedRequest = page.waitForRequest(request => {
      const url = new URL(request.url());
      return url.pathname.includes("/admin/jamaah/") && url.searchParams.get("search") === "qa-search";
    });
    await page.getByRole("button", { name: "Jalankan pencarian", exact: true }).click();
    assert.equal(new URL((await searchedRequest).url()).searchParams.get("gender"), "male", "Workspace search must preserve the selected customer filter");

    const deniedRequests = [];
    await page.route("**/api/**", route => {
      deniedRequests.push(route.request().url());
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(route.request().url().includes('/accounts/me/') ? { id: 2, role, is_active: true } : { results: [], count: 0, data: [] }) });
    });
    if (role === "staff") {
      for (const route of ["/admin/payments", "/admin/reports?view=receipts&page=2", "/admin/staffs", "/admin/staffs/form?id=42", "/admin/staffs/42"]) {
        deniedRequests.length = 0;
        await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
        await page.getByRole("heading", { name: "Akses halaman dibatasi", exact: true }).waitFor();
        assert.equal(deniedRequests.every(url => url.includes('/accounts/me/')), true, "A denied route only checks current session and never requests destination APIs");
        assert.equal(await sidebar.getByRole("link", { name: "Staff & Akses", exact: true }).count(), role === "admin" ? 1 : 0);
      }
    }

    await page.goto(`${baseUrl}/admin/feedback`, { waitUntil: "domcontentloaded" });
    await sidebar.getByRole("button", { name: /^Keluar dari akun/ }).click();
    await page.waitForURL(`${baseUrl}/admin/login`, { waitUntil: "domcontentloaded" });
    assert.equal(await page.evaluate(() => localStorage.getItem("accessToken")), null);
    assert.equal(await page.evaluate(() => localStorage.getItem("adminSession")), null);
    await page.goto(`${baseUrl}/admin/feedback`, { waitUntil: "domcontentloaded" });
    await page.waitForURL(`${baseUrl}/admin/login`, { waitUntil: "domcontentloaded" });
    console.log(`PASS ${role} login response, refresh, restricted URLs and logout`);
    await context.close();
  }

  for (const scenario of ["legacy", "mismatched", "expired", "unknown-role"]) {
    const context = await browser.newContext();
    await context.addInitScript(scenario => {
      const claims = { exp: Math.floor(Date.now() / 1000) + (scenario === "expired" ? -60 : 3600), user_id: 1, is_superuser: true };
      const token = `${btoa("{}")}.${btoa(JSON.stringify(claims))}.fixture`;
      localStorage.setItem("accessToken", token);
      if (scenario !== "legacy") localStorage.setItem("adminSession", JSON.stringify({
        accessToken: scenario === "mismatched" ? "another-token" : token,
        role: scenario === "unknown-role" ? "super_admin" : "admin",
      }));
    }, scenario);
    await context.route("**/api/**", route => route.fulfill({ status: 401, contentType: "application/json", body: "{}" }));
    const page = await context.newPage();
    await page.goto(`${baseUrl}/admin/feedback`, { waitUntil: "domcontentloaded" });
    await page.waitForURL(`${baseUrl}/admin/login`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Admin Panel", exact: true }).waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem("accessToken")), null);
    assert.equal(await page.evaluate(() => localStorage.getItem("adminSession")), null);
    console.log(`PASS ${scenario} session requires a fresh role-bearing login`);
    await context.close();
  }
} finally {
  await browser.close();
}

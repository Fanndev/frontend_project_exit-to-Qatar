import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "vite";
import { operationalFixture, financeFixture, revenueFixture, performanceFixture } from "./dashboard-fixtures.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const output = "docs/qa/admin-visual-refresh";
const base = "http://127.0.0.1:5197";
const results = [], contexts = [], errors = [], requests = [];
const server = await createServer({
  cacheDir: "node_modules/.vite-admin-visual-qa",
  server: { host: "127.0.0.1", port: 5197, strictPort: true },
  plugins: [{
    name: "admin-visual-http-fixtures",
    configureServer(vite) {
      vite.middlewares.use((request, response, next) => {
        const url = new URL(request.url, base);
        if (!url.pathname.startsWith("/api/")) return next();
        const claims = JSON.parse(Buffer.from(request.headers.authorization?.split(".")[1] || "e30", "base64url"));
        requests.push({ role: claims.role, path: url.pathname });
        response.setHeader("Content-Type", "application/json");
        if (url.pathname.includes("/accounts/me")) return response.end(JSON.stringify({ id: claims.user_id, username: "Admin", role: claims.role, is_active: true }));
        if (url.pathname.includes("/reports/dashboard")) return response.end(JSON.stringify({ status: "success", data: { ...structuredClone(operationalFixture), kpi: { ...operationalFixture.kpi, ...financeFixture }, payment_distribution: [{ method: "Bank Transfer", percentage: 100 }] } }));
        if (url.pathname.includes("/reports/revenue")) return response.end(JSON.stringify({ status: "success", data: revenueFixture }));
        if (url.pathname.includes("/reports/packages/performance")) return response.end(JSON.stringify({ status: "success", data: performanceFixture }));
        response.end(JSON.stringify({ data: [], results: [], count: 0, pagination: { count: 0, num_pages: 0, current_page: 1 } }));
      });
    },
  }],
});
let browser;
async function open(path, role = "admin", width = 1440) {
  const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 1000 }, reducedMotion: "reduce" });
  contexts.push(context);
  if (role) {
    const token = "header." + Buffer.from(JSON.stringify({ user_id: role === "admin" ? 1 : 2, role, username: "Admin", exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url") + ".signature";
    await context.addInitScript(({ token, role }) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem("adminSession", JSON.stringify({ accessToken: token, role }));
    }, { token, role });
  }
  await context.route("**/*", route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 60000 });
  if (path === "/admin/dashboard") await page.getByTestId("dashboard-summary-card").first().waitFor();
  else await page.locator("h1").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}
async function check(name, run) {
  if (process.env.ADMIN_VISUAL_CASE && !name.includes(process.env.ADMIN_VISUAL_CASE)) return;
  try { await run(); results.push({ name, status: "PASS" }); console.log("PASS " + name); }
  catch (error) { results.push({ name, status: "FAIL", error: String(error) }); console.log("FAIL " + name + ": " + error.message); }
  finally { await Promise.all(contexts.splice(0).map(context => context.close())); }
}
async function noOverflow(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "page must not scroll horizontally");
}
async function guestStyles(page) {
  return page.evaluate(() => ["body", "h1", "p", "a", "button"].map(selector => {
    const element = document.querySelector(selector);
    if (!element) return { selector, missing: true };
    const css = getComputedStyle(element);
    return { selector, font: css.fontFamily, size: css.fontSize, color: css.color, background: css.backgroundColor, margin: css.margin, border: css.borderRadius };
  }));
}
try {
  await mkdir(output, { recursive: true });
  await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : {}) });
  if (process.env.ADMIN_VISUAL_BASELINE) {
    const page = await open("/kontak", null);
    await writeFile(output + "/guest-baseline.json", JSON.stringify(await guestStyles(page), null, 2));
    await page.screenshot({ path: output + "/guest-before.png", fullPage: true });
  } else {
    await check("Owner summary order replaces priority section without fabricated cancellations", async () => {
      const page = await open("/admin/dashboard");
      assert.equal(await page.getByTestId("dashboard-summary-card").count(), 5);
      assert.ok((await page.getByTestId("dashboard-summary-card").allTextContents()).some(text => text.includes("731")));
      assert.equal(await page.getByTestId("dashboard-priority").count(), 0);
      assert.equal(await page.getByRole("heading", { name: "Pekerjaan Prioritas", exact: true }).count(), 0);
      assert.deepEqual(await page.getByTestId("dashboard-summary-card").locator("h2").allTextContents(), ["Total Jamaah", "Total Batal", "Bus Aktif", "Paket Aktif", "Pendapatan Bulanan"]);
      assert.ok((await page.getByTestId("dashboard-summary-card").filter({ hasText: "Total Batal" }).innerText()).includes("—"));
      await page.getByTestId("dashboard-hero").waitFor();
      const size = await page.locator("h1").evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      assert.ok(size <= 40, "title stays compact");
      await noOverflow(page);
      await page.screenshot({ path: output + "/dashboard-admin-desktop.png", fullPage: true });
    });
    await check("Owner revision uses Qatar landscape and truthful unconnected monitoring states", async () => {
      const page = await open("/admin/dashboard");
      const heroBackground = await page.getByTestId("dashboard-hero").evaluate(el => getComputedStyle(el).backgroundImage);
      assert.ok(heroBackground.includes("qatar-hills-hero.jpg") && !heroBackground.includes("kaaba"));
      await page.getByRole("heading", { name: "Monitoring Masa Tinggal di Saudi" }).waitFor();
      assert.ok(await page.getByText("Lama tinggal dihitung sejak keberangkatan.", { exact: false }).isVisible());
      assert.ok(await page.getByText("Countdown visa belum tersedia", { exact: true }).isVisible());
      assert.equal(await page.getByTestId("stay-duration-band").count(), 6);
      assert.ok((await page.getByTestId("stay-duration-band").allTextContents()).every(text => !/\b154\b|\b278\b|\b122\b/.test(text)), "no reference numbers passed off as real counts");
      for (const name of ["Exit Qatar", "Visa Only", "Reactivation Visa", "Paket LA"]) {
        const category = page.getByLabel("Kategori layanan").getByRole("button", { name, exact: true });
        await category.click();
        assert.equal(await category.getAttribute("aria-pressed"), "true");
      }
      await page.getByRole("button", { name: "Notifikasi", exact: true }).click();
      assert.ok(await page.getByRole("menu").getByText("Tugas Staff belum terhubung", { exact: true }).isVisible());
    });
    await check("Financial figures stay readable", async () => {
      const page = await open("/admin/dashboard");
      for (const label of ["Pendapatan Bulanan"]) {
        const value = page.getByTestId("dashboard-summary-card").filter({ hasText: label }).locator("p").first();
        const lines = await value.evaluate(el => {
          const text = el.firstChild;
          const range = document.createRange();
          range.setStart(text, text.textContent.search(/\d/));
          range.setEnd(text, text.textContent.length);
          return range.getClientRects().length;
        });
        assert.equal(lines, 1, "ordinary financial amount must not split its digits");
      }
    });
    await check("Category hover does not lift or shadow", async () => {
      const page = await open("/admin/dashboard");
      const category = page.getByLabel("Kategori layanan").getByRole("button", { name: "Visa Only", exact: true });
      await category.hover();
      const hover = await category.evaluate(el => { const s = getComputedStyle(el); return { transform: s.transform, shadow: s.boxShadow }; });
      assert.equal(hover.transform, "none");
      assert.equal(hover.shadow, "none");
    });
    await check("Expanded brand name stays fully visible", async () => {
      const page = await open("/admin/dashboard");
      const brand = page.getByText("Exit By Misykat", { exact: true });
      assert.ok(await brand.evaluate(el => el.scrollWidth <= el.clientWidth), "expanded brand name stays fully visible");
    });
    await check("Staff gets operational cards without financial metrics or requests", async () => {
      const page = await open("/admin/dashboard", "staff");
      assert.equal(await page.getByTestId("dashboard-summary-card").count(), 4);
      assert.equal(await page.getByTestId("dashboard-finance").count(), 0);
      assert.ok(!requests.some(r => r.role === "staff" && /reports\/(revenue|packages\/performance)/.test(r.path)));
      await page.screenshot({ path: output + "/dashboard-staff-desktop.png", fullPage: true });
    });
    await check("Navbar uses one search glyph and plain operable account/notification controls", async () => {
      const page = await open("/admin/dashboard");
      const header = page.locator("main > header");
      assert.ok((await header.boundingBox()).height <= 68);
      assert.equal(await header.locator("form svg").count(), 1);
      for (const name of ["Notifikasi", "Buka menu akun"]) {
        const control = page.getByRole("button", { name, exact: true });
        const normalShadow = await control.evaluate(el => getComputedStyle(el).boxShadow);
        await control.hover();
        const css = await control.evaluate(el => { const s = getComputedStyle(el); return { shadow: s.boxShadow, transform: s.transform }; });
        assert.equal(css.shadow, normalShadow, "hover must not add a heavy shadow");
        assert.equal(css.transform, "none");
        await control.click();
        assert.ok(await page.getByRole("menu").isVisible());
        await page.keyboard.press("Escape");
      }
      await page.getByRole("searchbox", { name: "Cari di workspace admin" }).fill("jamaah");
      await page.getByRole("button", { name: "Jalankan pencarian" }).click();
      await page.waitForURL("**/admin/customers?search=jamaah");
    });
    await check("Jamaah heading is compact and toolbar fits mobile", async () => {
      for (const width of [1440, 390]) {
        const page = await open("/admin/customers", "admin", width);
        const title = page.getByRole("heading", { name: "Data Jamaah", exact: true });
        assert.ok(await title.isVisible());
        assert.ok(await title.evaluate(el => parseFloat(getComputedStyle(el).fontSize)) <= 40);
        await noOverflow(page);
        await page.screenshot({ path: `${output}/jamaah-${width}.png`, fullPage: true });
      }
    });
    await check("Collapsed rail stays fixed with fully visible arrow and close brand line spacing", async () => {
      const page = await open("/admin/dashboard");
      const title = page.getByText("Exit By Misykat", { exact: true });
      const subtitle = page.getByText("Admin Workspace", { exact: true });
      const a = await title.boundingBox(), b = await subtitle.boundingBox();
      assert.ok(b.y - (a.y + a.height) <= 6, "brand title/subtitle stay grouped");
      await page.getByRole("button", { name: "Tutup sidebar", exact: true }).click();
      const arrow = page.getByRole("button", { name: "Buka sidebar", exact: true });
      const box = await arrow.boundingBox();
      const rail = await page.locator('[data-slot="sidebar-container"]').boundingBox();
      assert.ok(box.x >= rail.x && box.x + box.width <= rail.x + rail.width + 1, "arrow inside collapsed rail");
      await page.evaluate(() => window.scrollTo(0, 900));
      assert.ok(Math.abs((await arrow.boundingBox()).y - box.y) <= 1, "sidebar remains fixed on scroll");
      await page.screenshot({ path: output + "/collapsed-desktop.png" });
    });
    await check("Dashboard and drawer fit mobile/tablet including portal colors", async () => {
      for (const width of [390, 768, 1024]) {
        const page = await open("/admin/dashboard", "admin", width);
        await noOverflow(page);
        if (width === 390) {
          await page.getByRole("button", { name: "Toggle Sidebar" }).click();
          const drawer = page.locator('[data-mobile="true"]');
          assert.ok(await drawer.isVisible());
          assert.equal(await drawer.evaluate(el => getComputedStyle(el).getPropertyValue("--primary").trim()), "#851b3b");
          await page.waitForFunction(() => {
            const box = document.querySelector('[data-mobile="true"]')?.getBoundingClientRect();
            return box && box.x >= -1 && box.width <= innerWidth;
          });
          const box = await drawer.boundingBox();
          assert.ok(box.x >= -1 && box.width <= width);
          await page.screenshot({ path: output + "/mobile-drawer.png" });
          await page.keyboard.press("Escape");
        }
        await page.screenshot({ path: `${output}/dashboard-${width}.png`, fullPage: true });
      }
    });
    await check("Admin login fits mobile and supports password visibility", async () => {
      const page = await open("/admin/login", null, 390);
      await noOverflow(page);
      await page.getByLabel("Username", { exact: true }).fill("example");
      await page.getByLabel("Password", { exact: true }).fill("test-only");
      await page.getByRole("button", { name: "Tampilkan password" }).click();
      assert.equal(await page.getByLabel("Password", { exact: true }).getAttribute("type"), "text");
      await page.screenshot({ path: output + "/login-mobile.png", fullPage: true });
    });
    await check("Normal Staff team route shows unconnected tasks instead of requesting financial reports", async () => {
      const before = requests.length;
      const page = await open("/admin/reports?view=team&tab=tasks", "staff");
      assert.ok(await page.getByRole("heading", { name: "Tugas & Laporan Tim", exact: true }).isVisible());
      assert.ok(await page.getByText("Layanan tugas belum terhubung ke backend.", { exact: true }).isVisible());
      assert.equal(await page.getByRole("button", { name: "Kirim Tugas Demo", exact: true }).count(), 0);
      assert.ok(!requests.slice(before).some(request => request.role === "staff" && /reports\/(revenue|packages\/performance)/.test(request.path)));
    });
    await check("Normal app feedback remains unavailable without contacting the demo transport", async () => {
      const guest = await open("/pesan-dan-kesan", null, 375);
      assert.ok(await guest.getByRole("button", { name: "Minta Kode Demo", exact: true }).isDisabled());
      assert.ok(await guest.getByText("Form belum tersedia. Verifikasi WhatsApp dan pengiriman masukan menunggu integrasi backend.", { exact: true }).isVisible());
      await noOverflow(guest);
      for (const role of ["admin", "staff"]) {
        const page = await open("/admin/feedback", role, 768);
        assert.ok(await page.getByRole("button", { name: "Segarkan Masukan", exact: true }).isDisabled());
        assert.equal(await page.getByTestId("feedback-card").count(), 0);
        assert.ok(await page.getByText("Layanan pesan dan kesan belum terhubung ke backend. Form, verifikasi WhatsApp, dan publikasi nyata belum aktif.", { exact: true }).isVisible());
        await noOverflow(page);
      }
    });
    await check("Guest computed styles unchanged by admin theme", async () => {
      const page = await open("/kontak", null);
      const baseline = JSON.parse(await readFile(output + "/guest-baseline.json", "utf8"));
      assert.deepEqual(await guestStyles(page), baseline);
      await page.screenshot({ path: output + "/guest-after.png", fullPage: true });
    });
    await check("No browser runtime errors", async () => assert.deepEqual(errors, []));
    await writeFile(output + "/browser-results.json", JSON.stringify({ results, requests, errors }, null, 2));
    if (results.some(result => result.status === "FAIL")) process.exitCode = 1;
  }
} finally {
  await Promise.all(contexts.map(context => context.close()));
  await browser?.close();
  await server.close();
}

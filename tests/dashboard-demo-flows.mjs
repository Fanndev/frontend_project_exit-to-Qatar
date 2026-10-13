import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createDashboardDemo } from "../scripts/dashboard-demo-data.mjs";
import { startDashboardDemo } from "../scripts/preview-dashboard-demo.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const output = "docs/qa/dashboard-demo-flows";
await mkdir(output, { recursive: true });
const seedPath = path.join(await mkdtemp(path.join(tmpdir(), "exit-demo-flows-")), "seed.json");
await writeFile(seedPath, JSON.stringify(createDashboardDemo("2026-10-12")));
const adminServer = await startDashboardDemo({ role: "admin", port: 5211, seedPath });
const staffServer = await startDashboardDemo({ role: "staff", port: 5212, seedPath });
const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : {}) });
const adminContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
const staffContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
const results = [], requests = [], errors = [];
const admin = await adminContext.newPage(), staff = await staffContext.newPage();
for (const [page, actor] of [[admin, "admin"], [staff, "staff"]]) {
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (/\/(api|__dashboard_demo)\//.test(request.url())) requests.push({ actor, method: request.method(), url: request.url() }); });
}
async function check(name, run) {
  if (process.env.DEMO_FLOW_CASE && !name.includes(process.env.DEMO_FLOW_CASE)) return;
  try { await run(); results.push({ name, status: "PASS" }); console.log("PASS " + name); }
  catch (error) { results.push({ name, status: "FAIL", error: String(error) }); console.error("FAIL " + name + ": " + error.message); process.exitCode = 1; }
}
try {
  await Promise.all([admin.goto("http://127.0.0.1:5211/admin/dashboard"), staff.goto("http://127.0.0.1:5212/admin/dashboard")]);
  await check("Compact ratios specify total/departed without removing monthly revenue", async () => {
    await admin.getByTestId("dashboard-summary-card").first().waitFor();
    assert.ok((await admin.getByTestId("dashboard-summary-card").filter({ hasText: "Bus Aktif" }).innerText()).includes("18/7"));
    assert.ok((await admin.getByTestId("dashboard-summary-card").filter({ hasText: "Paket Aktif" }).innerText()).includes("12/5"));
    assert.ok((await admin.getByTestId("dashboard-summary-card").last().innerText()).includes("690.000.000"));
  });
  await check("Stay legend opens Jamaah filter; reload, paging and clearing retain correct data", async () => {
    await admin.getByRole("link", { name: "Lihat jamaah 31–60 hari", exact: true }).click();
    await admin.waitForURL("**/admin/customers?in_saudi=true&stay_min=31&stay_max=60");
    assert.equal(await admin.getByTestId("jamaah-filtered-total").innerText(), "278 jamaah");
    assert.ok(await admin.getByText("Di Saudi · Masa stay 31–60 hari", { exact: true }).isVisible());
    await admin.reload();
    assert.equal(await admin.getByTestId("jamaah-filtered-total").innerText(), "278 jamaah");
    const firstIds = await admin.locator("[data-stay-days]").evaluateAll(rows => rows.map(row => row.dataset.jamaahId));
    await admin.getByRole("button", { name: "Selanjutnya", exact: true }).click();
    await admin.getByText("Halaman 2 dari 14", { exact: true }).waitFor();
    const secondIds = await admin.locator("[data-stay-days]").evaluateAll(rows => rows.map(row => row.dataset.jamaahId));
    assert.ok(secondIds.every(id => !firstIds.includes(id)));
    assert.ok((await admin.locator("[data-stay-days]").evaluateAll(rows => rows.map(row => Number(row.dataset.stayDays)))).every(days => days >= 31 && days <= 60));
    await admin.getByRole("button", { name: "Hapus filter masa stay", exact: true }).click();
    await admin.getByTestId("jamaah-filtered-total").filter({ hasText: /^617 jamaah$/ }).waitFor();
    assert.equal(await admin.getByTestId("jamaah-filtered-total").innerText(), "617 jamaah");
    await admin.goto("http://127.0.0.1:5211/admin/customers?in_saudi=true&stay_min=91");
    await admin.getByTestId("jamaah-filtered-total").filter({ hasText: /^3 jamaah$/ }).waitFor();
    assert.equal(await admin.getByTestId("jamaah-filtered-total").innerText(), "3 jamaah");
    await admin.goto("http://127.0.0.1:5211/admin/customers?in_saudi=true&stay_min=60&stay_max=31");
    await admin.getByRole("alert").getByText("Filter masa stay tidak valid.", { exact: true }).waitFor();
    assert.ok(await admin.getByRole("alert").getByText("Filter masa stay tidak valid.", { exact: true }).isVisible());
    assert.equal(await admin.locator("[data-stay-days]").count(), 0);
  });
  await check("Admin quick action creates task; Staff receives it across preview ports and read is not complete", async () => {
    await admin.goto("http://127.0.0.1:5211/admin/dashboard");
    await admin.getByTestId("dashboard-quick-actions").getByRole("link", { name: "Tugas & Laporan Tim", exact: true }).click();
    await admin.getByRole("tab", { name: "Tugas", exact: true }).click();
    await admin.getByRole("button", { name: "Beri Tugas", exact: true }).click();
    await admin.getByLabel("Judul tugas", { exact: true }).fill("Review harga untuk owner");
    await admin.getByLabel("Instruksi", { exact: true }).fill("Tolong harga diganti dari 4 juta menjadi 5 juta setelah review.");
    await admin.getByRole("button", { name: "Kirim Tugas Demo", exact: true }).click();
    await admin.getByRole("status").getByText("Tugas demo berhasil dikirim.", { exact: true }).waitFor();
    await staff.evaluate(() => window.dispatchEvent(new Event("focus")));
    await staff.getByTestId("staff-task-notice").filter({ hasText: "3 tugas baru" }).waitFor();
    await staff.getByTestId("staff-task-notice").click();
    const task = staff.getByTestId("team-task-card").filter({ hasText: "Review harga untuk owner" });
    await task.getByRole("button", { name: "Buka tugas", exact: true }).click();
    await task.getByText(/Sudah dibaca/).waitFor();
    assert.ok((await task.innerText()).includes("Sudah dibaca"));
    assert.ok((await task.innerText()).includes("Belum selesai"));
    assert.equal(await staff.getByRole("button", { name: "Beri Tugas", exact: true }).count(), 0);
    await task.getByRole("button", { name: "Tandai selesai", exact: true }).click();
    await task.getByText("Selesai", { exact: true }).waitFor();
    await admin.reload();
    assert.ok((await admin.getByTestId("team-task-card").filter({ hasText: "Review harga untuk owner" }).innerText()).includes("Selesai"));
    await admin.getByRole("button", { name: "Beri Tugas", exact: true }).click();
    const before = requests.filter(request => request.method === "POST" && request.url.endsWith("/__dashboard_demo/tasks")).length;
    await admin.getByLabel("Judul tugas", { exact: true }).fill("Tidak jadi dikirim");
    await admin.getByRole("button", { name: "Batal", exact: true }).click();
    assert.equal(requests.filter(request => request.method === "POST" && request.url.endsWith("/__dashboard_demo/tasks")).length, before);
  });
  await check("Demo task API validates creator, payload, origin and preserves no real writes", async () => {
    const denied = await staffContext.request.post("http://127.0.0.1:5212/__dashboard_demo/tasks", { data: { title: "Escalate", message: "Test", role: "admin", assignedTo: 900002 } });
    assert.equal(denied.status(), 403);
    const invalid = await adminContext.request.post("http://127.0.0.1:5211/__dashboard_demo/tasks", { data: { title: "", message: "", assignedTo: 42 } });
    assert.equal(invalid.status(), 400);
    const crossOrigin = await adminContext.request.post("http://127.0.0.1:5211/__dashboard_demo/tasks", { headers: { Origin: "https://example.com" }, data: { title: "Test", message: "Test", assignedTo: 900002 } });
    assert.equal(crossOrigin.status(), 403);
    const apiWrite = await adminContext.request.post("http://127.0.0.1:5211/api/v1/paket/101/", { data: { price: 5000000 } });
    assert.equal(apiWrite.status(), 405);
    assert.ok(!requests.some(request => request.method !== "GET" && request.url.includes("/api/")));
  });
  await check("Yellow notice stays inside Staff hero on mobile; reduced motion and role finance remain safe", async () => {
    await staff.goto("http://127.0.0.1:5212/admin/dashboard");
    await staff.setViewportSize({ width: 390, height: 844 });
    const notice = staff.getByTestId("staff-task-notice");
    await notice.waitFor();
    const heroBox = await staff.getByTestId("dashboard-hero").boundingBox(), noticeBox = await notice.boundingBox();
    assert.ok(noticeBox.x >= heroBox.x && noticeBox.x + noticeBox.width <= heroBox.x + heroBox.width);
    assert.equal(await notice.evaluate(element => getComputedStyle(element).animationName), "none");
    assert.ok(await staff.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.equal(await staff.getByTestId("dashboard-finance").count(), 0);
    assert.ok(!requests.some(request => request.actor === "staff" && /reports\/(revenue|packages\/performance)/.test(request.url)));
    await staff.screenshot({ path: output + "/staff-hero-mobile.png", fullPage: true });
    await staff.getByTestId("dashboard-hero").screenshot({ path: output + "/staff-hero-detail.png" });
    await admin.screenshot({ path: output + "/admin-tasks.png", fullPage: true });
  });
  await check("No browser runtime errors", async () => assert.deepEqual(errors, []));
} finally {
  await writeFile(output + (process.env.DEMO_FLOW_CASE ? "/browser-results-focused.json" : "/browser-results.json"), JSON.stringify({ results, requests, errors }, null, 2));
  await browser.close(); await Promise.all([adminServer.close(), staffServer.close()]);
}

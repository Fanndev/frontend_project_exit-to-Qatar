// Opt-in: point only at an isolated QA backend/database and synthetic accounts.
// No endpoint interception; clipboard is the browser's native implementation.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { realpath, mkdir } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
assert.equal(
  process.env.HOTEL_QA_ISOLATED,
  "1",
  "Explicit isolated QA opt-in required",
);
const backend = process.env.HOTEL_QA_BACKEND;
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(backend));
const username = process.env.HOTEL_QA_USERNAME;
assert(username?.startsWith("qa-hotel-"));
const login = await fetch(`${backend}/api/v1/accounts/login/`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username, password: process.env.HOTEL_QA_PASSWORD }),
});
assert.equal(login.status, 200);
const { access } = await login.json();
assert(access);
const base = "http://127.0.0.1:5298";
const output = ".qa_runtime/z8qu5d4v3y-real";
await mkdir(output, { recursive: true });
const server = await createServer({
  logLevel: "error",
  server: {
    host: "127.0.0.1",
    port: 5298,
    strictPort: true,
    fs: { allow: [process.cwd(), await realpath("node_modules")] },
    proxy: { "/api": { target: backend, changeOrigin: true } },
  },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ headless: true, channel: "msedge" });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  await context.addInitScript((token) => {
    localStorage.setItem("accessToken", token);
    localStorage.setItem(
      "adminSession",
      JSON.stringify({ accessToken: token, role: "staff" }),
    );
  }, access);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  const field = (label) => page.getByLabel(label, { exact: true });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Riyadh",
  });
  const offset = (n) => {
    const day = new Date(`${today}T12:00:00Z`);
    day.setUTCDate(day.getUTCDate() + n);
    return day.toISOString().slice(0, 10);
  };
  const roomNumber = `QA-${Date.now()}`;
  await page.goto(`${base}/admin/reports?view=team&compose=1`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await field("Hotel kamar 1 *").fill("Hotel Integrasi Sintetis");
  await field("Nomor / nama kamar 1 *").fill(roomNumber);
  await field("Jumlah kasur kamar 1 *").fill("1");
  await field("Kapasitas penghuni kamar 1 *").fill("4");
  await field("Mulai sewa kamar 1 *").fill(offset(-10));
  await field("Akhir sewa kamar 1 *").fill(offset(3));
  await field("Jumlah penghuni baru kamar 1 *").fill("1");
  await field("Nama penghuni 1 kamar 1 *").fill("QA Penghuni Lama");
  await field("Mulai stay 1 kamar 1 *").fill(offset(-10));
  await field("Tanggal laporan *").fill(today);
  const save = async () => {
    const responsePromise = page.waitForResponse(
      (r) =>
        r.url().endsWith("/hotel/submissions/") &&
        r.request().method() === "POST",
    );
    await button("Tambah Data").click();
    const response = await responsePromise;
    assert.equal(response.status(), 201, await response.text());
    const {
      data: { report },
    } = await response.json();
    await page.waitForFunction(
      () => document.activeElement?.id === "rooms.0.hotel",
    );
    assert.equal(await field("Hotel kamar 1 *").inputValue(), "");
    assert.equal(await field("Tanggal laporan *").inputValue(), "");
    return report;
  };
  const first = await save();
  assert.equal(first.report_data.rooms[0].occupants[0].days_remaining, 80);
  assert.equal(first.package, null);
  await field("Jenis input kamar 1").selectOption("existing");
  await field("Cari Hotel / kamar").fill(roomNumber);
  await button("Cari Kamar").click();
  await page.getByRole("button", { name: new RegExp(roomNumber) }).click();
  await page.getByText("QA Penghuni Lama", { exact: true }).waitFor();
  await field("Jumlah penghuni baru kamar 1 *").fill("2");
  for (const [n, name] of [
    [1, "QA Baru A"],
    [2, "QA Baru B"],
  ]) {
    await field(`Nama penghuni ${n} kamar 1 *`).fill(name);
    await field(`Mulai stay ${n} kamar 1 *`).fill(today);
  }
  await field("Tanggal laporan *").fill(today);
  const second = await save();
  assert.deepEqual(
    second.report_data.rooms[0].occupants.map((s) => s.days_remaining),
    [80, 90, 90],
  );
  assert.equal(second.report_data.rooms[0].rental_end_date, offset(3));
  assert.equal(second.result.added_people_count, 2);
  await button("Salin Pesan").click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  for (const name of ["QA Penghuni Lama", "QA Baru A", "QA Baru B"])
    assert(text.includes(name));
  assert(text.includes("80 hari") && text.includes("90 hari"));
  for (const fileType of ["pdf", "xlsx"]) {
    const response = await fetch(
      `${backend}/api/v1/admin/reports/team-reports/${second.id}/export/?file_type=${fileType}`,
      {
        headers: { Authorization: `Bearer ${access}` },
      },
    );
    assert.equal(response.status, 200);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert(
      fileType === "pdf"
        ? bytes.subarray(0, 4).toString() === "%PDF"
        : bytes.subarray(0, 2).toString() === "PK",
    );
    const { writeFile } = await import("node:fs/promises");
    await writeFile(`${output}/saved.${fileType}`, bytes);
  }
  await page.screenshot({
    path: `${output}/saved-desktop.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 375, height: 812 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({ path: `${output}/saved-mobile.png`, fullPage: true });
  assert.deepEqual(pageErrors, []);
  console.log(
    "PASS real JWT / PostgreSQL: create, append 80/90/90, reset, native clipboard, PDF/XLSX, 375/1440px",
  );
  console.log(
    JSON.stringify({
      first_report: first.id,
      second_report: second.id,
      rental: second.report_data.rooms[0].rental_id,
    }),
  );
} finally {
  await browser?.close();
  await server.close();
}

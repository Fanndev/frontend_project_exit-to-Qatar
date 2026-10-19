import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const base = "http://127.0.0.1:5271",
  output = process.env.PACKAGE_CATALOG_QA_OUTPUT || "docs/qa/package-catalog";
const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = dateKey(new Date());
const offset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return dateKey(d);
};
const stages = [
  "preparation",
  "data_verification",
  "departure_preparation",
  "in_journey",
  "journey_completed",
];
const row = (id, extra = {}) => ({
  id,
  name: `Exit Batch ${id}`,
  group: `Batch ${id}`,
  description: "Paket fixture QA",
  price: "7500000.00",
  dp: "1500000.00",
  visa_price: null,
  visa_dp: null,
  has_visa_only: false,
  quota: 50,
  sisa_quota: 40,
  total_jamaah: 10,
  checked_in_count: 0,
  package_stage: stages[id % 5],
  departure_date: offset(-30),
  terms_and_conditions: "",
  whatsapp_group: "",
  is_active: id % 2 === 0,
  is_archived: false,
  archived_at: null,
  archived_by: null,
  is_registration_closed: false,
  registration_closed_reason: null,
  registration_start_date: null,
  registration_end_date: null,
  is_open: true,
  bus_count: 1,
  buses: [],
  variants: [],
  created_at: `2026-10-01T01:${String(id % 60).padStart(2, "0")}:00Z`,
  display_name: `Exit Batch ${id}`,
  ...extra,
});
const data = [
  ...Array.from({ length: 103 }, (_, index) => row(index + 1)),
  row(201, {
    name: "Exit Hari Ini",
    group: "Batch Terdekat",
    departure_date: today,
    package_stage: "preparation",
    is_active: true,
    created_at: "2026-09-01T00:00:00Z",
  }),
  row(202, {
    name: "Exit Besok",
    departure_date: offset(1),
    created_at: "2026-09-01T00:00:00Z",
  }),
  row(203, {
    name: "Exit Bulan Depan",
    departure_date: offset(30),
    created_at: "2026-09-01T00:00:00Z",
  }),
  row(301, {
    name: "Visa Batas Besok",
    has_visa_only: true,
    price: "0",
    visa_price: "2000000",
    quota: null,
    bus_count: 0,
    package_stage: "visa_counting",
    registration_end_date: offset(1),
  }),
  row(302, {
    name: "Visa Batas Minggu Depan",
    has_visa_only: true,
    price: "0",
    visa_price: "2200000",
    quota: null,
    bus_count: 0,
    package_stage: "preparation",
    registration_end_date: offset(7),
  }),
  row(303, {
    name: "Visa Tanpa Batas Tanggal",
    has_visa_only: true,
    price: "0",
    visa_price: "2300000",
    quota: null,
    bus_count: 0,
    package_stage: "data_verification",
    registration_end_date: null,
  }),
].sort((a, b) => b.created_at.localeCompare(a.created_at));
let failLater = false,
  empty = false;
const requests = [],
  results = [],
  errors = [];
const paged = (items, count, pages) => ({
  status: true,
  message: "Get list successfully",
  data: items,
  pagination: { count, num_pages: pages, next: null, previous: null },
});
const server = await createServer({
  cacheDir: "node_modules/.vite-package-catalog-qa",
  server: { host: "127.0.0.1", port: 5271, strictPort: true },
  plugins: [
    {
      name: "package-contract-fixture",
      configureServer(vite) {
        vite.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url, base);
          if (!url.pathname.startsWith("/api/")) return next();
          const send = (body, status = 200) => {
            res.statusCode = status;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(body));
          };
          if (url.pathname === "/api/v1/paket/") {
            requests.push({
              method: req.method,
              query: Object.fromEntries(url.searchParams),
            });
            if (req.method !== "GET")
              return send({ detail: "Read-only QA" }, 405);
            if (
              [...url.searchParams.keys()].some(
                (key) => !["page", "page_size", "ordering"].includes(key),
              )
            )
              return send({ detail: "Unsupported package filter" }, 400);
            const page = Number(url.searchParams.get("page") || 1),
              size = Number(url.searchParams.get("page_size") || 25);
            if (page === 2)
              await new Promise((resolve) => setTimeout(resolve, failLater ? 1000 : 350));
            if (failLater && page === 2)
              return send({ detail: "Halaman berikutnya gagal dimuat." }, 503);
            const items = empty ? [] : data;
            return send(
              paged(
                items.slice((page - 1) * size, page * size),
                items.length,
                Math.max(1, Math.ceil(items.length / size)),
              ),
            );
          }
          if (url.pathname.includes("/accounts/me/")) {
            const token = req.headers.authorization?.split(".")[1];
            const claims = JSON.parse(Buffer.from(token || "e30", "base64url"));
            return send({
              id: claims.user_id,
              username: "QA",
              role: claims.role,
              is_active: true,
            });
          }
          if (url.pathname.includes("/unread-count/"))
            return send({ status: true, data: { unread_count: 0 } });
          return send(paged([], 0, 1));
        });
      },
    },
  ],
});
await mkdir(output, { recursive: true });
await server.listen();
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_EXECUTABLE_PATH
    ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH }
    : { channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" }),
});
async function open(role, width = 1440) {
  const context = await browser.newContext({
    viewport: { width, height: 950 },
    reducedMotion: "reduce",
  });
  const token =
    "header." +
    Buffer.from(
      JSON.stringify({
        user_id: role === "admin" ? 1 : 2,
        role,
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    ).toString("base64url") +
    ".signature";
  await context.addInitScript(
    ({ token, role }) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem(
        "adminSession",
        JSON.stringify({ accessToken: token, role }),
      );
    },
    { token, role },
  );
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base + "/admin/services", {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  return page;
}
async function check(name, fn) {
  try {
    await fn();
    results.push({ name, status: "PASS" });
    console.log("PASS", name);
  } catch (e) {
    results.push({ name, status: "FAIL", error: e.message });
    process.exitCode = 1;
    console.log("FAIL", name, e.message);
  }
}
async function select(page, label, value) {
  await page.getByRole("button", { name: label, exact: true }).click();
  await page.getByRole("menuitemradio", { name: value, exact: true }).click();
  await page.getByRole("menu").waitFor({ state: "detached" });
}
try {
  const admin = await open("admin");
  await check(
    "Complete API collection, upcoming-first order, service tabs and LA history access",
    async () => {
      await admin
        .getByRole("status")
        .filter({ hasText: "106 paket ditemukan" })
        .waitFor();
      assert.deepEqual(
        requests.map((r) => r.query.page),
        ["1", "2"],
      );
      assert.equal(
        await admin
          .getByRole("tab", { name: /Full Paket/ })
          .getAttribute("aria-selected"),
        "true",
      );
      assert.equal(
        await admin
          .getByRole("button", { name: "Tipe Layanan", exact: true })
          .count(),
        0,
      );
      assert.equal(
        await admin.getByRole("tab", { name: /Reactivation Visa/ }).isEnabled(),
        true,
      );
      assert.equal(
        await admin.getByRole("tab", { name: /Paket LA/ }).isEnabled(),
        true,
      );
      const rows = await admin.locator("table tbody tr").allTextContents();
      assert.ok(rows[0].includes("Exit Hari Ini"));
      assert.ok(rows[1].includes("Exit Besok"));
      assert.ok(rows[2].includes("Exit Bulan Depan"));
      assert.equal(rows.length, 25);
      await admin.screenshot({
        path: output + "/admin-desktop.png",
        fullPage: false,
      });
    },
  );
  await check(
    "Combined filters, page reset, batch search, chips and default reset",
    async () => {
      await admin
        .getByRole("link", { name: "Go to next page", exact: true })
        .click();
      assert.equal(
        await admin
          .locator('[data-slot="pagination-link"][aria-current="page"]')
          .innerText(),
        "2",
      );
      await admin
        .getByRole("searchbox", { name: "Cari nama paket atau batch" })
        .fill("Batch Terdekat");
      await admin
        .getByRole("status")
        .filter({ hasText: "1 paket ditemukan" })
        .waitFor();
      assert.equal(
        await admin
          .locator('[data-slot="pagination-link"][aria-current="page"]')
          .innerText(),
        "1",
      );
      await select(admin, "Paket", "Exit Hari Ini · Batch Terdekat");
      await select(admin, "Tahapan", "Persiapan");
      await select(admin, "Status", "Aktif");
      assert.equal(
        (await admin.locator("table tbody tr").allTextContents()).length,
        1,
      );
      await admin
        .getByRole("button", { name: "Hapus Tahapan: Persiapan", exact: true })
        .click();
      assert.equal(
        await admin
          .getByRole("button", {
            name: "Hapus Tahapan: Persiapan",
            exact: true,
          })
          .count(),
        0,
      );
      await select(admin, "Urutan", "Harga terendah");
      await admin.getByRole("button", { name: "Reset", exact: true }).click();
      await admin
        .getByRole("status")
        .filter({ hasText: "106 paket ditemukan" })
        .waitFor();
      assert.ok(
        (await admin.locator("table tbody tr").first().innerText()).includes(
          "Exit Hari Ini",
        ),
      );
      await admin
        .getByRole("searchbox", { name: "Cari nama paket atau batch" })
        .fill("Batch 1");
      assert.ok(
        (await admin.locator("table tbody tr").first().innerText()).includes(
          "Batch 1",
        ),
      );
      await admin.getByRole("button", { name: "Reset", exact: true }).click();
    },
  );
  await check(
    "Tab switch clears incompatible package/stage and Visa has genuine deadlines and stages",
    async () => {
      await select(admin, "Paket", "Exit Hari Ini · Batch Terdekat");
      await select(admin, "Tahapan", "Persiapan Keberangkatan");
      await admin.getByRole("tab", { name: /Full Paket/ }).press("ArrowRight");
      await admin
        .getByRole("status")
        .filter({ hasText: "3 paket ditemukan" })
        .waitFor();
      assert.equal(
        await admin
          .getByRole("tab", { name: /Visa Only/ })
          .getAttribute("aria-selected"),
        "true",
      );
      assert.equal(
        await admin.getByRole("button", { name: /Hapus Paket:/ }).count(),
        0,
      );
      assert.equal(
        await admin.getByRole("button", { name: /Hapus Tahapan:/ }).count(),
        0,
      );
      await admin.getByRole("button", { name: "Tahapan", exact: true }).click();
      assert.equal(
        await admin
          .getByRole("menuitemradio", {
            name: "Sedang Dalam Perjalanan",
            exact: true,
          })
          .count(),
        0,
      );
      await admin
        .getByRole("menuitemradio", {
          name: "Hitung Masa Aktif Visa",
          exact: true,
        })
        .click();
      await admin
        .getByRole("status")
        .filter({ hasText: "1 paket ditemukan" })
        .waitFor();
      await admin.getByRole("button", { name: "Reset", exact: true }).click();
      assert.equal(
        await admin
          .getByRole("tab", { name: /Visa Only/ })
          .getAttribute("aria-selected"),
        "true",
      );
      const rows = await admin.locator("table tbody tr").allTextContents();
      assert.ok(rows[0].includes("Visa Batas Besok"));
      assert.ok(rows[2].includes("Belum ditetapkan"));
      assert.equal(
        await admin
          .getByRole("columnheader", { name: "Keberangkatan", exact: true })
          .count(),
        0,
      );
      await admin
        .getByRole("columnheader", { name: "Batas Pendaftaran", exact: true })
        .waitFor();
      await admin.screenshot({
        path: output + "/visa-desktop.png",
        fullPage: false,
      });
    },
  );
  await check(
    "Loading and later-page failure never show empty success; retry recovers without partial results",
    async () => {
      failLater = true;
      await admin
        .getByRole("button", { name: "Segarkan paket", exact: true })
        .click();
      await admin.getByRole("status").filter({ hasText: "Memuat paket…" }).first().waitFor();
      assert.equal(await admin.locator("table tbody tr").count(), 0);
      assert.equal(await admin.getByRole("heading", { name: /Belum ada paket|Tidak ada paket yang cocok/ }).count(), 0);
      await admin
        .getByRole("alert")
        .filter({ hasText: "Halaman berikutnya gagal dimuat" })
        .waitFor();
      await admin
        .getByText("Jumlah hasil belum tersedia", { exact: true })
        .waitFor();
      assert.equal(await admin.locator("table tbody tr").count(), 0);
      failLater = false;
      await admin
        .getByRole("button", { name: "Coba Lagi", exact: true })
        .click();
      await admin
        .getByRole("status")
        .filter({ hasText: "3 paket ditemukan" })
        .waitFor();
    },
  );
  await check(
    "Valid empty and unmatched search are distinct states",
    async () => {
      await admin
        .getByRole("searchbox", { name: "Cari nama paket atau batch" })
        .fill("TidakAdaPaketIni");
      await admin
        .getByRole("heading", {
          name: "Tidak ada paket yang cocok",
          exact: true,
        })
        .waitFor();
      await admin
        .getByRole("button", { name: "Reset Filter", exact: true })
        .click();
      empty = true;
      await admin
        .getByRole("button", { name: "Segarkan paket", exact: true })
        .click();
      await admin
        .getByRole("heading", {
          name: "Belum ada paket Visa Only",
          exact: true,
        })
        .waitFor();
      empty = false;
    },
  );
  const staff = await open("staff", 390);
  await check(
    "Staff mobile tabs, filters and long chips reflow without overflow",
    async () => {
      await staff
        .getByRole("status")
        .filter({ hasText: "106 paket ditemukan" })
        .waitFor();
      await staff.getByRole("tab", { name: /Visa Only/ }).click();
      await staff
        .getByRole("status")
        .filter({ hasText: "3 paket ditemukan" })
        .waitFor();
      await select(staff, "Paket", "Visa Batas Besok · Batch 301");
      await select(staff, "Tahapan", "Hitung Masa Aktif Visa");
      assert.ok(
        await staff.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await staff.screenshot({
        path: output + "/staff-mobile.png",
        fullPage: true,
      });
      await staff.getByRole("button", { name: /Hapus Paket:/ }).click();
      await staff.getByRole("button", { name: "Reset", exact: true }).click();
      await staff.getByRole("tab", { name: /Visa Only/ }).press("Home");
      await staff
        .getByRole("status")
        .filter({ hasText: "106 paket ditemukan" })
        .waitFor();
    },
  );
  await check(
    "No browser exceptions and no fabricated service/stage query parameters",
    async () => {
      assert.deepEqual(errors, []);
      assert.ok(
        requests.every(
          (r) =>
            r.method === "GET" &&
            r.query.ordering === "-created_at" &&
            r.query.page_size === "100",
        ),
      );
    },
  );
} finally {
  await writeFile(
    output + "/browser-results.json",
    JSON.stringify({ today, results, requests, errors }, null, 2),
  );
  await browser.close();
  await server.close();
}

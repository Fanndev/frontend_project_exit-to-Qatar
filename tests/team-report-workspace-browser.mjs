import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "vite";
import { mkdir, realpath, writeFile } from "node:fs/promises";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const base = "http://127.0.0.1:5273",
  requests = [],
  results = [];
let failure = 0,
  delay = 0,
  failSave = true;
let holdSearch, releaseHeld, signalHeld;
const records = Array.from({ length: 28 }, (_, i) => ({
  id: `report-${i + 1}`,
  title: `Laporan Hotel ${String(i + 1).padStart(2, "0")}`,
  body: "Kegiatan jamaah tercatat dengan baik.",
  report_date: "2026-10-12",
  package_label: "Qatar Oktober",
  author: i % 2 ? 3 : 2,
  author_name: i % 2 ? "Staff B" : "Staff A",
  created_at: "2026-10-14T08:00:00Z",
  report_type: "hotel",
  package: 12,
  schema_version: 1,
  report_data: {
    hotel_name: "Hotel QA",
    rooms: [{ names: ["Jamaah Satu", "Jamaah Dua"], people_count: 2 }],
  },
  context_snapshot: { package_name: "Qatar Oktober" },
  source_snapshot: {},
  result: { totals: { SAR: "75.50", IDR: "125000.00" } },
}));
const envelope = (data) => ({ status: true, data });
const paged = (data, count = data.length, pages = 1) => ({
  ...envelope(data),
  pagination: { count, num_pages: pages, next: null, previous: null },
});
const server = await createServer({
  cacheDir: "node_modules/.vite-report-workspace-qa",
  server: {
    host: "127.0.0.1",
    port: 5273,
    strictPort: true,
    fs: { allow: [process.cwd(), await realpath("node_modules")] },
  },
  plugins: [
    {
      name: "report-workspace-contract-fixtures",
      configureServer(vite) {
        vite.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url, base);
          if (!url.pathname.startsWith("/api/")) return next();
          const claims = JSON.parse(
            Buffer.from(
              req.headers.authorization?.split(".")[1] || "e30",
              "base64url",
            ),
          );
          let raw = "";
          for await (const chunk of req) raw += chunk;
          requests.push({
            path: url.pathname,
            query: Object.fromEntries(url.searchParams),
            role: claims.role,
            user: claims.user_id,
            method: req.method,
          });
          const send = (data, status = 200) => {
            res.statusCode = status;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(data));
          };
          if (url.pathname.includes("/accounts/me"))
            return send({
              id: claims.user_id,
              username: "QA",
              role: claims.role,
              is_active: true,
            });
          if (url.pathname.includes("/accounts/users/"))
            return send(
              paged([
                { id: 2, username: "Staff A", role: "staff", is_active: true },
              ]),
            );
          if (url.pathname.endsWith("/paket/"))
            return send(
              paged([
                {
                  id: 12,
                  name: "Qatar Oktober",
                  group: "Batch 12",
                  departure_date: null,
                  is_archived: false,
                  variants: [],
                },
              ]),
            );
          if (url.pathname.endsWith("/staff-notes/unread-count/"))
            return send(envelope({ unread_count: 0 }));
          if (url.pathname.includes("/team-reports/")) {
            const accessible = records.filter(
              (r) => claims.role === "admin" || r.author === claims.user_id,
            );
            if (req.method === "POST") {
              if (failSave)
                return send(
                  { body: ["Simpan gagal, isian tetap tersedia."] },
                  400,
                );
              const created = {
                ...records[0],
                ...JSON.parse(raw),
                id: "new-report",
                author: claims.user_id,
                title: "Hotel baru - server",
              };
              records.unshift(created);
              return send(envelope(created), 201);
            }
            const match = url.pathname.match(/team-reports\/(.+)\/$/);
            if (match) {
              const row = accessible.find((r) => r.id === match[1]);
              return row
                ? send(envelope(row))
                : send({ detail: "Laporan tidak ditemukan." }, 404);
            }
            const snapshotFailure = failure,
              snapshotDelay = delay;
            const q = url.searchParams;
            if (holdSearch === q.get("search")) {
              holdSearch = undefined;
              await new Promise((resolve) => {
                releaseHeld = resolve;
                signalHeld();
              });
            }
            const filtered = accessible.filter(
              (r) =>
                (!q.get("search") ||
                  r.title
                    .toLowerCase()
                    .includes(q.get("search").toLowerCase())) &&
                (!q.get("package_id") || r.package === +q.get("package_id")) &&
                (!q.get("author_id") || r.author === +q.get("author_id")) &&
                (!q.get("report_type") ||
                  r.report_type === q.get("report_type")) &&
                (!q.get("date_from") || r.report_date >= q.get("date_from")) &&
                (!q.get("date_to") || r.report_date <= q.get("date_to")),
            );
            if (snapshotDelay)
              await new Promise((resolve) =>
                setTimeout(resolve, snapshotDelay),
              );
            if (snapshotFailure)
              return send(
                {
                  detail:
                    snapshotFailure === 403
                      ? "Anda tidak punya akses ke laporan."
                      : "Layanan laporan gagal.",
                },
                snapshotFailure,
              );
            const page = +(q.get("page") || 1);
            if (page > Math.max(1, Math.ceil(filtered.length / 12)))
              return send({ detail: "Halaman tidak valid." }, 404);
            return send(
              paged(
                filtered.slice((page - 1) * 12, page * 12),
                filtered.length,
                Math.max(1, Math.ceil(filtered.length / 12)),
              ),
            );
          }
          return send(paged([]));
        });
      },
    },
  ],
});
await server.listen();
await mkdir(".qa_runtime/report-workspace", { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_EXECUTABLE_PATH
    ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH }
    : {}),
});
const errors = [];
const token = (role, id) =>
  "header." +
  Buffer.from(
    JSON.stringify({
      user_id: id,
      role,
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  ).toString("base64url") +
  ".signature";
async function open(
  role,
  width = 1440,
  query = "",
  id = role === "admin" ? 1 : 2,
) {
  const context = await browser.newContext({
    viewport: { width, height: 1000 },
  });
  await context.addInitScript(
    ({ accessToken, role }) => {
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem(
        "adminSession",
        JSON.stringify({ accessToken, role }),
      );
    },
    { accessToken: token(role, id), role },
  );
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${base}/admin/reports?view=team&tab=notes${query}`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  return page;
}
const list = (page) => page.getByRole("region", { name: "Daftar laporan" });
const waitList = (page) =>
  list(page)
    .getByRole("button", { name: "Buka", exact: true })
    .first()
    .waitFor();
async function check(name, run) {
  try {
    await run();
    results.push({ name, status: "PASS" });
    console.log("PASS", name);
  } catch (error) {
    results.push({ name, status: "FAIL", error: error.message });
    throw error;
  }
}
try {
  const admin = await open("admin");
  await check(
    "unavailable page can return to page one with filters intact",
    async () => {
      await admin.goto(
        `${base}/admin/reports?view=team&tab=notes&search=Hotel&page=999`,
      );
      await admin
        .getByRole("alert")
        .filter({ hasText: "Halaman tidak valid" })
        .waitFor();
      await admin
        .getByRole("button", { name: "Ke halaman pertama", exact: true })
        .click();
      await waitList(admin);
      assert.equal(new URL(admin.url()).searchParams.get("search"), "Hotel");
      assert.equal(new URL(admin.url()).searchParams.has("page"), false);
      await admin.goto(`${base}/admin/reports?view=team&tab=notes`);
    },
  );
  await admin
    .getByRole("heading", { name: "Laporan Tim", exact: true })
    .waitFor();
  await check(
    "desktop compact table and labelled actions; report date differs from creation date",
    async () => {
      await admin.getByRole("table", { name: "Laporan tim" }).waitFor();
      assert.equal(await admin.getByRole("table").getByRole("row").count(), 13);
      assert.equal(
        await list(admin)
          .getByRole("button", { name: "Buka", exact: true })
          .count(),
        12,
      );
      await admin
        .getByRole("columnheader", { name: "Tanggal laporan", exact: true })
        .waitFor();
      await admin
        .getByRole("columnheader", { name: "Dibuat", exact: true })
        .waitFor();
    },
  );
  await check(
    "combined API filters, chips, reset and page-one reset",
    async () => {
      await admin
        .getByRole("button", { name: "Berikutnya", exact: true })
        .click();
      await admin
        .getByText("28 data · Halaman 2 dari 3", { exact: true })
        .waitFor();
      await admin.getByLabel("Cari laporan", { exact: true }).fill("Hotel");
      await admin
        .getByLabel("Jenis laporan", { exact: true })
        .selectOption("hotel");
      await admin.getByLabel("Tanggal laporan mulai").fill("2026-10-01");
      await admin.getByLabel("Tanggal laporan sampai").fill("2026-10-31");
      await admin
        .getByRole("button", { name: "Pilih paket", exact: true })
        .click();
      await admin
        .getByRole("dialog")
        .getByRole("button", { name: /Qatar Oktober/ })
        .click();
      assert.equal(
        await admin
          .getByRole("button", { name: "Pilih paket", exact: true })
          .evaluate((el) => el === document.activeElement),
        true,
        "package picker restores launch button focus",
      );
      await admin
        .getByRole("button", { name: "Pilih staff", exact: true })
        .click();
      await admin
        .getByRole("dialog")
        .getByRole("button", { name: "Staff A", exact: true })
        .click();
      await admin
        .getByRole("button", { name: "Terapkan Filter", exact: true })
        .click();
      await admin
        .getByText("14 data · Halaman 1 dari 2", { exact: true })
        .waitFor();
      assert.equal(
        await admin
          .getByRole("button", { name: "Terapkan Filter", exact: true })
          .evaluate((el) => el === document.activeElement),
        true,
        "apply keeps keyboard focus",
      );
      const q = requests
        .filter((r) => r.path.endsWith("/team-reports/") && r.method === "GET")
        .at(-1).query;
      for (const [key, value] of Object.entries({
        search: "Hotel",
        package_id: "12",
        author_id: "2",
        report_type: "hotel",
        date_from: "2026-10-01",
        date_to: "2026-10-31",
        page: "1",
      }))
        assert.equal(q[key], value);
      await admin
        .getByRole("button", { name: "Hapus filter Jenis", exact: true })
        .click();
      await admin.waitForURL((url) => !url.searchParams.has("report_type"));
      assert.equal(
        await admin
          .getByRole("button", { name: "Terapkan Filter", exact: true })
          .evaluate((el) => el === document.activeElement),
        true,
        "removed chip returns focus to apply",
      );
      assert.equal(new URL(admin.url()).searchParams.get("package_id"), "12");
      await admin
        .getByRole("button", { name: "Reset Filter", exact: true })
        .click();
      await waitList(admin);
    },
  );
  await check(
    "detail reload/back and editor cancel/save preserve page and filters; failed save stays open",
    async () => {
      await admin.goto(
        `${base}/admin/reports?view=team&tab=notes&search=Hotel&page=2`,
      );
      await waitList(admin);
      await list(admin)
        .getByRole("button", { name: "Buka", exact: true })
        .first()
        .click();
      const detailUrl = admin.url();
      assert.ok(detailUrl.includes("report=report-13"));
      await admin
        .getByRole("dialog")
        .getByText("Hotel QA", { exact: true })
        .waitFor();
      await admin.reload();
      await admin
        .getByRole("dialog")
        .getByText("Hotel QA", { exact: true })
        .waitFor();
      await admin
        .getByRole("button", { name: "Kembali ke daftar", exact: true })
        .click();
      assert.equal(new URL(admin.url()).searchParams.get("page"), "2");
      await waitList(admin);
      await admin
        .getByRole("button", { name: "Buat Laporan", exact: true })
        .click();
      await admin
        .getByRole("button", { name: "Kembali ke daftar", exact: true })
        .click();
      assert.equal(requests.filter((r) => r.method === "POST").length, 0);
      await admin
        .getByRole("button", { name: "Buat Laporan", exact: true })
        .click();
      await admin
        .getByLabel("Paket laporan *", { exact: true })
        .selectOption("12");
      await admin
        .getByLabel("Format laporan *", { exact: true })
        .selectOption("hotel");
      await admin
        .getByLabel("Hotel *", { exact: true })
        .selectOption("Ajwa Al Hutaim");
      await admin.getByLabel("Nomor kamar 1 *", { exact: true }).fill("101");
      await admin
        .getByLabel("Nama 1 kamar 1 *", { exact: true })
        .fill("Nama manual tetap");
      await admin
        .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
        .click();
      await admin
        .getByRole("alert")
        .filter({ hasText: "Simpan gagal" })
        .waitFor();
      assert.equal(
        await admin
          .getByLabel("Nama 1 kamar 1 *", { exact: true })
          .inputValue(),
        "Nama manual tetap",
      );
      failSave = false;
      await admin
        .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
        .click();
      await admin
        .getByRole("dialog")
        .getByText("Hotel baru - server", { exact: true })
        .waitFor();
      await admin
        .getByRole("button", { name: "Kembali ke daftar", exact: true })
        .click();
      await waitList(admin);
      assert.equal(new URL(admin.url()).searchParams.get("page"), "2");
      assert.equal(new URL(admin.url()).searchParams.get("search"), "Hotel");
      const titles = await list(admin)
        .locator('[data-testid="report-title"]:visible')
        .allTextContents();
      assert.equal(new Set(titles).size, titles.length);
    },
  );
  await check(
    "menu keyboard, Escape, share URL and clipboard failure",
    async () => {
      await list(admin)
        .getByRole("button", { name: /^Lainnya:/ })
        .first()
        .focus();
      await admin.keyboard.press("Enter");
      const link = admin.getByRole("menuitem", {
        name: "Buka di Tab Baru",
        exact: true,
      });
      await link.waitFor();
      assert.ok((await link.getAttribute("href")).includes("search=Hotel"));
      await admin.keyboard.press("Escape");
      await admin.getByRole("menu").waitFor({ state: "hidden" });
      await admin.evaluate(() =>
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: { writeText: () => Promise.reject(new Error("denied")) },
        }),
      );
      await list(admin)
        .getByRole("button", { name: /^Lainnya:/ })
        .first()
        .click();
      await admin
        .getByRole("menuitem", { name: "Salin Tautan", exact: true })
        .click();
      await admin
        .getByRole("alert")
        .filter({ hasText: "Tautan gagal disalin" })
        .waitFor();
    },
  );
  await check(
    "loading, error/retry, access denied and filtered empty are distinct",
    async () => {
      delay = 1200;
      failure = 503;
      await admin
        .getByRole("button", { name: "Segarkan Laporan", exact: true })
        .click();
      await admin.getByText("Memuat laporan…", { exact: true }).waitFor();
      assert.equal(await list(admin).getByTestId("report-title").count(), 0);
      await admin
        .getByRole("alert")
        .filter({ hasText: "Layanan laporan gagal" })
        .waitFor();
      assert.equal(
        await admin.getByRole("navigation", { name: "Halaman daftar" }).count(),
        0,
      );
      delay = 0;
      failure = 0;
      await admin
        .getByRole("button", { name: "Coba Lagi", exact: true })
        .click();
      await waitList(admin);
      failure = 403;
      await admin
        .getByRole("button", { name: "Segarkan Laporan", exact: true })
        .click();
      await admin
        .getByRole("alert")
        .filter({ hasText: "tidak punya akses" })
        .waitFor();
      failure = 0;
      await admin
        .getByRole("button", { name: "Coba Lagi", exact: true })
        .click();
      await waitList(admin);
      await admin
        .getByLabel("Cari laporan", { exact: true })
        .fill("tidak-ditemukan");
      await admin
        .getByRole("button", { name: "Terapkan Filter", exact: true })
        .click();
      await admin
        .getByText("Tidak ada laporan yang cocok", { exact: true })
        .waitFor();
    },
  );
  await check(
    "Staff cannot filter/read another author; responsive layout and direct missing detail",
    async () => {
      const staff = await open("staff", 375, "&author_id=3");
      await waitList(staff);
      assert.equal(
        await staff
          .getByRole("button", { name: "Pilih staff", exact: true })
          .count(),
        0,
      );
      assert.equal(
        requests
          .filter(
            (r) => r.role === "staff" && r.path.endsWith("/team-reports/"),
          )
          .some((r) => "author_id" in r.query),
        false,
      );
      assert.equal(
        await list(staff).getByText("Staff B", { exact: true }).count(),
        0,
      );
      for (const width of [375, 768, 1024, 1440]) {
        await staff.setViewportSize({ width, height: 1000 });
        if (width === 1440)
          assert.equal(
            await staff
              .getByLabel("Tanggal laporan mulai")
              .evaluate((el) => el.getBoundingClientRect().top),
            await staff
              .getByLabel("Tanggal laporan sampai")
              .evaluate((el) => el.getBoundingClientRect().top),
            "desktop date range stays together in compact filter row",
          );
        const outside = await staff.locator(".admin-content").evaluate((el) =>
          [...el.querySelectorAll("*")]
            .filter((node) => {
              const rect = node.getBoundingClientRect();
              return rect.width > 0 && rect.right > innerWidth + 1;
            })
            .map((el) => el.tagName),
        );
        assert.deepEqual(outside, [], `workspace overflow at ${width}`);
        await staff.screenshot({
          path: `.qa_runtime/report-workspace/staff-${width}.png`,
          fullPage: true,
        });
        if (width !== 768)
          assert.ok(
            await staff.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            `page overflow at ${width}`,
          );
      }
      await staff.setViewportSize({ width: 768, height: 1000 });
      await staff.goto(`${base}/admin/reports?view=team&tab=tasks`);
      await staff
        .getByRole("heading", { name: "Catatan untuk Staff", exact: true })
        .waitFor();
      assert.ok(
        await staff
          .getByRole("button", { name: "Buka menu akun", exact: true })
          .evaluate((el) => el.getBoundingClientRect().right > innerWidth),
        "known shared topbar overflow also occurs outside reports list",
      );
      await staff.goto(
        `${base}/admin/reports?view=team&tab=notes&report=report-2`,
      );
      await staff
        .getByRole("dialog")
        .getByRole("alert")
        .filter({ hasText: "tidak ditemukan" })
        .waitFor();
      await staff
        .getByRole("button", { name: "Kembali ke daftar", exact: true })
        .click();
      await staff.context().close();
    },
  );
  await check("mobile filter keyboard and empty account state", async () => {
    const empty = await open("staff", 375, "", 4);
    await empty.getByText("Belum ada laporan", { exact: true }).waitFor();
    await empty.getByRole("button", { name: /^Filter/ }).press("Enter");
    await empty
      .getByLabel("Jenis laporan", { exact: true })
      .selectOption("visa");
    await empty
      .getByRole("button", { name: "Terapkan Filter", exact: true })
      .click();
    await empty
      .getByText("Tidak ada laporan yang cocok", { exact: true })
      .waitFor();
    await empty.context().close();
  });
  await check(
    "late filter response and account switch cannot show previous reports",
    async () => {
      const staff = await open("staff", 1440);
      await waitList(staff);
      holdSearch = "Hotel 01";
      const held = new Promise((resolve) => {
        signalHeld = resolve;
      });
      const delayedResponse = staff.waitForResponse(
        (res) => new URL(res.url()).searchParams.get("search") === "Hotel 01",
      );
      await staff.getByLabel("Cari laporan", { exact: true }).fill("Hotel 01");
      await staff
        .getByRole("button", { name: "Terapkan Filter", exact: true })
        .click();
      await held;
      await staff.getByLabel("Cari laporan", { exact: true }).fill("Hotel 03");
      await staff
        .getByRole("button", { name: "Terapkan Filter", exact: true })
        .click();
      await list(staff)
        .getByText("Laporan Hotel 03", { exact: true })
        .first()
        .waitFor();
      releaseHeld();
      await delayedResponse;
      assert.equal(
        await list(staff)
          .getByText("Laporan Hotel 01", { exact: true })
          .count(),
        0,
      );
      await staff.waitForFunction(
        () =>
          document
            .querySelector('[aria-label="Daftar laporan"]')
            ?.getAttribute("aria-busy") === "false",
      );
      // Wait for the old response itself, not an arbitrary UI timeout.
      holdSearch = "Hotel 03";
      const oldHeld = new Promise((resolve) => {
        signalHeld = resolve;
      });
      await staff
        .getByRole("button", { name: "Segarkan Laporan", exact: true })
        .click();
      await oldHeld;
      await staff.evaluate(
        ({ accessToken }) => {
          localStorage.setItem("accessToken", accessToken);
          localStorage.setItem(
            "adminSession",
            JSON.stringify({ accessToken, role: "staff" }),
          );
          window.dispatchEvent(
            new StorageEvent("storage", { key: "adminSession" }),
          );
        },
        { accessToken: token("staff", 3) },
      );
      releaseHeld();
      await staff
        .getByText("Tidak ada laporan yang cocok", { exact: true })
        .waitFor();
      assert.equal(await list(staff).getByTestId("report-title").count(), 0);
      assert.equal(
        await list(staff).getByText("Staff A", { exact: true }).count(),
        0,
      );
      await staff
        .getByRole("button", { name: "Reset Filter", exact: true })
        .click();
      await waitList(staff);
      assert.equal(
        await list(staff).getByText("Staff A", { exact: true }).count(),
        0,
      );
      await list(staff).getByText("Staff B", { exact: true }).first().waitFor();
      await staff.context().close();
    },
  );
  assert.deepEqual(errors, []);
  console.log("PASS no browser runtime errors");
} finally {
  await writeFile(
    ".qa_runtime/report-workspace/results.json",
    JSON.stringify({ results, requests, errors }, null, 2),
  );
  await browser.close();
  await server.close();
}

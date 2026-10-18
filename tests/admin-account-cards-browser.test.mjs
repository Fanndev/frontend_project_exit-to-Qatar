import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { createRequire } from "node:module";
import { mkdir, realpath } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const base = "http://127.0.0.1:5391";
let server, browser;
const accounts = [
  {
    id: 10,
    username: "Hotel Rina dengan nama panjang untuk identifikasi akun",
    role: "staff",
    is_active: true,
    report_format: "hotel",
  },
  {
    id: 11,
    username: "Hotel kedua",
    role: "staff",
    is_active: false,
    report_format: "hotel",
  },
  {
    id: 30,
    username: "Petugas lapangan",
    role: "staff",
    is_active: true,
    report_format: "field_1",
  },
  {
    id: 31,
    username: "Belum diatur",
    role: "staff",
    is_active: true,
    report_format: null,
  },
];
const report = (id, author, kind = "hotel") => ({
  id,
  title: `Snapshot ${id}`,
  body: "",
  author,
  author_name: accounts.find((a) => a.id === author)?.username || "Staff",
  report_date: "2026-10-01",
  created_at: "2026-10-02T07:00:00Z",
  package_label: kind === "hotel" ? "" : "Paket asli",
  report_type: kind,
  package: kind === "hotel" ? null : 12,
  schema_version: kind === "hotel" ? 2 : 1,
  report_data:
    kind === "hotel"
      ? {
          rooms: [
            {
              hotel: "Hotel snapshot",
              number: "504",
              people: 2,
              beds: 3,
              occupants: [],
            },
          ],
        }
      : {},
  context_snapshot: {},
  source_snapshot: {},
  result:
    kind === "hotel"
      ? { room_count: 1, bed_count: 3, people_count: 2 }
      : {
          currencies: {
            SAR: { expenses_total: "123.00" },
            IDR: { expenses_total: "456.00" },
          },
          jamaah_count: 125,
        },
});
const rows = [
  report("hotel-10", 10),
  report("history-10", 10, "field_1"),
  report("hotel-11", 11),
  report("field-30", 30, "field_1"),
];
const envelope = (data) => ({ status: true, data });
const paged = (data, count = data.length, pages = 1) => ({
  ...envelope(data),
  pagination: { count, num_pages: pages, next: null, previous: null },
});
before(async () => {
  server = await createServer({
    logLevel: "error",
    cacheDir: "node_modules/.vite-account-card-qa",
    optimizeDeps: { entries: ["index.html"] },
    server: {
      host: "127.0.0.1",
      port: 5391,
      strictPort: true,
      fs: { allow: [process.cwd(), await realpath("node_modules")] },
    },
  });
  await server.listen();
  browser = await chromium.launch({ headless: true, channel: "msedge" });
  await mkdir(".qa_runtime/z8qu5d4v40", { recursive: true });
});
after(async () => {
  await browser?.close();
  await server?.close();
});
async function open(
  t,
  { role = "admin", query = "", empty = false, failDirectory = false } = {},
) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
  });
  t.after(() => context.close());
  await context.route(
    /https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,
    (route) => route.abort(),
  );
  const token =
    "e30." +
    Buffer.from(
      JSON.stringify({
        user_id: role === "admin" ? 1 : 10,
        role,
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    ).toString("base64url") +
    ".fixture";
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
  const state = {
    calls: [],
    failDirectory,
    empty,
    failExport: false,
    held: null,
  };
  await context.route("**/api/**", async (route) => {
    const req = route.request(),
      u = new URL(req.url()),
      q = u.searchParams;
    state.calls.push({
      path: u.pathname,
      query: Object.fromEntries(q),
      method: req.method(),
    });
    const send = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(data),
      });
    if (u.pathname.endsWith("/accounts/me/"))
      return send({
        id: role === "admin" ? 1 : 10,
        username: "QA",
        role,
        is_active: true,
        report_format: role === "admin" ? null : "hotel",
      });
    if (u.pathname.endsWith("/accounts/users/")) {
      if (role !== "admin") return send({ detail: "Tidak diizinkan" }, 403);
      if (state.failDirectory)
        return send({ detail: "Direktori akun gagal dimuat" }, 503);
      const data = state.empty
        ? []
        : accounts.filter(
            (a) =>
              !q.get("search") ||
              a.username.toLowerCase().includes(q.get("search").toLowerCase()),
          );
      const page = Number(q.get("page") || 1);
      return send(
        paged(
          data.slice((page - 1) * 2, page * 2),
          data.length,
          Math.max(1, Math.ceil(data.length / 2)),
        ),
      );
    }
    if (/\/accounts\/users\/\d+\/$/.test(u.pathname)) {
      const a = accounts.find((a) => u.pathname.endsWith(`/${a.id}/`));
      return a ? send(a) : send({ detail: "Akun tidak ditemukan" }, 404);
    }
    if (u.pathname.endsWith("/staff-notes/unread-count/"))
      return send(envelope({ unread_count: 0 }));
    if (u.pathname.endsWith("/export/")) {
      if (state.failExport)
        return send({ detail: "Unduhan gagal dari server" }, 503);
      return route.fulfill({
        status: 200,
        contentType:
          q.get("file_type") === "xlsx"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "application/pdf",
        headers: {
          "Content-Disposition": 'attachment; filename="laporan-qa.pdf"',
        },
        body:
          q.get("file_type") === "xlsx"
            ? Buffer.from([80, 75, 3, 4, 0])
            : "%PDF-1.7\nfixture",
      });
    }
    if (/\/team-reports\/[^/]+\/$/.test(u.pathname)) {
      const r = rows.find(
        (r) =>
          u.pathname.endsWith(`/${r.id}/`) &&
          (role === "admin" || r.author === 10),
      );
      return r ? send(envelope(r)) : send({ detail: "Tidak ditemukan" }, 404);
    }
    if (u.pathname.endsWith("/team-reports/")) {
      if (state.held && q.get("author_id") === state.held.author) {
        const held = state.held;
        state.held = null;
        held.started();
        await held.wait;
      }
      const data = rows.filter(
        (r) =>
          (role === "admin" || r.author === 10) &&
          (!q.get("author_id") || r.author === +q.get("author_id")) &&
          (!q.get("report_type") || r.report_type === q.get("report_type")),
      );
      return send(paged(data));
    }
    return send(paged([]));
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  await page.goto(`${base}/admin/reports?view=team${query}`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page
    .getByRole("heading", { name: "Laporan Tim", exact: true })
    .waitFor();
  return { page, state };
}
test("account directory supports keyboard, pagination, full identity and a single account selector", async (t) => {
  const { page, state } = await open(t);
  await page.locator("#account-card-10").waitFor();
  await page.locator("#account-card-all").focus();
  await page.keyboard.press("Tab");
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "account-card-10",
  );
  assert.equal(
    await page
      .getByRole("button", { name: "Pilih staff", exact: true })
      .count(),
    0,
  );
  assert.equal(
    state.calls.find((c) => c.path.endsWith("/accounts/users/")).query.role,
    "staff",
  );
  const picker = page.getByRole("region", {
    name: "Pemilih Akun Laporan",
    exact: true,
  });
  await picker.getByRole("button", { name: "Berikutnya", exact: true }).click();
  await page.locator("#account-card-30").waitFor();
  await page.locator("#account-card-30").click();
  await page.getByText("Snapshot field-30", { exact: true }).first().waitFor();
  assert.equal(new URL(page.url()).searchParams.get("author_id"), "30");
  assert.equal(new URL(page.url()).searchParams.get("report_type"), "field_1");
  await page.reload();
  await page.getByText("Konteks Laporan:", { exact: true }).waitFor();
  assert(
    (
      await page.locator('[data-testid="account-report-context"]').innerText()
    ).includes("Petugas lapangan"),
  );
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const overflow = await picker.evaluate(
      (el) =>
        [...el.querySelectorAll("button,input")].filter((n) => {
          const r = n.getBoundingClientRect();
          return r.width && (r.left < 0 || r.right > innerWidth + 1);
        }).length,
    );
    assert.equal(overflow, 0);
    const clipped = await picker.locator('button[id^="account-card-"] span').evaluateAll(elements => elements.filter(el => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1).map(el => el.textContent));
    assert.deepEqual(clipped, [], `Card identity clipped at ${width}px`);
    await page.screenshot({
      path: `.qa_runtime/z8qu5d4v40/cards-${width}.png`,
      fullPage: true,
    });
  }
});
test("account selection resets stale package/page; history and downloads describe the stored format, not current assignment", async (t) => {
  const { page, state } = await open(t, {
    query: "&package_id=12&page=3&report_type=field_1&date_from=2026-10-01",
  });
  await page.locator("#account-card-10").click();
  await page.getByText("Snapshot hotel-10", { exact: true }).first().waitFor();
  await page
    .getByRole("columnheader", { name: "Hotel / kamar", exact: true })
    .waitFor();
  const q = new URL(page.url()).searchParams;
  assert.equal(q.get("author_id"), "10");
  assert(!q.has("page"));
  assert(!q.has("package_id"));
  assert.equal(q.get("date_from"), "2026-10-01");
  await page
    .getByRole("button", {
      name: "Semua format tersimpan akun ini",
      exact: true,
    })
    .click();
  await page
    .getByText("Snapshot history-10", { exact: true })
    .first()
    .waitFor();
  await page
    .getByLabel("Jenis laporan", { exact: true })
    .selectOption("field_1");
  await page
    .getByRole("button", { name: "Terapkan Filter", exact: true })
    .click();
  const scope = page.getByTestId("report-export-scope");
  await page.waitForFunction(
    () => new URL(location.href).searchParams.get("report_type") === "field_1",
  );
  await scope.getByText(/Format tersimpan: Lapangan 1/).waitFor();
  assert(!(await scope.innerText()).includes("Laporan Admin Hotel"));
  state.failExport = true;
  await page
    .getByRole("button", { name: "Unduh hasil filter", exact: true })
    .click();
  await page.getByRole("menuitem", { name: /PDF/ }).click();
  await page.getByText("Unduhan gagal dari server", { exact: true }).waitFor();
  state.failExport = false;
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Coba Lagi", exact: true }).click();
  await download;
  const request = state.calls.filter((c) => c.path.endsWith("/export/")).at(-1);
  assert.equal(request.query.author_id, "10");
  assert.equal(request.query.report_type, "field_1");
  assert(!("page" in request.query));
  await page.getByRole("button", { name: "Buka", exact: true }).first().click();
  const detail = page.getByRole("dialog");
  await detail.getByTestId("report-export-scope").waitFor();
  assert(
    (await detail.getByTestId("report-export-scope").innerText()).includes(
      "Lapangan 1",
    ),
  );
  await detail
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  assert.equal(new URL(page.url()).searchParams.get("author_id"), "10");
  assert.equal(new URL(page.url()).searchParams.get("report_type"), "field_1");
});
test("directory failures/empty states are explicit; unassigned account has no invented format", async (t) => {
  const { page, state } = await open(t, { failDirectory: true });
  await page
    .getByText("Direktori akun gagal dimuat", { exact: true })
    .waitFor();
  state.failDirectory = false;
  state.empty = true;
  await page.getByRole("button", { name: "Coba Lagi", exact: true }).click();
  await page.getByText(/Belum ada akun/).waitFor();
  assert.equal(await page.locator("#account-card-all").count(), 1);
  state.empty = false;
  await page.reload();
  const picker = page.getByRole("region", {
    name: "Pemilih Akun Laporan",
    exact: true,
  });
  await picker.getByRole("button", { name: "Berikutnya", exact: true }).click();
  await page.locator("#account-card-31").click();
  await page.getByTestId("account-report-context").waitFor();
  assert(
    (await page.getByTestId("account-report-context").innerText()).includes(
      "Belum ditetapkan",
    ),
  );
  assert(!new URL(page.url()).searchParams.has("report_type"));
});
test("late previous-account response cannot overwrite the new account, and Staff never requests directory/author filter", async (t) => {
  const { page, state } = await open(t);
  let release, started;
  const wait = new Promise((r) => {
    release = r;
  });
  const pending = new Promise((r) => {
    started = r;
  });
  state.held = { author: "10", wait, started };
  await page.locator("#account-card-10").click();
  await pending;
  await page.locator("#account-card-11").click();
  await page.getByText("Snapshot hotel-11", { exact: true }).first().waitFor();
  release();
  await page
    .getByRole("button", { name: "Segarkan Laporan", exact: true })
    .click();
  await page.getByText("Snapshot hotel-11", { exact: true }).first().waitFor();
  assert.equal(
    await page.getByText("Snapshot hotel-10", { exact: true }).count(),
    0,
  );
  const staff = await open(t, { role: "staff", query: "&author_id=11" });
  await staff.page
    .getByText("Snapshot hotel-10", { exact: true })
    .first()
    .waitFor();
  assert.equal(await staff.page.locator("#account-card-10").count(), 0);
  assert.equal(
    staff.state.calls.filter((c) => c.path.includes("/accounts/users/")).length,
    0,
  );
  assert(
    staff.state.calls
      .filter((c) => c.path.endsWith("/team-reports/"))
      .every((c) => !("author_id" in c.query)),
  );
  await staff.page.waitForFunction(
    () => !new URL(location.href).searchParams.has("author_id"),
  );
});

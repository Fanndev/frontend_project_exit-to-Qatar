import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createRequire } from "node:module";
import { realpath, mkdir } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const base = "http://127.0.0.1:5293";
let server, browser;
const pkg = {
  id: 12,
  name: "Qatar nyata",
  group: "Batch A",
  departure_date: "2026-11-01",
  is_archived: false,
  variants: [
    { id: 1, name: "Visa", variant_type: "visa_only" },
    { id: 2, name: "Paket penuh", variant_type: "full_package" },
  ],
};
const envelope = (data) => ({ status: true, data });
const pageData = (data) => ({
  ...envelope(data),
  pagination: { count: data.length, num_pages: 1, next: null, previous: null },
});
const row = (i) => ({
  id: i + 1,
  full_name: `Jamaah sumber ${i + 1}`,
  variant_id: 1,
  variant__name: "Varian asli",
  status: "active",
  visa_status: "visa_processing",
  is_checked_in: false,
});
before(async () => {
  server = await createServer({
    logLevel: "error",
    cacheDir: "node_modules/.vite-report-editor-qa",
    server: {
      host: "127.0.0.1",
      port: 5293,
      strictPort: true,
      fs: { allow: [process.cwd(), await realpath("node_modules")] },
    },
  });
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    ...(process.env.BROWSER_EXECUTABLE_PATH
      ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH }
      : { channel: "msedge" }),
  });
  await mkdir(".qa_runtime/report-editor", { recursive: true });
});
after(async () => {
  await browser?.close();
  await server?.close();
});
async function open(
  t,
  {
    role = "staff",
    width = 1440,
    assigned = ["hotel", "visa", "full_package", "field_1", "field_2"],
    catalogError = false,
  } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height: 1000 },
  });
  t.after(() => context.close());
  const token =
    "e30." +
    Buffer.from(
      JSON.stringify({
        user_id: role === "admin" ? 1 : 2,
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
    requests: [],
    errors: [],
    fail: false,
    conflict: false,
    sourceVersion: 1,
    slowSave: false,
    catalogError,
    contextError: false,
    saved: null,
    errorData: null,
  };
  await context.route("**/api/**", async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      raw = request.postDataJSON();
    state.requests.push({
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      method: request.method(),
      body: raw,
    });
    const send = (body, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (url.pathname.endsWith("/accounts/me/"))
      return send({
        id: JSON.parse(
          Buffer.from(
            request.headers().authorization.split(" ")[1].split(".")[1],
            "base64url",
          ).toString(),
        ).user_id,
        username: "QA",
        role,
        is_active: true,
      });
    if (url.pathname.endsWith("/staff-notes/unread-count/"))
      return send(envelope({ unread_count: 0 }));
    if (url.pathname.endsWith("/report-assignments/"))
      return state.catalogError
        ? send({ detail: "Penugasan gagal dimuat." }, 503)
        : send(
            pageData(
              assigned.map((report_type, i) => ({
                id: i + 1,
                package: 12,
                report_type,
                is_active: true,
                staff: 2,
                created_by: 1,
                created_at: "2026-10-16T01:00:00Z",
              })),
            ),
          );
    if (url.pathname.endsWith("/paket/12/")) return send(envelope(pkg));
    if (url.pathname.endsWith("/paket/")) return send(pageData([pkg]));
    if (url.pathname.endsWith("/bus/"))
      return send(
        pageData([
          { id: 7, package: 12, bus_number: 1, capacity: 50, status: "active" },
        ]),
      );
    if (url.pathname.endsWith("/report-context/")) {
      if (state.contextError)
        return send({ detail: "Sumber belum dapat dimuat." }, 503);
      const kind = url.searchParams.get("report_type"),
        bus = url.searchParams.get("bus_id"),
        rows = Array.from(
          { length: state.sourceVersion === 1 ? 125 : 126 },
          (_, i) => row(i),
        );
      const buses =
        kind === "visa"
          ? []
          : [{ id: 7, bus_number: 1, capacity: 50, status: "active" }];
      const source =
        kind === "visa"
          ? { pending: rows, unknown: [] }
          : kind === "field_2"
            ? {
                groups: [
                  {
                    variant_id: 1,
                    variant_name: "Varian asli backend",
                    is_unknown: false,
                    count: rows.length,
                    jamaah: rows,
                  },
                  {
                    variant_id: null,
                    variant_name: "Varian belum ditentukan",
                    is_unknown: true,
                    count: 0,
                    jamaah: [],
                  },
                ],
              }
            : { jamaah: rows };
      return send(
        envelope({
          package: pkg,
          buses,
          selected_bus: bus ? buses[0] : null,
          source_snapshot: source,
          result:
            kind === "visa"
              ? { pending_count: rows.length, unknown_count: 0 }
              : { jamaah_count: rows.length },
          quantity_basis: {
            jamaah_count: rows.length,
            bus_count: buses.length,
            scope: { package_id: 12, bus_id: bus ? +bus : null },
            jamaah_statuses: ["active"],
            bus_definition: "Bus nyata, bukan kapasitas perkiraan.",
          },
          preview_token: `token-${state.sourceVersion}`,
          preview_expires_in: 1800,
        }),
      );
    }
    if (
      url.pathname.endsWith("/team-reports/") &&
      request.method() === "POST"
    ) {
      if (state.slowSave)
        await new Promise((resolve) =>
          setTimeout(resolve, Number(state.slowSave) || 700),
        );
      if (state.conflict)
        return send(
          {
            code: "source_changed",
            detail: "Data sumber berubah. Periksa ulang sebelum menyimpan.",
          },
          409,
        );
      if (state.errorData) return send(state.errorData, 400);
      if (state.fail)
        return send(
          {
            report_data: {
              rooms: [{ names: { 1: ["Nama wajib sesuai dokumen."] } }],
            },
          },
          400,
        );
      state.saved = {
        id: "saved-editor",
        title: "Judul final dari server",
        body: "",
        report_date: raw.report_date,
        package_label: "Qatar snapshot",
        author: role === "admin" ? 1 : 2,
        author_name: "Penulis server",
        created_at: "2026-10-16T02:00:00Z",
        package: 12,
        report_type: raw.report_type,
        schema_version: 1,
        report_data: raw.report_data,
        context_snapshot: { package: pkg },
        source_snapshot: {},
        result:
          raw.report_type === "hotel"
            ? {
                room_count: raw.report_data.rooms.length,
                people_count: raw.report_data.rooms.reduce(
                  (n, room) => n + room.people,
                  0,
                ),
                bed_count: 2,
              }
            : raw.report_type === "field_1"
              ? {
                  currencies: {
                    SAR: { expenses_total: "0.30", remaining: "0.70" },
                  },
                }
              : { pending_count: 126 },
      };
      return send(envelope(state.saved), 201);
    }
    if (url.pathname.endsWith("/team-reports/saved-editor/"))
      return send(envelope(state.saved));
    return send(pageData([]));
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  page.on("pageerror", (e) => state.errors.push(e.message));
  await page.goto(
    base + "/admin/reports?view=team&tab=notes&search=terjaga&page=2&compose=1",
    { waitUntil: "domcontentloaded", timeout: 60000 },
  );
  await page
    .getByRole("heading", { name: "Buat Laporan", exact: true })
    .waitFor();
  return { page, state };
}
async function choose(page, kind) {
  await page.getByLabel("Paket laporan *", { exact: true }).selectOption("12");
  await page.getByLabel("Format laporan *", { exact: true }).selectOption(kind);
}
async function fillHotel(page) {
  await choose(page, "hotel");
  await page
    .getByLabel("Hotel *", { exact: true })
    .selectOption("Ajwa Al Hutaim");
  await page.getByLabel("Nomor kamar 1 *", { exact: true }).fill("101");
  await page.getByLabel("Kasur kamar 1 *", { exact: true }).fill("2");
  await page.getByLabel("Orang kamar 1 *", { exact: true }).fill("3");
  for (let i = 1; i <= 3; i++)
    await page
      .getByLabel(`Nama ${i} kamar 1 *`, { exact: true })
      .fill(`Nama manual ${i}`);
}

test("unsaved manual input survives browser Back and sidebar navigation, but explicit discard clears it", async (t) => {
  const { page } = await open(t);
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  await fillHotel(page);
  await page.goBack();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  assert.equal(
    await page.getByLabel("Nama 3 kamar 1 *", { exact: true }).inputValue(),
    "Nama manual 3",
  );
  await page
    .getByRole("link", { name: "Pesan dan Kesan", exact: true })
    .click();
  await page.goBack();
  assert.equal(
    await page.getByLabel("Nama 1 kamar 1 *", { exact: true }).inputValue(),
    "Nama manual 1",
  );
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Ganti konteks", exact: true })
    .click();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  assert.equal(
    await page.getByLabel("Paket laporan *", { exact: true }).inputValue(),
    "",
  );
});
test("Back and reopen during pending save do not duplicate POST or let stale callbacks navigate a new editor", async (t) => {
  const { page, state } = await open(t);
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  await fillHotel(page);
  state.slowSave = 3500;
  await page
    .getByRole("button", { name: "Simpan Laporan", exact: true })
    .click();
  await page.goBack();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  await page.getByLabel("Nama 1 kamar 1 *", { exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Nama 1 kamar 1 *", { exact: true }).isDisabled(),
    true,
  );
  assert.equal(
    await page
      .getByRole("button", { name: /Menyimpan|Simpan Laporan/ })
      .isDisabled(),
    true,
  );
  await page
    .getByRole("dialog")
    .getByRole("heading", { name: "Judul final dari server", exact: true })
    .waitFor();
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 1);
});

test("full-page editor uses real package/assignment formats and has no dialog; Staff empty/error does not unlock formats", async (t) => {
  const { page, state } = await open(t, { assigned: ["hotel"] });
  assert.equal(await page.getByRole("dialog").count(), 0);
  await page.getByLabel("Paket laporan *", { exact: true }).selectOption("12");
  assert.deepEqual(
    await page
      .getByLabel("Format laporan *", { exact: true })
      .locator('option:not([value=""])')
      .evaluateAll((nodes) => nodes.map((n) => n.value)),
    ["hotel"],
  );
  assert.ok(!state.requests.some((r) => r.path.endsWith("/paket/")));
  const empty = await open(t, { assigned: [] });
  await empty.page
    .getByText("Belum ada penugasan laporan", { exact: true })
    .waitFor();
  assert.equal(
    await empty.page
      .getByRole("button", { name: "Simpan Laporan", exact: true })
      .isEnabled(),
    false,
  );
  const failed = await open(t, { catalogError: true });
  await failed.page
    .getByRole("alert")
    .getByText("Penugasan gagal dimuat.", { exact: true })
    .waitFor();
  assert.equal(
    await failed.page
      .getByLabel("Paket laporan *", { exact: true })
      .locator("option")
      .count(),
    1,
  );
  failed.state.catalogError = false;
  await failed.page
    .getByRole("button", { name: "Coba muat penugasan lagi", exact: true })
    .click();
  await choose(failed.page, "hotel");
});

test("account switch clears retained manual input and source expiry requires manual refresh without POST", async (t) => {
  const { page, state } = await open(t);
  await choose(page, "visa");
  await page
    .getByLabel("Ringkasan kegiatan *", { exact: true })
    .fill("Isian akun lama");
  await page.getByText("125 jamaah belum terbit", { exact: true }).waitFor();
  await page.evaluate(() => {
    const now = Date.now;
    Date.now = () => now() + 1801001;
  });
  await page
    .getByRole("button", { name: "Simpan Laporan", exact: true })
    .click();
  await page.getByRole("link", { name: /Pratinjau kedaluwarsa/ }).waitFor();
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 0);
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Isian akun lama",
  );
  const token =
    "e30." +
    Buffer.from(
      JSON.stringify({
        user_id: 3,
        role: "staff",
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    ).toString("base64url") +
    ".fixture";
  await page.evaluate((token) => {
    localStorage.setItem("accessToken", token);
    localStorage.setItem(
      "adminSession",
      JSON.stringify({ accessToken: token, role: "staff" }),
    );
    window.dispatchEvent(new StorageEvent("storage", { key: "adminSession" }));
  }, token);
  await page.waitForFunction(
    () => document.querySelector("#package")?.value === "",
  );
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).count(),
    0,
  );
  await choose(page, "visa");
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "",
  );
  assert.equal(
    await page.evaluate(() =>
      JSON.stringify(localStorage).includes("Isian akun lama"),
    ),
    false,
  );
});
test("Hotel dynamic names follow people, destructive context/room changes confirm and cancel preserves names", async (t) => {
  const { page } = await open(t);
  await fillHotel(page);
  assert.equal(await page.getByLabel(/^Nama \d+ kamar 1 \*/).count(), 3);
  await page.getByLabel("Orang kamar 1 *", { exact: true }).fill("1");
  await page.getByRole("dialog").waitFor();
  await page
    .getByRole("button", { name: "Pertahankan isian", exact: true })
    .click();
  assert.equal(
    await page.getByLabel("Nama 3 kamar 1 *", { exact: true }).inputValue(),
    "Nama manual 3",
  );
  await page
    .getByLabel("Format laporan *", { exact: true })
    .selectOption("visa");
  await page
    .getByRole("button", { name: "Pertahankan isian", exact: true })
    .click();
  assert.equal(
    await page.getByLabel("Format laporan *", { exact: true }).inputValue(),
    "hotel",
  );
  await page.getByRole("button", { name: "Tambah Kamar", exact: true }).click();
  await page.getByLabel("Nomor kamar 2 *", { exact: true }).fill("102");
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Pertahankan isian", exact: true })
    .click();
  assert.equal(
    await page.getByLabel("Nomor kamar 2 *", { exact: true }).inputValue(),
    "102",
  );
});
test("validation focuses linked summary; server errors preserve input; success is server-owned and no duplicate POST", async (t) => {
  const { page, state } = await open(t);
  await choose(page, "hotel");
  await page
    .getByRole("button", { name: "Simpan Laporan", exact: true })
    .click();
  await page.getByRole("alert", { name: "Periksa isian laporan" }).waitFor();
  assert.equal(
    await page
      .getByRole("alert", { name: "Periksa isian laporan" })
      .evaluate((el) => el === document.activeElement),
    true,
  );
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 0);
  await fillHotel(page);
  state.fail = true;
  await page
    .getByRole("button", { name: "Simpan Laporan", exact: true })
    .click();
  await page
    .getByText("Nama wajib sesuai dokumen.", { exact: true })
    .last()
    .waitFor();
  assert.equal(
    await page
      .getByLabel("Nama 2 kamar 1 *", { exact: true })
      .getAttribute("aria-invalid"),
    "true",
  );
  assert.equal(
    await page.getByLabel("Nama 3 kamar 1 *", { exact: true }).inputValue(),
    "Nama manual 3",
  );
  state.fail = false;
  state.slowSave = true;
  await page
    .getByRole("button", { name: "Simpan Laporan", exact: true })
    .dblclick();
  await page
    .getByRole("dialog")
    .getByRole("heading", { name: "Judul final dari server", exact: true })
    .waitFor();
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 2);
  const body = state.requests.filter((r) => r.method === "POST").at(-1).body;
  assert.equal(body.report_data.rooms[0].people, 3);
  assert.equal(body.report_data.rooms[0].beds, 2);
  assert.equal(body.title, undefined);
  assert.equal(body.author, undefined);
  assert.equal(new URL(page.url()).searchParams.get("search"), "terjaga");
  assert.equal(new URL(page.url()).searchParams.get("page"), "2");
  assert.deepEqual(state.errors, []);
});
test("Visa source totals include all 125 rows; conflict keeps manual text and requires explicit new source confirmation", async (t) => {
  const { page, state } = await open(t);
  await choose(page, "visa");
  await page.getByText("125 jamaah belum terbit", { exact: true }).waitFor();
  await page
    .getByLabel("Ringkasan kegiatan *", { exact: true })
    .fill("Catatan Visa tetap ada");
  assert.equal(await page.getByLabel("Hotel *", { exact: true }).count(), 0);
  state.conflict = true;
  await page
    .getByRole("button", { name: "Simpan Laporan", exact: true })
    .click();
  await page
    .getByText(/Data sumber berubah/)
    .first()
    .waitFor();
  state.sourceVersion = 2;
  state.conflict = false;
  await page
    .getByRole("button", { name: "Muat ulang sumber", exact: true })
    .click();
  await page.getByText("126 jamaah belum terbit", { exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Catatan Visa tetap ada",
  );
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 1);
  assert.equal(
    await page
      .getByRole("button", { name: "Simpan Laporan", exact: true })
      .isEnabled(),
    false,
  );
  await page
    .getByRole("button", { name: "Gunakan sumber terbaru", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Simpan Laporan", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("heading", { name: "Judul final dari server", exact: true })
    .waitFor();
  assert.equal(
    state.requests.filter((r) => r.method === "POST").at(-1).body.preview_token,
    "token-2",
  );
});
test("Lapangan 2 uses backend variants, including unknown; Full Paket has distinct fields and real bus options", async (t) => {
  const { page } = await open(t);
  await choose(page, "field_2");
  await page.getByText("Varian asli backend", { exact: true }).waitFor();
  await page.getByText("Varian belum ditentukan", { exact: true }).waitFor();
  await page
    .getByLabel("Format laporan *", { exact: true })
    .selectOption("full_package");
  await page.getByLabel("Tindak lanjut", { exact: true }).waitFor();
  await page.getByLabel("Bus laporan", { exact: true }).selectOption("7");
  assert.equal(await page.getByLabel("Hotel *", { exact: true }).count(), 0);
});

test("Admin can create with official formats; Lapangan 1 explicit quantities and separate balances survive server finalization", async (t) => {
  const { page, state } = await open(t, { role: "admin" });
  await choose(page, "field_1");
  assert.equal(
    state.requests.some((r) => r.path.endsWith("/report-assignments/")),
    false,
  );
  await page.getByText("125 jamaah dalam sumber", { exact: true }).waitFor();
  await page
    .getByRole("button", { name: "Tambah Pengeluaran", exact: true })
    .click();
  assert.equal(
    await page.getByLabel("Tarif satuan 1 *", { exact: true }).inputValue(),
    "",
  );
  for (const [label, value] of [
    ["Item 1 *", "Air"],
    ["Dasar / satuan 1 *", "kardus"],
    ["Kuantitas 1 *", "3"],
    ["Tarif satuan 1 *", "0.10"],
    ["Dana awal SAR *", "1"],
    ["Dana masuk tambahan SAR *", "0"],
  ])
    await page.getByLabel(label, { exact: true }).fill(value);
  await page
    .getByRole("button", { name: "Tambah Pengeluaran", exact: true })
    .click();
  await page.getByLabel("Mata uang 2 *", { exact: true }).selectOption("IDR");
  for (const [label, value] of [
    ["Item 2 *", "Transport"],
    ["Dasar / satuan 2 *", "mobil"],
    ["Kuantitas 2 *", "1"],
    ["Tarif satuan 2 *", "500000"],
    ["Dana awal IDR *", "500000"],
    ["Dana masuk tambahan IDR *", "0"],
    ["Uang fisik akhir IDR", "0"],
  ])
    await page.getByLabel(label, { exact: true }).fill(value);
  await page
    .getByText("Total item sementara: SAR 0.30", { exact: true })
    .waitFor();
  await page
    .getByText("Sisa dana hitungan: SAR 0.70", { exact: true })
    .waitFor();
  await page
    .getByText("Sisa dana hitungan: IDR 0.00", { exact: true })
    .waitFor();
  state.errorData = {
    "balances.0.additional_funds": "Saldo tersedia melampaui batas.",
  };
  await page
    .getByRole("button", { name: "Simpan Laporan", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Saldo tersedia melampaui batas.", exact: true })
    .click();
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "report_data.balances.0.additional_funds",
  );
  assert.equal(
    await page
      .getByLabel("Dana masuk tambahan SAR *", { exact: true })
      .getAttribute("aria-invalid"),
    "true",
  );
  state.errorData = null;
  await page
    .getByRole("button", { name: "Simpan Laporan", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("heading", { name: "Judul final dari server", exact: true })
    .waitFor();
  const input = state.requests.filter((r) => r.method === "POST").at(-1).body;
  assert.deepEqual(
    input.report_data.expenses.map((e) => e.quantity),
    [3, 1],
  );
  assert.equal(input.report_data.balances[0].cash_on_hand, null);
  assert.equal(input.report_data.balances[1].currency, "IDR");
  assert.equal(input.report_data.balances[1].opening_balance, "500000.00");
});
test("responsive manual fields, error links and footer stay inside workspace at 375–1440; source failure is not zero", async (t) => {
  const { page, state } = await open(t, { width: 375 });
  await fillHotel(page);
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.deepEqual(
      await page.locator('[data-testid="report-editor"]').evaluate((el) =>
        [...el.querySelectorAll("*")]
          .filter((n) => {
            const rect = n.getBoundingClientRect();
            return rect.width && rect.right > innerWidth + 1;
          })
          .map((n) => n.tagName),
      ),
      [],
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `.qa_runtime/report-editor/hotel-${width}.png`,
      fullPage: true,
    });
  }
  await page
    .getByLabel("Format laporan *", { exact: true })
    .selectOption("visa");
  await page
    .getByRole("button", { name: "Ganti konteks", exact: true })
    .click();
  state.contextError = true;
  await page
    .getByRole("button", { name: "Muat ulang sumber", exact: true })
    .click();
  await page.getByText("Sumber belum dapat dimuat.", { exact: true }).waitFor();
  assert.equal(
    await page.getByText("0 jamaah belum terbit", { exact: true }).count(),
    0,
  );
});

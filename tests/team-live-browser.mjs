import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const base = "http://127.0.0.1:5265",
  output = ".qa_runtime/team-live";
const requests = [],
  results = [],
  errors = [];
let failRead = true,
  failCount = false,
  failCreate = true,
  delayRead = false,
  showSecond = false;
const note = {
  id: "note-1",
  title: "Air untuk perjalanan",
  body: "Tolong siapkan air minum untuk seluruh jamaah.",
  sender: 1,
  sender_name: "Admin QA",
  recipient: 2,
  recipient_name: "Staff QA",
  sent_at: "2026-10-12T10:00:00Z",
  read_at: null,
};
const second = {
  ...note,
  id: "note-2",
  title: "Catatan kedua",
  body: "Catatan lain yang harus terbaca.",
};
const reports = [
  {
    id: "report-1",
    title: "Laporan pagi",
    body: "Jamaah sudah berkumpul.",
    report_date: "2026-10-12",
    package_label: "Qatar",
    author: 2,
    author_name: "Staff QA",
    created_at: "2026-10-12T10:00:00Z",
  },
];
const envelope = (data) => ({ status: true, data });
const paged = (data, count = data.length, pages = 1) => ({
  ...envelope(data),
  pagination: { count, num_pages: pages, next: null, previous: null },
});
const server = await createServer({
  cacheDir: "node_modules/.vite-team-live-qa",
  server: { host: "127.0.0.1", port: 5265, strictPort: true },
  plugins: [
    {
      name: "team-api-fixtures",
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
          for await (const c of req) raw += c;
          const body = raw ? JSON.parse(raw) : null;
          requests.push({
            role: claims.role,
            path: url.pathname,
            query: url.search,
            method: req.method,
            body,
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
          if (
            url.pathname.includes("/accounts/users/") &&
            url.searchParams.get("page") === "2"
          )
            return send({ detail: "Halaman akun tidak tersedia" }, 404);
          if (url.pathname.includes("/accounts/users/"))
            return send(
              paged(
                [
                  {
                    id: 26,
                    username: "Staff halaman kedua",
                    role: "staff",
                    is_active: true,
                  },
                ],
                26,
                2,
              ),
            );
          if (url.pathname.includes("/staff-notes/unread-count/"))
            return failCount
              ? send({ detail: "Count gagal" }, 503)
              : send(envelope({ unread_count: note.read_at ? 0 : 1 }));
          if (url.pathname.endsWith("/report-assignments/"))
            return send(
              paged([
                {
                  id: 1,
                  staff: 2,
                  package: 12,
                  report_type: "hotel",
                  is_active: true,
                },
              ]),
            );
          if (url.pathname.endsWith("/paket/12/"))
            return send(
              envelope({
                id: 12,
                name: "Qatar",
                group: "Batch QA",
                departure_date: null,
                variants: [],
                is_archived: false,
              }),
            );
          if (url.pathname.endsWith("/read/")) {
            if (failRead) return send({ detail: "Gagal tandai dibaca" }, 503);
            const target = url.pathname.includes("note-2") ? second : note;
            if (delayRead && target === note)
              await new Promise((r) => setTimeout(r, 1800));
            target.read_at = "2026-10-12T11:00:00Z";
            return send(envelope(target));
          }
          if (url.pathname.endsWith("/staff-notes/note-2/"))
            return send(envelope(second));
          if (url.pathname.endsWith("/staff-notes/note-1/"))
            return send(envelope(note));
          if (url.pathname.endsWith("/staff-notes/")) {
            if (req.method === "POST")
              return failCreate
                ? send({ body: ["Gagal mengirim, coba lagi."] }, 400)
                : send(envelope({ ...note, ...body }), 201);
            return send(paged(showSecond ? [note, second] : [note]));
          }
          if (/\/team-reports\/report-\d+\/$/.test(url.pathname))
            return send(
              envelope(reports.find((r) => url.pathname.endsWith(`/${r.id}/`))),
            );
          if (url.pathname.endsWith("/team-reports/")) {
            if (req.method === "POST") {
              if (failCreate)
                return send({ body: ["Gagal menyimpan, coba lagi."] }, 400);
              const created = {
                ...reports[0],
                ...body,
                id: "report-2",
                title: "Hotel final dari server",
                body: "",
                schema_version: 1,
                context_snapshot: {},
                source_snapshot: {},
                result: {},
              };
              reports.unshift(created);
              return send(envelope(created), 201);
            }
            return send(paged(reports));
          }
          return send(paged([]));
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
    : {}),
});
async function open(role, width = 1440) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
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
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/admin/reports?view=team", {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  return page;
}
async function check(name, run) {
  try {
    await run();
    results.push({ name, status: "PASS" });
    console.log("PASS", name);
  } catch (e) {
    results.push({ name, status: "FAIL", error: e.message });
    process.exitCode = 1;
    console.log("FAIL", name, e.message);
  }
}
try {
  const staff = await open("staff", 390);
  await check(
    "Staff banner and message icon share notes; registration bell stays separate",
    async () => {
      await staff.goto(base + "/admin/dashboard", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      const hero = staff.getByTestId("dashboard-hero");
      await hero
        .getByRole("button", { name: "Catatan Admin", exact: true })
        .waitFor();
      await hero.getByText("1 catatan baru", { exact: true }).waitFor();
      await staff
        .getByRole("button", { name: "Notifikasi pendaftaran", exact: true })
        .click();
      await staff
        .getByRole("menuitem", {
          name: "Antrean persetujuan jamaah",
          exact: true,
        })
        .waitFor();
      assert.equal(
        await staff
          .getByRole("menuitem", { name: /Air untuk perjalanan/ })
          .count(),
        0,
      );
      await staff.keyboard.press("Escape");
      await hero
        .getByRole("button", { name: "Catatan Admin", exact: true })
        .click();
      await staff
        .getByRole("menuitem", { name: /Air untuk perjalanan/ })
        .waitFor();
      assert.equal(requests.filter((r) => r.path.endsWith("/read/")).length, 0);
      await staff.keyboard.press("Escape");
      await staff.getByRole("menu").waitFor({ state: "hidden" });
      assert.ok(
        await staff.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await staff.screenshot({
        path: output + "/staff-banner-mobile.png",
        fullPage: false,
      });
      await staff.setViewportSize({ width: 1440, height: 900 });
      await staff.screenshot({
        path: output + "/staff-banner-desktop.png",
        fullPage: false,
      });
      await staff.goto(base + "/admin/customers", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      await staff
        .getByRole("button", { name: "Catatan Admin", exact: true })
        .click();
      await staff
        .getByRole("menuitem", { name: /Air untuk perjalanan/ })
        .waitFor();
      await staff.keyboard.press("Escape");
      await staff.setViewportSize({ width: 390, height: 900 });
      await staff.goto(base + "/admin/reports?view=team", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
    },
  );
  await check(
    "Staff report form retains failed input and posts only agreed fields",
    async () => {
      await staff
        .getByRole("tab", { name: "Laporan Tim", exact: true })
        .waitFor();
      assert.equal(await staff.getByText("Download PDF").count(), 0);
      await staff
        .getByRole("button", { name: "Buat Laporan", exact: true })
        .click();
      await staff
        .getByLabel("Paket laporan *", { exact: true })
        .selectOption("12");
      await staff
        .getByLabel("Format laporan *", { exact: true })
        .selectOption("hotel");
      await staff
        .getByLabel("Hotel *", { exact: true })
        .selectOption("Ajwa Al Hutaim");
      await staff.getByLabel("Nomor kamar 1 *", { exact: true }).fill("101");
      await staff
        .getByLabel("Nama 1 kamar 1 *", { exact: true })
        .fill("Seluruh jamaah hadir.");
      await staff
        .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
        .click();
      await staff
        .getByRole("alert")
        .filter({ hasText: "Gagal menyimpan" })
        .waitFor();
      assert.equal(
        await staff
          .getByLabel("Nama 1 kamar 1 *", { exact: true })
          .inputValue(),
        "Seluruh jamaah hadir.",
      );
      failCreate = false;
      await staff
        .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
        .click();
      await staff
        .getByRole("dialog")
        .getByRole("heading", { name: "Hotel final dari server", exact: true })
        .waitFor();
      assert.deepEqual(
        Object.keys(
          requests
            .filter(
              (r) => r.path.endsWith("/team-reports/") && r.method === "POST",
            )
            .at(-1).body,
        ).sort(),
        ["package", "report_data", "report_date", "report_type"],
      );
      await staff.getByRole("button", { name: "Kembali ke daftar", exact: true }).click();
    },
  );
  await check(
    "Dropdown does not mark read; detail failed read retains badge and retry synchronizes page",
    async () => {
      await staff
        .getByRole("button", { name: "Catatan Admin", exact: true })
        .click();
      await staff
        .getByRole("menuitem", { name: /Air untuk perjalanan/ })
        .waitFor();
      assert.equal(requests.filter((r) => r.path.endsWith("/read/")).length, 0);
      await staff
        .getByRole("menuitem", { name: /Air untuk perjalanan/ })
        .click();
      await staff
        .getByRole("dialog")
        .getByText(note.body, { exact: true })
        .waitFor();
      await staff
        .getByRole("alert")
        .filter({ hasText: "Gagal tandai dibaca" })
        .waitFor();
      assert.ok(
        await staff
          .getByLabel("1 catatan belum dibaca", { exact: true })
          .count(),
      );
      failRead = false;
      await staff
        .getByRole("button", { name: "Coba tandai dibaca lagi" })
        .click();
      await staff
        .getByRole("dialog")
        .getByText("Sudah dibaca", { exact: true })
        .waitFor();
      await staff
        .getByRole("dialog")
        .getByRole("button", { name: "Close" })
        .click();
      await staff.goto(base + "/admin/dashboard", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      const heroTrigger = staff
        .getByTestId("dashboard-hero")
        .getByRole("button", { name: "Catatan Admin", exact: true });
      await heroTrigger.getByText("Catatan Admin", { exact: true }).waitFor();
      assert.ok(
        !(await heroTrigger.getAttribute("class")).includes("is-unread"),
      );
      await heroTrigger.press("Enter");
      await staff
        .getByRole("menuitem", { name: /Air untuk perjalanan/ })
        .waitFor();
      await staff.keyboard.press("Escape");
      await staff.goto(base + "/admin/reports?view=team", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      await staff.getByRole("tab", { name: "Catatan untuk Staff" }).click();
      await staff
        .getByTestId("staff-note-card")
        .getByText("Sudah dibaca", { exact: true })
        .waitFor();
      assert.equal(
        await staff
          .getByRole("button", { name: "Kirim Catatan", exact: true })
          .count(),
        0,
      );
    },
  );
  await check(
    "Count error is unknown, focus retries and mobile does not overflow",
    async () => {
      failCount = true;
      await staff.evaluate(() => window.dispatchEvent(new Event("focus")));
      await staff
        .getByRole("button", { name: "Catatan Admin", exact: true })
        .click();
      await staff.getByText(/Jumlah belum dibaca belum tersedia/).waitFor();
      failCount = false;
      await staff.getByRole("menuitem", { name: "Coba lagi catatan" }).click();
      await staff
        .getByText("Tidak ada catatan belum dibaca.", { exact: true })
        .waitFor();
      await staff.keyboard.press("Escape");
      assert.ok(
        await staff.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await staff.screenshot({
        path: output + "/staff-mobile.png",
        fullPage: true,
      });
    },
  );
  const admin = await open("admin");
  await check(
    "Admin recipient is real API account and failed send retains form",
    async () => {
      await admin.getByRole("tab", { name: "Catatan untuk Staff" }).click();
      await admin
        .getByRole("button", { name: "Kirim Catatan", exact: true })
        .click();
      await admin
        .getByRole("button", { name: "Staff halaman kedua", exact: true })
        .click();
      await admin
        .getByLabel("Judul catatan *", { exact: true })
        .fill("Instruksi");
      await admin
        .getByLabel("Isi catatan *", { exact: true })
        .fill("Siapkan air.");
      failCreate = true;
      await admin
        .getByRole("dialog")
        .getByRole("button", { name: "Kirim Catatan", exact: true })
        .click();
      await admin
        .getByRole("alert")
        .filter({ hasText: "Gagal mengirim" })
        .waitFor();
      assert.equal(
        await admin.getByLabel("Judul catatan *", { exact: true }).inputValue(),
        "Instruksi",
      );
      await admin.getByText(/Terpilih: Staff halaman kedua/).waitFor();
      assert.ok(
        !requests.some(
          (r) => r.role === "admin" && r.path.includes("unread-count"),
        ),
      );
      assert.ok(
        !requests.some(
          (r) => r.role === "staff" && r.path.includes("/accounts/users"),
        ),
      );
      await admin.screenshot({
        path: output + "/admin-form.png",
        fullPage: true,
      });
    },
  );
  await check(
    "Recipient retry recovers an unavailable page without losing selection",
    async () => {
      const picker = admin.getByRole("dialog").locator("fieldset");
      await picker.getByRole("button", { name: "Berikutnya" }).click();
      await picker
        .getByRole("alert")
        .filter({ hasText: "Halaman akun tidak tersedia" })
        .waitFor();
      await picker
        .getByRole("button", { name: "Coba Lagi", exact: true })
        .click();
      await picker
        .getByRole("button", { name: "Staff halaman kedua", exact: true })
        .waitFor();
      await picker.getByText(/Terpilih: Staff halaman kedua/).waitFor();
    },
  );
  await check(
    "Opening a second note while first read is pending marks both independently",
    async () => {
      note.read_at = null;
      second.read_at = null;
      showSecond = true;
      delayRead = true;
      await staff.reload({ waitUntil: "domcontentloaded", timeout: 60000 });
      await staff
        .getByRole("button", { name: "Catatan Admin", exact: true })
        .click();
      await staff
        .getByRole("menuitem", { name: /Air untuk perjalanan/ })
        .click();
      await staff
        .getByRole("dialog")
        .getByText("Menyimpan status dibaca…", { exact: true })
        .waitFor();
      await staff
        .getByRole("dialog")
        .getByRole("button", { name: "Close" })
        .click();
      await staff
        .getByRole("button", { name: "Catatan Admin", exact: true })
        .click();
      await staff.getByRole("menuitem", { name: /Catatan kedua/ }).click();
      await staff
        .getByRole("dialog")
        .getByText("Sudah dibaca", { exact: true })
        .waitFor();
      assert.ok(second.read_at);
    },
  );
  await check("No demo traffic or browser exceptions", async () => {
    assert.deepEqual(errors, []);
    assert.ok(!requests.some((r) => r.path.includes("__dashboard_demo")));
  });
} finally {
  await writeFile(
    output + "/browser-fixture-results.json",
    JSON.stringify({ results, requests, errors }, null, 2),
  );
  await browser.close();
  await server.close();
}

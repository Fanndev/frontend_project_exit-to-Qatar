import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const base = "http://127.0.0.1:5272",
  output = process.env.PACKAGE_ACTIONS_QA_OUTPUT || "docs/qa/package-actions";
const today = new Date().toLocaleDateString("en-CA");
const packageItem = (id, extra = {}) => ({
  id,
  name: `Paket QA ${id}`,
  group: `Batch ${id}`,
  description: "QA only",
  price: "7500000",
  dp: "1500000",
  visa_price: null,
  has_visa_only: false,
  quota: 50,
  bus_count: 1,
  total_jamaah: 2,
  sisa_quota: 48,
  checked_in_count: 0,
  package_stage: "preparation",
  departure_date: today,
  registration_end_date: null,
  registration_start_date: null,
  is_active: true,
  is_archived: false,
  is_registration_closed: false,
  created_at: "2026-10-01T00:00:00Z",
  updated_at: "2026-10-01T00:00:00Z",
  terms_and_conditions: "Syarat QA",
  whatsapp_group: "",
  buses: [],
  variants: [],
  ...extra,
});
let data = [
  packageItem(11, { name: "Exit QA Utama" }),
  packageItem(12, {
    name: "Exit QA Tanpa Bus",
    bus_count: 0,
    is_active: false,
  }),
  packageItem(14, {
    name: "Exit QA Bersejarah",
    package_stage: "journey_completed",
  }),
  packageItem(21, {
    name: "Visa QA",
    has_visa_only: true,
    visa_price: "2000000",
    price: "0",
    dp: null,
    bus_count: 0,
    quota: null,
    is_active: false,
    registration_end_date: today,
  }),
];
let failure = null;
const requests = [],
  errors = [],
  results = [];
const paged = (items) => ({
  status: true,
  data: items,
  pagination: { count: items.length, num_pages: 1, next: null, previous: null },
});
const server = await createServer({
  cacheDir: "node_modules/.vite-package-actions-qa",
  server: { host: "127.0.0.1", port: 5272, strictPort: true },
  plugins: [
    {
      name: "package-actions-contract-fixture",
      configureServer(vite) {
        vite.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url, base);
          if (!url.pathname.startsWith("/api/")) return next();
          let body = null;
          if (!["GET", "HEAD"].includes(req.method)) {
            let raw = "";
            for await (const chunk of req) raw += chunk;
            body = raw ? JSON.parse(raw) : null;
          }
          requests.push({
            method: req.method,
            path: url.pathname,
            query: Object.fromEntries(url.searchParams),
            body,
          });
          const send = (payload, status = 200) => {
            res.statusCode = status;
            res.setHeader("Content-Type", "application/json");
            res.end(status === 204 ? "" : JSON.stringify(payload));
          };
          if (url.pathname.includes("/accounts/me/")) {
            const claims = JSON.parse(
              Buffer.from(
                req.headers.authorization?.split(".")[1] || "e30",
                "base64url",
              ),
            );
            return send({
              id: claims.user_id,
              username: "QA",
              role: claims.role,
              is_active: true,
            });
          }
          if (url.pathname === "/api/v1/paket/") return send(data);
          if (url.pathname === "/api/v1/paket/bulk-update/") {
            if (failure?.method === "BULK")
              return send(failure.body, failure.status);
            for (const patch of body)
              Object.assign(
                data.find((item) => item.id === patch.id),
                patch,
              );
            return send({ message: "Berhasil memperbarui data massal." });
          }
          const match = url.pathname.match(/^\/api\/v1\/paket\/(\d+)\/?$/);
          if (match) {
            const id = Number(match[1]),
              item = data.find((item) => item.id === id);
            if (!item) return send({ detail: "Paket tidak ditemukan." }, 404);
            if (req.method === "GET") return send(item);
            if (failure?.method === req.method && failure.id === id)
              return send(failure.body, failure.status);
            if (req.method === "PATCH") {
              Object.assign(item, body);
              return send(item);
            }
            if (req.method === "DELETE") {
              data = data.filter((item) => item.id !== id);
              return send(null, 204);
            }
          }
          if (url.pathname.includes("/unread-count/"))
            return send({ status: true, data: { unread_count: 0 } });
          if (url.pathname.includes("/jamaah/by-paket/"))
            return send(
              paged([{ id: 111, full_name: "Jamaah QA", phone: "0000000000" }]),
            );
          if (url.pathname.includes("/settings/")) return send({});
          if (req.method !== "GET")
            return send(
              {
                detail:
                  "Only synthetic package mutations are allowed in this QA runner.",
              },
              405,
            );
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
    viewport: { width, height: 950 },
    reducedMotion: "reduce",
  });
  if (role) {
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
  }
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/admin/services", {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  return page;
}
const writes = () =>
  requests.filter((r) => !["GET", "HEAD"].includes(r.method));
async function check(name, fn) {
  try {
    await fn();
    results.push({ name, status: "PASS" });
    console.log("PASS", name);
  } catch (e) {
    results.push({ name, status: "FAIL", error: e.message });
    process.exitCode = 1;
    console.log("FAIL", name, e.message);
    throw e;
  }
}
async function menu(page, name) {
  await page
    .getByRole("button", { name: `Aksi lainnya ${name}`, exact: true })
    .click();
  await page.getByRole("menu").waitFor();
}
async function action(page, name, label) {
  await menu(page, name);
  await page.getByRole("menuitem", { name: label, exact: true }).click();
}
async function loaded(page, count = 3) {
  await page
    .getByRole("status")
    .filter({ hasText: `${count} paket ditemukan` })
    .waitFor();
}
async function dismissToasts(page) {
  await page
    .locator(".Toastify__toast")
    .first()
    .waitFor({ state: "detached", timeout: 15000 });
}
try {
  const admin = await open("admin");
  await loaded(admin);
  await check(
    "Admin rows only expose Detail and More; badges are read-only; menu is labelled and keyboard/Escape accessible",
    async () => {
      const row = admin
        .locator("table tbody tr")
        .filter({ hasText: "Exit QA Utama" });
      assert.equal(await row.getByRole("button").count(), 2);
      assert.equal(await row.locator("select").count(), 0);
      const before = writes().length;
      await row.locator("[data-package-badges]").click();
      assert.equal(writes().length, before);
      await admin
        .getByRole("button", {
          name: "Aksi lainnya Exit QA Utama",
          exact: true,
        })
        .press("ArrowDown");
      const labels = await admin.getByRole("menuitem").allTextContents();
      assert.deepEqual(
        labels.map((x) => x.trim()),
        [
          "Edit Paket",
          "Lihat Bus",
          "Kirim Pesan WhatsApp",
          "Ubah Tahapan",
          "Nonaktifkan",
          "Arsipkan Paket",
          "Hapus Paket",
        ],
      );
      assert.equal(
        await admin
          .locator('[role="menuitem"][data-variant="destructive"]')
          .innerText(),
        "Hapus Paket",
      );
      assert.equal(await admin.getByRole("separator").count(), 1);
      await admin.getByRole("menu").press("Escape");
      await admin.getByRole("menu").waitFor({ state: "detached" });
      assert.equal(
        await admin
          .getByRole("button", { name: "Aksi lainnya Exit QA Utama" })
          .evaluate((el) => el === document.activeElement),
        true,
      );
      await admin.screenshot({
        path: output + "/admin-desktop.png",
        fullPage: false,
      });
      await menu(admin, "Exit QA Utama");
      const bounds = await admin.getByRole("menu").boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 1440);
      assert.equal(
        await admin.getByRole("menu").evaluate((el) => !!el.closest("table")),
        false,
      );
      assert.equal(
        await admin
          .getByRole("menu")
          .evaluate((el) => getComputedStyle(el).opacity),
        "1",
      );
      await admin.screenshot({
        path: output + "/admin-menu.png",
        fullPage: false,
      });
      await admin.getByRole("menu").press("Escape");
    },
  );
  await check(
    "Detail and bus navigation keep the selected package ID and bus filter",
    async () => {
      await admin
        .getByRole("button", { name: "Detail Exit QA Utama", exact: true })
        .click();
      await admin.waitForURL("**/admin/services/11");
      await admin.goto(base + "/admin/services");
      await loaded(admin);
      await action(admin, "Exit QA Utama", "Lihat Bus");
      await admin.waitForURL("**/admin/buses?*");
      const url = new URL(admin.url());
      assert.equal(url.searchParams.get("package"), "11");
      assert.equal(url.searchParams.get("packageName"), "Exit QA Utama");
      await admin.goto(base + "/admin/services");
      await loaded(admin);
    },
  );
  await check(
    "Edit loads selected package; cancel never writes; failed save keeps the form; successful save refreshes with search retained",
    async () => {
      await admin
        .getByRole("searchbox", { name: "Cari nama paket atau batch" })
        .fill("Exit QA Utama");
      await action(admin, "Exit QA Utama", "Edit Paket");
      const form = admin
        .locator("form")
        .filter({ has: admin.locator('input[name="name"]') });
      assert.equal(
        await form.locator('input[name="name"]').inputValue(),
        "Exit QA Utama",
      );
      const before = writes().length;
      await form.getByRole("button", { name: "Batal", exact: true }).click();
      assert.equal(writes().length, before);
      await action(admin, "Exit QA Utama", "Edit Paket");
      failure = {
        method: "PATCH",
        id: 11,
        status: 400,
        body: { name: ["Nama paket ditolak QA."] },
      };
      await form.locator('input[name="name"]').fill("Exit QA Utama Diperbarui");
      await form
        .getByRole("button", { name: "Simpan Paket", exact: true })
        .click();
      await admin
        .getByText("Nama paket ditolak QA.", { exact: true })
        .waitFor();
      assert.equal(await form.isVisible(), true);
      assert.equal(data.find((x) => x.id === 11).name, "Exit QA Utama");
      failure = null;
      await form
        .getByRole("button", { name: "Simpan Paket", exact: true })
        .click();
      await form.waitFor({ state: "detached" });
      await admin
        .getByRole("button", {
          name: "Detail Exit QA Utama Diperbarui",
          exact: true,
        })
        .waitFor();
      assert.equal(
        await admin
          .getByRole("searchbox", { name: "Cari nama paket atau batch" })
          .inputValue(),
        "Exit QA Utama",
      );
      await admin.getByRole("button", { name: "Reset", exact: true }).click();
    },
  );
  const updatedName = "Exit QA Utama Diperbarui";
  await check(
    "WhatsApp opens the selected package and loads only its jamaah; cancellation sends no broadcast",
    async () => {
      const before = writes().length;
      await action(admin, updatedName, "Kirim Pesan WhatsApp");
      const dialog = admin.getByRole("dialog");
      await dialog.getByText(`"${updatedName}"`, { exact: true }).waitFor();
      await dialog.getByText("1 Jamaah Terdaftar", { exact: true }).waitFor();
      assert.ok(
        requests.some(
          (r) =>
            r.path.includes("/jamaah/by-paket/") && r.query.package_id === "11",
        ),
      );
      await dialog.getByRole("button", { name: "Batal", exact: true }).click();
      await dialog.waitFor({ state: "detached" });
      assert.equal(writes().length, before);
    },
  );
  await check(
    "Stage change requires explicit confirmation; 400/403 retain dialog and never fallback to another request or false success",
    async () => {
      await action(admin, updatedName, "Ubah Tahapan");
      let dialog = admin.getByRole("dialog", { name: "Ubah Tahapan Paket" });
      await dialog.getByLabel("Tahapan baru").selectOption("data_verification");
      let before = writes().length;
      await dialog.getByRole("button", { name: "Batal", exact: true }).click();
      assert.equal(writes().length, before);
      await action(admin, updatedName, "Ubah Tahapan");
      await dialog.getByLabel("Tahapan baru").selectOption("data_verification");
      for (const status of [400, 403]) {
        failure = {
          method: "PATCH",
          id: 11,
          status,
          body: { detail: `Perubahan tahapan ditolak QA ${status}.` },
        };
        before = writes().length;
        await dialog.getByRole("button", { name: "Simpan Tahapan" }).click();
        await dialog
          .getByRole("alert")
          .filter({ hasText: `ditolak QA ${status}` })
          .waitFor();
        assert.equal(writes().length, before + 1);
        assert.equal(writes().at(-1).path, "/api/v1/paket/11/");
        assert.deepEqual(writes().at(-1).body, {
          package_stage: "data_verification",
        });
        assert.equal(
          await admin
            .locator(".Toastify__toast--success")
            .filter({ hasText: "Tahapan paket berhasil diperbarui." })
            .count(),
          0,
        );
        assert.equal(
          data.find((x) => x.id === 11).package_stage,
          "preparation",
        );
      }
      failure = null;
      await dialog.getByRole("button", { name: "Simpan Tahapan" }).click();
      await dialog.waitFor({ state: "detached" });
      await loaded(admin);
      assert.equal(
        data.find((x) => x.id === 11).package_stage,
        "data_verification",
      );
    },
  );
  await check(
    "Active status confirmation, failure/retry, and Full activation without bus keep existing validation",
    async () => {
      await menu(admin, "Exit QA Tanpa Bus");
      assert.equal(
        await admin
          .getByRole("menuitem", { name: /Aktifkan/ })
          .getAttribute("aria-disabled"),
        "true",
      );
      await admin.getByRole("menu").press("Escape");
      await action(admin, updatedName, "Nonaktifkan");
      const dialog = admin.getByRole("dialog", { name: "Nonaktifkan Paket?" });
      const before = writes().length;
      await dialog.getByRole("button", { name: "Batal" }).click();
      assert.equal(writes().length, before);
      await action(admin, updatedName, "Nonaktifkan");
      failure = {
        method: "PATCH",
        id: 11,
        status: 500,
        body: { detail: "Status tidak dapat diperbarui QA." },
      };
      await dialog.getByRole("button", { name: "Ya, Nonaktifkan" }).click();
      await dialog.getByRole("alert").waitFor();
      assert.equal(data.find((x) => x.id === 11).is_active, true);
      failure = null;
      await dialog.getByRole("button", { name: "Ya, Nonaktifkan" }).click();
      await dialog.waitFor({ state: "detached" });
      await loaded(admin);
      assert.equal(data.find((x) => x.id === 11).is_active, false);
    },
  );
  await check(
    "Historical delete rejection remains clear in the dialog; cancel never deletes; successful delete refreshes the list",
    async () => {
      await dismissToasts(admin);
      await action(admin, "Exit QA Bersejarah", "Hapus Paket");
      const dialog = admin.getByRole("dialog", { name: "Hapus Paket?" });
      let before = writes().length;
      await dialog.getByRole("button", { name: "Batal" }).click();
      assert.equal(writes().length, before);
      await action(admin, "Exit QA Bersejarah", "Hapus Paket");
      failure = {
        method: "DELETE",
        id: 14,
        status: 409,
        body: {
          detail:
            "Paket dengan riwayat operasional tidak dapat dihapus. Arsipkan paket ini.",
        },
      };
      await dialog.getByRole("button", { name: "Ya, Hapus" }).click();
      await dialog
        .getByRole("alert")
        .filter({ hasText: "riwayat operasional" })
        .waitFor();
      assert.ok(data.some((x) => x.id === 14));
      await dismissToasts(admin);
      await admin.screenshot({
        path: output + "/delete-rejected.png",
        fullPage: false,
      });
      await dialog.getByRole("button", { name: "Batal" }).click();
      failure = null;
      await action(admin, "Exit QA Tanpa Bus", "Hapus Paket");
      await dialog.getByRole("button", { name: "Ya, Hapus" }).click();
      await dialog.waitFor({ state: "detached" });
      await loaded(admin, 2);
      assert.equal(
        data.some((x) => x.id === 12),
        false,
      );
    },
  );
  await check(
    "Bulk actions retain labels/payload, cancellation and failure keep the confirmation; successful update refreshes",
    async () => {
      const row = admin
        .locator("table tbody tr")
        .filter({ hasText: updatedName });
      await row.getByRole("checkbox").click();
      await admin.getByRole("button", { name: /Aksi Massal/ }).click();
      assert.deepEqual(
        (await admin.getByRole("menuitem").allTextContents()).map((x) =>
          x.trim(),
        ),
        ["Set Aktif", "Set Non-Aktif", "Hapus Permanen"],
      );
      await admin
        .getByRole("menuitem", { name: "Set Aktif", exact: true })
        .click();
      let dialog = admin.getByRole("dialog", { name: "Aktifkan Paket?" });
      const before = writes().length;
      await dialog.getByRole("button", { name: "Batal" }).click();
      assert.equal(writes().length, before);
      await row.getByRole("checkbox").click();
      await admin.getByRole("button", { name: /Aksi Massal/ }).click();
      await admin
        .getByRole("menuitem", { name: "Set Aktif", exact: true })
        .click();
      failure = {
        method: "BULK",
        status: 400,
        body: { detail: "Aksi massal ditolak QA." },
      };
      await dialog.getByRole("button", { name: "Ya, Lanjutkan" }).click();
      await dialog.getByRole("alert").waitFor();
      assert.equal(await dialog.isVisible(), true);
      failure = null;
      await dialog.getByRole("button", { name: "Ya, Lanjutkan" }).click();
      await dialog.waitFor({ state: "detached" });
      await loaded(admin, 2);
      assert.deepEqual(writes().at(-1).body, [{ id: 11, is_active: true }]);
    },
  );
  const staff = await open("staff", 375);
  await loaded(staff, 2);
  await check(
    "Staff mobile actions follow existing role contract; Visa never offers bus; stage and activation use selected Visa and preserve its tab",
    async () => {
      await staff.getByRole("tab", { name: /Visa Only/ }).click();
      await loaded(staff, 1);
      await menu(staff, "Visa QA");
      assert.equal(
        await staff.getByRole("menuitem", { name: "Lihat Bus" }).count(),
        0,
      );
      assert.equal(
        await staff.getByRole("menuitem", { name: "Hapus Paket" }).isEnabled(),
        true,
      );
      await staff.getByRole("menuitem", { name: "Ubah Tahapan" }).click();
      const stageDialog = staff.getByRole("dialog", {
        name: "Ubah Tahapan Paket",
      });
      assert.deepEqual(
        await stageDialog
          .getByLabel("Tahapan baru")
          .locator("option")
          .evaluateAll((nodes) => nodes.map((el) => el.value)),
        [
          "preparation",
          "data_verification",
          "visa_counting",
          "journey_completed",
        ],
      );
      await stageDialog
        .getByLabel("Tahapan baru")
        .selectOption("visa_counting");
      await stageDialog.getByRole("button", { name: "Simpan Tahapan" }).click();
      await stageDialog.waitFor({ state: "detached" });
      await loaded(staff, 1);
      await action(staff, "Visa QA", "Aktifkan");
      const dialog = staff.getByRole("dialog", { name: "Aktifkan Paket?" });
      await dialog.getByRole("button", { name: "Ya, Aktifkan" }).click();
      await dialog.waitFor({ state: "detached" });
      await loaded(staff, 1);
      assert.deepEqual(
        writes()
          .slice(-2)
          .map((r) => [r.path, r.body]),
        [
          ["/api/v1/paket/21/", { package_stage: "visa_counting" }],
          ["/api/v1/paket/21/", { is_active: true }],
        ],
      );
      assert.equal(
        await staff
          .getByRole("tab", { name: /Visa Only/ })
          .getAttribute("aria-selected"),
        "true",
      );
      assert.equal(
        await staff.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      await menu(staff, "Visa QA");
      const bounds = await staff.getByRole("menu").boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 375);
      await staff.getByRole("menu").press("Escape");
      await staff.getByRole("menu").waitFor({ state: "detached" });
      await dismissToasts(staff);
      await staff.evaluate(() => window.scrollTo(0, 0));
      await staff.screenshot({
        path: output + "/staff-mobile.png",
        fullPage: true,
      });
    },
  );
  await check(
    "Partial bulk delete reports completed items and keeps historical package protected without overall false success",
    async () => {
      data.unshift(packageItem(10, { name: "A Paket QA Hapus" }));
      await admin
        .getByRole("button", { name: "Segarkan paket", exact: true })
        .click();
      await loaded(admin, 3);
      for (const name of ["A Paket QA Hapus", "Exit QA Bersejarah"])
        await admin
          .locator("table tbody tr")
          .filter({ hasText: name })
          .getByRole("checkbox")
          .click();
      await admin.getByRole("button", { name: /Aksi Massal/ }).click();
      await admin
        .getByRole("menuitem", { name: "Hapus Permanen", exact: true })
        .click();
      failure = {
        method: "DELETE",
        id: 14,
        status: 409,
        body: {
          detail:
            "Paket dengan riwayat operasional tidak dapat dihapus. Arsipkan paket ini.",
        },
      };
      const dialog = admin.getByRole("dialog", { name: "Hapus Permanen?" });
      await dialog.getByRole("button", { name: "Ya, Lanjutkan" }).click();
      await dialog
        .getByRole("alert")
        .filter({ hasText: "1 paket sudah dihapus" })
        .waitFor();
      // Radix correctly hides the background from accessibility while this
      // confirmation stays open. Verify the refreshed count through the DOM.
      await admin
        .locator('[role="status"]')
        .filter({ hasText: "2 paket ditemukan" })
        .waitFor();
      assert.equal(
        data.some((item) => item.id === 10),
        false,
      );
      assert.equal(
        data.some((item) => item.id === 14),
        true,
      );
      assert.deepEqual(
        writes()
          .slice(-2)
          .map((request) => request.path),
        ["/api/v1/paket/10/", "/api/v1/paket/14/"],
      );
      assert.equal(
        await admin
          .locator(".Toastify__toast--success")
          .filter({ hasText: "2 paket berhasil dihapus." })
          .count(),
        0,
      );
      const before = writes().length;
      await dialog.getByRole("button", { name: "Batal" }).click();
      assert.equal(writes().length, before);
      failure = null;
    },
  );
  await check(
    "Guest direct access exposes no management UI or writes; no browser exceptions",
    async () => {
      const before = writes().length,
        guest = await open(null);
      await guest.waitForURL("**/admin/login");
      assert.equal(
        await guest.getByRole("button", { name: /Aksi lainnya/ }).count(),
        0,
      );
      assert.equal(writes().length, before);
      assert.deepEqual(errors, []);
    },
  );
} finally {
  await writeFile(
    output + "/browser-results.json",
    JSON.stringify({ results, requests, errors }, null, 2),
  );
  await browser.close();
  await server.close();
}

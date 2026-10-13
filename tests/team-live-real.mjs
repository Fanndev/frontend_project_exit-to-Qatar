import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "vite";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
const root = process.env.TEAM_QA_ROOT;
if (!root || !path.basename(root).startsWith("exit-team-qa-"))
  throw Error("Isolated TEAM_QA_ROOT required");
const fixture = JSON.parse(
  await readFile(path.join(root, "fixtures.json"), "utf8"),
);
const require = createRequire(import.meta.url),
  { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const base = "http://127.0.0.1:5266",
  backend = "http://127.0.0.1:8016";
const out = "docs/qa/team-live",
  results = [],
  evidence = [],
  traffic = [],
  errors = [];
const server = await createServer({
  cacheDir: "node_modules/.vite-team-real-qa",
  server: {
    host: "127.0.0.1",
    port: 5266,
    strictPort: true,
    proxy: { "/api": { target: backend, changeOrigin: true } },
  },
});
await server.listen();
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_EXECUTABLE_PATH
    ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH }
    : {}),
});
const tokens = {};
async function request(actor, url, method = "GET", body) {
  const response = await fetch(backend + url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(actor ? { Authorization: "Bearer " + tokens[actor] } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!url.includes("/login/"))
    evidence.push({
      actor,
      path: url,
      method,
      body,
      status: response.status,
      response: data,
    });
  return { status: response.status, data };
}
async function login(actor) {
  const r = await request(null, "/api/v1/accounts/login/", "POST", {
    username: fixture.actors[actor].username,
    password: fixture.password,
  });
  assert.equal(r.status, 200);
  tokens[actor] = r.data.access;
}
async function open(actor, width = 1440) {
  const context = await browser.newContext({
    viewport: { width, height: 950 },
    reducedMotion: "reduce",
  });
  await context.addInitScript(
    ({ token, role }) => {
      if (!sessionStorage.getItem("qa_initialized")) {
        localStorage.setItem("accessToken", token);
        localStorage.setItem(
          "adminSession",
          JSON.stringify({ accessToken: token, role }),
        );
        sessionStorage.setItem("qa_initialized", "1");
      }
    },
    { token: tokens[actor], role: fixture.actors[actor].role },
  );
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(60000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().includes("/api/") || r.url().includes("__dashboard_demo"))
      traffic.push({ actor, method: r.method(), url: r.url() });
  });
  await page.goto(base + "/admin/reports?view=team", {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.getByRole("tab", { name: "Laporan Tim", exact: true }).waitFor();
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
let sentId;
try {
  for (const actor of ["admin", "staff", "other"]) await login(actor);
  const admin = await open("admin"),
    staff = await open("staff", 390),
    other = await open("other");
  await check(
    "Real PostgreSQL reports: Staff ownership, pagination, create, detail, search/date and Admin author filter",
    async () => {
      await staff.getByTestId("team-report-card").first().waitFor();
      assert.equal(await staff.getByTestId("team-report-card").count(), 12);
      await staff
        .getByRole("button", { name: "Berikutnya", exact: true })
        .click();
      await staff
        .getByText("14 data · Halaman 2 dari 2", { exact: true })
        .waitFor();
      assert.equal(await staff.getByTestId("team-report-card").count(), 2);
      await staff
        .getByRole("button", { name: "Buat Laporan", exact: true })
        .click();
      await staff
        .getByLabel("Judul laporan", { exact: true })
        .fill("Laporan nyata dari browser QA");
      await staff
        .getByLabel("Isi kegiatan/kendala", { exact: true })
        .fill("Air minum tersedia, jamaah lengkap.");
      await staff
        .getByLabel("Tanggal laporan", { exact: true })
        .fill("2026-10-12");
      await staff
        .getByRole("button", { name: "Simpan Laporan", exact: true })
        .click();
      await staff
        .getByRole("status")
        .filter({ hasText: "Laporan berhasil disimpan" })
        .waitFor();
      await staff
        .getByLabel("Cari laporan", { exact: true })
        .fill("Laporan nyata dari browser QA");
      await staff.getByLabel("Tanggal awal").fill("2026-10-12");
      await staff.getByLabel("Tanggal akhir").fill("2026-10-12");
      await staff
        .getByRole("button", { name: "Terapkan Filter", exact: true })
        .click();
      await staff
        .getByText("1 data · Halaman 1 dari 1", { exact: true })
        .waitFor();
      await staff
        .getByRole("button", { name: "Buka laporan", exact: true })
        .click();
      await staff
        .getByRole("dialog")
        .getByText("Air minum tersedia, jamaah lengkap.", { exact: true })
        .waitFor();
      await staff
        .getByRole("dialog")
        .getByRole("button", { name: "Close" })
        .click();
      const own = await request(
        "staff",
        "/api/v1/admin/reports/team-reports/?page_size=100",
      );
      assert.ok(
        own.data.data.every((r) => r.author === fixture.actors.staff.id),
      );
      const others = await request(
        "other",
        "/api/v1/admin/reports/team-reports/",
      );
      assert.ok(
        others.data.data.every((r) => r.author === fixture.actors.other.id),
      );
      const denied = await request(
        "other",
        "/api/v1/admin/reports/team-reports/" + own.data.data[0].id + "/",
      );
      assert.equal(denied.status, 404);
      await admin
        .locator("summary")
        .filter({ hasText: "Filter penulis" })
        .click();
      await admin.getByLabel("Cari akun penulis").fill("qa_team_staff");
      await admin
        .getByRole("button", { name: "qa_team_staff", exact: true })
        .click();
      await admin
        .getByRole("button", { name: "Terapkan Filter", exact: true })
        .click();
      await admin
        .getByText("15 data · Halaman 1 dari 2", { exact: true })
        .waitFor();
    },
  );
  await check(
    "Admin sends private note through form with real paginated recipient accounts",
    async () => {
      await admin.getByRole("tab", { name: "Catatan untuk Staff" }).click();
      await admin
        .getByRole("button", { name: "Kirim Catatan", exact: true })
        .click();
      await admin
        .getByRole("dialog")
        .getByRole("button", { name: "Berikutnya", exact: true })
        .click();
      await admin
        .getByRole("dialog")
        .getByText("30 data · Halaman 2 dari 2", { exact: true })
        .waitFor();
      await admin.getByLabel("Cari penerima").fill("qa_team_staff");
      await admin
        .getByRole("button", { name: "qa_team_staff", exact: true })
        .click();
      await admin
        .getByLabel("Judul catatan *", { exact: true })
        .fill("Instruksi air minum QA");
      await admin
        .getByLabel("Isi catatan *", { exact: true })
        .fill("Tolong siapkan air minum untuk keberangkatan besok.");
      await admin
        .getByRole("dialog")
        .getByRole("button", { name: "Kirim Catatan", exact: true })
        .click();
      await admin
        .getByRole("status")
        .filter({ hasText: "Catatan berhasil dikirim" })
        .waitFor();
      const list = await request("admin", "/api/v1/admin/reports/staff-notes/");
      const sent = list.data.data.find(
        (n) => n.title === "Instruksi air minum QA",
      );
      assert.ok(sent);
      sentId = sent.id;
      assert.equal(sent.recipient, fixture.actors.staff.id);
      const otherNotes = await request(
        "other",
        "/api/v1/admin/reports/staff-notes/",
      );
      assert.deepEqual(otherNotes.data.data, []);
      assert.equal(
        (
          await request(
            "other",
            "/api/v1/admin/reports/staff-notes/unread-count/",
          )
        ).data.data.unread_count,
        0,
      );
      assert.equal(
        (await request("other", `/api/v1/admin/reports/staff-notes/${sentId}/`))
          .status,
        404,
      );
    },
  );
  await check(
    "Header on team, dashboard and jamaah refreshes on focus; dropdown never marks read",
    async () => {
      for (const route of [
        "/admin/reports?view=team",
        "/admin/dashboard",
        "/admin/customers",
      ]) {
        await staff.goto(base + route, { waitUntil: "domcontentloaded" });
        await staff
          .getByRole("button", { name: "Notifikasi", exact: true })
          .waitFor();
        await staff.evaluate(() => window.dispatchEvent(new Event("focus")));
        await staff
          .getByRole("button", { name: "Notifikasi", exact: true })
          .click();
        await staff
          .getByRole("menuitem", { name: /Instruksi air minum QA/ })
          .waitFor();
        await staff.keyboard.press("Escape");
      }
      const before = await request(
        "staff",
        `/api/v1/admin/reports/staff-notes/${sentId}/`,
      );
      assert.equal(before.data.data.read_at, null);
      await staff
        .getByRole("button", { name: "Notifikasi", exact: true })
        .click();
      await staff
        .getByRole("menuitem", { name: /Instruksi air minum QA/ })
        .click();
      await staff
        .getByRole("dialog")
        .getByText("Tolong siapkan air minum untuk keberangkatan besok.", {
          exact: true,
        })
        .waitFor();
      await staff
        .getByRole("dialog")
        .getByText("Sudah dibaca", { exact: true })
        .waitFor();
      assert.ok(staff.url().endsWith("/admin/customers"));
      await staff
        .getByRole("dialog")
        .getByRole("button", { name: "Close" })
        .click();
      const after = await request(
        "staff",
        `/api/v1/admin/reports/staff-notes/${sentId}/`,
      );
      assert.ok(after.data.data.read_at);
      const reread = await request(
        "staff",
        `/api/v1/admin/reports/staff-notes/${sentId}/read/`,
        "PATCH",
      );
      assert.equal(reread.data.data.read_at, after.data.data.read_at);
    },
  );
  await check(
    "Read persists through reload and real re-login; deep link and history remain usable",
    async () => {
      await staff.goto(
        base + `/admin/reports?view=team&tab=tasks&task=${sentId}`,
        { waitUntil: "domcontentloaded" },
      );
      await staff
        .getByRole("dialog")
        .getByText("Sudah dibaca", { exact: true })
        .waitFor();
      await staff
        .getByRole("dialog")
        .getByRole("button", { name: "Close" })
        .click();
      await staff.reload({ waitUntil: "domcontentloaded" });
      await staff
        .getByRole("dialog")
        .getByText("Sudah dibaca", { exact: true })
        .waitFor();
      await staff
        .getByRole("dialog")
        .getByRole("button", { name: "Close" })
        .click();
      await login("staff");
      assert.ok(
        (await request("staff", `/api/v1/admin/reports/staff-notes/${sentId}/`))
          .data.data.read_at,
      );
      assert.ok(
        await staff.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await staff.screenshot({
        path: out + "/real-staff-mobile.png",
        fullPage: true,
      });
      await admin.screenshot({
        path: out + "/real-admin-desktop.png",
        fullPage: true,
      });
    },
  );
  await check(
    "Visible polling delivers a new note within 60s without focus/reload",
    async () => {
      await other.bringToFront();
      assert.equal(
        await other.evaluate(() => document.visibilityState),
        "visible",
      );
      const beforeCount = (
        await request(
          "other",
          "/api/v1/admin/reports/staff-notes/unread-count/",
        )
      ).data.data.unread_count;
      const delivered = await request(
        "admin",
        "/api/v1/admin/reports/staff-notes/",
        "POST",
        {
          title: "Catatan polling QA",
          body: "Pesan ini datang dari sesi admin lain.",
          recipient: fixture.actors.other.id,
        },
      );
      assert.equal(delivered.status, 201);
      await other
        .getByLabel(`${beforeCount + 1} catatan belum dibaca`, { exact: true })
        .waitFor({ timeout: 55000 });
      await other
        .getByRole("button", { name: "Notifikasi", exact: true })
        .click();
      await other
        .getByRole("menuitem", { name: /Catatan polling QA/ })
        .waitFor();
    },
  );
  await check(
    "Guest/Staff denials, valid empty response, no live demo or Staff finance requests",
    async () => {
      assert.equal(
        (await request(null, "/api/v1/admin/reports/team-reports/")).status,
        401,
      );
      assert.equal(
        (
          await request("staff", "/api/v1/admin/reports/staff-notes/", "POST", {
            title: "Forbidden",
            body: "No",
            recipient: fixture.actors.other.id,
          })
        ).status,
        403,
      );
      assert.equal(
        (
          await request(
            "staff",
            "/api/v1/admin/reports/team-reports/?author_id=" +
              fixture.actors.staff.id,
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await request(
            "staff",
            "/api/v1/admin/reports/team-reports/?search=absent-unique-qa",
          )
        ).data.pagination.count,
        0,
      );
      assert.ok(!traffic.some((r) => r.url.includes("__dashboard_demo")));
      assert.ok(
        !traffic.some(
          (r) =>
            r.actor !== "admin" &&
            /reports\/(revenue|packages\/performance)/.test(r.url),
        ),
      );
      assert.deepEqual(errors, []);
    },
  );
} finally {
  await writeFile(
    out + "/real-results.json",
    JSON.stringify(
      {
        backendCommit: "428455deaa9e4de68925c916dcdbb041cc3bb5b5",
        database: fixture.database,
        postgresql: fixture.postgresql,
        results,
        evidence,
        traffic,
        errors,
      },
      null,
      2,
    ),
  );
  await browser.close();
  await server.close();
}

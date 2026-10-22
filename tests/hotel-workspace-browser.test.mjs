import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { createRequire } from "node:module";
import { realpath, mkdir } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const base = "http://127.0.0.1:5299";
let server, browser;
const meta = { reference_date: "2026-01-11", timezone: "Asia/Riyadh" };
const rental = (id, hotel, number, extra = {}) => ({
  id,
  room_id: id,
  hotel,
  number,
  start_date: "2026-01-01",
  end_date: "2026-01-15",
  days_remaining: 4,
  condition: "ongoing",
  attention_level: "warning",
  occupant_count: 1,
  room_occupant_count: 1,
  occupant_capacity: 4,
  available_places: 3,
  expired_rental_with_recorded_stays: false,
  review_label: null,
  ...extra,
});
const source = rental(7, "Hotel Asal", "504", {
  end_date: "2026-01-10",
  days_remaining: -1,
  condition: "expired",
  attention_level: "expired",
  expired_rental_with_recorded_stays: true,
  review_label: "Sewa berakhir; catatan penghuni perlu ditinjau",
});
const target = rental(8, "Hotel Tujuan", "505");
const person = {
  id: 11,
  rental_id: 7,
  room_id: 7,
  hotel: "Hotel Asal",
  number: "504",
  name: "Nadia QA",
  start_date: "2026-01-01",
  end_date: "2026-01-21",
  days_remaining: 10,
  condition: "ongoing",
  attention_level: "normal",
  rental_start_date: "2026-01-01",
  rental_end_date: "2026-01-10",
  placement_version: 0,
  ends_after_rental: true,
};
const wrap = (data) => ({ status: true, ...meta, data });
const pageData = (data, count = 37) => ({
  ...wrap(data),
  pagination: { count, num_pages: 4, next: null, previous: null },
});
before(async () => {
  server = await createServer({
    logLevel: "error",
    cacheDir: "node_modules/.vite-hotel-workspace-qa",
    server: {
      host: "127.0.0.1",
      port: 5299,
      strictPort: true,
      fs: { allow: [process.cwd(), await realpath("node_modules")] },
    },
  });
  await server.listen();
  browser = await chromium.launch({ headless: true, channel: "msedge" });
  await mkdir(".qa_runtime/z8qu5d4v3z", { recursive: true });
});
after(async () => {
  await browser?.close();
  await server?.close();
});
async function open(
  t,
  { role = "staff", format = "hotel", width = 1440, query = "" } = {},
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
    format: role === "admin" ? null : format,
    role,
    fail: false,
    listError: false,
    slow: 0,
    posts: [],
    requests: [],
    moved: false,
    conflict: false,
    sourceVersion: 0,
    targetFull: false,
    slowList: 0,
    errors: [],
  };
  await context.route("**/api/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      query = Object.fromEntries(url.searchParams);
    state.requests.push({ path: url.pathname, query, method: req.method() });
    const send = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(data),
      });
    if (url.pathname.endsWith("/accounts/me/"))
      return send({
        id: role === "admin" ? 1 : 2,
        username: "Rina QA",
        role,
        is_active: true,
        report_format: state.format,
      });
    if (url.pathname.endsWith("/staff-notes/unread-count/"))
      return send(wrap({ unread_count: 0 }));
    const path = url.pathname.split("/hotel/")[1];
    if (!path) return send(pageData([], 0));
    if (state.format !== "hotel" && role !== "admin")
      return send({ detail: "Tidak mempunyai akses Hotel." }, 403);
    if (path === "options/")
      return send(
        wrap({
          hotels: ["Hotel Asal", "Hotel Tujuan"],
          conditions: ["upcoming", "ongoing", "ends_today", "expired"],
          attention_levels: [
            "none",
            "normal",
            "warning",
            "urgent",
            "ends_today",
            "expired",
          ],
        }),
      );
    if (path === "summary/")
      return send(
        wrap({
          rooms_total: 20,
          stays_total: 150,
          rooms_needing_attention: 5,
          stays_needing_attention: 8,
          expired_rentals_with_recorded_stays: 1,
          rooms_by_rental_attention: {
            none: 0,
            normal: 12,
            warning: 3,
            urgent: 2,
            ends_today: 1,
            expired: 2,
          },
          stays_by_attention: {
            none: 0,
            normal: 142,
            warning: 3,
            urgent: 2,
            ends_today: 1,
            expired: 2,
          },
        }),
      );
    if (path === "rentals/" || path === "stays/") {
      if (state.slowList)
        await new Promise((r) => setTimeout(r, state.slowList));
      if (state.listError) return send({ detail: "Koneksi Hotel gagal." }, 503);
      if (query.search === "kosong") return send(pageData([], 0));
      return send(
        pageData(
          path === "rentals/"
            ? [{ ...source, occupant_count: state.moved ? 0 : 1 }, target]
            : state.moved
              ? [
                  {
                    ...person,
                    rental_id: 8,
                    room_id: 8,
                    hotel: "Hotel Tujuan",
                    number: "505",
                    placement_version: 1,
                    rental_end_date: target.end_date,
                  },
                ]
              : [person],
        ),
      );
    }
    if (path === "rentals/7/")
      return send(wrap({ ...source, occupant_count: state.moved ? 0 : 1 }));
    if (path === "rentals/8/")
      return send(
        wrap({ ...target, available_places: state.targetFull ? 0 : 3 }),
      );
    if (path === "stays/11/")
      return send(
        wrap(
          state.moved
            ? {
                ...person,
                rental_id: 8,
                room_id: 8,
                hotel: "Hotel Tujuan",
                number: "505",
                placement_version: 1,
              }
            : { ...person, placement_version: state.sourceVersion },
        ),
      );
    if (path === "stays/11/transfer-options/") return send(pageData([target]));
    if (path === "stays/11/transfer/" && req.method() === "POST") {
      state.posts.push(req.postDataJSON());
      if (state.slow) await new Promise((r) => setTimeout(r, state.slow));
      if (state.conflict)
        return send(
          {
            source_rental_id: [
              "Penempatan asal berubah. Muat ulang dan konfirmasi lagi.",
            ],
          },
          409,
        );
      if (state.fail)
        return send(
          {
            target_rental_id: [
              "Kamar tujuan sudah penuh. Pilihan tetap dapat diperiksa.",
            ],
          },
          503,
        );
      state.moved = true;
      return send(
        wrap({
          stay: {
            ...person,
            rental_id: 8,
            room_id: 8,
            hotel: "Hotel Tujuan",
            number: "505",
            placement_version: 1,
          },
          replayed: false,
          transfer: { request_id: state.posts.at(-1).request_id },
        }),
      );
    }
    return send({ detail: "Fixture path missing " + path }, 404);
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => state.errors.push(e.message));
  await page.goto(base + "/admin/reports?view=team&tab=hotel" + query, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  return { page, state, context };
}
test("Hotel workspace displays distinct server counters and a critical occupied-expired room without changing report/account context", async (t) => {
  const { page, state } = await open(t, {
    query: "&author_id=9&search=laporan",
  });
  await page
    .getByRole("heading", { name: "Data Hotel", exact: true })
    .waitFor();
  await page
    .getByRole("region", { name: "Kamar perlu perhatian" })
    .getByText("5", { exact: true })
    .waitFor();
  await page
    .getByRole("region", { name: "Penghuni perlu perhatian" })
    .getByText("8", { exact: true })
    .waitFor();
  await page
    .getByText(/Sewa berakhir · masih tercatat penghuni/)
    .first()
    .waitFor();
  assert.ok(
    !state.requests
      .filter((r) => r.path.includes("/hotel/"))
      .some((r) => "author_id" in r.query || r.query.search === "laporan"),
  );
  assert.equal(state.posts.length, 0);
  assert.deepEqual(state.errors, []);
});
test("Hotel search, combined filters and pagination are server-wide and restored after detail", async (t) => {
  const { page, state } = await open(t);
  await page
    .getByRole("heading", { name: "Data Hotel", exact: true })
    .waitFor();
  await page.getByLabel("Cari nama penghuni / kamar").fill("Nadia");
  await page.getByRole("button", { name: "Cari", exact: true }).click();
  await page.getByText("Nadia QA", { exact: true }).first().waitFor();
  await page.getByLabel("Hotel filter").selectOption("Hotel Asal");
  await page.waitForURL(
    (url) => url.searchParams.get("hotel_hotel") === "Hotel Asal",
  );
  await page.getByLabel("Kondisi sewa kamar").selectOption("expired");
  await page.waitForURL(
    (url) => url.searchParams.get("hotel_rental_condition") === "expired",
  );
  await page
    .getByRole("button", { name: "Penghuni: Mendesak", exact: true })
    .click();
  await page.waitForResponse(
    (r) =>
      r.url().includes("/stays/?") &&
      new URL(r.url()).searchParams.get("stay_attention") === "urgent",
  );
  assert(
    state.requests.some(
      (r) =>
        r.query.search === "Nadia" &&
        r.query.hotel === "Hotel Asal" &&
        r.query.rental_condition === "expired" &&
        r.query.stay_attention === "urgent",
    ),
    JSON.stringify({ url: page.url(), requests: state.requests }),
  );
  await page
    .getByRole("button", { name: "Buka kamar Nadia QA", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Kembali ke Data Hotel", exact: true })
    .click();
  assert.equal(
    await page.getByLabel("Cari nama penghuni / kamar").inputValue(),
    "Nadia",
  );
  assert.equal(
    new URL(page.url()).searchParams.get("hotel_stay_attention"),
    "urgent",
  );
});
test("Hotel transfer error retains chosen destination; retry preserves stay and UUID and successful response refreshes placement", async (t) => {
  const { page, state } = await open(t);
  await page
    .getByRole("heading", { name: "Data Hotel", exact: true })
    .waitFor();
  await page
    .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Pindah Nadia QA", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /Hotel Tujuan.*505/ }).click();
  await dialog
    .getByRole("button", { name: "Tinjau Perpindahan", exact: true })
    .click();
  state.fail = true;
  await dialog
    .getByRole("button", { name: "Konfirmasi Pindah", exact: true })
    .click();
  await dialog.getByText(/Kamar tujuan sudah penuh/).waitFor();
  assert.equal(state.posts.length, 1);
  assert.ok((await dialog.innerText()).includes("Hotel Tujuan"));
  state.fail = false;
  state.slow = 800;
  await dialog
    .getByRole("button", { name: "Konfirmasi Pindah", exact: true })
    .click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(state.posts.length, 2);
  assert.equal(state.posts[0].request_id, state.posts[1].request_id);
  assert.deepEqual(Object.keys(state.posts[1]).sort(), [
    "expected_version",
    "request_id",
    "source_rental_id",
    "target_rental_id",
  ]);
  assert.equal(state.posts[1].expected_version, 0);
  assert.ok(
    state.requests.filter((r) => r.path.endsWith("/rentals/7/")).length >= 2,
  );
});

test("Hotel conflict requires explicit source reload and review; cancellation never posts", async (t) => {
  const { page, state } = await open(t);
  await page
    .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Pindah Nadia QA", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(state.posts.length, 0);
  await page
    .getByRole("button", { name: "Pindah Nadia QA", exact: true })
    .click();
  await dialog.getByRole("button", { name: /Hotel Tujuan.*505/ }).click();
  await dialog
    .getByRole("button", { name: "Tinjau Perpindahan", exact: true })
    .click();
  state.conflict = true;
  await dialog
    .getByRole("button", { name: "Konfirmasi Pindah", exact: true })
    .click();
  await dialog
    .getByRole("alert")
    .filter({ hasText: "Penempatan asal berubah" })
    .waitFor();
  assert.equal(
    await dialog
      .getByRole("button", { name: "Konfirmasi Pindah", exact: true })
      .isDisabled(),
    true,
  );
  assert.equal(
    await dialog
      .getByRole("alert")
      .evaluate((e) => e === document.activeElement),
    true,
  );
  state.sourceVersion = 1;
  state.conflict = false;
  await dialog
    .getByRole("button", { name: "Muat ulang asal & tujuan", exact: true })
    .click();
  await dialog
    .getByText("Penempatan diperbarui dari server.", { exact: false })
    .waitFor();
  assert.equal(state.posts.length, 1);
  await dialog
    .getByRole("button", { name: "Tinjau Perpindahan", exact: true })
    .click();
  assert.equal(
    await dialog
      .getByRole("button", { name: "Konfirmasi Pindah", exact: true })
      .evaluate((e) => e === document.activeElement),
    true,
  );
  await dialog
    .getByRole("button", { name: "Konfirmasi Pindah", exact: true })
    .click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(state.posts.length, 2);
  assert.equal(state.posts[1].expected_version, 1);
  assert.notEqual(state.posts[0].request_id, state.posts[1].request_id);
});

test("Reload preserves selected target but rejects a destination that became full", async (t) => {
  const { page, state } = await open(t);
  await page
    .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Pindah Nadia QA", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /Hotel Tujuan.*505/ }).click();
  await dialog
    .getByRole("button", { name: "Tinjau Perpindahan", exact: true })
    .click();
  state.conflict = true;
  await dialog
    .getByRole("button", { name: "Konfirmasi Pindah", exact: true })
    .click();
  await dialog.getByText(/Penempatan asal berubah/).waitFor();
  state.targetFull = true;
  await dialog
    .getByRole("button", { name: "Muat ulang asal & tujuan", exact: true })
    .click();
  await dialog.getByText(/Tujuan tidak lagi tersedia/).waitFor();
  assert.equal(
    await dialog
      .getByRole("button", { name: "Tinjau Perpindahan", exact: true })
      .isDisabled(),
    true,
  );
  assert.equal(state.posts.length, 1);
  assert.ok((await dialog.innerText()).includes("Tujuan: Hotel Tujuan / 505"));
});

test("Hotel loading/error/retry are not successful empty results; empty search is explicit", async (t) => {
  const { page, state } = await open(t);
  await page
    .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
    .waitFor();
  state.listError = true;
  await page
    .getByRole("button", { name: "Segarkan Hotel", exact: true })
    .click();
  await page.getByText("Koneksi Hotel gagal.", { exact: false }).waitFor();
  assert.equal(
    await page.getByText(/Tidak ada data Hotel sesuai filter/).count(),
    0,
  );
  assert.equal(
    await page.getByRole("region", { name: "Kamar perlu perhatian" }).count(),
    0,
  );
  state.listError = false;
  await page.getByRole("button", { name: /Coba lagi/i }).click();
  await page
    .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
    .waitFor();
  await page.getByLabel("Cari nama penghuni / kamar").fill("kosong");
  await page.getByRole("button", { name: "Cari", exact: true }).click();
  await page
    .getByText("Tidak ada penghuni/kamar yang cocok dengan pencarian.", {
      exact: true,
    })
    .waitFor();
  assert.equal(state.posts.length, 0);
});

test("Admin can open shared Hotel, unrelated Staff cannot request Hotel data", async (t) => {
  const { page } = await open(t, { role: "admin" });
  await page
    .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
    .waitFor();
  const denied = await open(t, { format: "field_1" });
  await denied.page.getByText(/Akses Data Hotel hanya untuk/).waitFor();
  assert.equal(
    denied.state.requests.filter((r) => r.path.includes("/hotel/")).length,
    0,
  );
});

test("Hotel controls and transfer dialog remain usable at supported widths and keyboard focus follows detail navigation", async (t) => {
  const { page, state } = await open(t);
  await page
    .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
    .waitFor();
  for (const width of [375, 768, 1024, 1440, 720]) {
    await page.setViewportSize({ width, height: width === 720 ? 450 : 1000 });
    const workspace = page.getByTestId("hotel-workspace");
    await workspace
      .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
      .waitFor();
    assert.equal(
      await workspace.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
      true,
      `overflow ${width}`,
    );
    await page.screenshot({
      path: `.qa_runtime/z8qu5d4v3z/hotel-${width}.png`,
      fullPage: true,
    });
  }
  await page
    .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Pindah Nadia QA", exact: true })
    .waitFor();
  assert.equal(
    await page
      .getByRole("heading", { name: "Hotel Asal / 504", exact: true })
      .evaluate((e) => e === document.activeElement),
    true,
  );
  await page
    .getByRole("button", { name: "Pindah Nadia QA", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /Hotel Tujuan.*505/ }).click();
  assert.equal(
    await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    true,
  );
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(
    await page
      .getByRole("button", { name: "Pindah Nadia QA", exact: true })
      .evaluate((e) => e === document.activeElement),
    true,
  );
  await page
    .getByRole("button", { name: "Kembali ke Data Hotel", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
    .waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
      .evaluate((e) => e === document.activeElement),
    true,
  );
  assert.deepEqual(state.errors, []);
});

test("Hotel assignment refreshes on window focus and a new session cannot paint an old pending list", async (t) => {
  const { page, state } = await open(t, { format: "field_1" });
  await page.getByText(/Akses Data Hotel hanya untuk/).waitFor();
  state.format = "hotel";
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page
    .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
    .waitFor();
  state.slowList = 1200;
  await page
    .getByRole("button", { name: "Segarkan Hotel", exact: true })
    .click();
  await page
    .getByText("Memuat Data Hotel dan ringkasan…", { exact: true })
    .waitFor();
  state.format = "field_1";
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
  await page.waitForResponse((r) => r.url().endsWith("/accounts/me/"));
  await page.waitForTimeout(1500);
  assert.equal(
    await page
      .getByRole("button", { name: "Buka Hotel Asal 504", exact: true })
      .count(),
    0,
  );
  assert.equal(
    await page.getByRole("region", { name: "Kamar perlu perhatian" }).count(),
    0,
  );
  assert.equal(state.posts.length, 0);
});

test("Hotel additional actions support keyboard and dialog cancellation restores row action focus", async (t) => {
  const { page, state } = await open(t);
  // Slow the existing exit animation to expose checks made before the menu detaches.
  await page.addStyleTag({
    content:
      '[role="menu"][data-state="closed"] { animation-duration: 2s !important; }',
  });
  await page
    .getByRole("heading", { name: "Data Hotel", exact: true })
    .waitFor({ timeout: 60000 });
  await page.getByRole("button", { name: "Penghuni", exact: true }).click();
  const trigger = page.getByRole("button", {
    name: "Lainnya Nadia QA",
    exact: true,
  });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page
    .getByRole("menuitem", { name: "Pindah penghuni", exact: true })
    .waitFor();
  const transfer = page.getByRole("menuitem", {
    name: "Pindah penghuni",
    exact: true,
  });
  await transfer.focus();
  await transfer.press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByRole("menu").waitFor({ state: "detached" });
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  assert.equal(
    await trigger.evaluate((e) => e === document.activeElement),
    true,
  );
  assert.equal(state.posts.length, 0);
});

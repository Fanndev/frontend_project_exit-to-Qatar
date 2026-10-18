import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { createRequire } from "node:module";
import { mkdir, realpath } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const base = "http://127.0.0.1:5297";
let server, browser;
const envelope = (data) => ({
  status: true,
  data,
  reference_date: "2026-01-11",
  timezone: "Asia/Riyadh",
});
const paged = (data) => ({
  ...envelope(data),
  pagination: { count: data.length, num_pages: 1, next: null, previous: null },
});
const rental = {
  id: 7,
  room_id: 3,
  hotel: "Hotel Bersama",
  number: "504",
  start_date: "2026-01-01",
  end_date: "2026-01-14",
  occupant_count: 1,
  room_occupant_count: 1,
  occupant_capacity: 4,
  available_places: 3,
  days_remaining: 3,
  condition: "ongoing",
  attention_level: "urgent",
};
const old = {
  id: 1,
  rental_id: 7,
  room_id: 3,
  hotel: rental.hotel,
  number: rental.number,
  name: "Penghuni Lama",
  start_date: "2026-01-01",
  end_date: "2026-04-01",
  days_remaining: 80,
};
before(async () => {
  server = await createServer({
    logLevel: "error",
    cacheDir: "node_modules/.vite-hotel-qa",
    server: {
      host: "127.0.0.1",
      port: 5297,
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
  await mkdir(".qa_runtime/z8qu5d4v3y", { recursive: true });
});
after(async () => {
  await browser?.close();
  await server?.close();
});
async function open(t, width = 1440) {
  const context = await browser.newContext({
    viewport: { width, height: 1000 },
  });
  t.after(() => context.close());
  // Contract fixtures use bundled fonts; external font latency must not block screenshots.
  await context.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, (route) =>
    route.abort(),
  );
  const token =
    "e30." +
    Buffer.from(
      JSON.stringify({
        user_id: 2,
        role: "staff",
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    ).toString("base64url") +
    ".fixture";
  await context.addInitScript((token) => {
    localStorage.setItem("accessToken", token);
    localStorage.setItem(
      "adminSession",
      JSON.stringify({ accessToken: token, role: "staff" }),
    );
  }, token);
  const state = {
    fail: false,
    posts: [],
    saved: [],
    requests: [],
    format: "hotel",
    identityError: false,
    slow: 0,
  };
  await context.route("**/api/**", async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    state.requests.push(url.pathname);
    const send = (body, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (url.pathname.endsWith("/accounts/me/")) {
      if (state.identityError)
        return send({ detail: "Akun gagal diverifikasi." }, 503);
      const id = JSON.parse(
        Buffer.from(
          request.headers().authorization.split(" ")[1].split(".")[1],
          "base64url",
        ),
      ).user_id;
      return send({
        id,
        username: id === 2 ? "Rina" : "Staff lain",
        role: "staff",
        is_active: true,
        report_format: state.format,
      });
    }
    if (url.pathname.endsWith("/staff-notes/unread-count/"))
      return send(envelope({ unread_count: 0 }));
    if (url.pathname.endsWith("/hotel/rentals/")) return send(paged([rental]));
    if (url.pathname.endsWith("/hotel/rentals/7/"))
      return send(envelope(rental));
    if (url.pathname.endsWith("/hotel/stays/")) return send(paged([old]));
    if (
      url.pathname.endsWith("/hotel/submissions/") &&
      request.method() === "POST"
    ) {
      const raw = request.postDataJSON();
      state.posts.push(raw);
      if (state.slow)
        await new Promise((resolve) => setTimeout(resolve, state.slow));
      if (state.fail)
        return send(
          {
            rooms: {
              0: {
                occupants: { 1: { name: ["Periksa nama penghuni kedua."] } },
              },
            },
          },
          400,
        );
      const existing = raw.rooms[0].rental_id;
      const rooms = raw.rooms.map((room) => ({
        ...room,
        hotel: existing ? rental.hotel : room.hotel,
        number: existing ? rental.number : room.number,
        beds: existing ? 1 : room.beds,
        rental_start_date: existing
          ? rental.start_date
          : room.rental_start_date,
        rental_end_date: existing ? rental.end_date : room.rental_end_date,
        people: room.people + (existing ? 1 : 0),
        added_people: room.people,
        occupants: [
          ...(existing ? [old] : []),
          ...room.occupants.map((p, i) => ({
            ...p,
            name: p.name + " server",
            end_date: p.end_date || "2026-04-11",
            days_remaining: 90,
            id: i + 2,
          })),
        ],
      }));
      const saved = {
        id: `hotel-${state.saved.length + 1}`,
        title: `Hotel · Rina · Laporan ${state.saved.length + 1}`,
        body: "",
        report_date: raw.report_date,
        package: null,
        package_label: "",
        author: 2,
        author_name: "Rina",
        created_at: "2026-01-11T09:00:00Z",
        report_type: "hotel",
        schema_version: 2,
        report_data: { rooms, notes: raw.notes },
        source_snapshot: {},
        context_snapshot: {
          reference_date: "2026-01-11",
          timezone: "Asia/Riyadh",
        },
        result: {
          room_count: rooms.length,
          bed_count: 1,
          people_count: rooms[0].people,
          added_people_count: 2,
        },
      };
      state.saved.push(saved);
      return send(envelope({ report: saved, replayed: false }), 201);
    }
    if (/\/team-reports\/hotel-\d+\/$/.test(url.pathname))
      return send(
        envelope(state.saved.find((s) => url.pathname.endsWith(`/${s.id}/`))),
      );
    if (url.pathname.endsWith("/team-reports/"))
      return send(paged(state.saved.toReversed()));
    return send(paged([]));
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text) => {
          if (!window.allowHotelCopy) throw new Error("denied");
          window.copiedHotel = text;
        },
      },
    });
  });
  await page.goto(`${base}/admin/reports?view=team&compose=1`, {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });
  await page
    .getByRole("heading", { name: "Tambah Data Hotel", exact: true })
    .waitFor();
  return { page, state };
}
async function people(page) {
  await page
    .getByLabel("Jumlah penghuni baru kamar 1 *", { exact: true })
    .fill("2");
  await page
    .getByLabel("Nama penghuni 1 kamar 1 *", { exact: true })
    .fill("Nadia");
  await page
    .getByLabel("Nama penghuni 2 kamar 1 *", { exact: true })
    .fill("Alya");
  await page
    .getByLabel("Mulai stay 1 kamar 1 *", { exact: true })
    .fill("2026-01-11");
  await page
    .getByLabel("Mulai stay 2 kamar 1 *", { exact: true })
    .fill("2026-01-11");
  await page
    .getByLabel("Tanggal laporan *", { exact: true })
    .fill("2026-01-11");
}
async function fillNew(page, number = "504") {
  await page.getByLabel("Hotel kamar 1 *", { exact: true }).fill("Hotel Baru");
  await page.getByLabel("Nomor / nama kamar 1 *", { exact: true }).fill(number);
  await page.getByLabel("Jumlah kasur kamar 1 *", { exact: true }).fill("1");
  await page
    .getByLabel("Kapasitas penghuni kamar 1 *", { exact: true })
    .fill("4");
  await page
    .getByLabel("Mulai sewa kamar 1 *", { exact: true })
    .fill("2026-01-01");
  await page
    .getByLabel("Akhir sewa kamar 1 *", { exact: true })
    .fill("2026-01-14");
  await people(page);
}
test("Hotel success resets only after server success, keeps final copy separate, copy retry never POSTs", async (t) => {
  const { page, state } = await open(t);
  assert.ok(
    !state.requests.some(
      (p) => p.includes("report-assignments") || p.includes("/paket/"),
    ),
  );
  await page.getByLabel("Hotel kamar 1 *", { exact: true }).fill("Hotel Baru");
  await page.getByLabel("Nomor / nama kamar 1 *", { exact: true }).fill("504");
  await page.getByLabel("Jumlah kasur kamar 1 *", { exact: true }).fill("1");
  await page
    .getByLabel("Kapasitas penghuni kamar 1 *", { exact: true })
    .fill("4");
  await page
    .getByLabel("Mulai sewa kamar 1 *", { exact: true })
    .fill("2026-01-01");
  await page
    .getByLabel("Akhir sewa kamar 1 *", { exact: true })
    .fill("2026-01-14");
  await people(page);
  state.fail = true;
  await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
  await page.getByRole("alert", { name: "Periksa isian Hotel" }).waitFor();
  assert.equal(
    await page
      .getByLabel("Nama penghuni 2 kamar 1 *", { exact: true })
      .inputValue(),
    "Alya",
  );
  assert.equal(
    await page
      .getByRole("alert", { name: "Periksa isian Hotel" })
      .evaluate((el) => el === document.activeElement),
    true,
  );
  state.fail = false;
  await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
  await page
    .getByRole("heading", { name: "Hasil Simpan Terakhir", exact: true })
    .waitFor();
  assert.ok(page.url().includes("compose=1"));
  assert.equal(
    await page.getByLabel("Hotel kamar 1 *", { exact: true }).inputValue(),
    "",
  );
  assert.equal(
    await page
      .getByLabel("Hotel kamar 1 *", { exact: true })
      .evaluate((el) => el === document.activeElement),
    true,
  );
  await page.getByRole("button", { name: "Salin Pesan", exact: true }).click();
  await page.getByText(/Laporan tersimpan, pesan belum tersalin/).waitFor();
  await page.evaluate(() => {
    window.allowHotelCopy = true;
  });
  await page.getByRole("button", { name: "Salin Lagi", exact: true }).click();
  await page.getByText(/Pesan tersalin · Seluruh laporan/).waitFor();
  assert.equal(state.posts.length, 2);
  assert.equal(state.posts[0].request_id, state.posts[1].request_id);
  assert.ok(
    (await page.evaluate(() => window.copiedHotel)).includes("Nadia server"),
  );
  assert.equal(state.posts[1].rooms[0].occupants.length, 2);
  await page.screenshot({
    path: ".qa_runtime/z8qu5d4v3y/desktop-saved.png",
    fullPage: true,
  });
});
test("existing room appends new people only; reducing filled people requires confirmation on mobile", async (t) => {
  const { page, state } = await open(t, 375);
  await page
    .getByLabel("Jenis input kamar 1", { exact: true })
    .selectOption("existing");
  await page.getByRole("button", { name: /Hotel Bersama · 504/ }).click();
  await page.getByText("Penghuni Lama", { exact: true }).waitFor();
  await people(page);
  await page
    .getByLabel("Jumlah penghuni baru kamar 1 *", { exact: true })
    .fill("1");
  await page.getByRole("dialog").waitFor();
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  assert.equal(
    await page
      .getByLabel("Nama penghuni 2 kamar 1 *", { exact: true })
      .inputValue(),
    "Alya",
  );
  await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
  await page
    .getByRole("heading", { name: "Hasil Simpan Terakhir", exact: true })
    .waitFor();
  assert.deepEqual(Object.keys(state.posts[0].rooms[0]).sort(), [
    "occupants",
    "people",
    "rental_id",
  ]);
  const text = await page.getByLabel("Teks pesan laporan").inputValue();
  assert.ok(text.includes("80 hari") && text.includes("90 hari"));
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    true,
  );
  await page.screenshot({
    path: ".qa_runtime/z8qu5d4v3y/mobile-saved.png",
    fullPage: true,
  });
});

test("new result replaces the last card while previous report and per-room saved copy remain available", async (t) => {
  const { page, state } = await open(t);
  await fillNew(page);
  await page.getByRole("button", { name: "Tambah Kamar", exact: true }).click();
  for (const [label, value] of [
    ["Hotel kamar 2 *", "Hotel Lain"],
    ["Nomor / nama kamar 2 *", "900"],
    ["Jumlah kasur kamar 2 *", "1"],
    ["Kapasitas penghuni kamar 2 *", "2"],
    ["Mulai sewa kamar 2 *", "2026-01-01"],
    ["Akhir sewa kamar 2 *", "2026-01-14"],
    ["Jumlah penghuni baru kamar 2 *", "1"],
    ["Nama penghuni 1 kamar 2 *", "Terpisah"],
    ["Mulai stay 1 kamar 2 *", "2026-01-11"],
  ])
    await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
  await page
    .getByRole("heading", { name: "Hasil Simpan Terakhir", exact: true })
    .waitFor();
  await page.evaluate(() => {
    window.allowHotelCopy = true;
  });
  await page.getByText("Salin per kamar / varian", { exact: true }).click();
  await page
    .getByRole("button", { name: "Salin Hotel Baru · Kamar 504", exact: true })
    .click();
  const part = await page.evaluate(() => window.copiedHotel);
  assert.ok(part.includes("Nadia server") && !part.includes("Terpisah"));
  assert.equal(state.posts.length, 1);
  await fillNew(page, "505");
  await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
  await page.getByText("Hotel · Rina · Laporan 2", { exact: true }).waitFor();
  assert.ok(
    (await page.getByLabel("Teks pesan laporan").inputValue()).includes(
      "Kamar 505",
    ),
  );
  assert.ok(
    !(await page.getByLabel("Teks pesan laporan").inputValue()).includes(
      "Kamar 504",
    ),
  );
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  await page
    .locator("tr")
    .filter({ hasText: "Hotel · Rina · Laporan 1" })
    .getByRole("button", { name: "Buka", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Salin Seluruh Laporan", exact: true })
    .click();
  assert.ok(
    (await page.evaluate(() => window.copiedHotel)).includes("Kamar 504"),
  );
  assert.ok(
    (await page.evaluate(() => window.copiedHotel)).includes("Terpisah"),
  );
  assert.equal(state.posts.length, 2);
});

test("format/account rechecks preserve input and never submit with revoked assignment", async (t) => {
  const { page, state } = await open(t);
  await fillNew(page);
  state.identityError = true;
  await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
  await page
    .getByRole("button", { name: "Periksa akun lagi", exact: true })
    .waitFor();
  assert.equal(state.posts.length, 0);
  assert.equal(
    await page
      .getByLabel("Nama penghuni 1 kamar 1 *", { exact: true })
      .inputValue(),
    "Nadia",
  );
  state.identityError = false;
  state.format = "field_1";
  await page
    .getByRole("button", { name: "Periksa akun lagi", exact: true })
    .click();
  await page.getByText(/Penetapan format akun bukan Hotel lagi/).waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Tambah Data", exact: true })
      .isDisabled(),
    true,
  );
  assert.equal(
    await page
      .getByLabel("Nama penghuni 1 kamar 1 *", { exact: true })
      .inputValue(),
    "Nadia",
  );
});

test("pending Hotel save survives Back/reopen without duplicate writes or navigation to a report dialog", async (t) => {
  const { page, state } = await open(t);
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  await fillNew(page);
  state.slow = 2000;
  await page.getByRole("button", { name: "Tambah Data", exact: true }).click();
  await page.goBack();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  await page
    .getByRole("heading", { name: "Hasil Simpan Terakhir", exact: true })
    .waitFor();
  assert.equal(state.posts.length, 1);
  assert.ok(page.url().includes("compose=1"));
  assert.equal(await page.getByRole("dialog").count(), 0);
});

test("non-name room input also requires confirmation before changing mode", async (t) => {
  const { page } = await open(t);
  await page.getByLabel("Nomor / nama kamar 1 *", { exact: true }).fill("504");
  await page
    .getByLabel("Jenis input kamar 1", { exact: true })
    .selectOption("existing");
  await page.getByRole("dialog").waitFor();
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  assert.equal(
    await page
      .getByLabel("Nomor / nama kamar 1 *", { exact: true })
      .inputValue(),
    "504",
  );
});

test("Hotel inputs, focus and footer remain usable across supported widths and 200 percent layout", async (t) => {
  const { page } = await open(t, 375);
  const hotel = page.getByLabel("Hotel kamar 1 *", { exact: true });
  const first = await hotel.boundingBox();
  assert.ok(first.y + first.height < 1000);
  await fillNew(page);
  for (const width of [375, 768, 1024, 1440, 720]) {
    await page.setViewportSize({ width, height: width === 720 ? 450 : 1000 });
    const overflow = await page.evaluate(() => ({
      viewport: innerWidth,
      page: document.documentElement.scrollWidth,
      elements: [...document.querySelectorAll('[data-testid="hotel-editor"] *')]
        .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
        .map((el) => ({
          tag: el.tagName,
          class: el.className,
          right: el.getBoundingClientRect().right,
        }))
        .slice(0, 12),
    }));
    assert.deepEqual(overflow.elements, [], JSON.stringify({ width, overflow }));
    if (overflow.page > width) console.log(`Known shell overflow outside Hotel editor: ${overflow.page - width}px at ${width}px`);
    await hotel.focus();
    await page
      .getByRole("button", { name: "Tambah Data", exact: true })
      .focus();
    await page.waitForFunction(() => {
      const bounds = document.activeElement.getBoundingClientRect();
      return bounds.top >= 0 && bounds.bottom <= innerHeight;
    });
    const bounds = await page
      .getByRole("button", { name: "Tambah Data", exact: true })
      .boundingBox();
    assert.ok(
      bounds.y >= 0 && bounds.y + bounds.height <= (width === 720 ? 450 : 1000),
    );
    await page.screenshot({
      path: `.qa_runtime/z8qu5d4v3y/form-${width}.png`,
      fullPage: true,
    });
  }
  await page
    .getByRole("button", { name: "Tambah Data", exact: true })
    .press("Tab");
});

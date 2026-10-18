// Opt-in only. Creates synthetic records in the dedicated QA database, never production.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { realpath, mkdir, writeFile } from "node:fs/promises";
import { createServer } from "vite";
assert.equal(process.env.HOTEL_QA_ISOLATED, "1", "Isolated QA opt-in required");
const backend = process.env.HOTEL_QA_BACKEND;
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(backend));
assert(process.env.HOTEL_QA_USERNAME?.startsWith("qa-hotel-"));
const login = await fetch(`${backend}/api/v1/accounts/login/`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    username: process.env.HOTEL_QA_USERNAME,
    password: process.env.HOTEL_QA_PASSWORD,
  }),
});
assert.equal(login.status, 200, await login.clone().text());
const { access } = await login.json();
assert(access);
const root = "/api/v1/admin/reports/hotel/";
const evidence = [];
async function api(path, body) {
  const response = await fetch(backend + root + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${access}`,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  evidence.push({ path, status: response.status, data });
  assert.equal(response.status, body ? 201 : 200, JSON.stringify(data));
  return data;
}
const meta = await api("options/");
assert.equal(meta.timezone, "Asia/Riyadh");
const today = meta.reference_date;
const offset = (n) => {
  const date = new Date(today + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
};
const stamp = Date.now();
const hotel = `QA Monitoring ${stamp}`;
async function rental(number, start, end) {
  const { data: room } = await api("rooms/", {
    hotel,
    number,
    beds: 2,
    occupant_capacity: 4,
  });
  return (
    await api("rentals/", {
      room_id: room.id,
      start_date: start,
      end_date: end,
    })
  ).data;
}
const source = await rental("QA-Asal", offset(-10), offset(-1));
const target = await rental("QA-Tujuan", today, offset(3));
const name = `QA Nadia ${stamp}`;
await api(`rentals/${source.id}/occupants/`, {
  people: 1,
  occupants: [{ name, start_date: offset(-10), end_date: offset(10) }],
});
const stays = await api(`stays/?rental_id=${source.id}`);
const before = stays.data.find((s) => s.name === name);
assert.equal(before.days_remaining, 10);
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const output = ".qa_runtime/z8qu5d4v3z-real";
await mkdir(output, { recursive: true });
const server = await createServer({
  logLevel: "error",
  server: {
    host: "127.0.0.1",
    port: 5297,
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
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (n) => page.getByRole("button", { name: n, exact: true });
  await page.goto("http://127.0.0.1:5297/admin/reports?view=team&tab=hotel", {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.getByLabel("Cari nama penghuni / kamar").fill(name);
  await button("Cari").click();
  await page.getByText(name, { exact: true }).waitFor();
  await button(`Buka kamar ${name}`).click();
  await button(`Pindah ${name}`).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Cari Hotel / kamar tujuan").fill(hotel);
  await dialog
    .getByRole("button", { name: "Cari Tujuan", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: new RegExp(hotel + ".*QA-Tujuan") })
    .click();
  await dialog
    .getByRole("button", { name: "Tinjau Perpindahan", exact: true })
    .click();
  await dialog.getByText(/Hak stay tetap sampai/).waitFor();
  const transferResponse = page.waitForResponse(
    (r) =>
      r.url().endsWith(`/stays/${before.id}/transfer/`) &&
      r.request().method() === "POST",
  );
  await dialog
    .getByRole("button", { name: "Konfirmasi Pindah", exact: true })
    .click();
  const response = await transferResponse;
  assert.equal(response.status(), 200, await response.text());
  const result = await response.json();
  evidence.push({
    path: "transfer/",
    status: response.status(),
    input: response.request().postDataJSON(),
    data: result,
  });
  assert.equal(result.data.stay.days_remaining, 10);
  assert.equal(result.data.stay.start_date, before.start_date);
  assert.equal(result.data.stay.end_date, before.end_date);
  assert.equal(result.data.stay.rental_id, target.id);
  assert.equal(result.data.stay.ends_after_rental, true);
  await dialog.waitFor({ state: "hidden" });
  await page
    .getByText("Tidak ada penghuni pada periode ini.", { exact: true })
    .waitFor();
  const sourceAfter = await api(`rentals/${source.id}/`),
    targetAfter = await api(`rentals/${target.id}/`);
  assert.equal(sourceAfter.data.occupant_count, 0);
  assert.equal(targetAfter.data.occupant_count, 1);
  await button("Kembali ke Data Hotel").click();
  await button(`Buka kamar ${name}`).waitFor();
  assert.equal(
    await page.getByLabel("Cari nama penghuni / kamar").inputValue(),
    name,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${output}/desktop.png`, fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  assert(
    await page
      .getByTestId("hotel-workspace")
      .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${output}/mobile.png`, fullPage: true });
  assert.deepEqual(errors, []);
  await writeFile(`${output}/requests.json`, JSON.stringify(evidence, null, 2));
  console.log(
    `PASS real JWT/PostgreSQL: search, source detail, transfer ${source.id}→${target.id}, stay 10→10 days, origin/destination refresh, 375/1440px`,
  );
} finally {
  await browser?.close();
  await server.close();
}

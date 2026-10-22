// Opt-in QA: real Django/PostgreSQL, isolated synthetic accounts only. No API fixtures.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile, writeFile, mkdir, realpath } from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const root = process.env.TEAM_QA_ROOT;
assert(root && path.basename(root).startsWith("exit-team-qa-"));
const fixture = JSON.parse(await readFile(path.join(root, "fixtures.json")));
assert(fixture.database.startsWith("qa_team_z8qu5d4546"));
const saved = JSON.parse(await readFile(path.join(root, "saved-reports.json")));
const phase = process.env.TEAM_QA_BROWSER_PHASE || "browser";
assert(/^browser(?:-[a-z0-9-]+)?$/.test(phase));
const out = path.join(root, phase);
await mkdir(out, { recursive: true });
const results = [],
  contexts = [];
let page, server, browser;
const base = "http://127.0.0.1:5304";
const reportPath = "/admin/reports?view=team&tab=notes";
const lineBreaks = (text) => text.replace(/\r\n/g, "\n"); // Windows native clipboard uses CRLF.
const check = (name, actual, expected = true) => {
  const status =
    JSON.stringify(actual) === JSON.stringify(expected) ? "PASS" : "FAIL";
  results.push({ case: name, status, expected, actual });
  console.log(`${status} ${name}`);
};
async function open(actor) {
  const login = await fetch("http://127.0.0.1:8017/api/v1/accounts/login/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: fixture.actors[actor].username,
      password: fixture.password,
    }),
  });
  assert.equal(login.status, 200);
  const { access: token } = await login.json();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  contexts.push(context);
  await context.addInitScript(
    ({ token, role }) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem(
        "adminSession",
        JSON.stringify({ accessToken: token, role }),
      );
    },
    { token, role: fixture.actors[actor].role },
  );
  page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(60000);
  page.on("requestfailed", (r) =>
    console.log(
      "REQUEST FAILED",
      r.method(),
      new URL(r.url()).pathname,
      r.failure()?.errorText,
    ),
  );
  return { page, context };
}
const button = (name) => page.getByRole("button", { name, exact: true });
const field = (name) => page.getByLabel(name, { exact: true });
async function choose(kind) {
  await page.goto(base + reportPath + "&compose=1", {
    waitUntil: "domcontentloaded",
  });
  await field("Paket laporan *").selectOption(String(fixture.package));
  await field("Format laporan *").selectOption(kind);
  await field("Tanggal laporan *").fill("2026-10-16");
  if (["visa", "field_1", "field_2"].includes(kind)) {
    await page
      .getByText(
        kind === "visa" ? /jamaah belum terbit/ : /jamaah dalam sumber/,
        { exact: false },
      )
      .first()
      .waitFor();
  }
}
async function fillHotel() {
  await field("Hotel *").selectOption("Ajwa Al Hutaim");
  for (const [label, value] of [
    ["Nomor kamar 1 *", "QA101"],
    ["Kasur kamar 1 *", "2"],
    ["Orang kamar 1 *", "3"],
  ])
    await field(label).fill(value);
  for (let i = 1; i <= 3; i++)
    await field(`Nama ${i} kamar 1 *`).fill(`UI Nama ${i}`);
  await button("Tambah Kamar").click();
  for (const [label, value] of [
    ["Nomor kamar 2 *", "QA202"],
    ["Kasur kamar 2 *", "4"],
    ["Orang kamar 2 *", "2"],
  ])
    await field(label).fill(value);
  for (let i = 1; i <= 2; i++)
    await field(`Nama ${i} kamar 2 *`).fill(`UI Kamar dua ${i}`);
}
async function fillFormat(kind) {
  if (kind === "hotel") await fillHotel();
  if (["visa", "full_package"].includes(kind))
    await field("Ringkasan kegiatan *").fill(`QA UI ${kind}`);
  if (kind === "field_1") {
    for (const [i, currency, quantity, price] of [
      [1, "SAR", "2", "15"],
      [2, "IDR", "7", "5000"],
    ]) {
      await button("Tambah Pengeluaran").click();
      await field(`Mata uang ${i} *`).selectOption(currency);
      for (const [label, value] of [
        [`Item ${i} *`, `UI Biaya ${currency}`],
        [
          `Dasar / satuan ${i} *`,
          i === 1 ? "2 bus nyata" : "7 penerima manual",
        ],
        [`Kuantitas ${i} *`, quantity],
        [`Tarif satuan ${i} *`, price],
        [`Dana awal ${currency} *`, currency === "SAR" ? "100" : "50000"],
        [`Dana masuk tambahan ${currency} *`, "0"],
      ])
        await field(label).fill(value);
    }
  }
}
async function save() {
  const response = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" && r.url().endsWith("/team-reports/"),
  );
  await button("Simpan & Salin Pesan").click();
  const r = await response;
  assert.equal(r.status(), 201, await r.text());
  const report = (await r.json()).data;
  await page
    .getByRole("dialog")
    .getByText("Tersimpan · snapshot server", { exact: true })
    .waitFor();
  return report;
}
try {
  server = await createServer({
    logLevel: "error",
    cacheDir: path.join(root, "vite-cache"),
    server: {
      watch: { ignored: ["**/.qa_runtime/**"] },
      host: "127.0.0.1",
      port: 5304,
      strictPort: true,
      fs: { allow: [process.cwd(), await realpath("node_modules")] },
      proxy: {
        "/api": { target: "http://127.0.0.1:8017", changeOrigin: true },
      },
    },
  });
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    executablePath:
      process.env.BROWSER_EXECUTABLE_PATH ||
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  });
  await open("staff");
  const requests = [];
  page.on("request", (r) => {
    if (r.url().includes("/team-reports/") && r.method() === "POST")
      requests.push(r);
  });
  // Known integration blocker is recorded, not worked around with a fake API envelope.
  let editorAvailable = false;
  await page.goto(base + reportPath + "&compose=1", {
    waitUntil: "domcontentloaded",
  });
  await Promise.race([
    field("Paket laporan *")
      .locator(`option[value="${fixture.package}"]`)
      .waitFor({ state: "attached" }),
    button("Coba muat penugasan lagi").waitFor(),
  ]);
  editorAvailable =
    (await field("Paket laporan *")
      .locator(`option[value="${fixture.package}"]`)
      .count()) > 0;
  check("Staff editor catalog with valid assignment", editorAvailable);
  if (!editorAvailable)
    await page.screenshot({
      path: path.join(out, "staff-editor-contract-blocker.png"),
      fullPage: true,
    });
  if (editorAvailable) {
    await choose("hotel");
    await button("Simpan & Salin Pesan").click();
    const errors = page.getByRole("alert", { name: "Periksa isian laporan" });
    await errors.waitFor();
    check(
      "Real Staff: invalid Hotel focuses linked error summary",
      await errors.evaluate((el) => el === document.activeElement),
    );
    check("Invalid editor does not POST", requests.length, 0);
    await fillHotel();
    await field("Orang kamar 1 *").fill("1");
    await button("Pertahankan isian").click();
    check(
      "Hotel reduction cancellation preserves occupied names",
      await field("Nama 3 kamar 1 *").inputValue(),
      "UI Nama 3",
    );
    await field("Format laporan *").selectOption("visa");
    await button("Pertahankan isian").click();
    check(
      "Format change cancellation preserves Hotel context",
      await field("Format laporan *").inputValue(),
      "hotel",
    );
    // Fail only the transport, not the server response. Nothing reaches Django on this attempt.
    await page.route(
      "**/team-reports/",
      async (route) =>
        route.request().method() === "POST"
          ? route.abort("failed")
          : route.continue(),
      { times: 1 },
    );
    await button("Simpan & Salin Pesan").click();
    await errors.waitFor();
    check(
      "Transport failure retains meaningful input",
      await field("Nama 3 kamar 1 *").inputValue(),
      "UI Nama 3",
    );
    await page.evaluate(() => {
      window.qaOriginalClipboard = navigator.clipboard.writeText.bind(
        navigator.clipboard,
      );
      navigator.clipboard.writeText = async () => {
        throw new DOMException(
          "QA clipboard permission denied",
          "NotAllowedError",
        );
      };
    });
    const hotel = await save();
    await page
      .getByText(
        "Laporan tersimpan, pesan belum tersalin. Gunakan Salin Lagi atau salin manual.",
        { exact: true },
      )
      .waitFor();
    check(
      "Real save survives clipboard failure without false copied success",
      hotel.report_data.rooms.length,
      2,
    );
    const postCount = requests.length;
    await page.evaluate(() => {
      navigator.clipboard.writeText = window.qaOriginalClipboard;
    });
    await button("Salin Lagi").click();
    await page
      .getByText("Pesan tersalin · Seluruh laporan.", { exact: true })
      .waitFor();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    check(
      "Native clipboard receives saved Hotel snapshot",
      text.includes("QA101") &&
        text.includes("UI Nama 3") &&
        text.includes("2026"),
    );
    check("Salin Lagi never POSTs a duplicate", requests.length, postCount);
    await page.getByText("Salin per kamar / varian", { exact: true }).click();
    const room = page.getByRole("button", { name: /^Salin Kamar/ }).first();
    await room.click();
    const roomText = await page.evaluate(() => navigator.clipboard.readText());
    check(
      "Per-room copy keeps package/date and only selected room",
      roomText.includes("QA101") &&
        !roomText.includes("QA202") &&
        roomText.includes("Qatar") &&
        roomText.includes("2026"),
    );
    await button("Unduh laporan ini").click();
    const pdfDownload = page.waitForEvent("download");
    await page
      .getByRole("menuitem", { name: "PDF · laporan ini", exact: true })
      .click();
    await (await pdfDownload).saveAs(path.join(out, "hotel-ui.pdf"));
    check("Real UI single-report PDF download", true);
    await page.screenshot({
      path: path.join(out, "saved-hotel-1440.png"),
      fullPage: true,
    });
    for (const kind of ["visa", "full_package", "field_1", "field_2"]) {
      await choose(kind);
      await fillFormat(kind);
      const report = await save();
      check(
        `Real Staff UI ${kind} happy path saves server snapshot`,
        report.report_type,
        kind,
      );
      check(
        `Real Staff UI ${kind} copy uses final saved result`,
        await field("Teks pesan laporan")
          .inputValue()
          .then((t) => t.includes("Qatar") && t.includes("qa4546_staff")),
      );
    }
  }
  // Historical detail after mutation must use the old server-owned snapshot, not current source.
  await page.goto(base + reportPath + "&report=" + saved.staff.visa.id);
  const historical = field("Teks pesan laporan");
  await historical.waitFor();
  const oldText = await historical.inputValue();
  check(
    "Historical Visa copy includes all 137 names beyond page and not new source",
    oldText.includes("QA Visa pending 136") &&
      !oldText.includes("SOURCE CHANGED"),
  );
  for (const kind of ["hotel", "visa", "full_package", "field_1", "field_2"]) {
    await page.goto(base + reportPath + "&report=" + saved.staff[kind].id, {
      waitUntil: "domcontentloaded",
    });
    await field("Teks pesan laporan").waitFor();
    const before = requests.length;
    await button("Salin Pesan").click();
    await page
      .getByText("Pesan tersalin · Seluruh laporan.", { exact: true })
      .waitFor();
    check(
      `Historical ${kind} native clipboard matches displayed saved message (LF/CRLF normalized)`,
      lineBreaks(await page.evaluate(() => navigator.clipboard.readText())),
      lineBreaks(await field("Teks pesan laporan").inputValue()),
    );
    check(`Historical ${kind} copy does not POST`, requests.length, before);
    if (kind === "hotel") {
      await page.evaluate(() => {
        window.qaOriginalClipboard = navigator.clipboard.writeText.bind(
          navigator.clipboard,
        );
        navigator.clipboard.writeText = async () => {
          throw new DOMException("QA denied", "NotAllowedError");
        };
      });
      await button("Salin Lagi").click();
      await page
        .getByText(/Laporan tersimpan, pesan belum tersalin ·/)
        .waitFor();
      await button("Pilih teks untuk salin manual").click();
      check(
        "Clipboard denial exposes manually selectable saved text",
        await field("Teks pesan laporan").evaluate(
          (el) =>
            el.selectionEnd === el.value.length && el.selectionStart === 0,
        ),
      );
      await page.evaluate(() => {
        navigator.clipboard.writeText = window.qaOriginalClipboard;
      });
      await button("Salin Lagi").click();
      await page
        .getByText("Pesan tersalin · Seluruh laporan.", { exact: true })
        .waitFor();
      check(
        "Clipboard retry on real saved report does not POST",
        requests.length,
        before,
      );
      await page.getByText("Salin per kamar / varian", { exact: true }).click();
      await page
        .getByRole("button", { name: /^Salin Kamar/ })
        .first()
        .click();
      const room = await page.evaluate(() => navigator.clipboard.readText());
      await writeFile(path.join(out, "room-clipboard.txt"), room);
      check(
        "Real Hotel per-room clipboard retains package/date context",
        room.includes("Kamar 101") &&
          !room.includes("Kamar 202") &&
          room.includes("Qatar") &&
          room.includes("16 Okt 2026"),
      );
      await button("Unduh laporan ini").click();
      const downloaded = page.waitForEvent("download");
      await page
        .getByRole("menuitem", { name: "PDF · laporan ini", exact: true })
        .click();
      await (await downloaded).saveAs(path.join(out, "hotel-ui.pdf"));
      await page.screenshot({
        path: path.join(out, "saved-hotel-1440.png"),
        fullPage: true,
      });
    }
  }
  await page.goto(base + reportPath + "&search=QA4546+legacy");
  await button("Unduh hasil filter").waitFor({ state: "visible" });
  await button("Unduh hasil filter").click();
  const xlsxDownload = page.waitForEvent("download");
  await page
    .getByRole("menuitem", { name: "Excel · hasil filter", exact: true })
    .click();
  await (await xlsxDownload).saveAs(path.join(out, "legacy-filter-ui.xlsx"));
  check("Real UI filtered all-page Excel download", true);
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    check(
      `Real list has no document overflow ${width}px`,
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await writeFile(
      path.join(out, `overflow-${width}.json`),
      JSON.stringify(
        await page.evaluate(() => ({
          viewport: innerWidth,
          width: document.documentElement.scrollWidth,
          elements: [...document.querySelectorAll("body *")]
            .filter(
              (el) =>
                el.getBoundingClientRect().right > innerWidth + 1 &&
                getComputedStyle(el).display !== "none",
            )
            .slice(0, 20)
            .map((el) => ({
              tag: el.tagName,
              classes: el.className,
              text: el.textContent?.slice(0, 80),
              right: el.getBoundingClientRect().right,
            })),
        })),
        null,
        2,
      ),
    );
    await page.screenshot({
      path: path.join(out, `list-${width}.png`),
      fullPage: true,
    });
  }
  await button("Buka").first().focus();
  await page.keyboard.press("Enter");
  await field("Teks pesan laporan").waitFor();
  await button("Kembali ke daftar").click();
  check(
    "Real detail return preserves search filter",
    new URL(page.url()).searchParams.get("search"),
    "QA4546 legacy",
  );
  await page
    .getByRole("button", { name: /^Lainnya:/ })
    .first()
    .focus();
  await page.keyboard.press("Enter");
  await page
    .getByRole("menuitem", { name: "Salin Tautan", exact: true })
    .waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("menu").waitFor({ state: "hidden" });
  check(
    "List secondary menu keyboard Enter/Escape closes cleanly",
    await page.getByRole("menu").count(),
    0,
  );
  await button("Pilih paket").click();
  await Promise.race([
    page.getByRole("dialog").getByRole("alert").waitFor(),
    page
      .getByRole("dialog")
      .getByRole("button", { name: /QA4546 Qatar/ })
      .waitFor(),
  ]);
  check(
    "Real list package picker loads official packages",
    (await page.getByRole("dialog").getByRole("alert").count()) === 0,
  );
  await page.screenshot({
    path: path.join(out, "package-filter-contract-blocker.png"),
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  await page.goto(base + reportPath + "&compose=1", {
    waitUntil: "domcontentloaded",
  });
  await field("Paket laporan *").waitFor();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    if (width < 1280)
      await page.getByRole("tab", { name: "Isi", exact: true }).click();
    check(
      `Real editor has no document overflow ${width}px`,
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await button("Simpan & Salin Pesan").scrollIntoViewIfNeeded();
    check(
      `Editor footer remains reachable ${width}px`,
      await button("Simpan & Salin Pesan").isVisible(),
    );
    await page.screenshot({
      path: path.join(out, `editor-${width}.png`),
      fullPage: true,
    });
  }
  // CSS zoom is supplementary reflow evidence, explicitly not native browser zoom.
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  check(
    "Supplementary CSS 200% reflow: no document overflow",
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  await page.screenshot({
    path: path.join(out, "editor-css-zoom200.png"),
    fullPage: true,
  });
  await page.evaluate(() => {
    document.documentElement.style.zoom = "";
  });
  await page.goto(base + "/admin/reports?view=team&tab=tasks", {
    waitUntil: "domcontentloaded",
  });
  const cards = page.getByTestId("staff-note-card");
  await cards.first().waitFor();
  check(
    "Real Staff notes show inline body and sender",
    (await cards.allTextContents()).join(" ").includes("Siapkan air minum.") &&
      (await cards.allTextContents()).join(" ").includes("qa4546_admin"),
  );
  check(
    "Real Staff has no unsupported reply/admin composer",
    await button("Kirim Catatan").count(),
    0,
  );
  check(
    "Real Staff cannot see other recipient message",
    !(await cards.allTextContents()).join(" ").includes("QA4546 OTHER NOTE"),
  );
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.screenshot({
      path: path.join(out, `notes-${width}.png`),
      fullPage: true,
    });
    check(
      `Notes inline content stays within viewport ${width}px`,
      await cards
        .first()
        .evaluate((el) => el.getBoundingClientRect().right <= innerWidth + 1),
    );
  }
  await open("admin");
  await page.goto(base + reportPath);
  await page
    .getByRole("heading", { name: /Laporan/ })
    .first()
    .waitFor();
  await page.screenshot({
    path: path.join(out, "admin-list-1440.png"),
    fullPage: true,
  });
  check(
    "Real Admin workspace loads without login redirect",
    !page.url().includes("/login"),
  );
  await page.goto(base + "/admin/reports?view=team&tab=tasks", {
    waitUntil: "domcontentloaded",
  });
  await page.getByTestId("staff-note-card").first().waitFor();
  check(
    "Real Admin notes exclude other administrator sent message",
    !(await page.getByTestId("staff-note-card").allTextContents())
      .join(" ")
      .includes("QA4546 OTHER ADMIN"),
  );
  const notePosts = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/staff-notes/"))
      notePosts.push(r);
  });
  await button("Kirim Catatan").click();
  await field("Judul catatan *").fill("QA4546 UI cancelled");
  await button("Batal").click();
  check("Admin note cancellation sends no POST", notePosts.length, 0);
  await button("Kirim Catatan").click();
  await field("Cari penerima").fill(fixture.actors.staff.username);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: fixture.actors.staff.username, exact: true })
    .click();
  await field("Judul catatan *").fill("QA4546 UI real message");
  await field("Isi catatan *").fill(
    "Catatan QA satu arah. " + "Pesan panjang tetap dibaca. ".repeat(30),
  );
  const noteResponse = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/staff-notes/"),
  );
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Kirim Catatan", exact: true })
    .click();
  check(
    "Real Admin note composer uses existing endpoint",
    (await noteResponse).status(),
    201,
  );
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  for (const kind of ["hotel", "visa", "full_package", "field_1", "field_2"]) {
    await page.goto(base + reportPath + "&report=" + saved.admin[kind].id, {
      waitUntil: "domcontentloaded",
    });
    await field("Teks pesan laporan").waitFor();
    await button("Salin Pesan").click();
    await page
      .getByText("Pesan tersalin · Seluruh laporan.", { exact: true })
      .waitFor();
    check(
      `Real Admin historical ${kind} copy matches saved message`,
      lineBreaks(await page.evaluate(() => navigator.clipboard.readText())),
      lineBreaks(await field("Teks pesan laporan").inputValue()),
    );
  }
  await page.goto(base + reportPath + "&report=" + saved.staff.hotel.id, {
    waitUntil: "domcontentloaded",
  });
  await field("Teks pesan laporan").waitFor();
  check(
    "Real Admin may open Staff report per existing access",
    (await field("Teks pesan laporan").inputValue()).includes("qa4546_staff"),
  );
  await page.goto(base + reportPath + "&compose=1", {
    waitUntil: "domcontentloaded",
  });
  await Promise.race([
    field("Paket laporan *")
      .locator(`option[value="${fixture.package}"]`)
      .waitFor({ state: "attached" }),
    button("Coba muat penugasan lagi").waitFor(),
  ]);
  check(
    "Admin editor catalog",
    (await field("Paket laporan *")
      .locator(`option[value="${fixture.package}"]`)
      .count()) > 0,
  );
  await page.screenshot({
    path: path.join(out, "admin-editor-contract-blocker.png"),
    fullPage: true,
  });
  for (const kind of ["hotel", "visa", "full_package", "field_1", "field_2"]) {
    await choose(kind);
    await fillFormat(kind);
    const report = await save();
    check(
      `Real Admin UI ${kind} saves with server identity`,
      [report.report_type, report.author],
      [kind, fixture.actors.admin.id],
    );
  }
} catch (error) {
  results.push({
    status: "FAIL",
    case: "Browser scenario stopped",
    actual: String(error),
    expected: "Scenario completes",
  });
  if (page) {
    await page
      .screenshot({ path: path.join(out, "failure.png"), fullPage: true })
      .catch(() => {});
    await writeFile(
      path.join(out, "failure.txt"),
      await page
        .locator("body")
        .innerText()
        .catch(() => "No page"),
    );
  }
  console.error(error);
  process.exitCode = 1;
} finally {
  await writeFile(
    path.join(out, "results.json"),
    JSON.stringify(results, null, 2),
  );
  if (results.some((result) => result.status === "FAIL")) process.exitCode = 1;
  for (const context of contexts) await context.close();
  await browser?.close();
  await server?.close();
}

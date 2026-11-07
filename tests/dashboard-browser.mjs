import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "vite";
import {
  operationalFixture,
  financeFixture,
  revenueFixture,
  performanceFixture,
  emptyOperationalFixture,
} from "./dashboard-fixtures.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const output =
  process.env.DASHBOARD_QA_OUTPUT || "docs/qa/dashboard-operasional";
const requests = [],
  results = [],
  errors = [],
  contexts = [];
let mode = "success",
  releaseSlow,
  sequence = 0;
const server = await createServer({
  cacheDir: "node_modules/.vite-dashboard-browser-qa",
  server: { host: "127.0.0.1", port: 5193, strictPort: true },
  plugins: [
    {
      name: "dashboard-http-boundary",
      configureServer(vite) {
        vite.middlewares.use(async (request, response, next) => {
          const url = new URL(request.url, "http://127.0.0.1");
          if (!url.pathname.startsWith("/api/")) return next();
          response.setHeader("Content-Type", "application/json");
          const claims = JSON.parse(
            Buffer.from(
              request.headers.authorization?.split(".")[1] || "e30",
              "base64url",
            ).toString(),
          );
          const role = claims.role;
          requests.push({
            role,
            method: request.method,
            path: url.pathname + url.search,
          });
          if (url.pathname === "/api/v1/accounts/me/")
            return response.end(
              JSON.stringify({
                id: claims.user_id,
                username: role,
                role,
                is_active: true,
              }),
            );
          if (
            url.pathname.replace(/\/$/, "") ===
            "/api/v1/admin/reports/dashboard"
          ) {
            if (mode === "slow")
              await new Promise((resolve) => {
                releaseSlow = resolve;
              });
            if (mode === "error") {
              response.statusCode = 500;
              return response.end('{"detail":"Dashboard unavailable"}');
            }
            if (mode === "forbidden") {
              response.statusCode = 403;
              return response.end('{"detail":"Forbidden"}');
            }
            const data =
              mode === "empty"
                ? emptyOperationalFixture()
                : structuredClone(operationalFixture);
            if (mode === "malformed") delete data.priority.checked_in_today;
            data.last_updated = `2026-10-11T09:${String(sequence++).padStart(2, "0")}:00Z`;
            // Intentionally inject finance into Staff's fixture too: the renderer must whitelist operational fields.
            Object.assign(data.kpi, financeFixture);
            data.payment_distribution = { by_currency: { IDR: [{ method: "Bank Transfer", percentage: 100 }], SAR: [{ method: "Tunai", percentage: 100 }] }, unresolved_count: 1 };
            if (mode === "empty") {
              data.kpi.total_revenue.by_currency.IDR.value = "0.00";
              data.kpi.total_revenue.by_currency.SAR.value = "0.00";
              data.kpi.revenue_this_month.by_currency.IDR.value = "0.00";
              data.kpi.revenue_this_month.by_currency.SAR.value = "0.00";
              data.payment_distribution = { by_currency: { IDR: [], SAR: [] }, unresolved_count: 0 };
            }
            return response.end(JSON.stringify({ status: "success", data }));
          }
          if (
            mode === "finance-error" &&
            /reports\/(revenue|packages\/performance)/.test(url.pathname)
          ) {
            response.statusCode = 500;
            return response.end('{"detail":"Finance unavailable"}');
          }
          if (url.pathname.includes("/reports/revenue"))
            return response.end(
              JSON.stringify({
                status: "success",
                data:
                  mode === "empty"
                    ? {
                        ...revenueFixture,
                        chart_data: [],
                        summary: revenueFixture.summary,
                      }
                    : revenueFixture,
              }),
            );
          if (url.pathname.includes("/packages/performance"))
            return response.end(
              JSON.stringify({
                status: "success",
                data:
                  mode === "empty"
                    ? []
                    : mode === "finance-shrink"
                      ? performanceFixture.slice(0, 5)
                      : performanceFixture,
              }),
            );
          response.end(
            JSON.stringify({
              data: [],
              results: [],
              count: 0,
              pagination: { count: 0, num_pages: 0 },
            }),
          );
        });
      },
    },
  ],
});
let browser;
const base = "http://127.0.0.1:5193";
async function open(role, width = 1440, scenario = "success") {
  mode = scenario;
  sequence = 0;
  const context = await browser.newContext({
    viewport: { width, height: width < 600 ? 812 : 1000 },
    reducedMotion: "reduce",
  });
  contexts.push(context);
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
  await context.route("**/*", (route) =>
    route.request().url().startsWith(base) ? route.continue() : route.abort(),
  );
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", (error) => errors.push(error.message));
  const response =
    scenario === "slow"
      ? null
      : page.waitForResponse(
          (r) =>
            new URL(r.url()).pathname.replace(/\/$/, "") ===
            "/api/v1/admin/reports/dashboard",
          { timeout: 60000 },
        );
  await Promise.all([
    page.goto(base + "/admin/dashboard", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    }),
    ...(response ? [response] : []),
  ]);
  return page;
}
async function check(name, run) {
  if (
    process.env.DASHBOARD_QA_CASE &&
    !name.includes(process.env.DASHBOARD_QA_CASE)
  )
    return;
  try {
    await run();
    results.push({ name, status: "PASS" });
    console.log("PASS " + name);
  } catch (error) {
    results.push({ name, status: "FAIL", error: String(error).slice(0, 1000) });
    console.log("FAIL " + name + ": " + String(error).split("\n")[0]);
  }
}
try {
  await mkdir(output, { recursive: true });
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    ...(process.env.BROWSER_EXECUTABLE_PATH
      ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH }
      : {}),
  });
  await check(
    "Staff uses backend summary counts without removed priority cards or financial estimates",
    async () => {
      const page = await open("staff");
      await page
        .getByRole("heading", { name: /Pusat Informasi|Dashboard Operasional/ })
        .first()
        .waitFor();
      await page.waitForFunction(
        () => !document.body.textContent.includes("Memuat dashboard"),
      );
      for (const [label, value] of [
        ["Total Jamaah", "731"],
        ["Bus Aktif", "4"],
        ["Paket Aktif", "3"],
        ["Total Batal", "4"],
      ]) {
        assert.ok(
          (
            await page
              .getByTestId("dashboard-summary-card")
              .filter({ hasText: label })
              .innerText()
          ).includes(value),
        );
      }
      assert.ok(await page.getByText("731", { exact: true }).count());
      const cardDisplay = await page
        .getByTestId("dashboard-summary-card")
        .first()
        .evaluate((element) => getComputedStyle(element).display);
      assert.equal(
        cardDisplay,
        "block",
        "Summary contents must stack vertically",
      );
      assert.equal(await page.getByTestId("dashboard-priority").count(), 0);
      const refreshContrast = await page
        .getByRole("button", { name: "Segarkan Data", exact: true })
        .evaluate((element) => {
          const style = getComputedStyle(element);
          const luminance = (color) => {
            const channels = color
              .match(/[\d.]+/g)
              .slice(0, 3)
              .map((value) => Number(value) / 255)
              .map((value) =>
                value <= 0.04045
                  ? value / 12.92
                  : ((value + 0.055) / 1.055) ** 2.4,
              );
            return (
              channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
            );
          };
          const light = luminance(style.color),
            dark = luminance(style.backgroundColor);
          return (
            (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05)
          );
        });
      assert.ok(
        refreshContrast >= 4.5,
        "Refresh text must contrast with its actual button background",
      );
      assert.equal(await page.getByTestId("dashboard-finance").count(), 0);
      assert.equal(await page.getByText(/10\.950\.000|3\.200\.000/).count(), 0);
      assert.ok(
        !requests
          .filter((r) => r.role === "staff")
          .some((r) =>
            /reports\/(revenue|packages\/performance)|payment-summary|\/invoice\//.test(
              r.path,
            ),
          ),
        "no financial/report/invoice-list fallback requests for Staff",
      );
      await page.screenshot({
        path: output + "/staff-desktop.png",
        fullPage: true,
      });
    },
  );
  if (process.env.DASHBOARD_QA_RED !== "1") {
    await check(
      "Both roles get operational sections, quick actions, correct package detail and busless state",
      async () => {
        for (const role of ["staff", "admin"]) {
          const page = await open(role);
          await page
            .getByRole("heading", {
              name: "Keberangkatan Terdekat",
              exact: true,
            })
            .waitFor();
          for (const label of [
            "Ringkasan Paket",
            "Aktivitas Operasional Terbaru",
            "Aksi Cepat",
          ])
            assert.ok(
              await page
                .getByRole("heading", { name: label, exact: true })
                .count(),
            );
          assert.equal(await page.getByRole("region", { name: "Ringkasan Operasional", exact: true }).count(), 1);
          const summary = page.getByTestId("dashboard-summary-card");
          assert.equal(await summary.count(), role === "admin" ? 6 : 4);
          for (const [label, value] of [["Total Jamaah", "731"], ["Paket Aktif", "3"], ["Bus Aktif", "4"]])
            assert.ok((await summary.filter({ hasText: label }).innerText()).includes(value));
          const monitoring = page.getByRole("heading", { name: "Monitoring Jamaah per Layanan", exact: true }).locator("..");
          assert.match(await monitoring.innerText(), /20/);
          await monitoring.getByRole("button", { name: "Visa Only", exact: true }).click();
          assert.match(await monitoring.innerText(), /7/);
          await page.getByText("Jamaah Visa", { exact: true }).waitFor();
          for (const label of [
            "Kelola Jamaah",
            "Verifikasi Pembayaran",
            "Jadwal Keberangkatan",
            "Kelola Bus",
            "Cek Invoice",
          ])
            assert.equal(
              await page
                .getByTestId("dashboard-quick-actions")
                .getByRole("link", { name: label, exact: true })
                .count(),
              1,
            );
          const departures = page.getByTestId("dashboard-departures");
          assert.ok((await departures.innerText()).includes("31 / 68 kursi"));
          assert.ok(
            (await departures.innerText()).includes("5 sudah check-in"),
          );
          assert.ok(
            (await departures.innerText()).includes("24 belum check-in"),
          );
          const busless = departures
            .locator("article")
            .filter({ hasText: "Visa Tanpa Bus" });
          assert.ok((await busless.innerText()).includes("Tanpa bus aktif"));
          assert.ok(!(await busless.innerText()).includes("check-in"));
          assert.equal(
            await departures
              .getByRole("link", {
                name: "Buka detail Paket Keberangkatan Hari Ini",
                exact: true,
              })
              .getAttribute("href"),
            "/admin/departures/12",
          );
        }
      },
    );
    await check(
      "Quick action links emit existing target route/filter contract",
      async () => {
        const page = await open("admin");
        await page.getByTestId("dashboard-summary-card").first().waitFor();
        assert.equal(
          await page
            .getByTestId("dashboard-quick-actions")
            .getByRole("link", { name: "Kelola Jamaah", exact: true })
            .getAttribute("href"),
          "/admin/customers",
        );
        assert.equal(
          await page
            .getByTestId("dashboard-quick-actions")
            .getByRole("link", { name: "Verifikasi Pembayaran", exact: true })
            .getAttribute("href"),
          "/admin/payments?status=pending",
        );
        assert.equal(
          await page
            .getByTestId("dashboard-quick-actions")
            .getByRole("link", { name: "Jadwal Keberangkatan", exact: true })
            .getAttribute("href"),
          "/admin/departures",
        );
      },
    );
    await check(
      "Super Admin retains finance and period/service-type controls",
      async () => {
        const page = await open("admin");
        const finance = page.getByTestId("dashboard-finance");
        await finance.getByText("Paket Finansial", { exact: true }).waitFor();
        for (const label of [
          "Tren Pendapatan Keuangan",
          "Metode Pembayaran",
          "Pendapatan per Paket",
        ])
          assert.ok((await finance.innerText()).includes(label));
        for (const [label, value] of [["Pendapatan Bulanan IDR", "3.200.000"], ["Pendapatan Bulanan SAR", "100,25"]])
          assert.ok((await page.getByTestId("dashboard-summary-card").filter({ hasText: label }).innerText()).includes(value));
        await finance.getByRole("button", { name: "SAR", exact: true }).click();
        await finance.getByText("SAR 100,25", { exact: true }).first().waitFor();
        await finance
          .getByRole("button", { name: "Selanjutnya", exact: true })
          .click();
        await finance.getByText("Paket Finansial 6", { exact: true }).waitFor();
        assert.equal(
          await finance.getByText("Paket Finansial", { exact: true }).count(),
          0,
        );
        await finance
          .getByRole("button", { name: "Sebelumnya", exact: true })
          .click();
        await finance.getByText("Paket Finansial", { exact: true }).waitFor();
        await finance
          .getByRole("button", { name: "Selanjutnya", exact: true })
          .click();
        const weekly = page.waitForResponse(
          (r) =>
            r.url().includes("revenue/") && r.url().includes("period=weekly"),
        );
        await finance
          .getByRole("button", { name: "Minggu", exact: true })
          .click();
        await weekly;
        const visa = page.waitForResponse(
          (r) =>
            r.url().includes("performance/") &&
            r.url().includes("service_type=visa_only"),
        );
        await finance
          .getByRole("button", { name: "Visa Only", exact: true })
          .click();
        await visa;
        await finance.getByText("Paket Finansial", { exact: true }).waitFor();
        assert.ok((await finance.innerText()).includes("Halaman 1 dari 2"));
        await page.screenshot({
          path: output + "/admin-desktop.png",
          fullPage: true,
        });
      },
    );
    await check(
      "Loading never shows zero-success cards; refresh updates last-success timestamp",
      async () => {
        const page = await open("staff", 1440, "slow");
        await page
          .getByText("Memuat dashboard operasional…", { exact: true })
          .waitFor();
        assert.equal(await page.getByTestId("dashboard-priority").count(), 0);
        mode = "success";
        releaseSlow();
        await page.getByTestId("dashboard-updated").waitFor();
        const before = await page
          .getByTestId("dashboard-updated")
          .getAttribute("datetime");
        await page
          .getByRole("button", { name: "Segarkan Data", exact: true })
          .click();
        await page.waitForFunction(
          (value) =>
            document
              .querySelector('[data-testid="dashboard-updated"]')
              ?.getAttribute("datetime") !== value,
          before,
        );
        assert.ok(
          Date.parse(
            await page
              .getByTestId("dashboard-updated")
              .getAttribute("datetime"),
          ) > Date.parse(before),
        );
      },
    );
    await check(
      "Empty response uses valid zero counts and informative empty lists",
      async () => {
        for (const role of ["staff", "admin"]) {
          const page = await open(role, 375, "empty");
          await page
            .getByText("Belum ada keberangkatan dalam 7 hari.", { exact: true })
            .waitFor();
          assert.ok(
            await page
              .getByText("Belum ada paket aktif.", { exact: true })
              .count(),
          );
          assert.ok(
            await page
              .getByText("Belum ada aktivitas operasional.", { exact: true })
              .count(),
          );
          assert.equal(await page.getByTestId("dashboard-summary-card").count(), role === "admin" ? 6 : 4);
          await page.screenshot({
            path: output + `/empty-${role}-mobile.png`,
            fullPage: true,
          });
          if (role === "admin")
            await page
              .getByText("Belum ada data pendapatan paket.", { exact: true })
              .waitFor();
        }
      },
    );
    await check(
      "Failed initial load shows error/retry, not false-zero success; retry recovers",
      async () => {
        const page = await open("staff", 1440, "error");
        await page
          .getByRole("alert")
          .filter({ hasText: "Dashboard belum dapat dimuat" })
          .waitFor();
        assert.equal(await page.getByTestId("dashboard-priority").count(), 0);
        assert.equal(await page.getByTestId("dashboard-updated").count(), 0);
        mode = "success";
        await page
          .getByRole("button", { name: "Coba Lagi", exact: true })
          .click();
        await page.getByTestId("dashboard-updated").waitFor();
        mode = "error";
        const stamp = await page
          .getByTestId("dashboard-updated")
          .getAttribute("datetime");
        await page
          .getByRole("button", { name: "Segarkan Data", exact: true })
          .click();
        await page
          .getByRole("alert")
          .filter({ hasText: "Dashboard belum dapat dimuat" })
          .waitFor();
        assert.equal(
          await page.getByTestId("dashboard-updated").getAttribute("datetime"),
          stamp,
        );
        assert.ok(await page.getByText(/Data terakhir/).count());
        await page.screenshot({
          path: output + "/refresh-error.png",
          fullPage: true,
        });
      },
    );
    await check(
      "Malformed response and 403 show recoverable error, not fabricated counters",
      async () => {
        for (const scenario of ["malformed", "forbidden"]) {
          const page = await open("staff", 375, scenario);
          await page.getByRole("alert").waitFor();
          assert.equal(await page.getByTestId("dashboard-priority").count(), 0);
          assert.ok(
            await page
              .getByRole("button", { name: "Coba Lagi", exact: true })
              .count(),
          );
        }
      },
    );
    await check(
      "Desktop/tablet/mobile/landscape keep dashboard and actions inside viewport",
      async () => {
        for (const role of ["staff", "admin"])
          for (const width of [375, 812, 1024, 1440, 1920]) {
            const page = await open(role, width);
            await page.getByTestId("dashboard-updated").waitFor();
            assert.equal(
              await page.evaluate(
                () => document.documentElement.scrollWidth > innerWidth,
              ),
              false,
              `${role} ${width}px overflow`,
            );
            if (width === 1920) {
              await page
                .getByRole("button", { name: "Tutup sidebar", exact: true })
                .click();
              const aligned = await page
                .getByTestId("dashboard-root")
                .evaluate((element) => {
                  const container = element.parentElement;
                  return (
                    Math.abs(
                      element.getBoundingClientRect().left -
                        container.getBoundingClientRect().left -
                        parseFloat(getComputedStyle(container).paddingLeft),
                    ) < 2
                  );
                });
              assert.ok(
                aligned,
                "Collapsed dashboard stays aligned to the left content gutter",
              );
            }
            if (width === 375)
              await page.screenshot({
                path: `${output}/${role}-mobile.png`,
                fullPage: true,
              });
          }
      },
    );
    await check(
      "Admin finance failures have independent retry without losing operational data",
      async () => {
        const page = await open("admin", 1440, "finance-error");
        const finance = page.getByTestId("dashboard-finance");
        await finance
          .getByRole("button", { name: "Coba Lagi Grafik", exact: true })
          .waitFor();
        await finance
          .getByRole("button", {
            name: "Coba Lagi Pendapatan Paket",
            exact: true,
          })
          .waitFor();
        assert.equal(await page.getByTestId("dashboard-summary-card").count(), 6);
        mode = "success";
        await finance
          .getByRole("button", { name: "Coba Lagi Grafik", exact: true })
          .click();
        await finance.getByText("Lihat data grafik", { exact: true }).waitFor();
        await finance
          .getByRole("button", {
            name: "Coba Lagi Pendapatan Paket",
            exact: true,
          })
          .click();
        await finance.getByText("Paket Finansial", { exact: true }).waitFor();
      },
    );
    await check(
      "Staff payment action reaches existing guard; invoice/refund links remain available",
      async () => {
        const page = await open("staff");
        await page.getByTestId("dashboard-updated").waitFor();
        assert.equal(
          await page
            .getByRole("link", { name: "Refund", exact: true })
            .getAttribute("href"),
          "/admin/refunds",
        );
        assert.equal(
          await page
            .getByTestId("dashboard-quick-actions")
            .getByRole("link", { name: "Cek Invoice", exact: true })
            .getAttribute("href"),
          "/admin/invoices",
        );
        await page
          .getByTestId("dashboard-quick-actions")
          .getByRole("link", { name: "Verifikasi Pembayaran", exact: true })
          .click();
        await page.waitForURL(base + "/admin/payments?status=pending");
        await page.getByRole("heading", { name: "Pembayaran", exact: true }).waitFor();
      },
    );
    await check(
      "Dark theme keeps readable headings and vertical cards",
      async () => {
        const page = await open("staff", 375);
        await page.getByTestId("dashboard-updated").waitFor();
        await page.evaluate(() =>
          document.documentElement.classList.add("dark"),
        );
        assert.equal(
          await page
            .getByTestId("dashboard-summary-card")
            .first()
            .evaluate((element) => getComputedStyle(element).display),
          "block",
        );
        await page.screenshot({
          path: output + "/staff-mobile-dark.png",
          fullPage: true,
        });
      },
    );
    await check(
      "Finance pagination remains usable when refresh returns fewer packages",
      async () => {
        const page = await open("admin");
        const finance = page.getByTestId("dashboard-finance");
        await finance.getByText("Paket Finansial", { exact: true }).waitFor();
        await finance
          .getByRole("button", { name: "Selanjutnya", exact: true })
          .click();
        await finance.getByText("Paket Finansial 6", { exact: true }).waitFor();
        mode = "finance-shrink";
        const response = page.waitForResponse((r) =>
          r.url().includes("performance/"),
        );
        await page
          .getByRole("button", { name: "Segarkan Data", exact: true })
          .click();
        await response;
        await page.waitForFunction(
          () => !document.body.textContent.includes("Memuat pendapatan paket"),
        );
        assert.equal(
          await finance.getByText("Paket Finansial", { exact: true }).count(),
          1,
          "valid first-page results must remain visible after page 2 disappears",
        );
      },
    );
    await check("No client rendering errors", async () =>
      assert.deepEqual(errors, []),
    );
  }
} finally {
  for (const context of contexts) await context.close();
  if (browser) await browser.close();
  await server.close();
  await writeFile(
    output + "/browser-results.json",
    JSON.stringify(
      {
        transport:
          "Real frontend and HTTP boundary fixtures (not a live backend claim)",
        results,
        requests,
        errors,
      },
      null,
      2,
    ),
  );
}
if (results.some((row) => row.status !== "PASS")) process.exitCode = 1;
if (results.length === 0) throw new Error("No dashboard QA case matched");

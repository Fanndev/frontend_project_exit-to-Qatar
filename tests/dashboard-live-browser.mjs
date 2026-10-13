import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createServer } from "vite";
import path from "node:path";

const root = process.env.DASHBOARD_QA_ROOT;
if (!root || !path.basename(root).startsWith("exit-accounts-qa-dashboard-"))
  throw new Error("Dedicated dashboard QA fixtures required");
const backend = process.env.DASHBOARD_QA_SERVER || "http://127.0.0.1:18001";
if (!backend.startsWith("http://127.0.0.1:"))
  throw new Error("Never target a production backend");
const fixtures = JSON.parse(
  await readFile(path.join(root, "dashboard-fixtures.json"), "utf8"),
);
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const output = "docs/qa/dashboard-operasional";
const results = [],
  requests = [];
let actor = "",
  browser;
function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        ["access", "password", "refresh", "token"].includes(key)
          ? "<redacted>"
          : redact(entry),
      ]),
    );
  return value;
}
const server = await createServer({
  server: { host: "127.0.0.1", port: 5194, strictPort: true },
  plugins: [
    {
      name: "isolated-live-dashboard",
      configureServer(vite) {
        vite.middlewares.use(async (request, response, next) => {
          const url = new URL(request.url, "http://127.0.0.1");
          if (!url.pathname.startsWith("/api/")) return next();
          if (
            !url.pathname.startsWith("/api/v1/accounts/") &&
            !url.pathname.startsWith("/api/v1/admin/reports/")
          ) {
            response.setHeader("Content-Type", "application/json");
            return response.end('{"data":[],"count":0}');
          }
          let body = "";
          for await (const chunk of request) body += chunk;
          const upstream = await fetch(backend + url.pathname + url.search, {
            method: request.method,
            headers: {
              "Content-Type": "application/json",
              ...(request.headers.authorization
                ? { Authorization: request.headers.authorization }
                : {}),
            },
            ...(body ? { body } : {}),
          });
          const content = await upstream.text();
          let data;
          try {
            data = JSON.parse(content);
          } catch {
            data = { contentType: upstream.headers.get("content-type") };
          }
          requests.push({
            actor,
            method: request.method,
            path: url.pathname + url.search,
            status: upstream.status,
            response: redact(data),
          });
          response.statusCode = upstream.status;
          response.setHeader(
            "Content-Type",
            upstream.headers.get("content-type") || "application/json",
          );
          response.end(content);
        });
      },
    },
  ],
});
try {
  await mkdir(output, { recursive: true });
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    ...(process.env.BROWSER_EXECUTABLE_PATH
      ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH }
      : {}),
  });
  for (const role of ["staff", "admin"]) {
    actor = role;
    const context = await browser.newContext({
      viewport: { width: role === "staff" ? 375 : 1440, height: 1000 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    await context.route("**/*", (route) =>
      route.request().url().startsWith("http://127.0.0.1:5194")
        ? route.continue()
        : route.abort(),
    );
    await page.goto("http://127.0.0.1:5194/admin/login", {
      waitUntil: "domcontentloaded",
    });
    await page.getByLabel("Username", { exact: true }).fill(fixtures[role]);
    await page.getByLabel("Password", { exact: true }).fill(fixtures.password);
    await page
      .getByRole("button", { name: "Masuk ke Dashboard", exact: true })
      .click();
    await page.getByTestId("dashboard-updated").waitFor();
    const counts = [];
    for (const label of [
      "Jamaah menunggu approval",
      "Bukti pembayaran menunggu verifikasi",
      "Keberangkatan dalam 7 hari",
      "Jamaah check-in hari ini",
    ])
      counts.push(
        await page
          .getByTestId("dashboard-priority")
          .filter({ hasText: label })
          .locator("p")
          .first()
          .innerText(),
      );
    assert.deepEqual(counts, ["1", "1", "2", "1"]);
    assert.equal(
      await page
        .getByTestId("dashboard-departures")
        .getByRole("link", {
          name: "Buka detail QA Keberangkatan Hari Ini",
          exact: true,
        })
        .getAttribute("href"),
      `/admin/departures/${fixtures.package_id}`,
    );
    assert.ok(
      (await page.getByTestId("dashboard-departures").innerText()).includes(
        "3 / 20 kursi",
      ),
    );
    assert.ok(
      (await page.getByTestId("dashboard-departures").innerText()).includes(
        "Tanpa bus aktif",
      ),
    );
    if (role === "staff") {
      assert.equal(await page.getByTestId("dashboard-finance").count(), 0);
      assert.ok(
        !requests
          .filter((row) => row.actor === "staff")
          .some((row) =>
            /reports\/(revenue|packages\/performance)/.test(row.path),
          ),
      );
    } else {
      const finance = page.getByTestId("dashboard-finance");
      await finance.getByText("QA Visa Tanpa Bus", { exact: true }).waitFor();
      await finance.getByText("Lihat data grafik", { exact: true }).waitFor();
      assert.ok(
        (await finance.innerText()).includes("100.000"),
        "Admin finance uses the real confirmed payment amount",
      );
    }
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    await page.screenshot({
      path: output + `/live-${role}.png`,
      fullPage: true,
    });
    results.push({
      role,
      status: "PASS",
      counts,
      viewport: role === "staff" ? 375 : 1440,
    });
    console.log(`PASS real PostgreSQL dashboard ${role}`);
    await context.close();
  }
} finally {
  if (browser) await browser.close();
  await server.close();
  await writeFile(
    output + "/live-browser-results.json",
    JSON.stringify(
      {
        transport:
          "Real Django account/report HTTP responses; unrelated business APIs fixture-only",
        database: fixtures.database,
        postgresql: fixtures.postgresql,
        results,
        requests,
      },
      null,
      2,
    ),
  );
}

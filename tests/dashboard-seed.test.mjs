import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

test("dashboard preview seed writes reproducible synthetic data without a database", async () => {
  const output = path.join(await mkdtemp(path.join(tmpdir(), "exit-dashboard-seed-")), "seed.json");
  const run = () => spawnSync(process.execPath, ["scripts/seed-dashboard-demo.mjs", "--date", "2026-10-12", "--output", output], { encoding: "utf8", env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot } });
  const first = run();
  assert.equal(first.status, 0, first.stderr);
  const firstBytes = await readFile(output, "utf8");
  const data = JSON.parse(firstBytes);
  assert.equal(data.source, "synthetic-dashboard-preview");
  assert.equal(data.operational.operational_summary.total_jamaah, 1800);
  assert.equal(data.cancelledCount, 55);
  assert.equal(data.monitoring.stayCounts.reduce((a, b) => a + b, 0), 617);
  assert.equal(data.residents.length, 617);
  assert.equal(data.residents.filter(row => row.stayDays >= 31 && row.stayDays <= 60).length, 278);
  assert.equal(data.residents.filter(row => row.stayDays >= 91).length, 3);
  assert.ok(data.departed.buses <= data.operational.operational_summary.active_buses);
  assert.ok(data.departed.packages <= data.operational.operational_summary.active_packages);
  const departed = data.operational.active_packages.filter(item => item.package_stage === "in_journey");
  assert.equal(departed.length, data.departed.packages);
  assert.equal(departed.reduce((total, item) => total + item.active_bus_count, 0), data.departed.buses);
  assert.equal(data.monitoring.services.reduce((a, b) => a + b.jamaahCount, 0), 1800);
  assert.ok(data.operational.upcoming_departures.length > 0);
  assert.equal(data.operational.active_packages.length, data.operational.operational_summary.active_packages);
  assert.equal(data.operational.active_packages.reduce((a, b) => a + b.active_bus_count, 0), data.operational.operational_summary.active_buses);
  assert.ok(data.financial.kpi.revenue_this_month.value > 0);
  assert.equal(data.monitoring.visaCountdown[0].remainingDays, -3);
  assert.equal(data.monitoring.visaCountdown[1].remainingDays, 0);
  assert.ok(data.tasks.some(task => task.message.includes("4 juta menjadi 5 juta")));
  assert.equal(run().status, 0);
  assert.equal(await readFile(output, "utf8"), firstBytes);
});

test("seeder rejects invalid calendar dates instead of generating misleading timelines", () => {
  const invalid = spawnSync(process.execPath, ["scripts/seed-dashboard-demo.mjs", "--date", "2026-02-30"], { encoding: "utf8" });
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /Tanggal seed tidak valid/);
});

test("demo payload cannot activate in production or normal dev; role mismatch also ignores it", async () => {
  const require = createRequire(import.meta.url);
  const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
  const originalWindow = globalThis.window;
  globalThis.window = { __DASHBOARD_PREVIEW__: { actorRole: "admin", cancelledCount: 55 } };
  try {
    for (const [dev, flag, allowed] of [[false, "true", false], [true, "false", false], [true, "true", true]]) {
      const result = await build({ entryPoints: ["src/features/admin-dashboard/dashboardPreview.ts"], bundle: true, write: false, platform: "node", format: "esm", define: { "import.meta.env.DEV": JSON.stringify(dev), "import.meta.env.VITE_DASHBOARD_PREVIEW": JSON.stringify(flag) } });
      const module = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`);
      assert.equal(module.getDashboardPreview("admin")?.cancelledCount ?? null, allowed ? 55 : null);
      assert.equal(module.getDashboardPreview("staff"), null);
    }
  } finally { if (originalWindow === undefined) delete globalThis.window; else globalThis.window = originalWindow; }
});

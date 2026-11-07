import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import {
  operationalFixture,
  financeFixture,
  revenueFixture,
  performanceFixture,
  emptyOperationalFixture,
} from "./dashboard-fixtures.mjs";

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const bundle = await build({
  entryPoints: ["src/features/admin-dashboard/dashboardData.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
});
const {
  readDashboardSnapshot,
  readRevenueReport,
  readPackagePerformance,
  departureDetail,
} = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`
);
const response = () => ({
  status: "success",
  data: structuredClone(operationalFixture),
});

test("backend counters remain authoritative even when KPI/page counts differ", () => {
  const { operational } = readDashboardSnapshot(response(), "staff");
  assert.deepEqual(operational.priority, {
    pending_approval: 11,
    pending_payment_verification: 7,
    departures_next_7_days: 2,
    checked_in_today: 5,
  });
  assert.deepEqual(operational.operational_summary, {
    total_jamaah: 731,
    active_packages: 3,
    active_buses: 4,
  });
  assert.equal(operational.cancelled_count, 4);
  assert.deepEqual(operational.monitoring.stayCounts, [2, 1, 0, 0, 0, 0]);
  assert.equal(operational.monitoring.visaCountdown[0].remainingDays, 5);
});
test("Staff snapshot never retains financial fields, rankings, or financial activities", () => {
  const input = response();
  Object.assign(input.data.kpi, structuredClone(financeFixture));
  input.data.payment_distribution = { by_currency: { IDR: [{ method: "Bank Transfer", percentage: 100 }], SAR: [] }, unresolved_count: 1 };
  input.data.upcoming_departures[0].revenue = 987654321;
  input.data.active_packages[0].profit = 987654321;
  input.data.operational_activity.push({
    ...input.data.operational_activity[0],
    id: "finance",
    type: "finance",
    message: "Rp 987654321",
  });
  const snapshot = readDashboardSnapshot(input, "staff");
  assert.equal(snapshot.financial, null);
  assert.ok(!JSON.stringify(snapshot).includes("987654321"));
  assert.ok(!Object.hasOwn(snapshot.operational, "kpi"));
  assert.ok(!Object.hasOwn(snapshot.operational, "payment_distribution"));
});
test("true empty response keeps legitimate zero counts and empty arrays", () => {
  const snapshot = readDashboardSnapshot(
    { status: "success", data: emptyOperationalFixture() },
    "staff",
  );
  assert.equal(snapshot.operational.priority.checked_in_today, 0);
  assert.equal(snapshot.operational.operational_summary.total_jamaah, 0);
  assert.deepEqual(snapshot.operational.upcoming_departures, []);
});
test("missing, invalid and failed counters throw instead of silently becoming zero", () => {
  for (const value of [undefined, null, -1, 1.5, "5", NaN]) {
    const input = response();
    input.data.priority.checked_in_today = value;
    assert.throws(() => readDashboardSnapshot(input, "staff"));
  }
  assert.throws(() =>
    readDashboardSnapshot(
      { status: "error", data: operationalFixture },
      "staff",
    ),
  );
  const input = response();
  input.data.last_updated = "not-a-time";
  assert.throws(() => readDashboardSnapshot(input, "staff"));
  const monitoring = response();
  monitoring.data.monitoring.stayCounts = [2, -1];
  assert.throws(() => readDashboardSnapshot(monitoring, "staff"));
});
test("today-only check-in fields are copied only when server supplies both; busless stays null", () => {
  const snapshot = readDashboardSnapshot(response(), "staff");
  assert.equal(snapshot.operational.upcoming_departures[0].checked_in, 5);
  assert.equal(
    snapshot.operational.upcoming_departures[1].seats_capacity,
    null,
  );
  assert.ok(
    !Object.hasOwn(snapshot.operational.upcoming_departures[1], "checked_in"),
  );
  const input = response();
  delete input.data.upcoming_departures[0].not_checked_in;
  assert.throws(() => readDashboardSnapshot(input, "staff"));
});
test("incomplete seat pair is rejected rather than inventing capacity", () => {
  const input = response();
  input.data.upcoming_departures[1].seats_occupied = 0;
  assert.throws(() => readDashboardSnapshot(input, "staff"));
});
test("Admin retains supplied finance while absent finance does not block operations", () => {
  const input = response();
  Object.assign(input.data.kpi, structuredClone(financeFixture));
  input.data.payment_distribution = { by_currency: { IDR: [{ method: "Bank Transfer", percentage: 100 }], SAR: [] }, unresolved_count: 1 };
  assert.equal(
    readDashboardSnapshot(input, "admin").financial.total_revenue.IDR.value,
    "10950000.00",
  );
  assert.equal(readDashboardSnapshot(input, "admin").financial.total_revenue.SAR.value, "100.25");
  input.data.kpi.total_revenue.by_currency.IDR.value = "invalid";
  assert.throws(() => readDashboardSnapshot(input, "admin"));
  assert.equal(readDashboardSnapshot(response(), "admin").financial, null);
});
test("financial reports follow existing contract and accept a valid empty chart", () => {
  assert.equal(
    readRevenueReport({ status: "success", data: revenueFixture }).summary
      .IDR.total_period,
    "3200000.00",
  );
  assert.deepEqual(
    readRevenueReport({
      status: "success",
      data: { ...revenueFixture, chart_data: [] },
    }).chart_data,
    [],
  );
  assert.equal(
    readPackagePerformance({ status: "success", data: performanceFixture })[0]
      .by_currency.IDR.value,
    "10950000.00",
  );
  assert.throws(() => readPackagePerformance({ status: "error", data: [] }));
});
test("selected package identity forms the existing departure detail route safely", () => {
  assert.equal(departureDetail(12), "/admin/departures/12");
  assert.equal(departureDetail("a/b"), "/admin/departures/a%2Fb");
});

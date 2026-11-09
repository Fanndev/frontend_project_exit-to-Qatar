import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const result = await build({
  entryPoints: ["src/utils/guestTracker.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
});
const wrapper = { exports: {} };
new Function("module", "exports", result.outputFiles[0].text)(
  wrapper,
  wrapper.exports,
);
const { trackerCountdown, trackerStageProgress } = wrapper.exports;
const DAY = 86400000;
const start = Date.parse("2026-10-30T10:00:00Z");
const completed = {
  service_type: "full_package",
  package_stage: "journey_completed",
  departure_information_stage: "journey_completed",
  departure_completed_at: "2026-10-30T10:00:00Z",
  duration_of_stay_ends_at: "2027-01-28T10:00:00Z",
  visa_expiry_date: "2027-02-28",
  tracking_timezone: "Asia/Riyadh",
};

test("completed package starts its existing server period at 90 days and decreases without resetting on lookup", () => {
  const first = trackerCountdown(completed, start);
  assert.equal(first.kind, "stay");
  assert.equal(first.remaining, 90);
  assert.equal(first.total, 90);
  assert.equal(trackerCountdown(completed, start + DAY).remaining, 89);
  assert.equal(
    trackerCountdown({ ...completed }, start + 30 * DAY).remaining,
    60,
  );
  assert.equal(trackerCountdown(completed, start + 500).remaining, 90);
});
test("countdown changes to warning, urgent and expired at the correct boundaries", () => {
  for (const [elapsed, tone] of [
    [59, "safe"],
    [60, "warning"],
    [76, "urgent"],
    [80, "urgent"],
    [83, "critical"],
    [89, "critical"],
    [90, "expired"],
    [92, "expired"],
  ]) {
    const value = trackerCountdown(completed, start + elapsed * DAY);
    assert.equal(value.tone, tone);
    assert.ok(value.percent >= 0 && value.percent <= 100);
  }
});
test("completed historical records without timestamps never invent 90 days from today or departure", () => {
  const result = trackerCountdown(
    {
      service_type: "full_package",
      package_stage: "journey_completed",
      departure_date: "2026-10-01",
    },
    start,
  );
  assert.equal(result.kind, "unavailable");
  assert.equal(result.remaining, null);
});
test("invalid or offset-free completion dates are not used as a stay period", () => {
  for (const patch of [
    { departure_completed_at: "2026-02-30T12:00:00Z" },
    { duration_of_stay_ends_at: "2026-10-29T12:00:00Z" },
    { duration_of_stay_ends_at: "2027-01-28T10:00:00" },
  ])
    assert.equal(
      trackerCountdown(
        { ...completed, visa_expiry_date: null, ...patch },
        start,
      ).kind,
      "unavailable",
    );
});
test("visa date-only expiry uses the declared timezone, keeps the last day distinct, and updates daily", () => {
  const data = {
    service_type: "visa_only",
    visa_expiry_date: "2026-10-31",
    tracking_timezone: "Asia/Riyadh",
  };
  const withoutStart = trackerCountdown(
    data,
    Date.parse("2026-08-01T12:00:00Z"),
  );
  assert.equal(withoutStart.total, null);
  assert.doesNotMatch(withoutStart.description, /dari (?:total )?0 hari/);
  assert.equal(
    trackerCountdown(data, Date.parse("2026-10-30T20:59:00Z")).remaining,
    1,
  );
  const lastDay = trackerCountdown(data, Date.parse("2026-10-30T21:00:00Z"));
  assert.equal(lastDay.remaining, 0);
  assert.equal(lastDay.tone, "today");
  assert.equal(
    trackerCountdown(data, Date.parse("2026-10-31T21:00:00Z")).tone,
    "expired",
  );
});
test("departure states distinguish upcoming, today and past schedules without claiming a completed trip", () => {
  const data = {
    service_type: "full_package",
    package_stage: "preparation",
    scheduled_departure_date: "2026-10-31",
    tracking_timezone: "Asia/Riyadh",
  };
  assert.equal(trackerCountdown(data, start).kind, "departure");
  assert.equal(trackerCountdown(data, start).remaining, 1);
  assert.equal(trackerCountdown(data, start + DAY).remaining, 0);
  assert.equal(trackerCountdown(data, start + 2 * DAY).remaining, -1);
  assert.match(trackerCountdown({ ...data, status: "pending_approval", scheduled_departure_date: "2026-12-31" }, start).description, /menunggu persetujuan admin/i);
});
test("tracker identity distinguishes registration approval from invoice payment", async () => {
  const { default: GuestTrackerOverview } = await views();
  const html = renderToStaticMarkup(React.createElement(GuestTrackerOverview, {
    data: { id: 1, full_name: "Jamaah Uji", service_type: "full_package", status: "pending_approval", invoice_status: "pending" },
    passport: "TEST12345",
    onRefresh: () => {}, onBack: () => {}, onEdit: () => {}, onPhotos: () => {},
  }));
  assert.match(html, /Pendaftaran: Menunggu Persetujuan/);
  assert.match(html, /Pembayaran: Belum dibayar/);
  assert.doesNotMatch(html, /Pendaftaran: Terdaftar/);
});
test("cancelled registrations do not show an active stay and unknown stages never appear completed", () => {
  assert.equal(
    trackerCountdown({ ...completed, status: "cancelled" }, start).kind,
    "inactive",
  );
  assert.equal(
    trackerStageProgress({
      service_type: "full_package",
      package_stage: "unexpected",
    }).current,
    -1,
  );
  assert.equal(trackerStageProgress({ ...completed, hayya_verified_at: "2026-11-06T08:00:00Z" }).current, 4);
  assert.equal(
    trackerStageProgress({
      service_type: "visa_only",
      visa_status: "visa_issued",
    }).current,
    5,
  );
});
test("guest progress follows the admin information stage while retaining the separate operational stage", () => {
  const progress = trackerStageProgress({
    service_type: "full_package",
    package_stage: "departure_preparation",
    departure_information_stage: "meeting_point",
    departure_information_stage_display: "Info Titik Kumpul",
  });
  assert.equal(progress.source, "information");
  assert.equal(progress.current, 1);
  assert.equal(progress.stepStates[2], "completed");
  assert.equal(progress.stepStates[1], "active");
  assert.equal(progress.steps[2].label, "Titik Kumpul");
  const completedInformation = trackerStageProgress({
    service_type: "full_package", package_stage: "preparation",
    departure_information_stage: "registration", departure_completed_at: "2026-11-07T08:00:00Z",
    hayya_verified_at: "2026-11-06T08:00:00Z",
  });
  assert.equal(completedInformation.current, 4);
});

test("Hayya verification is completed only after staff records it, independent of the H-2 reminder", () => {
  const reminder = trackerStageProgress({
    service_type: "full_package",
    status: "registered",
    departure_information_stage: "hayya_checklist",
    hayya_verified_at: null,
  });
  assert.equal(reminder.stepStates[1], "active");
  const verified = trackerStageProgress({
    service_type: "full_package",
    status: "registered",
    departure_information_stage: "registration",
    hayya_verified_at: "2026-11-07T08:00:00+00:00",
  });
  assert.equal(verified.stepStates[1], "completed");
  assert.equal(verified.stepStates[2], "active");
  assert.equal(verified.current, 2);
});

const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
async function views() {
  const bundled = await build({
    entryPoints: ["src/components/guest/GuestTrackerOverview.tsx"],
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    external: ["react", "react/jsx-runtime", "react-dom"],
  });
  const component = { exports: {} };
  new Function("require", "module", "exports", bundled.outputFiles[0].text)(
    require,
    component,
    component.exports,
  );
  return component.exports;
}
test("stay warning UI shows the deadline and an actionable message, with an accessible bounded progress bar", async () => {
  const { GuestTrackerCountdownCard } = await views();
  const countdown = trackerCountdown(completed, start + 80 * DAY);
  const html = renderToStaticMarkup(
    React.createElement(GuestTrackerCountdownCard, { countdown }),
  );
  assert.match(html, /10/);
  assert.match(html, /Segera konfirmasikan/);
  assert.match(html, /28 Januari 2027/i);
  assert.match(html, /role="progressbar"/);
  assert.match(html, /aria-valuenow="11"/);
  assert.doesNotMatch(html, /NaN|undefined|Overstay!/);
});
test("completed and unknown progress states are readable without relying on color alone", async () => {
  const { GuestTrackerProgress } = await views();
  const html = renderToStaticMarkup(
    React.createElement(GuestTrackerProgress, { data: { ...completed, hayya_verified_at: "2026-11-06T08:00:00Z" } }),
  );
  assert.match(html, /<ol/);
  assert.doesNotMatch(html, /aria-current="step"/);
  assert.match(html, /5 dari 5/);
  const missing = renderToStaticMarkup(
    React.createElement(GuestTrackerProgress, {
      data: { service_type: "full_package", package_stage: "unknown" },
    }),
  );
  assert.match(missing, /Status tahap belum tersedia/);
  assert.doesNotMatch(missing, /aria-current="step"/);
  const information = renderToStaticMarkup(
    React.createElement(GuestTrackerProgress, {
      data: {
        service_type: "full_package",
        package_stage: "departure_preparation",
        package_stage_display: "Persiapan Keberangkatan",
        departure_information_stage: "meeting_point",
      },
    }),
  );
  assert.match(information, /Tahapan Informasi Keberangkatan/);
  assert.match(information, /Tahap operasional paket:.*Persiapan Keberangkatan/);
});

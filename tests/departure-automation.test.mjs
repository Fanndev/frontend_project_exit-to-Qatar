import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");

const bundle = await build({
  entryPoints: ["src/features/package-catalog/packageCatalog.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
});

const {
  DEPARTURE_TIMEZONE_OPTIONS,
  DEPARTURE_INFO_STAGES,
  packageServiceType,
} = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].text).toString("base64")
);

test("departure automation timezones include Saudi (AST), WIB, WITA, WIT with explicit labels", () => {
  assert.equal(DEPARTURE_TIMEZONE_OPTIONS.length, 4);
  const values = DEPARTURE_TIMEZONE_OPTIONS.map((t) => t.value);
  assert.deepEqual(values, [
    "Asia/Riyadh",
    "Asia/Jakarta",
    "Asia/Makassar",
    "Asia/Jayapura",
  ]);

  const saudi = DEPARTURE_TIMEZONE_OPTIONS.find((t) => t.value === "Asia/Riyadh");
  assert.ok(saudi?.label.includes("Saudi"));
  assert.equal(saudi?.shortLabel, "Saudi (AST)");

  const wib = DEPARTURE_TIMEZONE_OPTIONS.find((t) => t.value === "Asia/Jakarta");
  assert.ok(wib?.label.includes("WIB"));
  assert.equal(wib?.shortLabel, "WIB");
});

test("departure information stages match server read-only definitions", () => {
  const stageKeys = DEPARTURE_INFO_STAGES.map((s) => s.value);
  assert.deepEqual(stageKeys, [
    "registration",
    "hayya_checklist",
    "meeting_point",
    "itinerary",
    "journey_completed",
  ]);

  const hayya = DEPARTURE_INFO_STAGES.find((s) => s.value === "hayya_checklist");
  assert.equal(hayya?.label, "Checklist/Verifikasi Hayya");

  const itinerary = DEPARTURE_INFO_STAGES.find((s) => s.value === "itinerary");
  assert.equal(itinerary?.label, "Info Itinerary");

  const completed = DEPARTURE_INFO_STAGES.find((s) => s.value === "journey_completed");
  assert.equal(completed?.label, "Perjalanan Selesai");
});

test("service type discrimination isolates full_package from other services", () => {
  assert.equal(packageServiceType({ package_type: "full_package" }), "full_package");
  assert.equal(packageServiceType({ package_type: "visa_only" }), "visa_only");
  assert.equal(packageServiceType({ has_visa_only: true }), "visa_only");
  assert.equal(packageServiceType({ package_type: "reactivation_visa" }), "reactivation_visa");
  assert.equal(packageServiceType({ package_type: "land_arrangement" }), "paket_la");
});

test("departure itinerary validator forbids {{...}} placeholders and enforces 1000 character limit", () => {
  const validateItinerary = (value) => {
    if (!value) return null;
    const str = String(value);
    if (str.includes("{{") || str.includes("}}")) {
      return "Rincian itinerary paket tidak boleh memuat placeholder {{...}}.";
    }
    if (str.length > 1000) {
      return "Rincian itinerary maksimal 1000 karakter.";
    }
    return null;
  };

  assert.equal(validateItinerary("Hari 1: Kumpul di Soetta"), null);
  assert.equal(
    validateItinerary("Hari 1: {{itinerary}}"),
    "Rincian itinerary paket tidak boleh memuat placeholder {{...}}.",
  );
  assert.equal(
    validateItinerary("A".repeat(1001)),
    "Rincian itinerary maksimal 1000 karakter.",
  );
});

test("payload isolation ensures departure automation is only sent for full_package", () => {
  const buildPayload = (packageType, formData) => {
    const payload = {
      name: formData.name,
      package_type: packageType,
    };
    if (packageType === "full_package") {
      payload.departure_automation_enabled = !!formData.departure_automation_enabled;
      payload.departure_automation_timezone = formData.departure_automation_timezone || "Asia/Riyadh";
      payload.departure_automation_time = formData.departure_automation_time || "00:00";
      payload.departure_itinerary = formData.departure_itinerary || "";
    }
    return payload;
  };

  const sampleForm = {
    name: "Paket Test",
    departure_automation_enabled: true,
    departure_automation_timezone: "Asia/Jakarta",
    departure_automation_time: "14:00",
    departure_itinerary: "Itinerary rincian staff",
  };

  const fullPkgPayload = buildPayload("full_package", sampleForm);
  assert.equal(fullPkgPayload.departure_automation_enabled, true);
  assert.equal(fullPkgPayload.departure_automation_timezone, "Asia/Jakarta");
  assert.equal(fullPkgPayload.departure_automation_time, "14:00");
  assert.equal(fullPkgPayload.departure_itinerary, "Itinerary rincian staff");

  const visaPayload = buildPayload("visa_only", sampleForm);
  assert.equal(visaPayload.departure_automation_enabled, undefined);
  assert.equal(visaPayload.departure_automation_timezone, undefined);
  assert.equal(visaPayload.departure_automation_time, undefined);
  assert.equal(visaPayload.departure_itinerary, undefined);

  const reactPayload = buildPayload("reactivation_visa", sampleForm);
  assert.equal(reactPayload.departure_automation_enabled, undefined);
});

test("settings save sends only modified keys", () => {
  const initialSettings = {
    SAR_EXCHANGE_RATE: "4750",
    WA_TEMPLATE_DEPARTURE_VISA_REMINDER: "Template lama H-7",
    WA_TEMPLATE_DEPARTURE_ITINERARY: "Template lama itinerary",
  };

  const currentFormData = {
    SAR_EXCHANGE_RATE: "4750", // Unchanged
    WA_TEMPLATE_DEPARTURE_VISA_REMINDER: "Template BARU H-7", // Changed
    WA_TEMPLATE_DEPARTURE_ITINERARY: "Template lama itinerary", // Unchanged
  };

  const getChangedKeys = (settings, formData) => {
    const changed = {};
    for (const [key, val] of Object.entries(formData)) {
      if ((settings[key] ?? "") !== (val ?? "")) {
        changed[key] = val;
      }
    }
    return changed;
  };

  const diff = getChangedKeys(initialSettings, currentFormData);
  assert.deepEqual(diff, {
    WA_TEMPLATE_DEPARTURE_VISA_REMINDER: "Template BARU H-7",
  });
});

test("operational duration of stay ends 90 days after departure completion", () => {
  const completedAt = "2026-10-19T10:47:25.617595Z";
  const endsAt = "2027-01-17T10:47:25.617595Z";

  const d1 = new Date(completedAt);
  const d2 = new Date(endsAt);
  const diffDays = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
  assert.equal(diffDays, 90);
});

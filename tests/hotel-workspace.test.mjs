import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
let model = {};
if (existsSync("src/features/team-notes/hotel/hotelWorkspaceData.ts")) {
  const output = await build({
    entryPoints: ["src/features/team-notes/hotel/hotelWorkspaceData.ts"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
  });
  model = await import(
    `data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString("base64")}`
  );
}
test("Hotel filters are server-wide, namespaced, reset pagination and never send account/report filters", () => {
  assert.equal(typeof model.hotelFilters, "function");
  const params = new URLSearchParams(
    "view=team&author_id=8&search=laporan&hotel_search=Nadia&hotel_page=4&hotel_detail=9",
  );
  assert.deepEqual(model.hotelQuery(model.hotelFilters(params)), {
    search: "Nadia",
    page: 4,
    page_size: 12,
  });
  const next = model.changeHotelFilters(params, { stay_attention: "urgent" });
  assert.equal(next.get("author_id"), "8");
  assert.equal(next.get("search"), "laporan");
  assert.equal(next.get("hotel_page"), "1");
  assert.equal(next.has("hotel_detail"), false);
  assert.deepEqual(model.hotelQuery(model.hotelFilters(next), false), {
    search: "Nadia",
    stay_attention: "urgent",
  });
  const reset = model.changeHotelFilters(next, {}, true);
  assert.equal(reset.get("author_id"), "8");
  assert.deepEqual(model.hotelQuery(model.hotelFilters(reset)), {
    page: 1,
    page_size: 12,
  });
  assert.throws(
    () =>
      model.hotelQuery({
        ...model.hotelFilters(params),
        rental_from: "2026-02-30",
      }),
    /tanggal/i,
  );
  assert.throws(
    () =>
      model.hotelQuery({
        ...model.hotelFilters(params),
        stay_attention: "all",
      }),
    /peringatan/i,
  );
});
test("Hotel status uses server classifications and reference date, including expired rooms still occupied", () => {
  assert.equal(typeof model.hotelStatus, "function");
  for (const [level, days, label] of [
    ["normal", 8, "Normal"],
    ["warning", 7, "Peringatan"],
    ["warning", 4, "Peringatan"],
    ["urgent", 3, "Mendesak"],
    ["urgent", 1, "Mendesak"],
    ["ends_today", 0, "Berakhir hari ini"],
    ["expired", -1, "Lewat periode"],
  ]) {
    assert.equal(
      model.hotelStatus({ attention_level: level, days_remaining: days }).label,
      label,
    );
  }
  assert.equal(
    model.hotelStatus({
      attention_level: "normal",
      days_remaining: 8,
      expired_rental_with_recorded_stays: true,
    }).label,
    "Sewa berakhir · masih tercatat penghuni",
  );
});
test("Hotel summary retains distinct server totals rather than adding overlapping attention buckets", () => {
  assert.equal(typeof model.readHotelSummary, "function");
  const buckets = {
    none: 0,
    normal: 12,
    warning: 3,
    urgent: 2,
    ends_today: 1,
    expired: 2,
  };
  const input = {
    status: true,
    reference_date: "2026-01-11",
    timezone: "Asia/Riyadh",
    data: {
      rooms_total: 20,
      stays_total: 150,
      rooms_needing_attention: 5,
      stays_needing_attention: 8,
      expired_rentals_with_recorded_stays: 2,
      rooms_by_rental_attention: buckets,
      stays_by_attention: buckets,
    },
  };
  assert.equal(model.readHotelSummary(input).data.rooms_needing_attention, 5);
  assert.equal(model.readHotelSummary(input).reference_date, "2026-01-11");
  assert.throws(
    () => model.readHotelSummary({ ...input, data: { rooms_total: 0 } }),
    /layanan|Hotel/i,
  );
  assert.throws(
    () => model.readHotelSummary({ ...input, status: false }),
    /layanan|Hotel/i,
  );
});
test("transfer sends versioned placement and retry identity only, never stay dates or a client reset", () => {
  assert.equal(typeof model.hotelTransferInput, "function");
  const stay = {
    id: 11,
    rental_id: 7,
    room_id: 3,
    placement_version: 4,
    start_date: "2026-01-01",
    end_date: "2026-01-21",
    days_remaining: 10,
  };
  const target = { id: 8, room_id: 4 };
  assert.deepEqual(
    model.hotelTransferInput(
      stay,
      target,
      "f70b2a24-6e62-4eae-a4c8-16eb31014836",
    ),
    {
      source_rental_id: 7,
      target_rental_id: 8,
      expected_version: 4,
      request_id: "f70b2a24-6e62-4eae-a4c8-16eb31014836",
    },
  );
  assert.throws(
    () =>
      model.hotelTransferInput(
        stay,
        { id: 9, room_id: 3 },
        "f70b2a24-6e62-4eae-a4c8-16eb31014836",
      ),
    /berbeda/i,
  );
});

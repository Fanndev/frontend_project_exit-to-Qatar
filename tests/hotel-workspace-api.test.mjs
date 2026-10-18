import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const out = await build({
  entryPoints: ["src/features/team-notes/hotel/hotelApi.ts"],
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { createHotelApi } = await import(
  `data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`
);
const meta = { reference_date: "2026-01-11", timezone: "Asia/Riyadh" };
const rental = {
  id: 8,
  room_id: 4,
  hotel: "B",
  number: "501",
  start_date: "2026-01-01",
  end_date: "2026-01-15",
  days_remaining: 4,
  condition: "ongoing",
  attention_level: "warning",
  occupant_count: 1,
  occupant_capacity: 4,
  available_places: 3,
  expired_rental_with_recorded_stays: false,
  review_label: null,
};
const stay = {
  id: 11,
  rental_id: 8,
  room_id: 4,
  hotel: "B",
  number: "501",
  start_date: "2026-01-01",
  end_date: "2026-01-21",
  days_remaining: 10,
  condition: "ongoing",
  attention_level: "normal",
  rental_start_date: "2026-01-01",
  rental_end_date: "2026-01-15",
  placement_version: 5,
  ends_after_rental: true,
  name: "Nadia",
};
test("Hotel API composes complete server-side queries and transfers without sending dates/identity or extra POSTs", async () => {
  const calls = [];
  const request = async (method, url, data, params) => {
    calls.push({ method, url, data, params });
    return method === "post"
      ? {
          status: true,
          ...meta,
          data: {
            stay,
            replayed: false,
            transfer: { request_id: data.request_id },
          },
        }
      : {
          status: true,
          ...meta,
          data: [rental],
          pagination: { count: 150, num_pages: 13, next: null, previous: null },
        };
  };
  const api = createHotelApi(request);
  assert.equal(typeof api.monitor?.rentals, "function");
  const list = await api.monitor.rentals({
    page: 2,
    search: "Nadia",
    rental_condition: "expired",
    stay_attention: "urgent",
    author_id: "99",
  });
  assert.equal(list.count, 150);
  assert.equal(list.reference_date, "2026-01-11");
  assert.deepEqual(calls[0].params, {
    page: 2,
    page_size: 12,
    search: "Nadia",
    rental_condition: "expired",
    stay_attention: "urgent",
  });
  await api.monitor.targets(11, { page: 3, search: "501", hotel: "B" });
  assert.equal(
    calls[1].url,
    "/v1/admin/reports/hotel/stays/11/transfer-options/",
  );
  const result = await api.monitor.transfer(
    { id: 11, rental_id: 7, room_id: 3, placement_version: 4 },
    rental,
    "f70b2a24-6e62-4eae-a4c8-16eb31014836",
  );
  assert.equal(result.data.stay.days_remaining, 10);
  assert.deepEqual(calls[2].data, {
    source_rental_id: 7,
    target_rental_id: 8,
    expected_version: 4,
    request_id: "f70b2a24-6e62-4eae-a4c8-16eb31014836",
  });
  assert.equal(calls.filter((c) => c.method === "post").length, 1);
});

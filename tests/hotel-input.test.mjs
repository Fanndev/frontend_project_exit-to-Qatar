import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
let model = {};
if (existsSync("src/features/team-notes/hotel/hotelData.ts")) {
  const output = await build({
    entryPoints: ["src/features/team-notes/hotel/hotelData.ts"],
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
  });
  model = await import(
    `data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString("base64")}`
  );
}
test("Hotel input requires explicit capacity, follows new people and leaves default end date to server", () => {
  assert.equal(typeof model.hotelInput, "function");
  const draft = {
    date: "2026-01-11",
    notes: " Note ",
    rooms: [
      {
        ...model.newHotelRoom(),
        hotel: " New ",
        number: " 504 ",
        beds: "1",
        capacity: "4",
        people: "2",
        rentalStart: "2026-01-01",
        rentalEnd: "2026-01-14",
        occupants: [
          { name: " A ", start: "2026-01-11", end: "" },
          { name: "B", start: "2026-01-11", end: "2026-02-01" },
        ],
      },
    ],
  };
  const payload = model.hotelInput(draft, "request");
  assert.equal(payload.rooms[0].people, 2);
  assert.equal(payload.rooms[0].beds, 1);
  assert.equal(payload.rooms[0].occupants[0].name, "A");
  assert.ok(!("end_date" in payload.rooms[0].occupants[0]));
  assert.equal(payload.rooms[0].occupants[1].end_date, "2026-02-01");
  draft.rooms[0].mode = "existing";
  draft.rooms[0].rentalId = "7";
  assert.deepEqual(
    Object.keys(model.hotelInput(draft, "request").rooms[0]).sort(),
    ["occupants", "people", "rental_id"],
  );
  draft.rooms[0].occupants[0].end = "2026-01-01";
  assert.throws(() => model.hotelInput(draft, "request"), /isian/i);
});

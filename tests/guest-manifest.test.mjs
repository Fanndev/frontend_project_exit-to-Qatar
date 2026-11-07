import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const output = await build({
  entryPoints: ["src/utils/guestManifest.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
});
const wrapper = { exports: {} };
new Function("module", "exports", output.outputFiles[0].text)(
  wrapper,
  wrapper.exports,
);
const { publicManifest, publicBusFleet, guestManifestStatus } = wrapper.exports;
test("registration and invoice statuses remain separate in the public manifest", () => {
  assert.deepEqual(guestManifestStatus({ status: "pending_approval", invoice_status: "pending" }), {
    registration: { label: "Menunggu persetujuan", tone: "amber" },
    payment: { label: "Belum dibayar", tone: "amber" },
  });
  assert.deepEqual(guestManifestStatus({ status: "registered", invoice_status: "dp_paid" }), {
    registration: { label: "Terdaftar", tone: "emerald" },
    payment: { label: "DP terbayar", tone: "amber" },
  });
  assert.deepEqual(guestManifestStatus({ status: "active", invoice_status: "fully_paid" }), {
    registration: { label: "Aktif", tone: "emerald" },
    payment: { label: "Lunas", tone: "emerald" },
  });
});
test("empty manifests remain empty and passengers without bus assignments remain unassigned", () => {
  assert.deepEqual(publicManifest([]), []);
  const rows = publicManifest([
    { id: 1, status: "registered", bus_number: null },
    { id: 2, status: "cancelled" },
  ]);
  assert.deepEqual(rows, [{ id: 1, status: "registered", bus_number: null }]);
  assert.deepEqual(publicBusFleet([], rows), []);
});
test("fleet follows actual bus numbers, capacities and occupancy including zero, without fixed two-bus samples", () => {
  const fleet = publicBusFleet(
    [
      { bus_number: 3, capacity: 34, current_count: 0, status: "active", coordinator_name: "Pak Hasan" },
      { bus_number: 9, capacity: 40, current_count: 40, status: "active" },
      { bus_number: 2, capacity: 49, status: "cancelled" },
    ],
    [{ status: "registered", bus_number: null }],
  );
  assert.deepEqual(
    fleet.map((b) => [b.busNumber, b.capacity, b.currentCount, b.isFull]),
    [
      [3, 34, 0, false],
      [9, 40, 40, true],
    ],
  );
  assert.equal(fleet[0].driverName, "Pak Hasan");
  assert.equal(fleet[0].driverRole, "Koordinator bus / sopir");
  assert.equal(fleet[1].driverName, "Koordinator belum tersedia");
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const output = await build({
  entryPoints: ["src/utils/guestTicket.ts"],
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
const { ticketAvailability } = wrapper.exports;
const invoice = {
  id: 71,
  invoice_number: "INV-71",
  status: "fully_paid",
  jamaah_id: 9,
};
const person = {
  id: 9,
  package: 6,
  status: "registered",
  service_type: "full_package",
  qr_token: "synthetic-qr",
  invoice,
};
test("ticket requires matching package and fully paid owner invoice, not a stale invoice from another booking", () => {
  assert.equal(ticketAvailability(person, 6, invoice).eligible, true);
  assert.equal(ticketAvailability(person, 7, invoice).eligible, false);
  assert.equal(
    ticketAvailability(
      { ...person, invoice: { ...invoice, status: "pending" } },
      6,
      { ...invoice, id: 72, jamaah_id: 10 },
    ).eligible,
    false,
  );
});
test("unapproved, rejected, completed and unpaid registrations cannot download or share a check-in QR", () => {
  for (const status of [
    "pending_approval",
    "unverified",
    "rejected",
    "cancelled",
    "blacklist",
    "returned",
  ])
    assert.equal(
      ticketAvailability({ ...person, status }, 6, invoice).eligible,
      false,
    );
  assert.equal(
    ticketAvailability(
      { ...person, invoice: { ...invoice, status: "pending" } },
      6,
      { ...invoice, status: "pending" },
    ).eligible,
    false,
  );
  assert.equal(
    ticketAvailability({ ...person, qr_token: "PENDING" }, 6, invoice).eligible,
    false,
  );
});

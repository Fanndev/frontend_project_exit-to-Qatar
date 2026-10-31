import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const rt = { calls: [], post: null, get: null };
globalThis.visaOnlyTest = rt;
const result = await build({
  stdin: {
    contents: `export * from './src/utils/visaOnlyRegistration'; export * from './src/services/visaOnlyRegistration'; export {useBookingStore} from './src/stores/bookingStore'; export {guestPaymentRequest} from './src/services/guestPayment'; export {useJamaahStore} from './src/stores/useJamaahStore';`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
  plugins: [
    {
      name: "http",
      setup(b) {
        b.onResolve(
          {
            filter:
              /(?:services\/|\.\/)axios|utils\/handleError|react-toastify/,
          },
          (a) => ({ path: a.path, namespace: "http" }),
        );
        b.onLoad({ filter: /.*/, namespace: "http" }, (a) => ({
          contents: a.path.includes("axios")
            ? `export const publicApi={get:(...args)=>{globalThis.visaOnlyTest.calls.push(args);return globalThis.visaOnlyTest.get(...args)},post:(...args)=>{globalThis.visaOnlyTest.calls.push(args);return globalThis.visaOnlyTest.post(...args)}};export default publicApi;`
            : a.path.includes("handleError")
              ? "export const handleApiError=()=>{};"
              : "export const toast={success:()=>{}};",
          loader: "js",
        }));
      },
    },
  ],
});
const mod = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].text).toString("base64")
);
const {
  prepareVisaOnlyRegistration: prepare,
  visaOnlyQuote: quote,
  flightDepartureISO: iso,
  registerVisaOnly,
  useBookingStore: booking,
  guestPaymentRequest,
} = mod;
const variant = {
  id: 22,
  package: 6,
  name: "Visa 30 hari",
  variant_type: "visa_only",
  is_active: true,
  duration_days: 30,
  price_sar: "500.10",
  price_idr: "2000000.00",
  hotel_aziziyyah_price_sar: "100.20",
  hotel_aziziyyah_price_idr: null,
};
const pkg = { id: 6, is_active: true, is_open: true, variants: [variant] };
const now = new Date("2026-10-29T10:15:30.500Z");
const passport = new File(
  [Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])],
  "passport.jpg",
  { type: "image/jpeg" },
);
const ticket = new File(["%PDF-1.4\nfixture\n%%EOF"], "ticket.pdf", {
  type: "application/pdf",
});
const draft = () => ({
  package: 6,
  variant: 22,
  currency: "SAR",
  full_name: "Jamaah QA",
  gender: "female",
  phone: "+628123456789",
  email: "qa@example.test",
  ktp_number: "1234567890123456",
  passport_number: "QA001",
  place_of_birth: "Makassar",
  date_of_birth: "1990-01-02",
  passport_expiry_date: "2030-01-02",
  passport_photo: passport,
  flight_ticket: ticket,
  visa_application_date: "2026-10-29",
  flight_local_departure: "2026-11-04T17:16",
  flight_timezone: "Asia/Jakarta",
  flight_number: "GA123",
  flight_origin: "CGK",
  flight_destination: "JED",
  include_hotel_aziziyyah: true,
});
const response = () => ({
  message: "Berhasil",
  registration_token: "test-owner-secret",
  data: {
    id: 9,
    service_type: "visa_only",
    package: 6,
    variant: 22,
    invoice: {
      id: 71,
      invoice_number: "INV/SERVER-71",
      currency: "SAR",
      total_amount: "600.30",
      remaining_amount: "600.30",
      dp_amount: null,
      status: "pending",
    },
  },
});
beforeEach(() => {
  booking.getState().resetBooking();
  booking.getState().setSelectedPaket(pkg);
  rt.calls = [];
  rt.post = async () => ({ status: 201, data: response() });
});
test("direct Visa Only entry reads every catalog page and never falls back to a closed or wrong-service package", async () => {
  rt.get = async (_url, config) => ({
    data:
      config.params.page === 1
        ? {
            data: [
              { ...pkg, package_type: "full_package", has_visa_only: true },
              { ...pkg, id: 7, package_type: "visa_only", is_open: false },
            ],
            pagination: { next: "http://backend/api/v1/paket/?page=2" },
          }
        : {
            data: [{ ...pkg, package_type: "visa_only" }],
            pagination: { next: null },
          },
  });
  assert.equal(typeof mod.loadVisaOnlyPackages, "function");
  const choices = await mod.loadVisaOnlyPackages(new AbortController().signal);
  assert.deepEqual(
    choices.map((item) => item.id),
    [6],
  );
  assert.equal(rt.calls.length, 2);
  assert.ok(
    rt.calls.every(
      ([url, config]) =>
        url === "/v1/paket/" && config.params.package_type === "visa_only",
    ),
  );
});
test("passport autofill preserves manual edits and ignores an identity for a different passport", () => {
  const original = { ...draft(), full_name: "", email: "" };
  const edited = { ...original, full_name: "MANUAL NAME" };
  const found = {
    passport_number: "QA001",
    full_name: "OLD NAME",
    email: "prior@example.test",
  };
  assert.equal(typeof mod.mergeVisaPassportIdentity, "function");
  const merged = mod.mergeVisaPassportIdentity(edited, original, found);
  assert.equal(merged.full_name, "MANUAL NAME");
  assert.equal(merged.email, "prior@example.test");
  assert.deepEqual(
    mod.mergeVisaPassportIdentity(
      { ...edited, passport_number: "OTHER" },
      original,
      found,
    ),
    { ...edited, passport_number: "OTHER" },
  );
});
test("flight local time is resolved in the chosen IANA zone, including half-hour offsets and DST", () => {
  assert.equal(
    iso("2026-11-04T17:16", "Asia/Jakarta"),
    "2026-11-04T17:16:00+07:00",
  );
  assert.equal(
    iso("2026-11-04T17:16", "Asia/Riyadh"),
    "2026-11-04T17:16:00+03:00",
  );
  assert.equal(
    iso("2026-11-04T17:16", "Asia/Kolkata"),
    "2026-11-04T17:16:00+05:30",
  );
  assert.equal(
    iso("2026-07-10T12:00", "America/New_York"),
    "2026-07-10T12:00:00-04:00",
  );
  for (const [local, zone] of [
    ["2026-03-08T02:30", "America/New_York"],
    ["2026-11-01T01:30", "America/New_York"],
    ["2026-11-04T12:00", "WIB"],
  ])
    assert.throws(() => iso(local, zone));
});
test("schedule enforces full 120 hours, application date and the submission clock in the flight zone", async () => {
  const valid = {
    ...draft(),
    include_hotel_aziziyyah: false,
    flight_local_departure: "2026-11-03T17:16",
  };
  await prepare(valid, pkg, variant, now);
  for (const patch of [
    { flight_local_departure: "2026-11-03T17:15" },
    { visa_application_date: "2026-10-28" },
    {
      visa_application_date: "2026-10-30",
      flight_local_departure: "2026-11-04T17:15",
    },
  ])
    await assert.rejects(
      prepare({ ...valid, ...patch }, pkg, variant, now),
      (e) =>
        !!e.fieldErrors?.visa_flight_departure_at ||
        !!e.fieldErrors?.visa_application_date,
    );
  await assert.rejects(
    prepare(
      { ...valid, visa_application_date: "2026-10-29" },
      pkg,
      variant,
      new Date("2026-10-29T18:00:00Z"),
    ),
    (e) => !!e.fieldErrors?.visa_application_date,
  );
});

test("schedule reports all missing fields together instead of hiding the application-date error behind departure", async () => {
  await assert.rejects(
    prepare(
      {
        ...draft(),
        visa_application_date: "",
        flight_local_departure: "",
        flight_timezone: "",
      },
      pkg,
      variant,
      now,
    ),
    (error) =>
      [
        "visa_application_date",
        "visa_flight_departure_at",
        "flight_timezone",
      ].every((field) => !!error.fieldErrors?.[field]),
  );
});
test("quote uses exact currency tariffs and refuses absent hotel/base tariffs and inactive/wrong variants", async () => {
  assert.deepEqual(quote(variant, "SAR", true), {
    base: "500.10",
    hotel: "100.20",
    total: "600.30",
  });
  assert.throws(
    () => quote(variant, "IDR", true),
    (e) => !!e.fieldErrors?.include_hotel_aziziyyah,
  );
  for (const v of [
    { ...variant, price_sar: null, price: 999 },
    { ...variant, is_active: false },
    { ...variant, variant_type: "full_package" },
    { ...variant, duration_days: null },
  ])
    await assert.rejects(prepare(draft(), pkg, v, now));
});
test("required identity, dates and documents are rejected before any request", async () => {
  for (const patch of [
    { full_name: "" },
    { date_of_birth: "2030-01-01" },
    { date_of_birth: "1960-01-01" },
    { date_of_birth: "2026-02-30" },
    { passport_expiry_date: "2026-11-01" },
    { passport_photo: new File(["webp"], "p.webp", { type: "image/webp" }) },
    {
      passport_photo: new File([new Uint8Array(5 * 1024 * 1024 + 1)], "p.jpg", {
        type: "image/jpeg",
      }),
    },
    {
      flight_ticket: new File(["not pdf"], "f.pdf", {
        type: "application/pdf",
      }),
    },
    {
      flight_ticket: new File(["%PDF-x"], "f.pdf", { type: "application/pdf" }),
    },
    {
      flight_ticket: new File([new Uint8Array(10 * 1024 * 1024 + 1)], "f.pdf", {
        type: "application/pdf",
      }),
    },
  ])
    await assert.rejects(prepare({ ...draft(), ...patch }, pkg, variant, now));
  assert.equal(rt.calls.length, 0);
});

test("Visa Only rejects stale packages from other services, archives and closed registration", async () => {
  for (const patch of [
    { package_type: "full_package", has_visa_only: true },
    { package_type: "reactivation_visa" },
    { is_archived: true },
    { is_registration_closed: true },
    { package_stage: "departed" },
  ]) {
    await assert.rejects(
      prepare(draft(), { ...pkg, ...patch }, variant, now),
      (error) => !!error.fieldErrors?.package,
    );
  }
  assert.equal(rt.calls.length, 0);
});

test("identity limits match backend and whitespace cannot become an empty passport payload", async () => {
  for (const [field, value] of [
    ["passport_number", " \t \n"],
    ["passport_number", "X".repeat(21)],
    ["place_of_birth", "X".repeat(101)],
    ["full_name", "X".repeat(256)],
  ]) {
    await assert.rejects(
      prepare({ ...draft(), [field]: value }, pkg, variant, now),
      (error) => !!error.fieldErrors?.[field],
    );
  }
});
test("Visa Only posts an explicit multipart allowlist and keeps server invoice/token for payment", async () => {
  const request = await prepare(
    {
      ...draft(),
      domicile: "DO NOT SEND",
      visa_application_submitted_at: "DO NOT SEND",
    },
    pkg,
    variant,
    now,
  );
  const completed = await registerVisaOnly(request);
  const [path, body, config] = rt.calls[0];
  assert.equal(path, "/v1/jamaah/register-visa-only/");
  assert.ok(body instanceof FormData);
  assert.equal(config, undefined);
  assert.deepEqual(
    [...body.keys()].sort(),
    [
      "package",
      "variant",
      "full_name",
      "gender",
      "phone",
      "email",
      "ktp_number",
      "currency",
      "passport_number",
      "place_of_birth",
      "date_of_birth",
      "passport_expiry_date",
      "passport_photo",
      "flight_ticket",
      "visa_application_date",
      "visa_flight_departure_at",
      "flight_timezone",
      "flight_number",
      "flight_origin",
      "flight_destination",
      "payment_type",
      "include_hotel_aziziyyah",
    ].sort(),
  );
  assert.equal(body.get("include_hotel_aziziyyah"), "true");
  assert.equal(body.get("payment_type"), "full");
  assert.equal(
    body.get("visa_flight_departure_at"),
    "2026-11-04T17:16:00+07:00",
  );
  assert.equal(body.get("flight_ticket").name, "ticket.pdf");
  assert.equal(completed.paymentPath, "/package-payment/INV%2FSERVER-71");
  assert.equal(booking.getState().registrationToken, "test-owner-secret");
  assert.equal(booking.getState().currentInvoice.total_amount, "600.30");
  rt.post = async () => ({ status: 200, data: { status: true } });
  await guestPaymentRequest(
    {
      invoice_number: "INV/SERVER-71",
      payment_method: "cash",
      payment_type: "full",
    },
    "/v1/jamaah/payment/select/",
    {
      invoice_number: "INV/SERVER-71",
      payment_method: "cash",
      payment_type: "full",
    },
  );
  assert.equal(
    rt.calls[1][2].headers["X-Registration-Token"],
    "test-owner-secret",
  );
});
test("old Full Package invoices do not redirect Visa Only and successful retries do not register twice", async () => {
  booking.getState().setRegistration({
    registration_token: "old",
    data: {
      ...response().data,
      service_type: "full_package",
      invoice: { ...response().data.invoice, invoice_number: "OLD" },
    },
  });
  const request = await prepare(draft(), pkg, variant, now);
  const first = await registerVisaOnly(request);
  const second = await registerVisaOnly(request);
  assert.equal(first.paymentPath, second.paymentPath);
  assert.equal(rt.calls.length, 1);
  assert.equal(
    booking.getState().currentInvoice.invoice_number,
    "INV/SERVER-71",
  );
});
test("pending requests reject duplicates and ignore late responses after a changed booking", async () => {
  let finish;
  rt.post = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  const request = await prepare(draft(), pkg, variant, now);
  const pending = registerVisaOnly(request);
  await assert.rejects(registerVisaOnly(request), /diproses/);
  booking.getState().setSelectedPaket({ ...pkg, id: 8 });
  finish({ status: 201, data: response() });
  assert.equal(await pending, null);
  assert.equal(booking.getState().registrationToken, null);
});
test("backend validation is preserved and failed submission leaves booking unchanged for correction", async () => {
  const failure = {
    response: {
      status: 400,
      data: {
        visa_flight_departure_at: ["Minimal genap 120 jam."],
        passport_photo: ["Gambar tidak valid."],
      },
    },
  };
  rt.post = async () => {
    throw failure;
  };
  const request = await prepare(draft(), pkg, variant, now);
  await assert.rejects(registerVisaOnly(request), (e) => e === failure);
  assert.equal(booking.getState().currentInvoice, null);
  assert.equal(request.passport_photo, passport);
  rt.post = async () => ({ status: 201, data: response() });
  assert.ok(await registerVisaOnly(request));
});
test("Full Package continues posting to its original endpoint", async () => {
  rt.post = async () => ({
    data: {
      ...response(),
      data: { ...response().data, service_type: "full_package" },
    },
  });
  await mod.useJamaahStore.getState().createData({
    package_id: 6,
    currency: "SAR",
    passport_photo: passport,
    payment_type: "full",
  });
  assert.equal(rt.calls[0][0], "/v1/jamaah/");
});

test("success requires HTTP 201 and a usable invoice-bound token, never just a success-looking body", async () => {
  const request = await prepare(draft(), pkg, variant, now);
  for (const [status, body] of [
    [200, response()],
    [201, { ...response(), registration_token: 123 }],
    [
      201,
      {
        ...response(),
        data: {
          ...response().data,
          invoice: { ...response().data.invoice, total_amount: null },
        },
      },
    ],
  ]) {
    rt.post = async () => ({ status, data: body });
    await assert.rejects(
      registerVisaOnly(request),
      /Respons pendaftaran tidak lengkap/,
    );
    assert.equal(booking.getState().currentInvoice, null);
    assert.equal(booking.getState().registrationToken, null);
  }
});

test("without hotel the explicit false selection is sent, without converting IDR tariffs", async () => {
  const request = await prepare(
    { ...draft(), currency: "IDR", include_hotel_aziziyyah: false },
    pkg,
    variant,
    now,
  );
  rt.post = async () => ({
    status: 201,
    data: {
      ...response(),
      data: {
        ...response().data,
        invoice: {
          ...response().data.invoice,
          currency: "IDR",
          total_amount: "2000000.00",
        },
      },
    },
  });
  await registerVisaOnly(request);
  assert.equal(rt.calls[0][1].get("include_hotel_aziziyyah"), "false");
  assert.equal(rt.calls[0][1].get("currency"), "IDR");
  assert.equal(booking.getState().currentInvoice.total_amount, "2000000.00");
});

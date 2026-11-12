import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const rt = { calls: [], get: null, post: null };
globalThis.guestCorrections = rt;
const result = await build({
  stdin: {
    contents: `export * from './src/utils/guestCatalog';export * from './src/utils/fullPackageRegistration';export * from './src/services/fullPackageRegistration';export * from './src/services/registrationDocuments';export {useBookingStore} from './src/stores/bookingStore';`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
  plugins: [
    {
      name: "boundary",
      setup(b) {
        b.onResolve(
          {
            filter:
              /(?:services\/|\.\/)axios|react-toastify|utils\/handleError/,
          },
          (a) => ({ path: a.path, namespace: "boundary" }),
        );
        b.onLoad({ filter: /.*/, namespace: "boundary" }, (a) => ({
          contents: a.path.includes("axios")
            ? `export const publicApi={get:(...args)=>{globalThis.guestCorrections.calls.push(['get',...args]);return globalThis.guestCorrections.get(...args)},post:(...args)=>{globalThis.guestCorrections.calls.push(['post',...args]);return globalThis.guestCorrections.post(...args)}};export default publicApi;`
            : a.path.includes("handleError")
              ? "export const handleApiError=()=>{};"
              : "export const toast={success:()=>{}};",
          loader: "js",
        }));
      },
    },
  ],
});
const m = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].text).toString("base64")
);
const booking = m.useBookingStore;
const variant = {
  id: 22,
  package: 6,
  variant_type: "full_package",
  is_active: true,
  name: "Full QA",
  price_sar: "500.10",
  price_idr: null,
  dp_amount_sar: "100.20",
};
const pkg = {
  id: 6,
  name: "Full QA",
  package_type: "full_package",
  is_active: true,
  is_archived: false,
  is_open: true,
  package_stage: "preparation",
  variants: [variant],
};
const identity = {
  full_name: "Jamaah QA",
  ktp_number: "1234567890123456",
  phone: "+628123456789",
  email: "",
  gender: "female",
  passport_number: "QA001",
  place_of_birth: "Makassar",
  date_of_birth: "1990-01-02",
  domicile: "Hotel QA",
  profession_saudi: "",
  passport_photo: new File(["image"], "passport.png", { type: "image/png" }),
  ktp_photo: new File(["image"], "ktp.png", { type: "image/png" }),
};
const draft = () => ({
  package: pkg,
  variant,
  currency: "SAR",
  identity,
  payment_type: "dp",
});
const registered = {
  registration_token: "qa-owner",
  data: {
    id: 9,
    package: 6,
    variant: 22,
    service_type: "full_package",
    invoice: {
      id: 71,
      invoice_number: "INV-QA-71",
      currency: "SAR",
      total_amount: "500.10",
      remaining_amount: "500.10",
      dp_amount: "100.20",
      status: "pending",
    },
  },
};
beforeEach(() => {
  booking.getState().resetBooking();
  booking.getState().setSelectedPaket(pkg);
  rt.calls = [];
  rt.get = async () => ({
    data: new Blob(["file"]),
    headers: { "content-disposition": 'attachment; filename="passport.png"' },
  });
  rt.post = async () => ({ data: registered });
});
test("public catalog retains all four explicit service types and applies one consistent tab mapping", () => {
  const data = [
    "full_package",
    "visa_only",
    "reactivation_visa",
    "land_arrangement",
  ].map((type, id) => ({
    ...pkg,
    id: id + 1,
    package_type: type,
    has_visa_only: false,
    has_full_package: true,
    full_package_stage: "form_filled",
  }));
  const visible = m.publicGuestPackages([
    ...data,
    { ...pkg, id: 10, is_active: false },
    { ...pkg, id: 11, is_archived: true },
    { ...pkg, id: 12, package_type: "unknown" },
  ]);
  assert.equal(visible.length, 4);
  for (const [tab, type] of [
    ["full_package", "full_package"],
    ["visa_only", "visa_only"],
    ["reactivation_visa", "reactivation_visa"],
    ["paket_la", "land_arrangement"],
  ])
    assert.deepEqual(
      visible
        .filter((p) => m.guestTabMatches(p, tab))
        .map((p) => p.package_type),
      [type],
    );
});
test("catalog registration paths are limited to supported Full Package and Visa Only flows", () => {
  assert.equal(m.guestRegistrationPath(pkg), "/register");
  assert.equal(
    m.guestRegistrationPath({ ...pkg, package_type: "visa_only" }),
    "/daftar-visa",
  );
  for (const type of ["reactivation_visa", "land_arrangement", null, "unknown"])
    assert.equal(m.guestRegistrationPath({ ...pkg, package_type: type }), null);
  assert.equal(m.guestRegistrationPath({ ...pkg, is_open: false }), null);
});
function own(service = "visa_only", id = 9) {
  booking.getState().setRegistration({
    ...registered,
    data: { ...registered.data, id, service_type: service },
  });
}
test("private registration documents use matching owner ID and token exclusively in headers", async () => {
  own();
  await m.requestRegistrationDocument(9, "passport");
  assert.equal(rt.calls[0][1], "/v1/jamaah/9/registration-documents/passport/");
  assert.equal(rt.calls[0][2].headers["X-Registration-Token"], "qa-owner");
  assert.equal(rt.calls[0][2].responseType, "blob");
  assert.equal("params" in rt.calls[0][2], false);
  assert.deepEqual(m.privateDocumentTypes(9, "visa_only"), [
    "passport",
    "ticket",
  ]);
  assert.deepEqual(m.privateDocumentTypes(9, "reactivation_visa"), []);
});
test("missing or different owner sessions never borrow a token or fall back to passport authentication", async () => {
  own();
  assert.deepEqual(m.privateDocumentTypes(8, "visa_only"), []);
  await assert.rejects(m.requestRegistrationDocument(8, "ticket"), /sesi/i);
  booking.getState().resetBooking();
  await assert.rejects(m.requestRegistrationDocument(9, "passport"), /sesi/i);
  own("full_package");
  await assert.rejects(m.requestRegistrationDocument(9, "passport"), /sesi/i);
  assert.equal(rt.calls.length, 0);
});
test("Reactivation exposes previous visa separately and never accepts it for Visa Only", async () => {
  own("reactivation_visa");
  assert.deepEqual(m.privateDocumentTypes(9, "reactivation_visa"), [
    "passport",
    "ticket",
    "previous_visa",
  ]);
  await m.requestRegistrationDocument(9, "previous_visa");
  assert.match(rt.calls[0][1], /previous_visa\/$/);
  own();
  await assert.rejects(m.requestRegistrationDocument(9, "previous_visa"));
  assert.equal(rt.calls.length, 1);
});
test("private downloads discard late results after changing the booking owner and sanitize errors", async () => {
  own();
  let finish;
  rt.get = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  const pending = m.requestRegistrationDocument(9, "ticket");
  booking.getState().resetBooking();
  finish({ data: new Blob(["file"]), headers: {} });
  assert.equal(await pending, null);
  own();
  rt.get = async () => {
    throw {
      response: { status: 404, data: "secret internal data" },
      config: { headers: { "X-Registration-Token": "do-not-expose" } },
    };
  };
  await assert.rejects(
    m.requestRegistrationDocument(9, "ticket"),
    (e) =>
      /tidak tersedia|sesi/i.test(e.message) &&
      !e.message.includes("secret") &&
      !e.message.includes("do-not-expose"),
  );
});
test("issued visa and travel ticket keep the existing output-document endpoint", async () => {
  rt.post = async () => ({ data: new Blob(["issued"]), headers: {} });
  for (const type of ["visa", "ticket"])
    await m.requestIssuedTravelDocument("QA001", type);
  assert.equal(rt.calls.length, 2);
  for (const call of rt.calls) {
    assert.equal(call[1], "/v1/jamaah/guest-download-document/");
    assert.equal(call[2].passport_number, "QA001");
    assert.equal(call[3].responseType, "blob");
  }
});
test("Content-Disposition supports encoded names and strips paths; document fallbacks remain meaningful", () => {
  assert.equal(
    m.documentFilename(
      "attachment; filename*=UTF-8''Tiket%20Penerbangan.pdf",
      "ticket.pdf",
    ),
    "Tiket Penerbangan.pdf",
  );
  assert.equal(
    m.documentFilename(
      'attachment; filename="../../passport.png"',
      "passport.jpg",
    ),
    "passport.png",
  );
  assert.equal(
    m.documentFilename(undefined, "previous_visa.pdf"),
    "previous_visa.pdf",
  );
});
test("invalid Full Package prerequisites stop submission before HTTP without fallback IDs, currency or variant", async () => {
  for (const patch of [
    { package: null },
    { package: { ...pkg, id: 0 } },
    { package: { ...pkg, is_active: false } },
    { package: { ...pkg, is_open: false } },
    { package: { ...pkg, package_type: "reactivation_visa" } },
    { variant: null },
    { variant: { ...variant, package: 99 } },
    { variant: { ...variant, is_active: false } },
    { variant: { ...variant, variant_type: "visa_only" } },
    { currency: "" },
    { currency: "IDR" },
    { variant: { ...variant, price_sar: null, price: 999999 } },
    { variant: { ...variant, dp_amount_sar: "600.00" } },
  ])
    await assert.rejects(m.registerFullPackage({ ...draft(), ...patch }));
  assert.equal(rt.calls.length, 0);
});
test("Full Package requires genuine identity fields rather than injecting dummy values", async () => {
  for (const field of [
    "gender",
    "place_of_birth",
    "full_name",
    "phone",
    "passport_number",
    "date_of_birth",
  ])
    await assert.rejects(
      m.registerFullPackage({
        ...draft(),
        identity: { ...identity, [field]: "" },
      }),
    );
  assert.equal(rt.calls.length, 0);
});
test("Full Package sends the required NIK and both documents without a pickup address", async () => {
  const outcome = await m.registerFullPackage({
    ...draft(),
    identity: { ...identity, domicile: "" },
  });
  const [, path, body] = rt.calls[0];
  assert.equal(path, "/v1/jamaah/");
  assert.equal(body.get("ktp_number"), identity.ktp_number);
  assert.equal(body.get("domicile"), "");
  assert.ok(body.get("ktp_photo") instanceof File);
  assert.ok(body.get("passport_photo") instanceof File);
  assert.equal(outcome.paymentPath, "/package-payment/INV-QA-71");
  assert.equal(booking.getState().registrationToken, "qa-owner");
});
test("missing or invalid NIK and missing identity images stop Full Package registration", async () => {
  for (const patch of [
    { ktp_number: "" },
    { ktp_number: "invalid" },
    { ktp_photo: null },
    { passport_photo: null },
  ]) {
    await assert.rejects(
      m.registerFullPackage({
        ...draft(),
        identity: { ...identity, ...patch },
      }),
    );
  }
  assert.equal(rt.calls.length, 0);
});
test("a verified existing document may be reused while a missing other document is still uploaded", async () => {
  const outcome = await m.registerFullPackage({
    ...draft(),
    reuseExistingDocuments: { passport: true, ktp: false },
    identity: { ...identity, passport_photo: undefined },
  });
  const body = rt.calls[0][2];
  assert.equal(body.has("passport_photo"), false);
  assert.ok(body.get("ktp_photo") instanceof File);
  assert.equal(outcome.paymentPath, "/package-payment/INV-QA-71");
});
test("valid Full Package uses exact variant currency tariffs and the general endpoint, not an unrelated invoice", async () => {
  booking.getState().setRegistration({
    ...registered,
    data: {
      ...registered.data,
      variant: 99,
      invoice: { ...registered.data.invoice, invoice_number: "OLD" },
    },
  });
  const outcome = await m.registerFullPackage(draft());
  const [, path, body] = rt.calls[0];
  assert.equal(path, "/v1/jamaah/");
  assert.equal(body.get("package"), "6");
  assert.equal(body.get("variant"), "22");
  assert.equal(body.get("currency"), "SAR");
  assert.equal(body.get("email"), "");
  assert.equal(body.get("ktp_number"), identity.ktp_number);
  assert.equal(body.get("place_of_birth"), "Makassar");
  assert.equal(outcome.paymentPath, "/package-payment/INV-QA-71");
  assert.equal(booking.getState().registrationToken, "qa-owner");
  assert.deepEqual(m.fullPackageQuote(pkg, variant, "SAR"), {
    currency: "SAR",
    price: "500.10",
    dp: "100.20",
  });
  await m.registerFullPackage(draft());
  assert.equal(rt.calls.length, 1);
});

test("blob downloads release the object URL after initiating the browser download", () => {
  const oldDocument = globalThis.document,
    oldCreate = URL.createObjectURL,
    oldRevoke = URL.revokeObjectURL,
    oldTimeout = globalThis.setTimeout;
  const events = [];
  let cleanup;
  const anchor = {
    remove: () => events.push("remove"),
    click: () => events.push("click"),
  };
  try {
    globalThis.document = {
      createElement: () => anchor,
      body: { appendChild: () => events.push("append") },
    };
    URL.createObjectURL = () => {
      events.push("create");
      return "blob:qa";
    };
    URL.revokeObjectURL = (url) => events.push("revoke:" + url);
    globalThis.setTimeout = (fn) => {
      cleanup = fn;
      return 1;
    };
    m.saveDocumentBlob(new Blob(["qa"]), "passport.png");
    assert.equal(anchor.download, "passport.png");
    assert.equal(anchor.href, "blob:qa");
    assert.deepEqual(events, ["create", "append", "click", "remove"]);
    cleanup();
    assert.equal(events.at(-1), "revoke:blob:qa");
  } finally {
    globalThis.document = oldDocument;
    URL.createObjectURL = oldCreate;
    URL.revokeObjectURL = oldRevoke;
    globalThis.setTimeout = oldTimeout;
  }
});

test("catalog information exposes registration only for Visa Only and hides bus/visa status claims for unsupported services", async () => {
  const React = require("react"),
    { renderToStaticMarkup } = require("react-dom/server");
  const bundle = await build({
    entryPoints: ["src/components/guest/GuestCatalogInformation.tsx"],
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    external: ["react", "react/jsx-runtime"],
  });
  const wrapper = { exports: {} };
  new Function("require", "module", "exports", bundle.outputFiles[0].text)(
    require,
    wrapper,
    wrapper.exports,
  );
  const View = wrapper.exports.default;
  for (const type of ["reactivation_visa", "land_arrangement"]) {
    const html = renderToStaticMarkup(
      React.createElement(View, {
        pkg: { ...pkg, package_type: type, name: "Layanan QA" },
        onRegister: () => {
          throw Error("Must not register");
        },
      }),
    );
    assert.match(html, /informasi katalog/i);
    assert.doesNotMatch(
      html,
      /<button|\/register|daftar-visa|Kuota|Armada|14[.]00|visa aktif/i,
    );
  }
  assert.match(
    renderToStaticMarkup(
      React.createElement(View, {
        pkg: { ...pkg, package_type: "visa_only" },
        onRegister: () => {},
      }),
    ),
    /Daftar Visa Sekarang/,
  );
});

test("changing the payment plan after registration reuses that same owner invoice instead of registering again", async () => {
  await m.registerFullPackage(draft());
  await m.registerFullPackage({ ...draft(), payment_type: "full" });
  assert.equal(rt.calls.length, 1);
});

test("direct registration choices exclude packages with no active related Full Package program or no available tariff", () => {
  for (const variants of [
    [],
    [{ ...variant, is_active: false }],
    [{ ...variant, package: 99 }],
    [{ ...variant, variant_type: "visa_only" }],
    [{ ...variant, price_sar: null, price_idr: null }],
  ])
    assert.equal(m.eligibleFullPackage({ ...pkg, variants }), false);
});

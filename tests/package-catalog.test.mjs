import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))(
  "esbuild",
);
const bundle = await build({
  entryPoints: ["src/features/package-catalog/packageCatalog.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
});
const {
  loadPackageCatalog,
  filterPackages,
  defaultPackageFilters,
  stageOptions,
  packageServiceType,
} = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].text).toString("base64")
);
const row = (id, extra = {}) => ({
  id,
  name: "Exit Qatar",
  group: "Batch " + id,
  has_visa_only: false,
  is_active: true,
  package_stage: "preparation",
  departure_date: "2026-10-20",
  price: "7500000.00",
  created_at: "2026-10-01T01:00:00Z",
  ...extra,
});
const envelope = (data, count, pages = 1) => ({
  status: true,
  data,
  pagination: { count, num_pages: pages, next: null, previous: null },
});
test("catalog reads all API pages before global filters and verifies the supplied count", async () => {
  const calls = [];
  const catalog = await loadPackageCatalog(async (page) => {
    calls.push(page);
    return page === 1
      ? envelope([row(1)], 3, 2)
      : envelope(
          [
            row(2, { has_visa_only: true }),
            row(3, { group: "Batch istimewa" }),
          ],
          3,
          2,
        );
  });
  assert.deepEqual(calls, [1, 2]);
  assert.equal(catalog.count, 3);
  assert.deepEqual(
    filterPackages(
      catalog.items,
      { ...defaultPackageFilters(), query: "istimewa" },
      "2026-10-13",
    ).map((r) => r.id),
    [3],
  );
});
test("category uses only the explicit backend flag, never names or prices", () => {
  const data = [
    row(1, { name: "Visa Only", price: 0, visa_price: 100 }),
    row(2, { name: "Paket LA", has_visa_only: true, visa_price: 0 }),
    row(3),
  ];
  assert.deepEqual(
    filterPackages(data, defaultPackageFilters(), "2026-10-13")
      .map((r) => r.id)
      .sort((a, b) => a - b),
    [1, 3],
  );
  assert.deepEqual(
    filterPackages(
      data,
      { ...defaultPackageFilters(), service: "visa_only" },
      "2026-10-13",
    ).map((r) => r.id),
    [2],
  );
});
test("today and future precede past dates across the full result, with missing dates last", () => {
  const data = [
    row(1, { departure_date: "2026-10-12" }),
    row(2, { departure_date: "2026-11-01" }),
    row(3, { departure_date: "2026-10-13" }),
    row(4, { departure_date: "2026-10-14" }),
    row(5, { departure_date: "2026-01-01" }),
  ];
  assert.deepEqual(
    filterPackages(data, defaultPackageFilters(), "2026-10-13").map(
      (r) => r.id,
    ),
    [3, 4, 2, 1, 5],
  );
});
test("Visa date ordering uses registration deadline and never the placeholder departure date", () => {
  const data = [
    row(1, {
      has_visa_only: true,
      departure_date: "2026-10-13",
      registration_end_date: null,
    }),
    row(2, { has_visa_only: true, registration_end_date: "2026-10-18" }),
    row(3, { has_visa_only: true, registration_end_date: "2026-10-14" }),
  ];
  assert.deepEqual(
    filterPackages(
      data,
      { ...defaultPackageFilters(), service: "visa_only" },
      "2026-10-13",
    ).map((r) => r.id),
    [3, 2, 1],
  );
});
test("package, batch query, stage and active status combine before pagination", () => {
  const data = [
    row(1),
    row(2, { package_stage: "data_verification", is_active: false }),
    row(3, { has_visa_only: true }),
  ];
  assert.deepEqual(
    filterPackages(
      data,
      {
        ...defaultPackageFilters(),
        packageId: "2",
        query: "Batch 2",
        stage: "data_verification",
        status: "inactive",
      },
      "2026-10-13",
    ).map((r) => r.id),
    [2],
  );
  assert.equal(
    filterPackages(
      data,
      { ...defaultPackageFilters(), packageId: "2", status: "active" },
      "2026-10-13",
    ).length,
    0,
  );
  assert.ok(
    !stageOptions("full_package").some((s) => s.value === "visa_counting"),
  );
  assert.ok(stageOptions("visa_only").some((s) => s.value === "visa_counting"));
  assert.ok(!stageOptions("visa_only").some((s) => s.value === "in_journey"));
});
test("incomplete, unstable, duplicated or unclassified API data fails instead of showing a partial success", async () => {
  await assert.rejects(
    () => loadPackageCatalog(async () => envelope([row(1)], 2)),
    /lengkap|pagination/i,
  );
  await assert.rejects(
    () =>
      loadPackageCatalog(async (p) => envelope([row(1)], p === 1 ? 2 : 3, 2)),
    /berubah/i,
  );
  await assert.rejects(
    () => loadPackageCatalog(async () => envelope([row(1), row(1)], 2)),
    /duplikat/i,
  );
  await assert.rejects(
    () =>
      loadPackageCatalog(async () =>
        envelope([row(1, { has_visa_only: undefined })], 1),
      ),
    /kategori/i,
  );
  await assert.rejects(
    () => loadPackageCatalog(async () => ({ data: [] })),
    /pagination|response/i,
  );
});
test("a failed later page and cancellation never publish a truncated catalog", async () => {
  await assert.rejects(
    () =>
      loadPackageCatalog(async (p) => {
        if (p === 2) throw Error("Later page failed");
        return envelope([row(1)], 2, 2);
      }),
    /Later page failed/,
  );
  const controller = new AbortController();
  let calls = 0;
  await assert.rejects(
    () =>
      loadPackageCatalog(async () => {
        calls++;
        controller.abort();
        return envelope([row(1)], 2, 2);
      }, controller.signal),
    /abort|dibatalkan/i,
  );
  assert.equal(calls, 1);
});
test("the current unpaginated endpoint returns a complete array, including a valid empty array", async () => {
  const calls = [];
  const catalog = await loadPackageCatalog(async (page) => {
    calls.push(page);
    return [row(1), row(2, { has_visa_only: true })];
  });
  assert.deepEqual(calls, [1]);
  assert.equal(catalog.count, 2);
  assert.deepEqual(
    filterPackages(catalog.items, defaultPackageFilters(), "2026-10-13").map(
      (item) => item.id,
    ),
    [1],
  );
  assert.deepEqual(await loadPackageCatalog(async () => []), {
    items: [],
    count: 0,
  });
});

test("operational catalog excludes archives but retains inactive packages for both services", () => {
  const data = [row(1), row(2, { is_active: false }), row(3, { is_archived: true, is_active: false }), row(4, { has_visa_only: true }), row(5, { has_visa_only: true, is_archived: true, is_active: false })];
  assert.deepEqual(filterPackages(data, defaultPackageFilters(), "2026-10-16").map(x => x.id), [1, 2]);
  assert.deepEqual(filterPackages(data, defaultPackageFilters("visa_only"), "2026-10-16").map(x => x.id), [4]);
});

test("archive selection combines with service, query, package, stage and status", () => {
  const data = [row(1), row(2, { is_archived: true, is_active: false }), row(3, { has_visa_only: true, is_archived: true, is_active: false })];
  assert.deepEqual(filterPackages(data, { ...defaultPackageFilters(), archive: "archived" }, "2026-10-16").map(x => x.id), [2]);
  assert.deepEqual(filterPackages(data, { ...defaultPackageFilters("visa_only"), archive: "archived", packageId: "3", query: "Batch 3", stage: "preparation", status: "inactive" }, "2026-10-16").map(x => x.id), [3]);
});

test("service classification accurately identifies full_package, visa_only, reactivation_visa and paket_la", () => {
  const p1 = row(1, { package_type: "full_package" });
  const p2 = row(2, { package_type: "visa_only" });
  const p3 = row(3, { package_type: "reactivation_visa" });
  const p4 = row(4, { package_type: "land_arrangement" });
  const pFallbackFull = row(5, { has_visa_only: false });
  const pFallbackVisa = row(6, { has_visa_only: true });

  assert.equal(packageServiceType(p1), "full_package");
  assert.equal(packageServiceType(p2), "visa_only");
  assert.equal(packageServiceType(p3), "reactivation_visa");
  assert.equal(packageServiceType(p4), "paket_la");
  assert.equal(packageServiceType(pFallbackFull), "full_package");
  assert.equal(packageServiceType(pFallbackVisa), "visa_only");
});

test("stageOptions returns appropriate stages matching backend rules", () => {
  // full_package has 5 stages
  assert.equal(stageOptions("full_package").length, 5);
  assert.ok(stageOptions("full_package").some(s => s.value === "departure_preparation"));
  assert.ok(stageOptions("full_package").some(s => s.value === "in_journey"));

  // visa_only has 4 stages including visa_counting
  assert.equal(stageOptions("visa_only").length, 4);
  assert.ok(stageOptions("visa_only").some(s => s.value === "visa_counting"));
  assert.ok(!stageOptions("visa_only").some(s => s.value === "in_journey"));

  // reactivation_visa & paket_la only have preparation stage
  assert.deepEqual(stageOptions("reactivation_visa"), [{ value: "preparation", label: "Persiapan" }]);
  assert.deepEqual(stageOptions("paket_la"), [{ value: "preparation", label: "Persiapan" }]);
});

test("filtering separates reactivation_visa and paket_la and sorts prices properly", () => {
  const data = [
    row(1, { package_type: "full_package", price: 10000000 }),
    row(2, { package_type: "visa_only", price: 0, visa_price: 3500000 }),
    row(3, { package_type: "reactivation_visa", price: 5000000, price_idr: "5000000.00", visa_price: null }),
    row(4, { package_type: "reactivation_visa", price: 8000000, price_idr: "8000000.00", visa_price: null }),
    row(5, { package_type: "land_arrangement", price: 12000000 }),
  ];

  const reactItems = filterPackages(data, defaultPackageFilters("reactivation_visa"), "2026-10-16");
  assert.deepEqual(reactItems.map(x => x.id), [3, 4]);

  const laItems = filterPackages(data, defaultPackageFilters("paket_la"), "2026-10-16");
  assert.deepEqual(laItems.map(x => x.id), [5]);

  // Price sorting for reactivation_visa
  const sortedAsc = filterPackages(
    data,
    { ...defaultPackageFilters("reactivation_visa"), sort: "price_asc" },
    "2026-10-16",
  );
  assert.deepEqual(sortedAsc.map(x => x.id), [3, 4]);

  const sortedDesc = filterPackages(
    data,
    { ...defaultPackageFilters("reactivation_visa"), sort: "price_desc" },
    "2026-10-16",
  );
  assert.deepEqual(sortedDesc.map(x => x.id), [4, 3]);
});

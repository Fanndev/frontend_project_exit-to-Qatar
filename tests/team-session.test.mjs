import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url),
  { build } = createRequire(require.resolve("vite/package.json"))("esbuild");
const bundle = await build({
  entryPoints: ["src/features/team-notes/teamApi.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
  plugins: [
    {
      name: "http-auth-boundary",
      setup(b) {
        b.onResolve(
          { filter: /services\/axios$|stores\/authStore$/ },
          (args) => ({ path: args.path, namespace: "boundary" }),
        );
        b.onLoad({ filter: /.*/, namespace: "boundary" }, (args) => ({
          contents: args.path.includes("axios")
            ? "export default {request: (...args) => globalThis.teamTest.http(...args)}"
            : "export const useAuthStore={getState:()=>globalThis.teamTest.auth}",
        }));
      },
    },
  ],
});
const { createTeamApi } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`
);

test("field invoice lookup stays package-scoped, paginated and rejects mismatched detail or unresolved currency", async () => {
  const calls = [];
  let invoice = { id: 11, invoice_number: "INV-QA", jamaah_name: "Jamaah QA", package_id: 12, currency: "SAR",
    remaining_amount: "100.10", status: "pending", payment_histories: [{ id: 21, amount: "100.10", currency: "SAR", status: "pending",
      payment_type: "full", payment_method: "cash", created_at: "2026-10-20T23:00:00Z" }] };
  globalThis.teamTest = { auth: { accessToken: "finance", role: "staff", userId: 2 }, http: async config => {
    calls.push(config);
    return { data: config.url.endsWith("/11/") ? invoice : { status: true, data: [invoice], pagination: { count: 26, num_pages: 2 } } };
  } };
  const api = createTeamApi("finance", "staff", new AbortController().signal);
  const list = await api.editor.invoices(12, "Jamaah", 2);
  assert.deepEqual(calls[0].params, { jamaah__package: 12, search: "Jamaah", page: 2, page_size: 12 });
  assert.equal(calls[0].url, "/v1/invoice/");
  assert.equal(list.pages, 2);
  const detail = await api.editor.invoice(12, 11);
  assert.equal(detail.payment_histories[0].created_at.slice(0, 10), "2026-10-20");
  invoice = { ...invoice, package_id: 99 };
  await assert.rejects(api.editor.invoice(12, 11), /paket/);
  invoice = { ...invoice, package_id: 12, currency: null };
  assert.equal((await api.editor.invoice(12, 11)).currency, null);
  assert.ok(calls.every(config => !config.url.includes("/payment/") && !config.url.includes("summary")));
});

test("field cash scope omits staff_id and replay resends the frozen v2 request without fresh source validation", async () => {
  const calls = [];
  const saved = { id: "recovered", title: "Saved", body: "", report_date: "2026-10-22", package_label: "Paket", package: 12,
    author: 2, author_name: "Staff", created_at: "2026-10-22T00:00:00Z", report_type: "field_2", schema_version: 2,
    report_data: {}, source_snapshot: {}, context_snapshot: {}, result: { finance: { transactions: [], by_currency: {}, cash_balances: {} } } };
  globalThis.teamTest = { auth: { accessToken: "field-replay", role: "staff", userId: 2 }, http: async config => {
    calls.push(config);
    return { data: { status: true, data: config.method === "post" ? saved : { package_id: 12, staff_id: 2,
      as_of: "2026-10-22", by_currency: { SAR: { amount: null, known_amount: "0.00", opening: null, status: "unresolved", reasons: ["opening_missing"] },
        IDR: { amount: "0.00", known_amount: "0.00", opening: { amount: "0.00" }, status: "complete", reasons: [] } } } } };
  } };
  const api = createTeamApi("field-replay", "staff", new AbortController().signal);
  assert.equal((await api.editor.cashBalance(12, "2026-10-22")).by_currency.IDR.amount, "0.00");
  assert.deepEqual(calls[0].params, { package_id: 12, as_of: "2026-10-22" });
  const input = { input_version: 2, request_id: "680c184b-f872-4f56-92ea-e463cd86bdbc", package: 12,
    report_type: "field_2", report_date: "2026-10-22", report_data: { transactions: [] } };
  assert.equal((await api.editor.replayFinance(input)).id, "recovered");
  assert.deepEqual(calls[1].data, input);
  await assert.rejects(api.editor.replayFinance({ ...input, input_version: undefined }));
  assert.equal(calls.length, 2);
});

test('report account directory paginates Staff including inactive history and resolves a selected ID without recipient restrictions', async () => {
  const calls=[];
  const account={id:30,username:'Hotel B',role:'staff',is_active:false,report_format:'hotel'};
  globalThis.teamTest={auth:{accessToken:'directory',role:'admin',userId:1},http:async config=>{
    calls.push(config);
    return {data:config.url.endsWith('/30/')?account:{status:true,data:[account],pagination:{count:26,num_pages:2,next:null,previous:null}}};
  }};
  const api=createTeamApi('directory','admin',new AbortController().signal);
  assert.equal(typeof api.reportAccounts,'function');
  const page=await api.reportAccounts('Hotel',2);
  assert.equal(page.count,26);assert.equal(page.items[0].id,30);
  assert.deepEqual(calls[0].params,{search:'Hotel',page:2,page_size:25,role:'staff'});
  assert.equal((await api.reportAccount('30')).report_format,'hotel');
  assert.equal(calls[1].url,'/v1/accounts/users/30/');
  globalThis.teamTest.auth={accessToken:'staff-directory',role:'staff',userId:2};
  const staff=createTeamApi('staff-directory','staff',new AbortController().signal);
  await assert.rejects(staff.reportAccounts('',1), /Super Admin/);
  await assert.rejects(staff.reportAccount('30'), /Super Admin/);
  assert.equal(calls.length,2);
});

test("editor identity reads current server account and rejects another account or missing assignment field", async () => {
  let body = { id: 2, username: 'Hotel Staff', role: 'staff', is_active: true, report_format: 'hotel' };
  globalThis.teamTest = { auth: { accessToken: 'identity-owner', role: 'staff', userId: 2 }, http: async config => {
    assert.equal(config.url, '/v1/accounts/me/');
    return { data: body };
  } };
  const api = createTeamApi('identity-owner', 'staff', new AbortController().signal);
  assert.equal((await api.editor.identity()).report_format, 'hotel');
  body = { ...body, id: 9 };
  await assert.rejects(api.editor.identity(), /Identitas/);
});

test("report downloads are GET-only, use file_type and all filtered pages, and reject late account responses", async () => {
  const calls = [];
  let release;
  globalThis.teamTest = {
    auth: { accessToken: "export-owner", role: "staff" },
    http: (config) => {
      calls.push(config);
      return new Promise((resolve) => {
        release = resolve;
      });
    },
  };
  const api = createTeamApi(
    "export-owner",
    "staff",
    new AbortController().signal,
  );
  const download = api.exportReports("pdf", {
    page: 4,
    author_id: "1",
    search: "Air",
    package_id: "12",
  });
  assert.equal(calls[0].method, "get");
  assert.equal(calls[0].url, "/v1/admin/reports/team-reports/export/");
  assert.deepEqual(calls[0].params, {
    search: "Air",
    package_id: 12,
    file_type: "pdf",
  });
  assert.equal(calls[0].responseType, "blob");
  globalThis.teamTest.auth = { accessToken: "other-owner", role: "staff" };
  release({
    data: new Blob(["%PDF-1.7"]),
    headers: {
      "content-type": "application/pdf",
      "content-disposition": 'attachment; filename="laporan-tim-1.pdf"',
    },
  });
  await assert.rejects(download, /Sesi berubah/);
  await assert.rejects(api.exportReport("saved-1", "pdf"), /Sesi berubah/);
  assert.equal(calls.length, 1);
});
test("account switch prevents a queued write and rejects a late old-account response", async () => {
  const controller = new AbortController();
  let calls = 0,
    resolve;
  globalThis.teamTest = {
    auth: { accessToken: "first", role: "staff" },
    http: () => {
      calls++;
      return new Promise((r) => (resolve = r));
    },
  };
  const api = createTeamApi("first", "staff", controller.signal),
    pending = api.count();
  globalThis.teamTest.auth = { accessToken: "second", role: "staff" };
  resolve({ data: { status: true, data: { unread_count: 8 } } });
  await assert.rejects(pending, /Sesi berubah/);
  await assert.rejects(
    api.createReport({
      title: "Valid",
      body: "Valid",
      report_date: "2026-10-12",
      package_label: "",
    }),
    /Sesi berubah/,
  );
  assert.equal(calls, 1);
});
test("aborted request remains invalid after the same-token lifecycle starts again", async () => {
  let controller = new AbortController(),
    resolve;
  globalThis.teamTest = {
    auth: { accessToken: "same", role: "staff" },
    http: () => new Promise((r) => (resolve = r)),
  };
  const api = createTeamApi("same", "staff", () => controller.signal),
    pending = api.count();
  controller.abort();
  controller = new AbortController();
  resolve({ data: { status: true, data: { unread_count: 5 } } });
  await assert.rejects(pending, /Sesi berubah/);
});
test("Staff report HTTP query excludes author while recipient search paginates", async () => {
  const calls = [];
  globalThis.teamTest = {
    auth: { accessToken: "staff", role: "staff" },
    http: async (config) => {
      calls.push(config);
      return {
        data: {
          status: true,
          data: [],
          pagination: { count: 0, num_pages: 1 },
        },
      };
    },
  };
  let api = createTeamApi("staff", "staff", new AbortController().signal);
  await api.reports({
    page: 2,
    author_id: "9",
    search: " air ",
    date_from: "",
  });
  assert.deepEqual(calls[0].params, { page: 2, page_size: 12, search: "air" });
  assert.equal(calls[0].headers.Authorization, "Bearer staff");
  globalThis.teamTest.auth = { accessToken: "admin", role: "admin" };
  api = createTeamApi("admin", "admin", new AbortController().signal);
  await api.accounts("someone", 2, true);
  assert.deepEqual(calls[1].params, {
    search: "someone",
    page: 2,
    page_size: 25,
    role: "staff",
    is_active: true,
  });
});

test("editor loads every assignment page and only assigned package IDs for Staff; stale editor calls are blocked", async () => {
  const calls = [];
  const pack = {
    id: 12,
    name: "Asli",
    group: "",
    departure_date: null,
    is_archived: false,
    variants: [],
  };
  globalThis.teamTest = {
    auth: { accessToken: "staff-editor", role: "staff" },
    http: async (config) => {
      calls.push(config);
      const page = config.params?.page || 1;
      const items = config.url.includes("report-assignments")
        ? [
            {
              id: page,
              package: page === 1 ? 12 : 13,
              report_type: "hotel",
              is_active: true,
            },
          ]
        : null;
      return {
        data: items
          ? {
              status: true,
              data: items,
              pagination: {
                count: 2,
                num_pages: 2,
                next: page === 1 ? "page2" : null,
                previous: null,
              },
            }
          : { ...pack, id: config.url.includes("/13/") ? 13 : 12 },
      };
    },
  };
  const api = createTeamApi(
    "staff-editor",
    "staff",
    new AbortController().signal,
  );
  const catalog = await api.editor.catalog();
  assert.deepEqual(
    catalog.packages.map((p) => p.id),
    [12, 13],
  );
  assert.equal(
    calls.filter((c) => c.url.includes("report-assignments")).length,
    2,
  );
  assert.ok(!calls.some((c) => c.url === "/v1/paket/"));
  globalThis.teamTest.auth = { accessToken: "new-user", role: "staff" };
  const before = calls.length;
  await assert.rejects(api.editor.catalog(), /Sesi berubah/);
  assert.equal(calls.length, before);
});

test("Admin editor accepts the native complete Paket array without truncating at requested page_size", async () => {
  const packages = Array.from({ length: 125 }, (_, index) => ({
    id: index + 1,
    name: `Paket ${index + 1}`,
    group: "Batch nyata",
    departure_date: "2026-10-20",
    is_archived: false,
    variants: [],
  }));
  globalThis.teamTest = {
    auth: { accessToken: "admin-catalog", role: "admin" },
    http: async () => ({ data: packages }),
  };
  const api = createTeamApi(
    "admin-catalog",
    "admin",
    new AbortController().signal,
  );
  const catalog = await api.editor.catalog();
  assert.equal(catalog.packages.length, 125);
  assert.equal(catalog.packages.at(-1).id, 125);
});

test("Paket filter reads the native unpaginated array and keeps errors distinct from an empty list", async () => {
  let body = [{ id: 71, name: "Qatar", group: "Batch 1" }];
  globalThis.teamTest = {
    auth: { accessToken: "staff-packages", role: "staff" },
    http: async () => ({ data: body }),
  };
  const api = createTeamApi(
    "staff-packages",
    "staff",
    new AbortController().signal,
  );
  assert.deepEqual(await api.packages("Qatar", 1), {
    items: [{ id: 71, name: "Qatar", group: "Batch 1" }],
    count: 1,
    pages: 1,
  });
  body = [];
  assert.deepEqual(await api.packages("absent", 1), {
    items: [],
    count: 0,
    pages: 1,
  });
  body = { status: false, detail: "Service failed" };
  await assert.rejects(api.packages("", 1));
  body = { count: 50 }; // Missing results must not become a successful empty list.
  await assert.rejects(api.packages("", 1));
});

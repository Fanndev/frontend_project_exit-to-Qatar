import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createRequire } from "node:module";
import { realpath, mkdir } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE_PATH || "playwright",
);
const base = "http://127.0.0.1:5293";
let server, browser;
const pkg = {
  id: 12,
  name: "Qatar nyata",
  group: "Batch A",
  departure_date: "2026-11-01",
  is_archived: false,
  package_type: "visa_only",
  variants: [
    { id: 1, name: "Visa", variant_type: "visa_only" },
    { id: 2, name: "Paket penuh", variant_type: "full_package" },
  ],
};
const envelope = (data) => ({ status: true, data });
const pageData = (data) => ({
  ...envelope(data),
  pagination: { count: data.length, num_pages: 1, next: null, previous: null },
});
const row = (i) => ({
  id: i + 1,
  full_name: `Jamaah sumber ${i + 1}`,
  variant_id: 1,
  variant__name: "Varian asli",
  status: "active",
  visa_status: "visa_processing",
  is_checked_in: false,
});

test("Visa jamaah dialog preserves failed edits, moves confirmed issuance and reloads list without report POST", async t => {
  const {page,state}=await open(t,{format:"visa",width:375});
  let current={...row(0),package:12,service_type:"visa_only",passport_number:"DEMO-P1",phone:"",visa_number:"DEMO-V1",visa_document:"/media/demo.pdf"};
  let fail=true,issues=0,edits=0;
  await page.route("**/api/v1/jamaah/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    const send=(data,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
    if(path.endsWith("/by-paket/")) return send(pageData([current,{...current,id:2,visa_status:"visa_issued"},{...current,id:3,visa_status:null},{...current,id:4,status:"cancelled"}]));
    if(route.request().method()==="PATCH"){
      if(path.endsWith("/visa-issued/")){
        issues++;current={...current,visa_status:"visa_issued",departure_date:"2026-10-21",visa_expiry_date:"2027-01-19"};
        return send({data:current});
      }
      edits++;if(fail)return send({full_name:["Nama ditolak backend."]},400);
      current={...current,full_name:"Nama diperbarui"};return send({data:current});
    }
    return send({data:current});
  });
  await choose(page,"visa");
  await page.getByRole("button",{name:"Buka Jamaah sumber 1",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Jamaah sumber 1",exact:true});
  await dialog.getByRole("button",{name:"Edit Data",exact:true}).click();
  await dialog.getByLabel("Nama jamaah *",{exact:true}).fill("Nama diperbarui");
  await dialog.getByRole("button",{name:"Simpan Data",exact:true}).click();
  await dialog.getByText("Nama ditolak backend.",{exact:false}).waitFor();
  assert.equal(await dialog.getByLabel("Nama jamaah *",{exact:true}).inputValue(),"Nama diperbarui");
  fail=false;
  await dialog.getByRole("button",{name:"Simpan Data",exact:true}).click();
  await page.getByRole("button",{name:"Buka Nama diperbarui",exact:true}).waitFor();
  await page.getByRole("button",{name:"Buka Nama diperbarui",exact:true}).click();
  await page.getByRole("dialog").getByRole("button",{name:"Tandai Visa Terbit",exact:true}).click();
  await page.getByLabel("Tanggal mulai visa *",{exact:true}).fill("2026-10-21");
  await page.getByRole("button",{name:"Konfirmasi Visa Terbit",exact:true}).click();
  await page.getByRole("tab",{name:"Visa Sudah Terbit 2",exact:true}).waitFor();
  assert.equal(issues,1);assert.equal(edits,2);assert.equal(state.requests.filter(r=>r.method==="POST" && r.path.endsWith("/team-reports/")).length,0);
  await page.getByRole("button",{name:"Kembali ke daftar",exact:true}).click();
  await page.getByRole("heading",{name:"Laporan Tim",exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
});
test("Saved Visa report has a full page table and separate stored passport counters", async t => {
  const {page,state}=await open(t,{format:"visa",width:375});
  state.saved={id:"saved-editor",title:"Visa tersimpan",body:"",report_date:"2026-10-21",package_label:"Paket Visa",author:2,author_name:"QA",created_at:"2026-10-21T01:00:00Z",package:12,report_type:"visa",schema_version:2,report_data:{passport_al_hatim:12,passport_al_mudhef:7,notes:"Catatan lama"},context_snapshot:{package:pkg},source_snapshot:{pending:[],unknown:[]},result:{pending_count:0},can_edit:true};
  await page.route("**/api/v1/jamaah/by-paket/**",route=>route.fulfill({contentType:"application/json",body:JSON.stringify(pageData([]))}));
  await page.goto(base+"/admin/reports?view=team&report=saved-editor");
  try { await page.getByRole("heading",{name:"Laporan Visa Only",exact:true}).waitFor({timeout:30000}); }
  catch(e){ console.error("Visa saved fixture UI:",(await page.locator("body").innerText()).slice(0,6000),state.errors); throw e; }
  assert.equal(await page.getByRole("dialog").count(),0);
  const summary=page.getByRole("definition");
  assert.ok(await summary.count()>=2);
  assert.match(await page.locator('[aria-label="Jumlah setoran paspor tersimpan"]').innerText(),/Al Hatim\s+12 jamaah\s+Al Mudhef\s+7 jamaah/);
  await page.getByRole("table",{name:"Jamaah Visa Only"}).waitFor();
  await page.getByRole("button",{name:"Edit Data",exact:true}).click();
  await page.getByLabel("Al Hatim (jamaah) *",{exact:true}).waitFor();
  assert.equal(await page.getByLabel("Al Hatim (jamaah) *",{exact:true}).inputValue(),"12");
  await page.getByRole("button",{name:"Batal",exact:true}).click();
  assert.equal(state.requests.filter(r=>["POST","PATCH"].includes(r.method)).length,0);
  let failEdit=true;
  const patches=[];
  await page.route("**/api/v1/admin/reports/team-reports/saved-editor/",async route=>{
    if(route.request().method()==="PATCH"){
      patches.push(route.request().postDataJSON());
      if(failEdit) return route.fulfill({status:400,contentType:"application/json",body:JSON.stringify({report_data:{passport_al_hatim:["Jumlah ditolak server."]}})});
      state.saved={...state.saved,report_data:patches.at(-1).report_data};
    }
    return route.fulfill({contentType:"application/json",body:JSON.stringify(envelope(state.saved))});
  });
  await page.getByRole("button",{name:"Edit Data",exact:true}).click();
  await page.getByLabel("Al Hatim (jamaah) *",{exact:true}).fill("15");
  await page.getByRole("button",{name:"Simpan Perubahan",exact:true}).click();
  await page.getByRole("dialog").getByRole("alert").waitFor();
  assert.equal(await page.getByLabel("Al Hatim (jamaah) *",{exact:true}).inputValue(),"15");
  failEdit=false;
  await page.getByRole("button",{name:"Simpan Perubahan",exact:true}).click();
  await page.getByRole("status").filter({hasText:"Laporan berhasil diperbarui."}).waitFor();
  assert.match(await page.locator('[aria-label="Jumlah setoran paspor tersimpan"]').innerText(),/Al Hatim\s+15 jamaah/);
  assert.deepEqual(patches[1],{report_data:{passport_al_hatim:15,passport_al_mudhef:7,notes:"Catatan lama"},previous_report_data:{passport_al_hatim:12,passport_al_mudhef:7,notes:"Catatan lama"}});
  assert.equal(state.requests.filter(r=>r.method==="POST").length,0);
  for(const width of [375,768,1024,1440]){
    await page.setViewportSize({width,height:1000});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
});

test("Visa partial failure retries only failed jamaah and retains dates without submitting the report",async t=>{
  const {page,state}=await open(t,{format:"visa",width:768});
  let failSecond=true;
  const people=[1,2].map(id=>({...row(id-1),package:12,service_type:"visa_only",passport_number:"DEMO-P"+id,visa_number:"DEMO-V"+id,visa_document:"/media/demo.pdf"}));
  const calls=[];
  await page.route("**/api/v1/jamaah/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path.endsWith("/by-paket/"))return route.fulfill({contentType:"application/json",body:JSON.stringify(pageData(people))});
    const id=Number(path.split("/").filter(Boolean).at(-2));
    calls.push(id);
    if(id===2 && failSecond)return route.fulfill({status:400,contentType:"application/json",body:JSON.stringify({detail:"Dokumen harus diperiksa."})});
    people[id-1]={...people[id-1],visa_status:"visa_issued"};
    return route.fulfill({contentType:"application/json",body:JSON.stringify({data:people[id-1]})});
  });
  await choose(page,"visa");
  await page.getByLabel("Setor paspor ke Al Hatim (jamaah) *",{exact:true}).fill("12");
  await page.getByLabel("Setor paspor ke Al Mudhef (jamaah) *",{exact:true}).fill("7");
  await page.getByRole("checkbox",{name:"Pilih Jamaah sumber 1",exact:true}).check();
  await page.getByRole("checkbox",{name:"Pilih Jamaah sumber 2",exact:true}).check();
  await page.getByRole("button",{name:"Tandai Visa Terbit",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Konfirmasi Visa Terbit",exact:true});
  await dialog.getByLabel("Tanggal mulai visa *",{exact:true}).fill("2026-10-22");
  await dialog.getByRole("button",{name:"Ya, Visa Terbit",exact:true}).click();
  await dialog.getByRole("alert").waitFor();
  assert.equal(await dialog.getByLabel("Tanggal mulai visa *",{exact:true}).inputValue(),"2026-10-22");
  assert.deepEqual(calls,[1,2]);
  failSecond=false;
  await dialog.getByRole("button",{name:"Ya, Visa Terbit",exact:true}).click();
  await page.getByRole("tab",{name:"Visa Sudah Terbit 2",exact:true}).waitFor();
  assert.deepEqual(calls,[1,2,2]);
  assert.equal(state.requests.filter(r=>r.method==="POST").length,0);
});

test("Visa table checkbox requires confirmation, cancellation never issues a visa, and success refreshes counts", async t => {
  const {page,state}=await open(t,{format:"visa",width:375});
  let current={...row(0),package:12,service_type:"visa_only",passport_number:"DEMO-P1",visa_number:"DEMO-V1",visa_document:"/media/demo.pdf"};
  let issues=0;
  await page.route("**/api/v1/jamaah/**",async route=>{
    if(route.request().method()==="PATCH") { issues++; current={...current,visa_status:"visa_issued"}; }
    return route.fulfill({contentType:"application/json",body:JSON.stringify(
      new URL(route.request().url()).pathname.endsWith("/by-paket/") ? pageData([current]) : {data:current}
    )});
  });
  await choose(page,"visa");
  await page.getByLabel("Setor paspor ke Al Hatim (jamaah) *",{exact:true}).fill("12");
  await page.getByLabel("Setor paspor ke Al Mudhef (jamaah) *",{exact:true}).fill("7");
  const table=page.getByRole("table",{name:"Jamaah Visa Only"});
  await table.waitFor();
  await table.getByRole("checkbox",{name:"Pilih Jamaah sumber 1",exact:true}).check();
  assert.equal(issues,0);
  await page.getByRole("button",{name:"Tandai Visa Terbit",exact:true}).click();
  let dialog=page.getByRole("dialog",{name:"Konfirmasi Visa Terbit",exact:true});
  await dialog.getByRole("button",{name:"Batal",exact:true}).click();
  assert.equal(issues,0);
  assert.equal(await table.getByRole("checkbox",{name:"Pilih Jamaah sumber 1",exact:true}).isChecked(),true);
  await page.getByRole("button",{name:"Tandai Visa Terbit",exact:true}).click();
  dialog=page.getByRole("dialog",{name:"Konfirmasi Visa Terbit",exact:true});
  await dialog.getByLabel("Tanggal mulai visa *",{exact:true}).fill("2026-10-21");
  await dialog.getByRole("button",{name:"Ya, Visa Terbit",exact:true}).click();
  await page.waitForTimeout(500);
  await page.getByRole("tab",{name:"Visa Sudah Terbit 1",exact:true}).waitFor();
  assert.equal(issues,1);
  assert.equal(state.requests.filter(r=>r.method==="POST" && r.path.endsWith("/team-reports/")).length,0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
});

before(async () => {
  server = await createServer({
    logLevel: "error",
    cacheDir: "node_modules/.vite-report-editor-qa",
    server: {
      host: "127.0.0.1",
      port: 5293,
      strictPort: true,
      fs: { allow: [process.cwd(), await realpath("node_modules")] },
    },
  });
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    ...(process.env.BROWSER_EXECUTABLE_PATH
      ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH }
      : { channel: "msedge" }),
  });
  await mkdir(".qa_runtime/report-editor", { recursive: true });
});
after(async () => {
  await browser?.close();
  await server?.close();
});
async function open(
  t,
  {
    role = "staff",
    width = 1440,
    assigned = ["hotel", "visa", "full_package", "field_1", "field_2"],
    catalogError = false,
    listCount = 0,
    format = "full_package",
  } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height: 1000 },
  });
  t.after(() => context.close());
  // Contract fixtures use bundled fonts; external font latency must not block screenshots.
  await context.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, (route) =>
    route.abort(),
  );
  const token =
    "e30." +
    Buffer.from(
      JSON.stringify({
        user_id: role === "admin" ? 1 : 2,
        role,
        jti: "team-editor-fixture-session",
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    ).toString("base64url") +
    ".fixture";
  await context.addInitScript(
    ({ token, role }) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem(
        "adminSession",
        JSON.stringify({ accessToken: token, role }),
      );
    },
    { token, role },
  );
  const state = {
    format: role === "admin" ? null : format,
    identityError: false,
    changeFormatOnPost: false,
    requests: [],
    errors: [],
    fail: false,
    conflict: false,
    sourceVersion: 1,
    slowSave: false,
    catalogError,
    contextError: false,
    saved: null,
    listReport: null,
    errorData: null,
    finalName: "",
    exportError: false,
    exportDelay: 0,
  };
  await context.route("**/api/**", async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      raw = request.postDataJSON();
    state.requests.push({
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      method: request.method(),
      body: raw,
    });
    const send = (body, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (url.pathname.endsWith("/export/")) {
      if (state.exportDelay)
        await new Promise((resolve) => setTimeout(resolve, state.exportDelay));
      if (state.exportError)
        return send({ detail: "Hasil filter kosong atau unduhan gagal." }, 404);
      const xlsx = url.searchParams.get("file_type") === "xlsx";
      return route.fulfill({
        status: 200,
        contentType: xlsx
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "application/pdf",
        headers: {
          "Content-Disposition": `attachment; filename="laporan-tim-${url.pathname.includes("saved-editor") ? "saved-editor" : "hasil-filter-26"}.${xlsx ? "xlsx" : "pdf"}"`,
        },
        body: xlsx
          ? Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00])
          : "%PDF-1.7\nQA fixture",
      });
    }
    if (url.pathname.endsWith("/accounts/me/"))
      return state.identityError
        ? send({ detail: "Akun gagal dimuat." }, 503)
        : send({
            id: JSON.parse(
              Buffer.from(
                request.headers().authorization.split(" ")[1].split(".")[1],
                "base64url",
              ).toString(),
            ).user_id,
            username: "QA",
            role,
            is_active: true,
            report_format: state.format,
          });
    if (url.pathname.endsWith("/staff-notes/unread-count/"))
      return send(envelope({ unread_count: 0 }));
    if (url.pathname.endsWith("/report-assignments/"))
      return state.catalogError
        ? send({ detail: "Penugasan gagal dimuat." }, 503)
        : send(
            pageData(
              assigned.map((report_type, i) => ({
                id: i + 1,
                package: 12,
                report_type,
                is_active: true,
                staff: 2,
                created_by: 1,
                created_at: "2026-10-16T01:00:00Z",
              })),
            ),
          );
    if (url.pathname.endsWith("/paket/12/")) return send(envelope(pkg));
    if (url.pathname.endsWith("/paket/")) return send(pageData([pkg]));
    if (url.pathname.endsWith("/finance-transactions/cash-balance/")) return send(envelope({ package_id: 12,
      staff_id: role === "admin" ? 1 : 2, as_of: url.searchParams.get("as_of"), by_currency: Object.fromEntries(["SAR", "IDR"].map(currency => [currency,
        { amount: null, known_amount: "0.00", opening: null, status: "unresolved", reasons: ["opening_missing"] }])) }));
    if (url.pathname.endsWith("/bus/"))
      return send(
        pageData([
          { id: 7, package: 12, bus_number: 1, capacity: 50, status: "active" },
        ]),
      );
    if (url.pathname.endsWith("/report-context/")) {
      if (state.contextError)
        return send({ detail: "Sumber belum dapat dimuat." }, 503);
      const kind = url.searchParams.get("report_type"),
        bus = url.searchParams.get("bus_id"),
        rows = Array.from(
          { length: state.sourceVersion === 1 ? 125 : 126 },
          (_, i) => row(i),
        );
      const buses =
        kind === "visa"
          ? []
          : [{ id: 7, bus_number: 1, capacity: 50, status: "active" }];
      const source =
        kind === "visa"
          ? { pending: rows, unknown: [] }
          : kind === "field_2"
            ? {
                groups: [
                  {
                    variant_id: 1,
                    variant_name: "Varian asli backend",
                    is_unknown: false,
                    count: rows.length,
                    jamaah: rows,
                  },
                  {
                    variant_id: null,
                    variant_name: "Varian belum ditentukan",
                    is_unknown: true,
                    count: 0,
                    jamaah: [],
                  },
                ],
              }
            : { jamaah: rows };
      return send(
        envelope({
          package: pkg,
          buses,
          selected_bus: bus ? buses[0] : null,
          source_snapshot: source,
          result:
            kind === "visa"
              ? { pending_count: rows.length, unknown_count: 0 }
              : { jamaah_count: rows.length },
          quantity_basis: {
            jamaah_count: rows.length,
            bus_count: buses.length,
            scope: { package_id: 12, bus_id: bus ? +bus : null },
            jamaah_statuses: ["active"],
            bus_definition: "Bus nyata, bukan kapasitas perkiraan.",
          },
          preview_token: `token-${state.sourceVersion}`,
          preview_expires_in: 1800,
        }),
      );
    }
    if (
      url.pathname.endsWith("/team-reports/") &&
      request.method() === "POST"
    ) {
      if (state.changeFormatOnPost) {
        state.format = "field_2";
        return send(
          { report_type: ["Format harus sesuai penetapan akun Staff."] },
          400,
        );
      }
      if (state.slowSave)
        await new Promise((resolve) =>
          setTimeout(resolve, Number(state.slowSave) || 700),
        );
      if (state.conflict)
        return send(
          {
            code: "source_changed",
            detail: "Data sumber berubah. Periksa ulang sebelum menyimpan.",
          },
          409,
        );
      if (state.errorData) return send(state.errorData, 400);
      if (state.fail)
        return send(
          {
            report_data: {
              activity_summary: ["Ringkasan wajib diisi."],
            },
          },
          400,
        );
      state.saved = {
        id: "saved-editor",
        title: "Judul final dari server",
        body: "",
        report_date: raw.report_date,
        package_label: "Qatar snapshot",
        author: role === "admin" ? 1 : 2,
        author_name: "Penulis server",
        created_at: "2026-10-16T02:00:00Z",
        package: 12,
        report_type: raw.report_type,
        schema_version: raw.report_type === "visa" || raw.input_version === 2 ? 2 : 1,
        report_data: raw.report_data,
        context_snapshot: { package: pkg },
        source_snapshot: {},
        result:
          raw.report_type === "hotel"
            ? {
                room_count: raw.report_data.rooms.length,
                people_count: raw.report_data.rooms.reduce(
                  (n, room) => n + room.people,
                  0,
                ),
                bed_count: 2,
              }
            : raw.report_type === "field_1"
              ? {
                  currencies: {
                    SAR: { expenses_total: "0.30", remaining: "0.70" },
                  },
                }
              : { pending_count: 126 },
      };
      if (raw.input_version === 2) state.saved.result = { jamaah_count: 125, finance: {
        transactions: raw.report_data.transactions.map(row => ({ ...row, amount: row.item === "Air" ? "0.30" : "500000.00", status: "recorded" })),
        by_currency: { SAR: { operational_expenses: "0.30", internal_transfer_in: "0.00", internal_transfer_out: "0.00" },
          IDR: { operational_expenses: "500000.00", internal_transfer_in: "0.00", internal_transfer_out: "0.00" } },
        cash_balances: { SAR: { amount: "0.70", known_amount: "0.70", status: "complete", cash_on_hand: null, reasons: [] },
          IDR: { amount: "0.00", known_amount: "0.00", status: "complete", cash_on_hand: "0.00", reasons: [] } }, calculated_at: "2026-10-22T00:00:00Z" } };
      if (state.finalName && raw.report_type === "full_package")
        state.saved.report_data = {
          ...raw.report_data,
          activity_summary: state.finalName,
        };
      return send(envelope(state.saved), 201);
    }
    if (url.pathname.endsWith("/team-reports/saved-editor/"))
      return send(envelope(state.saved));
    if (url.pathname.endsWith("/team-reports/") && state.listReport)
      return send(pageData([state.listReport]));
    if (url.pathname.endsWith("/team-reports/") && listCount)
      return send({
        ...pageData([
          {
            id: "list-1",
            title: "Laporan terjaga",
            body: "Isi lama",
            report_date: "2026-10-16",
            package_label: "Qatar nyata",
            author: 2,
            author_name: "Staff",
            created_at: "2026-10-16T01:00:00Z",
            report_type: "legacy",
          },
        ]),
        pagination: {
          count: listCount,
          num_pages: 3,
          next: null,
          previous: null,
        },
      });
    return send(pageData([]));
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  page.on("pageerror", (e) => state.errors.push(e.message));
  await page.goto(
    base + "/admin/reports?view=team&tab=notes&search=terjaga&page=2&compose=1",
    { waitUntil: "domcontentloaded", timeout: 60000 },
  );
  await page
    .getByRole("heading", {
      name:
        format === "field_1" && role === "staff"
          ? "Laporan Keberangkatan"
          : format === "visa" && role === "staff" ? "Laporan Visa Only" : "Buat Laporan",
      exact: true,
    })
    .waitFor({timeout:30000});
  return { page, state };
}
async function choose(page, kind) {
  const labels = {
    hotel: "Hotel",
    field_1: "Lapangan 1",
    field_2: "Lapangan 2",
    full_package: "Exit Qatar / Full Paket",
    visa: "Visa Only",
  };
  const card = page
    .getByRole("region", { name: "Pilih jenis laporan Admin" })
    .getByRole("button", { name: labels[kind], exact: true });
  if (await card.count()) await card.click();
  await page
    .getByLabel(
      kind === "field_1" ? "Paket keberangkatan *" : "Paket laporan *",
      { exact: true },
    )
    .selectOption("12");
}
test("assigned Staff opens its form directly with read-only identity and no generic context or free format selector", async (t) => {
  const { page, state } = await open(t, {
    format: "full_package",
    assigned: ["field_2"],
  });
  await page.getByLabel("Ringkasan kegiatan *", { exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Format laporan *", { exact: true }).count(),
    0,
  );
  assert.equal(
    await page.getByText("1. Konteks laporan", { exact: true }).count(),
    0,
  );
  assert.ok(
    (
      await page.locator('[data-testid="report-editor"] > header').innerText()
    ).includes("QA · Exit Qatar / Full Paket"),
  );
  await page.setViewportSize({ width: 375, height: 812 });
  await choose(page, "full_package");
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 0);
});
async function fillManual(page) {
  await choose(page, "full_package");
  await page
    .getByLabel("Ringkasan kegiatan *", { exact: true })
    .fill("Ringkasan manual");
}

test("Visa Staff opens its assigned form, validates manual deposits and saves no bus at 375px", async (t) => {
  const { page, state } = await open(t, { format: "visa", width: 375 });
  await choose(page, "visa");
  await page.getByText("125 jamaah belum terbit", { exact: true }).waitFor();
  assert.equal(await page.getByLabel("Bus laporan", { exact: true }).count(), 0);
  assert.equal(await page.getByLabel("Format laporan *", { exact: true }).count(), 0);
  const save = page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true });
  await save.click();
  assert.equal(state.requests.filter(r => r.method === "POST").length, 0);
  await page.getByLabel("Setor paspor ke Al Hatim (jamaah) *", { exact: true }).fill("12");
  await page.getByLabel("Setor paspor ke Al Mudhef (jamaah) *", { exact: true }).fill("0");
  state.errorData = { report_data: { passport_al_hatim: ["Jumlah setoran tidak valid."] } };
  await save.click();
  await page.getByText("Jumlah setoran tidak valid.", { exact: true }).last().waitFor();
  assert.equal(await page.getByLabel("Setor paspor ke Al Hatim (jamaah) *", { exact: true }).inputValue(), "12");
  state.errorData = null;
  await save.click();
  await page.getByRole("button", { name: "Salin Lagi", exact: true }).waitFor();
  const writes = state.requests.filter(r => r.method === "POST");
  assert.equal(writes.length, 2);
  assert.deepEqual(writes[1].body.report_data, { passport_al_hatim: 12, passport_al_mudhef: 0, notes: "" });
  assert.ok(!state.requests.some(r => r.path.endsWith("/bus/")));
  assert.ok((await page.getByLabel("Teks pesan laporan", { exact: true }).inputValue()).includes("Al Hatim: 12 jamaah"));
  await page.getByRole("button", { name: "Salin Lagi", exact: true }).click();
  assert.equal(state.requests.filter(r => r.method === "POST").length, 2);
  assert.deepEqual(state.errors, []);
});

test("Field 1 review: account opens nine ordered items without universal rates; inputs fit mobile and errors remain linked", async (t) => {
  const { page, state } = await open(t, { format: "field_1" });
  await page
    .getByLabel("Paket keberangkatan *", { exact: true })
    .selectOption("12");
  await page.getByRole("textbox", { name: "Item 1 *", exact: true }).waitFor();
  const names = [
    "Bus Abu Ziad",
    "Bakhsis Supir",
    "Air Mineral",
    "Nasi Qatar",
    "Snack",
    "Nasi Saudi",
    "Gaji Ketua Bus",
    "Kuota eSIM",
    "Kopi dan Rokok",
  ];
  for (let i = 1; i <= 9; i++) {
    assert.equal(
      await page.getByLabel(`Item ${i} *`, { exact: true }).inputValue(),
      names[i - 1],
    );
    assert.equal(
      await page
        .getByLabel(`Tarif satuan ${i} *`, { exact: true })
        .inputValue(),
      "",
    );
    assert.equal(
      await page.getByLabel(`Kuantitas ${i} *`, { exact: true }).inputValue(),
      "",
    );
  }
  assert(
    (
      await page.locator('[data-testid="report-editor"] > header').innerText()
    ).includes("QA · Format Lapangan 1"),
  );
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const overflow = await page
      .locator('[data-testid="report-editor"]')
      .evaluate(
        (el) =>
          [...el.querySelectorAll("input, select, textarea")]
            .map((e) => e.getBoundingClientRect())
            .filter((r) => r.width && (r.left < 0 || r.right > innerWidth + 1))
            .length,
      );
    assert.equal(overflow, 0, `inputs overflow ${width}`);
    await page.evaluate(() => window.scrollTo(0, 0));
    if (process.env.QA_SCREENSHOTS === "1") await page.screenshot({
      path: `.qa_runtime/report-editor/field1-form-${width}.png`,
      fullPage: true,
    });
  }
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("role") === "alert",
  );
  await page
    .getByRole("link", { name: /Isi bilangan bulat/ })
    .first()
    .click();
  await page.waitForFunction(
    () => document.activeElement?.id === "report_data.transactions.0.quantity",
  );
  assert.equal(
    await page
      .getByLabel("Kuantitas 1 *", { exact: true })
      .getAttribute("aria-invalid"),
    "true",
  );
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 0);
});

test("Field 1 compact editor keeps inputs when switching full-width tabs and aligns desktop rows", async (t) => {
  const { page, state } = await open(t, { format: "field_1" });
  await choose(page, "field_1");
  const inputTab = page.getByRole("tab", { name: "Isi", exact: true });
  const previewTab = page.getByRole("tab", { name: "Pratinjau", exact: true });
  assert.equal(await inputTab.isVisible(), true);
  assert.equal(await previewTab.isVisible(), true);
  await page.getByLabel("Kuantitas 1 *", { exact: true }).fill("3");
  await page.getByLabel("Tarif satuan 1 *", { exact: true }).fill("15");
  const table = page.getByRole("table", { name: "Tabel pengeluaran operasional" });
  const fields = ["Item 1 *", "Kuantitas 1 *", "Dasar / satuan 1 *", "Tarif satuan 1 *", "Mata uang 1 *"];
  const boxes = await Promise.all(fields.map(name => page.getByLabel(name, { exact: true }).boundingBox()));
  assert.ok(Math.max(...boxes.map(b => b.y)) - Math.min(...boxes.map(b => b.y)) < 2, "desktop controls share one row");
  assert.equal(await page.getByLabel("Teks pesan laporan", { exact: true }).isVisible(), false);
  await page.getByText("Lihat contoh tarif", { exact: true }).click();
  assert.ok((await page.getByRole("group", { name: "Contoh tarif" }).innerText()).includes("13.000 SAR"));
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await previewTab.click();
    assert.ok((await page.getByLabel("Teks pesan laporan", { exact: true }).inputValue()).includes("3 bus × 15 SAR"));
    assert.equal(await table.isVisible(), false);
    await inputTab.focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.getByLabel("Kuantitas 1 *", { exact: true }).inputValue(), "3");
    assert.equal(await page.getByLabel("Tarif satuan 1 *", { exact: true }).inputValue(), "15");
    assert.equal(await page.locator('[data-testid="report-editor"]').evaluate(el =>
      [...el.querySelectorAll("input, select")].some(e => {
        const r = e.getBoundingClientRect();
        return r.width && (r.left < 0 || r.right > innerWidth + 1);
      })), false, `no clipped controls at ${width}`);
  }
  assert.equal(state.requests.filter(r => r.method === "POST").length, 0);
  assert.deepEqual(state.errors, []);
});

test("Visa Only editor uses full-width tabs on all viewports and retains deposit values", async (t) => {
  const { page, state } = await open(t, { format: "visa" });
  await choose(page, "visa");
  const inputTab = page.getByRole("tab", { name: "Isi", exact: true });
  const previewTab = page.getByRole("tab", { name: "Pratinjau", exact: true });
  assert.equal(await inputTab.isVisible(), true);
  assert.equal(await previewTab.isVisible(), true);
  await page.getByLabel("Setor paspor ke Al Hatim (jamaah) *", { exact: true }).fill("14");
  await page.getByLabel("Setor paspor ke Al Mudhef (jamaah) *", { exact: true }).fill("6");
  await page.getByRole("tab", { name: /Visa Belum Terbit/ }).waitFor();
  await page.getByRole("tab", { name: /Visa Sudah Terbit/ }).waitFor();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await previewTab.click();
    const previewVal = await page.getByLabel("Teks pesan laporan", { exact: true }).inputValue();
    assert.ok(previewVal.includes("Al Hatim: 14 jamaah"));
    assert.ok(previewVal.includes("📋 LAPORAN VISA BELUM TERBIT"));
    assert.ok(previewVal.includes("EXIT QATAR BY MISYKAT"));
    assert.equal(await page.getByLabel("Setor paspor ke Al Hatim (jamaah) *", { exact: true }).isVisible(), false);
    if (width === 1440) {
      await page.screenshot({ path: `.qa_runtime/report-editor/visa-preview-1440.png`, fullPage: true });
    }
    await inputTab.click();
    assert.equal(await page.getByLabel("Setor paspor ke Al Hatim (jamaah) *", { exact: true }).inputValue(), "14");
    assert.equal(await page.getByLabel("Setor paspor ke Al Mudhef (jamaah) *", { exact: true }).inputValue(), "6");
    if (width === 1440) {
      await page.screenshot({ path: `.qa_runtime/report-editor/visa-editor-1440.png`, fullPage: true });
    }
  }
  assert.equal(state.requests.filter(r => r.method === "POST").length, 0);
  assert.deepEqual(state.errors, []);
});

test("Field 1 review: list is compact and renders stored SAR/IDR totals, not nine expense columns", async (t) => {
  const { page, state } = await open(t, { format: "field_1" });
  state.listReport = {
    id: "saved-editor",
    title: "Lapangan 1 QA",
    body: "",
    report_date: "2026-10-16",
    package_label: "Paket snapshot",
    package: 12,
    author: 2,
    author_name: "QA",
    created_at: "2026-10-16T01:00:00Z",
    report_type: "field_1",
    schema_version: 1,
    report_data: { bus: 7 },
    context_snapshot: {
      package: { departure_date: "2026-11-01" },
      selected_bus: { id: 7, bus_number: 3 },
    },
    source_snapshot: {},
    result: {
      jamaah_count: 125,
      currencies: {
        SAR: { expenses_total: "26000.50" },
        IDR: { expenses_total: "2000000.00" },
      },
    },
  };
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  const table = page.getByRole("table", {
    name: "Laporan Lapangan 1",
    exact: true,
  });
  await page
    .getByRole("button", { name: "Segarkan Laporan", exact: true })
    .click();
  await table.waitFor();
  assert.equal(await table.getByRole("columnheader").count(), 5);
  await table.getByText("26.000,50", { exact: true }).waitFor();
  await table.getByText("2.000.000", { exact: true }).waitFor();
  await table.getByText("Bus 3", { exact: true }).waitFor();
  await table.getByText("125 jamaah", { exact: true }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get("search"), "terjaga");
  await page.evaluate(() => window.scrollTo(0, 0));
  if (process.env.QA_SCREENSHOTS === "1") await page.screenshot({
    path: ".qa_runtime/report-editor/field1-list-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 375, height: 812 });
  const card = page.getByTestId("team-report-card");
  await card.waitFor();
  assert.equal(
    await card.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    true,
  );
  assert.equal(
    await card.getByRole("button", { name: "Buka", exact: true }).count(),
    1,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  if (process.env.QA_SCREENSHOTS === "1") await page.screenshot({
    path: ".qa_runtime/report-editor/field1-list-mobile.png",
    fullPage: true,
  });
});

test("unassigned Staff sees instructions, no random form, and no package/catalog requests", async (t) => {
  const { page, state } = await open(t, { format: null });
  await page
    .getByRole("heading", {
      name: "Format laporan belum ditetapkan",
      exact: true,
    })
    .waitFor();
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).count(),
    0,
  );
  assert.equal(
    await page
      .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
      .count(),
    0,
  );
  assert.equal(
    state.requests.some(
      (r) =>
        r.path.includes("/report-assignments/") || r.path.includes("/paket/"),
    ),
    false,
  );
});
test("format change before save blocks POST, preserves old input, and requires explicit confirmation", async (t) => {
  const { page, state } = await open(t);
  await fillManual(page);
  state.format = "field_2";
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page.getByText(/Penetapan format akun berubah menjadi/).waitFor();
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 0);
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Ringkasan manual",
  );
  await page
    .getByRole("button", { name: "Gunakan penetapan terbaru", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Pertahankan isian", exact: true })
    .click();
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Ringkasan manual",
  );
  await page
    .getByRole("button", { name: "Gunakan penetapan terbaru", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Ganti konteks", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Rekap Lapangan 2", exact: true })
    .waitFor();
  assert.equal(await page.getByRole("dialog").count(), 0);
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).count(),
    0,
  );
});
test("account recheck failure blocks save but retains editable input and can be retried", async (t) => {
  const { page, state } = await open(t);
  await fillManual(page);
  state.identityError = true;
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Coba muat akun lagi", exact: true })
    .waitFor();
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Ringkasan manual",
  );
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 0);
  state.identityError = false;
  await page
    .getByRole("button", { name: "Coba muat akun lagi", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .waitFor({ state: "visible" });
  await page.waitForFunction(
    () =>
      ![...document.querySelectorAll("button")].find((b) =>
        b.textContent.includes("Simpan & Salin Pesan"),
      )?.disabled,
  );
});
test("server format rejection after preflight reloads identity without clearing input or faking success", async (t) => {
  const { page, state } = await open(t);
  await fillManual(page);
  state.changeFormatOnPost = true;
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page.getByText(/Penetapan format akun berubah menjadi/).waitFor();
  await page
    .getByRole("alert", { name: "Periksa isian laporan" })
    .getByText("Format harus sesuai penetapan akun Staff.", { exact: true })
    .waitFor();
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Ringkasan manual",
  );
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 1);
  assert.equal(state.saved, null);
});

test("compact editor header keeps the save status readable on its light chip", async (t) => {
  const { page } = await open(t);
  const chip = page.locator('[data-testid="report-editor"] > header > span');
  assert.equal(await chip.innerText(), "Belum disimpan");
  const colors = await chip.evaluate((element) => {
    const style = getComputedStyle(element);
    return { text: style.color, background: style.backgroundColor };
  });
  assert.equal(colors.text, "rgb(23, 35, 56)");
  assert.equal(colors.background, "rgb(250, 248, 245)");
});

test("mobile preview tabs preserve input, keyboard navigation works, and unsaved content cannot be copied or downloaded", async (t) => {
  const { page, state } = await open(t, { width: 375 });
  await fillManual(page);
  await page.getByRole("tab", { name: "Pratinjau", exact: true }).click();
  const preview = page.getByLabel("Teks pesan laporan", { exact: true });
  await preview.waitFor();
  assert.ok((await preview.inputValue()).includes("Belum disimpan"));
  assert.ok((await preview.inputValue()).includes("Ringkasan manual"));
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).isVisible(),
    false,
  );
  assert.equal(
    await page
      .getByRole("button", { name: "Salin Pesan", exact: true })
      .count(),
    0,
  );
  await page
    .getByRole("tab", { name: "Pratinjau", exact: true })
    .press("ArrowLeft");
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Ringkasan manual",
  );
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const bounds = await page.getByTestId("report-editor").boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1);
  }
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 0);
});

async function clipboard(page, fail = true) {
  await page.evaluate((fail) => {
    window.reportClipboard = { fail, calls: [] };
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.reportClipboard.calls.push(text);
          if (window.reportClipboard.delay)
            await new Promise((resolve) =>
              setTimeout(resolve, window.reportClipboard.delay),
            );
          if (window.reportClipboard.fail) throw new Error("Clipboard denied");
        },
      },
    });
  }, fail);
}
test("save succeeds once despite clipboard failure; retry uses final snapshot without POST and keep focus", async (t) => {
  const { page, state } = await open(t);
  await fillManual(page);
  await clipboard(page);
  state.finalName = "Nama final server";
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page
    .getByRole("status")
    .filter({ hasText: "Laporan tersimpan, pesan belum tersalin" })
    .waitFor();
  const fallback = page.getByLabel("Teks pesan laporan", { exact: true });
  assert.ok((await fallback.inputValue()).includes("Nama final server"));
  assert.ok(!(await fallback.inputValue()).includes("Ringkasan manual"));
  await page.evaluate(() => {
    window.reportClipboard.fail = false;
    window.reportClipboard.delay = 400;
  });
  const retry = page.getByRole("button", { name: "Salin Lagi", exact: true });
  await retry.click();
  await page
    .getByRole("status")
    .filter({ hasText: "Pesan tersalin" })
    .waitFor();
  assert.equal(
    await retry.evaluate((el) => document.activeElement === el),
    true,
  );
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 1);
  const copied = await page.evaluate(() => window.reportClipboard.calls.at(-1));
  assert.ok(
    copied.includes("Qatar snapshot") &&
      copied.includes("Nama final server") &&
      copied.includes("Tanggal laporan:"),
  );
});
test("failed save never copies and unavailable clipboard offers a selectable manual fallback after save", async (t) => {
  const { page, state } = await open(t);
  await fillManual(page);
  await clipboard(page, false);
  state.fail = true;
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page.getByRole("alert", { name: "Periksa isian laporan" }).waitFor();
  await page
    .getByText("Gagal simpan · isian dipertahankan", { exact: true })
    .waitFor();
  assert.deepEqual(await page.evaluate(() => window.reportClipboard.calls), []);
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Ringkasan manual",
  );
  state.fail = false;
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    }),
  );
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page
    .getByRole("status")
    .filter({ hasText: "pesan belum tersalin" })
    .waitFor();
  await page
    .getByRole("button", { name: "Pilih teks untuk salin manual", exact: true })
    .click();
  assert.ok(
    await page
      .getByLabel("Teks pesan laporan", { exact: true })
      .evaluate((el) => el.selectionEnd > el.selectionStart),
  );
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 2);
});
test("delayed export success/error preserves the keyboard focus on its trigger and does not allow another request", async (t) => {
  const { page, state } = await open(t, { listCount: 26 });
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  state.exportDelay = 1000;
  for (const fail of [false, true]) {
    state.exportError = fail;
    const response = page.waitForResponse((res) =>
      new URL(res.url()).pathname.endsWith("/team-reports/export/"),
    );
    await page
      .getByRole("button", { name: "Unduh hasil filter", exact: true })
      .press("Enter");
    await page
      .getByRole("menuitem", { name: "PDF · Seluruh Hasil Filter (Semua Halaman)", exact: true })
      .press("Enter");
    await page.getByRole("menu").waitFor({ state: "hidden" });
    assert.equal(
      await page
        .getByRole("button", { name: "Menyiapkan unduhan…", exact: true })
        .evaluate((el) => document.activeElement === el),
      true,
    );
    await page.keyboard.press("Enter");
    assert.equal(await page.getByRole("menu").count(), 0);
    await response;
    await page
      .getByRole("button", { name: "Unduh hasil filter", exact: true })
      .waitFor();
    assert.equal(
      await page
        .getByRole("button", { name: "Unduh hasil filter", exact: true })
        .evaluate((el) => document.activeElement === el),
      true,
    );
  }
  assert.equal(
    state.requests.filter((r) => r.path.endsWith("/export/")).length,
    2,
  );
});

test("downloads distinguish saved report from all filtered pages, respect role query, and show JSON errors without files", async (t) => {
  const { page, state } = await open(t, { listCount: 26 });
  await fillManual(page);
  await clipboard(page, false);
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("heading", { name: "Judul final dari server", exact: true })
    .waitFor();
  await page
    .getByRole("button", { name: "Unduh laporan ini", exact: true })
    .click();
  const one = page.waitForEvent("download");
  await page
    .getByRole("menuitem", { name: "PDF · Satu Laporan Ini", exact: true })
    .click();
  assert.equal((await one).suggestedFilename(), "laporan-tim-saved-editor.pdf");
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Unduh hasil filter", exact: true })
    .click();
  const all = page.waitForEvent("download");
  await page
    .getByRole("menuitem", { name: "Excel · Seluruh Hasil Filter (Semua Halaman)", exact: true })
    .click();
  assert.equal(
    (await all).suggestedFilename(),
    "laporan-tim-hasil-filter-26.xlsx",
  );
  const exportRequest = state.requests
    .filter((r) => r.path.endsWith("/team-reports/export/"))
    .at(-1);
  assert.deepEqual(exportRequest.query, {
    search: "terjaga",
    file_type: "xlsx",
  });
  state.exportError = true;
  await page
    .getByRole("button", { name: "Unduh hasil filter", exact: true })
    .click();
  await page
    .getByRole("menuitem", { name: "PDF · Seluruh Hasil Filter (Semua Halaman)", exact: true })
    .click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Hasil filter kosong atau unduhan gagal." })
    .waitFor();
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 1);
});

test("unsaved manual input survives browser Back and sidebar navigation, but explicit discard clears it", async (t) => {
  const { page } = await open(t);
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  await fillManual(page);
  await page.goBack();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Ringkasan manual",
  );
  await page
    .getByRole("link", { name: "Pesan dan Kesan", exact: true })
    .click();
  await page.goBack();
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Ringkasan manual",
  );
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Ganti konteks", exact: true })
    .click();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  assert.equal(
    await page.getByLabel("Paket laporan *", { exact: true }).inputValue(),
    "",
  );
});
test("Back and reopen during pending save do not duplicate POST or let stale callbacks navigate a new editor", async (t) => {
  const { page, state } = await open(t);
  await page
    .getByRole("button", { name: "Kembali ke daftar", exact: true })
    .click();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  await fillManual(page);
  state.slowSave = 3500;
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page.goBack();
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  await page.getByLabel("Ringkasan kegiatan *", { exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).isDisabled(),
    true,
  );
  assert.equal(
    await page
      .getByRole("button", { name: /Menyimpan|Simpan & Salin Pesan/ })
      .isDisabled(),
    true,
  );
  await page
    .getByRole("dialog")
    .getByRole("heading", { name: "Judul final dari server", exact: true })
    .waitFor();
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 1);
});

test("full-page editor uses real package/assignment formats and has no dialog; Staff empty/error does not unlock formats", async (t) => {
  const { page, state } = await open(t, { assigned: ["full_package"] });
  assert.equal(await page.getByRole("dialog").count(), 0);
  await page.getByLabel("Paket laporan *", { exact: true }).selectOption("12");
  assert.equal(
    await page.getByLabel("Format laporan *", { exact: true }).count(),
    0,
  );
  await page.getByLabel("Ringkasan kegiatan *", { exact: true }).waitFor();
  assert.ok(!state.requests.some((r) => r.path.endsWith("/paket/")));
  const empty = await open(t, { assigned: [] });
  await empty.page
    .getByText("Belum ada penugasan laporan", { exact: true })
    .waitFor();
  assert.equal(
    await empty.page
      .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
      .isEnabled(),
    false,
  );
  const failed = await open(t, { catalogError: true });
  await failed.page
    .getByRole("alert")
    .getByText("Penugasan gagal dimuat.", { exact: true })
    .waitFor();
  assert.equal(
    await failed.page
      .getByLabel("Paket laporan *", { exact: true })
      .locator("option")
      .count(),
    1,
  );
  failed.state.catalogError = false;
  await failed.page
    .getByRole("button", { name: "Coba muat penugasan lagi", exact: true })
    .click();
  await choose(failed.page, "full_package");
});

test("account switch clears retained manual input and source expiry requires manual refresh without POST", async (t) => {
  const { page, state } = await open(t, { format: "field_2" });
  await choose(page, "field_2");
  await page
    .getByLabel("Catatan tambahan", { exact: true })
    .fill("Isian akun lama");
  await page.getByText("125 jamaah dalam sumber", { exact: true }).waitFor();
  await page.evaluate(() => {
    const now = Date.now;
    Date.now = () => now() + 1801001;
  });
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page.getByRole("link", { name: /Pratinjau kedaluwarsa/ }).waitFor();
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 0);
  assert.equal(
    await page.getByLabel("Catatan tambahan", { exact: true }).inputValue(),
    "Isian akun lama",
  );
  const token =
    "e30." +
    Buffer.from(
      JSON.stringify({
        user_id: 3,
        role: "staff",
        jti: "team-editor-fixture-session",
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    ).toString("base64url") +
    ".fixture";
  await page.evaluate((token) => {
    localStorage.setItem("accessToken", token);
    localStorage.setItem(
      "adminSession",
      JSON.stringify({ accessToken: token, role: "staff" }),
    );
    window.dispatchEvent(new StorageEvent("storage", { key: "adminSession" }));
  }, token);
  await page.waitForFunction(
    () => document.querySelector("#package")?.value === "",
  );
  assert.equal(
    await page.getByLabel("Catatan tambahan", { exact: true }).inputValue(),
    "",
  );
  await choose(page, "field_2");
  assert.equal(
    await page.getByLabel("Catatan tambahan", { exact: true }).inputValue(),
    "",
  );
  assert.equal(
    await page.evaluate(() =>
      JSON.stringify(localStorage).includes("Isian akun lama"),
    ),
    false,
  );
});
test("validation focuses linked summary; server errors preserve input; success is server-owned and no duplicate POST", async (t) => {
  const { page, state } = await open(t);
  await choose(page, "full_package");
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page.getByRole("alert", { name: "Periksa isian laporan" }).waitFor();
  assert.equal(
    await page
      .getByRole("alert", { name: "Periksa isian laporan" })
      .evaluate((el) => el === document.activeElement),
    true,
  );
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 0);
  await fillManual(page);
  state.fail = true;
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page
    .getByText("Ringkasan wajib diisi.", { exact: true })
    .last()
    .waitFor();
  assert.equal(
    await page
      .getByLabel("Ringkasan kegiatan *", { exact: true })
      .getAttribute("aria-invalid"),
    "true",
  );
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).inputValue(),
    "Ringkasan manual",
  );
  state.fail = false;
  state.slowSave = true;
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .dblclick();
  await page
    .getByRole("dialog")
    .getByRole("heading", { name: "Judul final dari server", exact: true })
    .waitFor();
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 2);
  const body = state.requests.filter((r) => r.method === "POST").at(-1).body;
  assert.equal(body.report_data.activity_summary, "Ringkasan manual");
  assert.equal(body.title, undefined);
  assert.equal(body.author, undefined);
  assert.equal(new URL(page.url()).searchParams.get("search"), "terjaga");
  assert.equal(new URL(page.url()).searchParams.get("page"), "2");
  assert.deepEqual(state.errors, []);
});
test("Lapangan source totals include all 125 rows; conflict keeps manual text and requires explicit new source confirmation", async (t) => {
  const { page, state } = await open(t, { format: "field_2" });
  await choose(page, "field_2");
  await page.getByText("125 jamaah dalam sumber", { exact: true }).waitFor();
  await page
    .getByLabel("Catatan tambahan", { exact: true })
    .fill("Catatan Lapangan tetap ada");
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).count(),
    0,
  );
  state.conflict = true;
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page
    .getByText(/Data sumber berubah/)
    .first()
    .waitFor();
  state.sourceVersion = 2;
  state.conflict = false;
  await page
    .getByRole("button", { name: "Muat ulang sumber", exact: true })
    .click();
  await page.getByText("126 jamaah dalam sumber", { exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Catatan tambahan", { exact: true }).inputValue(),
    "Catatan Lapangan tetap ada",
  );
  assert.equal(state.requests.filter((r) => r.method === "POST").length, 1);
  assert.equal(
    await page
      .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
      .isEnabled(),
    false,
  );
  await page
    .getByRole("button", { name: "Gunakan sumber terbaru", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Simpan & Salin Pesan", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("heading", { name: "Judul final dari server", exact: true })
    .waitFor();
  assert.equal(
    state.requests.filter((r) => r.method === "POST").at(-1).body.preview_token,
    "token-2",
  );
});
test("Lapangan 2 uses backend variants, including unknown; Full Paket has distinct fields and real bus options", async (t) => {
  const { page } = await open(t, { format: "field_2" });
  await choose(page, "field_2");
  await page.getByText("Varian asli backend", { exact: true }).waitFor();
  await page.getByText("Varian belum ditentukan", { exact: true }).waitFor();
  const full = await open(t, { format: "full_package" });
  await choose(full.page, "full_package");
  await full.page.getByLabel("Tindak lanjut", { exact: true }).waitFor();
  await full.page.getByLabel("Bus laporan", { exact: true }).selectOption("7");
  assert.equal(
    await page.getByLabel("Ringkasan kegiatan *", { exact: true }).count(),
    0,
  );
});

test("Admin can create field finance with explicit quantities, separate opening cash and server-owned snapshots", async (t) => {
  const { page, state } = await open(t, { role: "admin" });
  await choose(page, "field_1");
  assert.equal(state.requests.some(r => r.path.endsWith("/report-assignments/")), false);
  await page.getByText("125 jamaah dalam sumber", { exact: true }).waitFor();
  for (let i = 0; i < 9; i++) {
    await page.locator('[data-testid="report-editor"]').getByRole("button", { name: /^Hapus / }).first().click();
    await page.getByRole("dialog").getByRole("button", { name: "Ganti konteks", exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
  }
  for (const [index, values] of [[1, ["Air", "kardus", "3", "0.10"]], [2, ["Transport", "mobil", "1", "500000"]]]) {
    await page.getByRole("button", { name: "Tambah Pengeluaran", exact: true }).click();
    for (const [label, value] of [[`Item ${index} *`, values[0]], [`Dasar / satuan ${index} *`, values[1]],
      [`Kuantitas ${index} *`, values[2]], [`Tarif satuan ${index} *`, values[3]], [`Uraian pengeluaran ${index} *`, values[0]]])
      await page.getByLabel(label, { exact: true }).fill(value);
  }
  await page.getByLabel("Mata uang 2 *", { exact: true }).selectOption("IDR");
  for (const [currency, amount] of [["SAR", "1"], ["IDR", "500000"]]) {
    await page.getByLabel(`Catat saldo awal ${currency}`, { exact: true }).check();
    await page.getByLabel(`Saldo awal ${currency} *`, { exact: true }).fill(amount);
  }
  await page.getByLabel("Periksa uang fisik IDR", { exact: true }).check();
  await page.getByLabel("Uang fisik akhir IDR", { exact: true }).fill("0");
  await page.getByText("0,30 SAR", { exact: true }).waitFor();
  state.errorData = { "opening_balances.0.amount": "Saldo tersedia melampaui batas." };
  await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
  await page.getByRole("link", { name: "Saldo tersedia melampaui batas.", exact: true }).click();
  await page.waitForFunction(() => document.activeElement?.id === "report_data.opening_balances.0.amount");
  assert.equal(await page.getByLabel("Saldo awal SAR *", { exact: true }).getAttribute("aria-invalid"), "true");
  state.errorData = null;
  await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
  await page.getByRole("dialog").getByRole("heading", { name: "Judul final dari server", exact: true }).waitFor();
  const input = state.requests.filter(r => r.method === "POST").at(-1).body;
  assert.equal(input.input_version, 2);
  assert.deepEqual(input.report_data.transactions.map(row => row.quantity), [3, 1]);
  assert.equal(input.report_data.opening_balances[1].currency, "IDR");
  assert.equal(input.report_data.opening_balances[1].amount, "500000.00");
  assert.equal(input.report_data.cash_checks[0].cash_on_hand, "0.00");
});

test("responsive manual fields, error links and footer stay inside workspace at 375–1440; source failure is not zero", async (t) => {
  const { page, state } = await open(t, { width: 375 });
  await fillManual(page);
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    if (width < 1280)
      await page.getByRole("tab", { name: "Pratinjau", exact: true }).click();
    else
      assert.equal(
        await page
          .getByLabel("Ringkasan kegiatan *", { exact: true })
          .isVisible(),
        true,
      );
    await page.evaluate(() => window.scrollTo(0, 0));
    if (process.env.QA_SCREENSHOTS === "1") await page.screenshot({
      path: `.qa_runtime/report-editor/delivery-preview-${width}.png`,
      fullPage: true,
    });
    if (width < 1280)
      await page.getByRole("tab", { name: "Isi", exact: true }).click();
    for (const input of await page
      .locator(
        '[data-testid="report-editor"] input, [data-testid="report-editor"] select, [data-testid="report-editor"] textarea',
      )
      .all()) {
      const bounds = await input.boundingBox();
      assert.ok(
        !bounds || (bounds.x >= 0 && bounds.x + bounds.width <= width + 1),
      );
    }
    assert.deepEqual(
      await page.locator('[data-testid="report-editor"]').evaluate((el) =>
        [...el.querySelectorAll("*")]
          .filter((n) => {
            const rect = n.getBoundingClientRect();
            return rect.width && rect.right > innerWidth + 1;
          })
          .map((n) => n.tagName),
      ),
      [],
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    if (process.env.QA_SCREENSHOTS === "1") await page.screenshot({
      path: `.qa_runtime/report-editor/hotel-${width}.png`,
      fullPage: true,
    });
  }
  const sourceFailure = await open(t, { format: "field_2", width: 375 });
  sourceFailure.state.contextError = true;
  await choose(sourceFailure.page, "field_2");
  await sourceFailure.page
    .getByRole("button", { name: "Muat ulang sumber", exact: true })
    .click();
  await sourceFailure.page
    .getByText("Sumber belum dapat dimuat.", { exact: true })
    .waitFor();
  assert.equal(
    await sourceFailure.page
      .getByText("0 jamaah dalam sumber", { exact: true })
      .count(),
    0,
  );
});

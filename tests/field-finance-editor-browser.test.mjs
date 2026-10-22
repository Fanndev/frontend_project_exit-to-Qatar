import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createRequire } from "node:module";
import { realpath } from "node:fs/promises";
import { createServer } from "vite";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
let server, browser;
before(async () => {
  server = await createServer({ logLevel: "error", cacheDir: "node_modules/.vite-field-finance-qa", server: {
    host: "127.0.0.1", port: 5296, strictPort: true, fs: { allow: [process.cwd(), await realpath("node_modules")] } } });
  await server.listen(); browser = await chromium.launch({ headless: true, channel: "msedge" });
});
after(async () => { await browser?.close(); await server?.close(); });
const envelope = data => ({ status: true, data });
const pageData = data => ({ ...envelope(data), pagination: { count: data.length, num_pages: 1, next: null, previous: null } });
async function open(t, kind = "field_2", width = 1440) {
  const context = await browser.newContext({ viewport: { width, height: 1000 } });
  t.after(() => context.close());
  const token = "e30." + Buffer.from(JSON.stringify({ user_id: 2, role: "staff", jti: "field-finance-fixture-session", exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url") + ".fixture";
  await context.addInitScript(token => {
    localStorage.setItem("accessToken", token); localStorage.setItem("adminSession", JSON.stringify({ accessToken: token, role: "staff" }));
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { throw new Error("Denied"); } } });
  }, token);
  const pkg = { id: 12, name: "Paket QA", group: "A", departure_date: "2026-11-01", is_archived: false, variants: [] };
  const jamaah = { id: 1, full_name: "Jamaah sumber", variant_id: null, variant__name: null, status: "active", visa_status: null, is_checked_in: false };
  const sources = kind === "field_2" ? { groups: [{ variant_id: null, variant_name: "Belum ditentukan", is_unknown: true, count: 1, jamaah: [jamaah] }] } : { jamaah: [jamaah] };
  const invoice = { id: 11, invoice_number: "INV-QA", jamaah_name: "Jamaah QA", package_id: 12, currency: "SAR", remaining_amount: "100.10", status: "pending", payment_histories: [] };
  const state = { calls: [], errors: [], saved: null, timeout: false, reject: false, conflict: false, cashError: false, invoiceError: false, opening: false,
    paymentDate: "2026-10-20", sourceError: 0, invoice, kind };
  await context.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, route => route.abort());
  await context.route("**/api/**", async route => {
    const request = route.request(), url = new URL(request.url()), raw = request.postDataJSON();
    state.calls.push({ path: url.pathname, method: request.method(), query: Object.fromEntries(url.searchParams), body: raw });
    const send = (data, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
    if (url.pathname.endsWith("/accounts/me/")) return send({ id: 2, role: "staff", username: "Staff QA", is_active: true, report_format: state.kind });
    if (url.pathname.endsWith("/report-assignments/")) return send(pageData([{ id: 1, package: 12, report_type: kind, is_active: true }]));
    if (url.pathname.endsWith("/paket/12/")) return send(pkg);
    if (url.pathname.endsWith("/paket/")) return send(pageData([pkg]));
    if (url.pathname.endsWith("/report-context/")) return send(envelope({ package: pkg, buses: [], selected_bus: null, source_snapshot: sources,
      result: { jamaah_count: 1 }, quantity_basis: { jamaah_count: 1, bus_count: 0, scope: { package_id: 12, bus_id: null }, bus_definition: "Bus nyata" },
      preview_token: "real-context", preview_expires_in: 1800 }));
    if (url.pathname.endsWith("/cash-balance/")) return state.cashError ? send({ detail: "Saldo gagal dimuat" }, 503) : send(envelope({ package_id: 12,
      staff_id: 2, as_of: url.searchParams.get("as_of"), by_currency: Object.fromEntries(["SAR", "IDR"].map(currency => [currency,
        { amount: state.opening ? "0.00" : null, known_amount: "0.00", status: state.opening ? "complete" : "unresolved", reasons: state.opening ? [] : ["opening_missing"], opening: state.opening ? { amount: "0.00" } : null }])) }));
    if (url.pathname.endsWith("/invoice/")) return state.invoiceError ? send({ detail: "Invoice tidak diizinkan" }, 403) : send(pageData([state.invoice]));
    if (url.pathname.endsWith("/invoice/11/")) return send(state.invoice);
    if (url.pathname.endsWith("/finance-transactions/payment:21/")) return state.sourceError ? send({ detail: "Sumber transaksi tidak ditemukan" }, state.sourceError) : send(envelope({ identity: "payment:21", invoice_id: 11, payment_history_id: 21,
      package: { id: 12, name: "Paket QA" }, amount: "100.10", currency: "SAR", status: "pending", occurred_on: state.paymentDate }));
    if (url.pathname.endsWith("/staff-notes/unread-count/")) return send(envelope({ unread_count: 0 }));
    if (url.pathname.endsWith("/team-reports/") && request.method() === "POST") {
      if (state.transient) return send({ detail: "Coba lagi sementara" }, state.transient);
      if (state.conflict) return send({ code: "finance_source_conflict", detail: "Saldo awal sudah tercatat" }, 409);
      if (state.reject) return send({ report_data: { transactions: { 0: { amount: ["Nominal ditolak server"] } } } }, 400);
      state.saved ||= { id: "saved-field", title: "Snapshot final server", body: "", report_date: raw.report_date, package_label: "Paket QA", package: 12,
        author: 2, author_name: "Staff QA", created_at: "2026-10-22T00:00:00Z", report_type: kind, schema_version: 2,
        report_data: raw.report_data, source_snapshot: sources, context_snapshot: { package: pkg }, result: { jamaah_count: 1, finance: {
          transactions: raw.report_data.transactions.map(row => ({ ...row, amount: row.amount || "50.20", status: row.kind === "cash_payment" ? "success"
            : row.kind === "payment_link" ? state.invoice.payment_histories.find(payment => payment.id === row.payment_history_id)?.status : "recorded" })),
          by_currency: Object.fromEntries(["SAR", "IDR"].map(currency => [currency, { operational_expenses: "0.00", internal_transfer_in: "0.00", internal_transfer_out: "0.00" }])),
          cash_balances: {}, calculated_at: "2026-10-22T00:00:00Z" } } };
      if (state.timeout) { state.timeout = false; return route.abort("timedout"); }
      return send(envelope(state.saved), 201);
    }
    if (url.pathname.endsWith("/team-reports/saved-field/")) return send(envelope(state.saved));
    return send(pageData(state.saved ? [state.saved] : []));
  });
  const page = await context.newPage(); page.setDefaultTimeout(6000); page.on("pageerror", error => state.errors.push(error.message));
  await page.goto("http://127.0.0.1:5296/admin/reports?view=team&tab=notes&compose=1", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Tanggal laporan *", { exact: true }).fill("2026-10-22");
  await page.getByLabel(kind === "field_1" ? "Paket keberangkatan *" : "Paket laporan *", { exact: true }).selectOption("12");
  return { page, state };
}

test("field 2 records operational funding with explicit date/currency while keeping server jamaah groups", async t => {
  const { page, state } = await open(t);
  await page.getByRole("button", { name: "Tambah transaksi", exact: true }).click();
  await page.getByLabel("Jenis transaksi 1 *", { exact: true }).selectOption("operational_funding");
  await page.getByLabel("Uraian transaksi 1 *", { exact: true }).fill("Dana baru penugasan");
  await page.getByLabel("Nominal transaksi 1 *", { exact: true }).fill("100.10");
  await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Laporan tersimpan, pesan belum tersalin" }).waitFor();
  const posts = state.calls.filter(row => row.method === "POST");
  assert.equal(posts.length, 1); assert.equal(posts[0].body.input_version, 2);
  assert.equal(posts[0].body.report_data.transactions[0].amount, "100.10");
  assert.equal(posts[0].body.report_data.transactions[0].occurred_on, "2026-10-22");
  const message = await page.getByLabel("Teks pesan laporan", { exact: true }).inputValue();
  assert.ok(message.includes("Jamaah sumber")); assert.ok(message.includes("Dana baru penugasan"));
  assert.ok(!state.calls.some(row => row.path.endsWith("/summary/") || row.path === "/api/v1/payment/"));
  assert.deepEqual(state.errors, []);
});

test("field 1 keeps nine ordered items, units and mobile preview, saving explicit zero opening and physical cash separately", async t => {
  const { page, state } = await open(t, "field_1", 375);
  assert.equal(await page.getByLabel(/^Item \d+ \*$/).count(), 9);
  assert.equal(await page.getByLabel("Item 1 *", { exact: true }).inputValue(), "Bus Abu Ziad");
  assert.deepEqual(await page.locator('[data-testid="report-editor"]').evaluate(root => {
    const ids = [...root.querySelectorAll("[id]")].map(node => node.id);
    return ids.filter((id, index) => ids.indexOf(id) !== index);
  }), []);
  for (let i = 0; i < 8; i++) {
    await page.getByRole("table", { name: "Tabel pengeluaran operasional" }).getByRole("button", { name: /^Hapus / }).last().click();
    await page.getByRole("dialog").getByRole("button", { name: "Ganti konteks", exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
  }
  await page.getByLabel("Kuantitas 1 *", { exact: true }).fill("2");
  await page.getByLabel("Tarif satuan 1 *", { exact: true }).fill("25.10");
  await page.getByLabel("Tanggal pengeluaran 1 *", { exact: true }).fill("2026-10-22");
  await page.getByLabel("Catat saldo awal SAR", { exact: true }).check();
  await page.getByLabel("Saldo awal SAR *", { exact: true }).fill("0");
  await page.getByLabel("Periksa uang fisik SAR", { exact: true }).check();
  await page.getByLabel("Uang fisik akhir SAR", { exact: true }).fill("0");
  await page.getByLabel("Penjelasan selisih SAR", { exact: true }).fill("Dana belum diserahkan");
  await page.getByRole("tab", { name: "Pratinjau", exact: true }).click();
  assert.ok((await page.getByLabel("Teks pesan laporan", { exact: true }).inputValue()).includes("50,20 SAR"));
  await page.getByRole("tab", { name: "Isi", exact: true }).focus(); await page.keyboard.press("Enter");
  assert.equal(await page.getByLabel("Kuantitas 1 *", { exact: true }).inputValue(), "2");
  assert.equal(await page.locator('[data-testid="report-editor"]').evaluate(root => [...root.querySelectorAll("input,select,textarea")]
    .some(el => { const box = el.getBoundingClientRect(); return box.width > 0 && (box.left < 0 || box.right > innerWidth + 1); })), false);
  await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Laporan tersimpan, pesan belum tersalin" }).waitFor();
  const payload = state.calls.find(row => row.method === "POST").body;
  assert.equal(payload.report_data.transactions[0].quantity, 2);
  assert.equal(payload.report_data.transactions[0].unit_price, "25.10");
  assert.equal(payload.report_data.opening_balances[0].amount, "0.00");
  assert.equal(payload.report_data.cash_checks[0].cash_on_hand, "0.00");
  assert.equal(Object.hasOwn(payload.report_data, "balances"), false);
  assert.deepEqual(state.errors, []);
});

test("cash uses a real SAR invoice while an existing pending payment is linked without creating a second receipt", async t => {
  for (const kind of ["cash_payment", "payment_link"]) {
    const { page, state } = await open(t);
    if (kind === "payment_link") state.invoice.payment_histories = [{ id: 21, amount: "100.10", currency: "SAR", status: "pending",
      payment_type: "full", payment_method: "cash", created_at: "2026-10-21T23:00:00Z" }];
    await page.getByRole("button", { name: "Tambah transaksi", exact: true }).click();
    await page.getByLabel("Jenis transaksi 1 *", { exact: true }).selectOption(kind);
    await page.getByLabel("Uraian transaksi 1 *", { exact: true }).fill("Pembayaran jamaah");
    await page.getByLabel("Invoice jamaah *", { exact: true }).selectOption("11");
    if (kind === "cash_payment") {
      await page.getByRole("button", { name: "Gunakan sisa tagihan SAR", exact: true }).click();
      await page.getByLabel("Lokasi penerimaan cash 1 *", { exact: true }).fill("Petugas QA");
      assert.equal(await page.getByLabel("Mata uang transaksi 1 *", { exact: true }).getByRole("option").count(), 1);
    } else {
      await page.getByLabel("Payment existing *", { exact: true }).selectOption("21");
      await page.getByRole("button", { name: "Gunakan payment terpilih", exact: true }).click();
      assert.equal(await page.getByLabel("Tanggal transaksi 1 *", { exact: true }).inputValue(), "2026-10-20");
    }
    await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
    await page.getByRole("status").filter({ hasText: "Laporan tersimpan, pesan belum tersalin" }).waitFor();
    const row = state.calls.find(call => call.method === "POST").body.report_data.transactions[0];
    assert.equal(row.invoice_id, 11); assert.equal(row.amount, "100.10"); assert.equal(row.currency, "SAR");
    assert.equal(row.kind, kind);
    assert.equal(row.payment_history_id, kind === "payment_link" ? 21 : undefined);
    assert.equal(row.payment_type, kind === "cash_payment" ? "full" : undefined);
    assert.ok(state.calls.filter(call => call.path.endsWith("/invoice/")).every(call => call.query.jamaah__package === "12"));
    if (kind === "payment_link") assert.ok((await page.getByLabel("Teks pesan laporan", { exact: true }).inputValue()).includes("pending"));
  }
});

test("an uncertain finance save can still be recovered after leaving and returning with Hotel assignment", async t => {
  const { page, state } = await open(t);
  await page.getByRole("button", { name: "Tambah transaksi", exact: true }).click();
  await page.getByLabel("Uraian transaksi 1 *", { exact: true }).fill("Dana sebelum pergantian format");
  await page.getByLabel("Nominal transaksi 1 *", { exact: true }).fill("100.10");
  state.timeout = true;
  await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
  await page.getByRole("button", { name: "Cek hasil simpan sebelumnya", exact: true }).waitFor();
  await page.getByRole("button", { name: "Kembali ke daftar", exact: true }).last().click();
  state.kind = "hotel";
  await page.getByRole("button", { name: "Buat Laporan", exact: true }).click();
  await page.getByRole("button", { name: "Cek hasil simpan sebelumnya", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Laporan tersimpan, pesan belum tersalin" }).waitFor();
  const posts = state.calls.filter(row => row.method === "POST");
  assert.equal(posts.length, 2);
  assert.equal(posts[0].body.request_id, posts[1].body.request_id);
  assert.equal(posts[1].body.report_type, "field_2");
});

test("confirmed opening conflict permits correcting the same draft instead of trapping it in replay", async t => {
  const { page, state } = await open(t);
  await page.getByLabel("Catat saldo awal SAR", { exact: true }).check();
  await page.getByLabel("Saldo awal SAR *", { exact: true }).fill("0");
  state.conflict = true;
  await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Saldo awal sudah tercatat" }).waitFor();
  assert.equal(await page.getByLabel("Catat saldo awal SAR", { exact: true }).isEnabled(), true);
  assert.equal(await page.getByRole("button", { name: "Cek hasil simpan sebelumnya", exact: true }).count(), 0);
});

test("first-time gateway link uses allowed invoice data and explicit date confirmation when private finance detail is unavailable", async t => {
  const { page, state } = await open(t);
  state.sourceError = 404;
  state.invoice.currency = "IDR";
  state.invoice.payment_histories = [{ id: 21, amount: "100.10", currency: "IDR", status: "success",
    payment_type: "full", payment_method: "midtrans_qris", created_at: "2026-10-21T23:00:00Z" }];
  await page.getByRole("button", { name: "Tambah transaksi", exact: true }).click();
  await page.getByLabel("Jenis transaksi 1 *", { exact: true }).selectOption("payment_link");
  await page.getByLabel("Uraian transaksi 1 *", { exact: true }).fill("Gateway existing pada invoice");
  await page.getByLabel("Invoice jamaah *", { exact: true }).selectOption("11");
  await page.getByLabel("Payment existing *", { exact: true }).selectOption("21");
  const apply = page.getByRole("button", { name: "Gunakan payment dengan tanggal dikonfirmasi", exact: true });
  await apply.waitFor();
  assert.equal(await apply.isDisabled(), true);
  await page.getByLabel("Tanggal kejadian sesuai bukti sumber *", { exact: true }).fill("2026-10-20");
  await apply.click();
  assert.equal(await page.getByLabel("Nominal transaksi 1 *", { exact: true }).inputValue(), "100.10");
  await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Laporan tersimpan, pesan belum tersalin" }).waitFor();
  const transactions = state.calls.find(row => row.method === "POST").body.report_data.transactions;
  assert.equal(transactions.length, 1);
  assert.equal(transactions[0].kind, "payment_link");
  assert.equal(transactions[0].occurred_on, "2026-10-20");
  assert.equal(transactions[0].currency, "IDR");
  assert.ok(!state.calls.some(row => row.path === "/api/v1/payment/" || row.path.endsWith("/summary/")));
});

test("server rejection keeps editable inputs and field focus, while uncertain save locks and replays even after account format changes", async t => {
  const { page, state } = await open(t);
  await page.getByRole("button", { name: "Tambah transaksi", exact: true }).click();
  await page.getByLabel("Uraian transaksi 1 *", { exact: true }).fill("Dana QA");
  await page.getByLabel("Nominal transaksi 1 *", { exact: true }).fill("100.10");
  state.reject = true;
  await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
  await page.getByRole("link", { name: "Nominal ditolak server", exact: true }).click();
  await page.waitForFunction(() => document.activeElement?.id === "report_data.transactions.0.amount");
  assert.equal(await page.getByLabel("Nominal transaksi 1 *", { exact: true }).isEnabled(), true);
  assert.equal(await page.getByLabel("Nominal transaksi 1 *", { exact: true }).inputValue(), "100.10");
  state.reject = false; state.timeout = true;
  await page.getByRole("button", { name: "Simpan & Salin Pesan", exact: true }).click();
  const recover = page.getByRole("button", { name: "Cek hasil simpan sebelumnya", exact: true });
  await recover.waitFor();
  await page.waitForFunction(() => document.querySelector('[id="report_data.transactions.0.amount"]')?.matches(":disabled"));
  state.kind = "field_1";
  await recover.click();
  await page.getByRole("status").filter({ hasText: "Laporan tersimpan, pesan belum tersalin" }).waitFor();
  const attempts = state.calls.filter(row => row.method === "POST");
  assert.equal(attempts.length, 3);
  const last = attempts[2].body, original = attempts[1].body;
  const { preview_token, ...frozen } = original;
  assert.deepEqual(last, frozen);
  assert.equal(last.request_id, original.request_id);
  await page.getByRole("button", { name: "Salin Lagi", exact: true }).click();
  assert.equal(state.calls.filter(row => row.method === "POST").length, 3);
  assert.deepEqual(state.errors, []);
});

test("cash loading and invoice 403 stay visible without leaking global requests or permitting invalid cash", async t => {
  const { page, state } = await open(t);
  state.invoiceError = true;
  await page.getByRole("button", { name: "Tambah transaksi", exact: true }).click();
  await page.getByLabel("Jenis transaksi 1 *", { exact: true }).selectOption("cash_payment");
  await page.getByRole("alert").filter({ hasText: "Invoice tidak diizinkan" }).waitFor();
  state.invoiceError = false; state.invoice.currency = "IDR";
  await page.getByRole("button", { name: "Muat ulang invoice", exact: true }).click();
  await page.getByLabel("Invoice jamaah *", { exact: true }).selectOption("11");
  await page.getByRole("button", { name: "Gunakan sisa tagihan SAR", exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Gunakan sisa tagihan SAR", exact: true }).isDisabled(), true);
  assert.ok(!state.calls.some(row => /summary|export/.test(row.path)));
  assert.equal(state.calls.filter(row => row.method === "POST").length, 0);
});

test("uncertain save survives a full browser reload and only replays its original payload", async t => {
 const {page,state}=await open(t);await page.getByRole('button',{name:'Tambah transaksi',exact:true}).click();
 await page.getByLabel('Uraian transaksi 1 *',{exact:true}).fill('Dana tahan reload');await page.getByLabel('Nominal transaksi 1 *',{exact:true}).fill('100.10');state.timeout=true;
 await page.getByRole('button',{name:'Simpan & Salin Pesan',exact:true}).click();await page.getByRole('button',{name:'Cek hasil simpan sebelumnya',exact:true}).waitFor();
 const original=state.calls.find(call=>call.method==='POST').body;
 page.once('dialog',dialog=>dialog.accept());await page.reload({waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Cek hasil simpan sebelumnya',exact:true}).waitFor();assert.equal(state.calls.filter(call=>call.method==='POST').length,1);
 await page.getByRole('button',{name:'Cek hasil simpan sebelumnya',exact:true}).click();await page.getByRole('status').filter({hasText:'Laporan tersimpan, pesan belum tersalin'}).waitFor();
 const posts=state.calls.filter(call=>call.method==='POST');const {preview_token,...frozen}=original;assert.deepEqual(posts[1].body,frozen);
 assert.equal(await page.evaluate(()=>Object.keys(sessionStorage).filter(key=>key.startsWith('field-finance-pending')).length),0);
 await page.getByRole('button',{name:'Salin Lagi',exact:true}).click();assert.equal(state.calls.filter(call=>call.method==='POST').length,2);
});
test("unavailable recovery storage blocks report POST and keeps the editable draft", async t => {
 const {page,state}=await open(t);await page.getByRole('button',{name:'Tambah transaksi',exact:true}).click();
 await page.getByLabel('Uraian transaksi 1 *',{exact:true}).fill('Dana storage dibatasi');await page.getByLabel('Nominal transaksi 1 *',{exact:true}).fill('100.10');
 await page.evaluate(()=>Object.defineProperty(window,'sessionStorage',{configurable:true,get(){throw new DOMException('Blocked','SecurityError');}}));
 await page.getByRole('button',{name:'Simpan & Salin Pesan',exact:true}).click();await page.getByRole('alert').filter({hasText:/Penyimpanan pemulihan/}).waitFor();
 assert.equal(state.calls.filter(call=>call.method==='POST').length,0);assert.equal(await page.getByLabel('Nominal transaksi 1 *',{exact:true}).isEnabled(),true);
});


test("transient replay rejection keeps original recovery across another full reload", async t => {
 for (const status of [429, 408]) {
  const {page,state}=await open(t);
  await page.getByRole('button',{name:'Tambah transaksi',exact:true}).click();
  await page.getByLabel('Uraian transaksi 1 *',{exact:true}).fill('Dana replay sementara');
  await page.getByLabel('Nominal transaksi 1 *',{exact:true}).fill('100.10');state.timeout=true;
  await page.getByRole('button',{name:'Simpan & Salin Pesan',exact:true}).click();
  await page.getByRole('button',{name:'Cek hasil simpan sebelumnya',exact:true}).waitFor();
  const original=state.calls.find(call=>call.method==='POST').body;
  page.once('dialog',dialog=>dialog.accept());await page.reload({waitUntil:'domcontentloaded'});
  const recover=page.getByRole('button',{name:'Cek hasil simpan sebelumnya',exact:true});await recover.waitFor();
  state.transient=status;await recover.click();
  await page.getByRole('alert').filter({hasText:'Coba lagi sementara'}).waitFor();
  assert.equal(await recover.count(),1,`recovery retained after ${status}`);
  page.once('dialog',dialog=>dialog.accept());await page.reload({waitUntil:'domcontentloaded'});await recover.waitFor();
  assert.equal(state.calls.filter(call=>call.method==='POST').length,2);
  state.transient=0;await recover.click();
  await page.getByRole('status').filter({hasText:'Laporan tersimpan, pesan belum tersalin'}).waitFor();
  const {preview_token,...frozen}=original;
  const posts=state.calls.filter(call=>call.method==='POST');assert.equal(posts.length,3);
  assert.deepEqual(posts[1].body,frozen);assert.deepEqual(posts[2].body,frozen);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('field-finance-pending:v1')),null);
 }
});

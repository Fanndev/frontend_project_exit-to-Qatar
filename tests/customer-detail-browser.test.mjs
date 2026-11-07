import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
let server, browser, baseUrl;
const longName = 'Jamaah Fixture Dengan Nama Lengkap Yang Panjang Untuk Uji Tata Letak';
const longPackage = 'Paket Perjalanan Fixture Dengan Nama Sangat Panjang Gelombang November';
const longInvoice = 'INV-FIXTURE-20261030-' + '1234567890'.repeat(5);
const longEmail = 'alamat.email.fixture.yang.sangat.panjang.untuk.uji@example.invalid';

before(async () => {
  server = await createServer({ server: { host: '127.0.0.1', port: 5288, strictPort: true }, logLevel: 'error' });
  await server.listen();
  baseUrl = 'http://127.0.0.1:5288';
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : { channel: 'msedge' }) });
});
after(async () => { await browser?.close(); await server?.close(); });

async function open(t, { role = 'admin', width = 360, available = false, customer = {}, failure = false, actionFailure = false, slow = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
  t.after(() => context.close());
  const token = `e30.${Buffer.from(JSON.stringify({ user_id: 7, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')}.fixture`;
  await context.addInitScript(({ token, role }) => {
    localStorage.setItem('accessToken', token);
    localStorage.setItem('adminSession', JSON.stringify({ accessToken: token, role }));
  }, { token, role });
  const requests = [], errors = [];
  let release;
  const gate = slow ? new Promise(resolve => { release = resolve; }) : Promise.resolve();
  t.after(() => release?.());
  const data = {
    id: 42, full_name: longName, email: longEmail, phone: '000000000000',
    emergency_contact_indonesia: '000000000000', place_of_birth: 'Kota Fixture',
    service_type: 'full_package', status: 'pending_approval', visa_status: 'form_filled',
    visa_status_display: 'Pengisian Formulir',
    package: { id: 8, name: longPackage, group: 'Grup Fixture', package_stage: 'departure_preparation' },
    variant_name: 'Varian Fixture Dengan Nama Panjang',
    ...(available ? { bus: { id: 3, bus_number: 2 }, seat_number: 15, payment_method: 'bank_transfer' } : {}),
    invoice: { id: 9, invoice_number: longInvoice, status: 'fully_paid', total_amount: '1500', currency: 'IDR', remaining_amount: '0', payment_histories: [{ id: 12, invoice_number: longInvoice, amount: '1500', currency: 'IDR', payment_type: 'full', status: 'pending', payment_method: 'bank_transfer' }] },
    passport_photo: available ? baseUrl + '/fixture-passport.svg' : null,
    flight_ticket: available ? baseUrl + '/fixture-flight.pdf' : null,
    visa_document: available ? baseUrl + '/fixture-visa.pdf' : null,
    ticket_document: available ? baseUrl + '/fixture-ticket.pdf' : null,
    ...customer,
  };
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== baseUrl) return route.abort();
    if (url.pathname.startsWith('/fixture-')) return route.fulfill({ contentType: url.pathname.endsWith('.svg') ? 'image/svg+xml' : 'application/pdf', body: url.pathname.endsWith('.svg') ? '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect width="240" height="160" fill="#e2e8f0"/><text x="30" y="80">FIXTURE</text></svg>' : '%PDF-1.4\n% safe test fixture' });
    if (!url.pathname.startsWith('/api/')) return route.continue();
    requests.push({ method: request.method(), path: url.pathname, body: request.postData(), contentType: request.headers()['content-type'] });
    if (actionFailure && url.pathname.endsWith('/cancel/')) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ detail: 'Pembatalan sedang tidak tersedia.' }) });
    let body = { status: true, data: [], pagination: { count: 0, num_pages: 1, next: null, previous: null }, unread_count: 0 };
    if (url.pathname.endsWith('/accounts/me/')) body = { id: 7, username: role, role, is_active: true };
    else if (/\/jamaah\/42\/?$/.test(url.pathname)) {
      if (request.method() === 'GET') await gate;
      if (failure) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ detail: 'Fixture tidak ditemukan' }) });
      body = data;
    }
    else if (url.pathname.endsWith('/visa-handover/')) body = { jamaah_id: 42, is_confirmed: false };
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) }).catch(() => {});
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(7000);
  await page.goto(baseUrl + '/admin/customers/42', { waitUntil: slow ? 'domcontentloaded' : 'networkidle' });
  if (!slow && !failure) await page.getByRole('heading', { name: data.full_name, exact: true }).waitFor();
  return { page, context, data, requests, errors, release };
}

// Resolve rendered CSS colors (including Tailwind oklch), alpha and ancestor
// backgrounds in sRGB. A gradient is checked against both endpoint colors.
async function contrast(locator) {
  return locator.evaluate(root => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const rgba = color => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].map((v, i) => i === 3 ? v / 255 : v); };
    const over = (fg, bg) => [...fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3])), 1];
    const lum = c => c.slice(0, 3).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    const rows = [];
    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (!(el instanceof HTMLElement) || el.closest('[disabled], [aria-disabled="true"]')) continue;
      const placeholder = el instanceof HTMLInputElement && el.placeholder && !el.value;
      const text = [...el.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent.trim()).filter(Boolean).join(' ') || (placeholder ? el.placeholder : '');
      const rect = el.getBoundingClientRect(), css = getComputedStyle(el, placeholder ? '::placeholder' : null);
      if (!text || rect.width < 2 || rect.height < 2 || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const ancestors = []; for (let p = el; p; p = p.parentElement) ancestors.unshift(p);
      let backgrounds = [[255, 255, 255, 1]], opacity = placeholder ? Number(css.opacity) : 1;
      for (const p of ancestors) {
        const style = getComputedStyle(p); opacity *= Number(style.opacity);
        backgrounds = backgrounds.map(bg => over(rgba(style.backgroundColor), bg));
        if (style.backgroundImage !== 'none') {
          const colors = style.backgroundImage.match(/(?:rgba?|oklch|color)\([^)]*\)|#[\da-f]{6}/gi) || [];
          backgrounds = backgrounds.flatMap(bg => colors.map(c => over(rgba(c), bg)));
        }
      }
      const fg = rgba(css.color); fg[3] *= opacity;
      const worst = backgrounds.map(bg => ({ ratio: ratio(over(fg, bg), bg), bg })).sort((a, b) => a.ratio - b.ratio)[0];
      const large = parseFloat(css.fontSize) >= 24 || (parseFloat(css.fontSize) >= 18.66 && parseInt(css.fontWeight) >= 700);
      rows.push({ text, color: css.color, background: worst.bg.slice(0, 3).map(Math.round), ratio: worst.ratio, required: large ? 3 : 4.5 });
    }
    return rows;
  });
}

async function assertContrast(locator) {
  await locator.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
  const rows = await contrast(locator);
  assert.ok(rows.length > 0);
  assert.deepEqual(rows.filter(r => r.ratio < r.required), [], 'Informative text must meet rendered contrast');
  return rows;
}

async function assertLayout(page, selector = '.customer-detail') {
  const result = await page.locator(selector).evaluate(root => {
    const bounds = root.getBoundingClientRect();
    const bad = [...root.querySelectorAll('*')].filter(el => {
      if (!(el instanceof HTMLElement) || !el.checkVisibility() || el.classList.contains('sr-only')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && (r.left < bounds.left - 2 || r.right > bounds.right + 2 || el.scrollWidth > el.clientWidth + 2);
    }).map(el => ({ tag: el.tagName, text: el.textContent.trim().slice(0, 80), class: el.className }));
    return { bad, documentWidth: document.documentElement.scrollWidth, viewport: innerWidth, left: bounds.left, right: bounds.right };
  });
  assert.deepEqual(result.bad, [], 'Children must fit, including ancestors that hide overflow');
  assert.ok(result.left >= -1 && result.right <= result.viewport + 1, JSON.stringify(result));
  assert.ok(result.documentWidth <= result.viewport, JSON.stringify(result));
}

for (const role of ['admin', 'staff']) for (const width of [360, 768, 1024, 1440]) {
  test(`${role} ${width}px: long values, states and contrast with documents absent/present`, async t => {
    for (const available of [false, true]) {
      const f = await open(t, { role, width, available });
      await assertLayout(f.page);
      const rows = await assertContrast(f.page.locator('.customer-detail'));
      for (const value of [longName, longEmail, longInvoice, 'Persiapan Keberangkatan']) {
        const valueNode = f.page.locator('.customer-detail').getByText(value, { exact: true }).first();
        assert.equal(await valueNode.evaluate(el => getComputedStyle(el).textOverflow), 'clip');
      }
      if (width >= 1024) {
        assert.equal(await f.page.locator('.customer-detail-data-grid').evaluate(el => getComputedStyle(el).columnCount), '2');
      }
      assert.equal(await f.page.getByText('Menunggu Persetujuan', { exact: true }).count(), 1);
      assert.ok(await f.page.getByText('Lunas', { exact: true }).count() >= 1);
      assert.equal(await f.page.getByRole('button', { name: 'Approve', exact: true }).count(), 1);
      assert.equal(await f.page.getByRole('button', { name: 'Reject', exact: true }).count(), 1);
      assert.ok(rows.some(r => r.text === (available ? 'Sudah Diunggah' : 'Belum Tersedia')));
      if (width === 1440 && role === 'admin') t.diagnostic(JSON.stringify(rows.filter(r => ['Tiket PP (Penerbangan)', 'Sudah Diunggah', 'Belum Tersedia', 'Paket', 'Tahapan Paket', 'No. Invoice'].includes(r.text)).map(r => ({ ...r, ratio: Number(r.ratio.toFixed(2)) }))));
      assert.deepEqual(f.errors, []);
      assert.equal(f.requests.filter(r => r.method !== 'GET').length, 0);
    }
  });
}

for (const role of ['admin', 'staff']) test(`${role}: empty values, visa modal, keyboard upload and photo preview`, async t => {
  const f = await open(t, { role, available: true, customer: { email: '', place_of_birth: '', status: 'registered', visa_status: 'visa_issued', visa_number: 'VISA-FIXTURE', departure_date: '2026-10-30', visa_expiry_date: '2027-01-28', qr_token: 'QR-FIXTURE-' + '0123456789'.repeat(6), is_checked_in: true, check_in_time: '2026-10-30T01:00:00Z' } });
  assert.equal(await f.page.getByRole('button', { name: 'Approve', exact: true }).count(), 0);
  assert.equal(await f.page.locator('.customer-detail-info-row').filter({ has: f.page.getByText('Email', { exact: true }) }).getByText('—', { exact: true }).count(), 1);
  await assertLayout(f.page);
  await assertContrast(f.page.locator('.customer-detail'));
  const input = f.page.locator('#reupload-flight-ticket-input');
  await f.page.locator('.customer-detail-hero a').focus();
  await f.page.keyboard.press('Tab');
  assert.equal(await input.evaluate(el => el === document.activeElement), true);
  assert.equal(await input.locator('+ label').evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
  const photo = f.page.getByRole('button', { name: 'Lihat Foto Paspor', exact: true });
  await photo.focus(); await f.page.keyboard.press('Enter');
  let dialog = f.page.getByRole('dialog');
  await dialog.waitFor();
  await assertLayout(f.page, '[role="dialog"]');
  await assertContrast(dialog);
  for (let i = 0; i < 4; i++) {
    await f.page.keyboard.press('Tab');
    assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)), true, 'Preview must trap keyboard focus');
  }
  await f.page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await f.page.getByRole('button', { name: 'Perbarui Data Visa', exact: true }).click();
  dialog = f.page.getByRole('dialog'); await dialog.waitFor();
  await assertLayout(f.page, '[role="dialog"]');
  await assertContrast(dialog);
  assert.equal(await dialog.getByLabel('Nomor Visa (Opsional)').inputValue(), 'VISA-FIXTURE');
  assert.equal(await dialog.getByLabel('Tanggal Mulai Berlaku *', { exact: true }).inputValue(), '2026-10-30');
  await dialog.getByRole('button', { name: 'Batal', exact: true }).click();
  assert.equal(f.requests.filter(r => r.method !== 'GET').length, 0);
  assert.deepEqual(f.errors, []);
});

for (const role of ['admin', 'staff']) test(`${role}: existing approval, reject, cancellation, invoice and upload contracts`, async t => {
  let f = await open(t, { role });
  await f.page.getByRole('button', { name: 'Approve', exact: true }).click();
  let dialog = f.page.getByRole('dialog');
  await assertLayout(f.page, '[role="dialog"]');
  await assertContrast(dialog);
  assert.equal(f.requests.filter(r => r.path.endsWith('/approve/')).length, 0);
  await Promise.all([f.page.waitForResponse(r => r.url().endsWith('/approve/')), dialog.getByRole('button', { name: 'Setujui Jamaah' }).click()]);
  assert.ok(f.requests.some(r => r.path === '/api/v1/jamaah/42/approve/' && r.method === 'PATCH' && !r.body));
  f = await open(t, { role });
  await f.page.getByRole('button', { name: 'Reject', exact: true }).click();
  dialog = f.page.getByRole('dialog');
  assert.equal(await dialog.getByRole('button', { name: 'Tolak Jamaah' }).isDisabled(), true);
  await dialog.getByLabel('Alasan penolakan').fill('Alasan fixture');
  await Promise.all([f.page.waitForResponse(r => r.url().endsWith('/reject/')), dialog.getByRole('button', { name: 'Tolak Jamaah' }).click()]);
  assert.deepEqual(JSON.parse(f.requests.find(r => r.path.endsWith('/reject/')).body), { reason: 'Alasan fixture' });
  f = await open(t, { role });
  await f.page.getByRole('button', { name: 'Batalkan Keberangkatan', exact: true }).click();
  dialog = f.page.getByRole('dialog');
  await assertLayout(f.page, '[role="dialog"]');
  await assertContrast(dialog);
  await dialog.getByRole('button', { name: 'Kembali' }).click();
  assert.equal(f.requests.filter(r => r.path.endsWith('/cancel/')).length, 0);
  await f.page.getByRole('button', { name: 'Batalkan Keberangkatan', exact: true }).click();
  dialog = f.page.getByRole('dialog');
  assert.equal(await dialog.getByRole('button', { name: 'Ya, Batalkan' }).isDisabled(), true);
  await dialog.getByLabel('Alasan pembatalan').fill('Batal fixture');
  await Promise.all([f.page.waitForResponse(r => r.url().endsWith('/cancel/')), dialog.getByRole('button', { name: 'Ya, Batalkan' }).click()]);
  assert.deepEqual(JSON.parse(f.requests.find(r => r.path.endsWith('/cancel/')).body), { reason: 'Batal fixture' });
  await f.page.getByRole('button', { name: 'Kirim Invoice WA', exact: true }).click();
  dialog = f.page.getByRole('dialog');
  assert.equal(f.requests.filter(r => r.path.endsWith('/broadcast-whatsapp/')).length, 0);
  await Promise.all([f.page.waitForResponse(r => r.url().endsWith('/broadcast-whatsapp/')), dialog.getByRole('button', { name: 'Kirim Invoice' }).click()]);
  const sent = JSON.parse(f.requests.find(r => r.path.endsWith('/broadcast-whatsapp/')).body);
  assert.deepEqual(sent.ids, [42]); assert.ok(sent.message.includes(longInvoice));
  await Promise.all([f.page.waitForResponse(r => /\/jamaah\/42\/$/.test(new URL(r.url()).pathname) && r.request().method() === 'PATCH'), f.page.locator('#upload-flight-ticket-input').setInputFiles({ name: 'fixture.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%fixture') })]);
  const upload = f.requests.find(r => r.path === '/api/v1/jamaah/42/' && r.method === 'PATCH');
  assert.match(upload.contentType, /multipart\/form-data/); assert.match(upload.body, /name="flight_ticket"/);
});

test('failed cancellation keeps the reason and shows the server error in the same dialog', async t => {
  const f = await open(t, { actionFailure: true });
  await f.page.getByRole('button', { name: 'Batalkan Keberangkatan', exact: true }).click();
  const dialog = f.page.getByRole('dialog');
  await dialog.getByLabel('Alasan pembatalan').fill('Jadwal berubah');
  await Promise.all([f.page.waitForResponse(r => r.url().endsWith('/cancel/')), dialog.getByRole('button', { name: 'Ya, Batalkan' }).click()]);
  await dialog.getByRole('alert').getByText('Pembatalan sedang tidak tersedia.').waitFor();
  assert.equal(await dialog.getByLabel('Alasan pembatalan').inputValue(), 'Jadwal berubah');
  assert.equal(await dialog.isVisible(), true);
});

test('payment verification stays local and retains the action payload', async t => {
  const f = await open(t);
  await f.page.getByRole('button', { name: 'Verifikasi Lunas', exact: true }).click();
  const dialog = f.page.getByRole('dialog'); await dialog.waitFor();
  await assertLayout(f.page, '[role="dialog"]');
  await assertContrast(dialog);
  await dialog.getByLabel('Catatan (Opsional)').fill('Catatan fixture');
  await Promise.all([f.page.waitForResponse(r => r.url().endsWith('/12/verify/')), dialog.getByRole('button', { name: 'Setujui Pembayaran', exact: true }).click()]);
  assert.deepEqual(JSON.parse(f.requests.find(r => r.path.endsWith('/12/verify/')).body), { action: 'approve', note: 'Catatan fixture', currency: 'IDR' });
});

test('loading, not-found and API errors remain readable', async t => {
  const f = await open(t, { slow: true });
  await f.page.getByText('Memuat data jamaah...', { exact: true }).waitFor();
  await assertContrast(f.page.locator('.customer-detail'));
  f.release(); await f.page.getByRole('heading', { name: longName }).waitFor();
  const missing = await open(t, { failure: true });
  await missing.page.getByText('Data tidak ditemukan.', { exact: true }).waitFor();
  await assertContrast(missing.page.locator('.customer-detail'));
  await assertLayout(missing.page);
});

test('200% browser zoom equivalent preserves all content and actions', async t => {
  const f = await open(t, { width: 720, available: true });
  await f.page.locator('html').evaluate(el => { el.style.zoom = '2'; });
  await assertLayout(f.page);
  assert.equal(await f.page.getByRole('button', { name: 'Kirim Invoice WA', exact: true }).isVisible(), true);
  assert.doesNotMatch(await f.page.locator('meta[name="viewport"]').getAttribute('content'), /user-scalable\s*=\s*no|maximum-scale\s*=\s*1/);
});

test('shared payment consumer retains its original modal presentation and payload', async t => {
  const f = await open(t, { width: 1024 });
  // Mount the real consumer with an isolated API fixture after loading the
  // customer CSS, so an accidental shared selector would affect this test.
  await f.page.evaluate(async invoice => {
    const [React, ReactDOM, { PaymentRecordDetail }] = await Promise.all([
      import('/node_modules/.vite/deps/react.js'),
      import('/node_modules/.vite/deps/react-dom_client.js'),
      import('/src/features/admin-finance/PaymentRecordDetail.tsx'),
    ]);
    const createElement = React.createElement || React.default.createElement;
    const createRoot = ReactDOM.createRoot || ReactDOM.default.createRoot;
    document.getElementById('root').style.display = 'none';
    const host = document.createElement('div'); host.id = 'shared-payment-fixture'; document.body.append(host);
    createRoot(host).render(createElement(PaymentRecordDetail, { api: { active: () => true, invoice: async () => invoice, signal: () => undefined }, identity: '', invoiceId: 9, paymentId: null, changed: () => {}, download: () => {} }));
  }, { ...f.data.invoice, jamaah_name: 'Fixture Shared', jamaah: null });
  await f.page.getByRole('button', { name: 'Verifikasi pembayaran #12', exact: true }).click();
  const dialog = f.page.getByRole('dialog'); await dialog.waitFor();
  assert.equal(await dialog.evaluate(el => el.classList.contains('customer-detail-dialog')), false);
  const originalLabel = dialog.getByText('Nominal', { exact: true });
  assert.equal(await originalLabel.evaluate(el => getComputedStyle(el).fontSize), '10px');
  await dialog.getByLabel('Catatan (Opsional)').fill('Fixture shared');
  await Promise.all([f.page.waitForResponse(r => r.url().endsWith('/12/verify/')), dialog.getByRole('button', { name: 'Tolak Pembayaran', exact: true }).click()]);
  assert.deepEqual(JSON.parse(f.requests.find(r => r.path.endsWith('/12/verify/')).body), { action: 'reject', note: 'Fixture shared', currency: 'IDR' });
  assert.deepEqual(f.errors, []);
});

test('document upload stays disabled while busy and recovers after the mock response', async t => {
  const f = await open(t);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  await f.context.route('**/api/v1/jamaah/42/', async route => {
    if (route.request().method() !== 'PATCH') return route.fallback();
    await gate;
    await route.fulfill({ contentType: 'application/json', body: '{}' });
  });
  const input = f.page.locator('#upload-flight-ticket-input');
  await input.setInputFiles({ name: 'fixture.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%fixture') });
  await f.page.getByText('Uploading...', { exact: true }).waitFor();
  assert.equal(await input.isDisabled(), true);
  release();
  await f.page.getByText('Uploading...', { exact: true }).waitFor({ state: 'hidden' });
  await f.page.getByRole('heading', { name: longName, exact: true }).waitFor();
  assert.equal(await f.page.locator('#upload-flight-ticket-input').isDisabled(), false);
});

test('admin surfaces stay readable when a global dark theme is inherited', async t => {
  const f = await open(t, { available: true });
  await f.page.locator('html').evaluate(el => el.classList.add('dark'));
  await assertLayout(f.page);
  await assertContrast(f.page.locator('.customer-detail'));
  await f.page.getByRole('button', { name: 'Verifikasi Lunas', exact: true }).click();
  await assertContrast(f.page.getByRole('dialog'));
});

test('1480px owner reproduction: cards fill the space below personal data and both back buttons use burgundy outlines', async t => {
  const f = await open(t, { width: 1480, customer: { full_name: 'Jamaah Fixture', email: 'fixture@example.invalid', package: { name: 'Paket Fixture', package_stage: 'departure_preparation' }, invoice: { invoice_number: 'INV-FIXTURE', status: 'fully_paid' } } });
  await f.page.setViewportSize({ width: 1480, height: 715 });
  const columns = await f.page.locator('.customer-detail-data-grid').evaluate(el => {
    const groups = new Map();
    for (const card of el.children) {
      const rect = card.getBoundingClientRect(), column = Math.round(rect.left);
      if (!groups.has(column)) groups.set(column, []);
      groups.get(column).push({ top: rect.top, bottom: rect.bottom, title: card.querySelector('h2')?.textContent });
    }
    return [...groups.values()].map(cards => cards.sort((a, b) => a.top - b.top));
  });
  assert.equal(columns.length, 2);
  for (const cards of columns) {
    assert.ok(cards.length >= 2);
    for (let i = 1; i < cards.length; i++) assert.ok(cards[i].top - cards[i - 1].bottom <= 24, JSON.stringify(cards));
  }
  const personalColumn = columns.find(cards => cards.some(card => card.title === 'Data Pribadi'));
  assert.equal(personalColumn[0].title, 'Data Pribadi');
  assert.ok(personalColumn.length > 1, 'Another card must occupy the space below personal data');
  const backs = f.page.getByRole('button', { name: 'Kembali ke Daftar Jamaah', exact: true });
  assert.equal(await backs.count(), 2);
  for (const button of await backs.all()) {
    const appearance = await button.evaluate(el => { const s = getComputedStyle(el); return { color: s.color, background: s.backgroundColor, border: s.borderTopColor, shadow: s.boxShadow }; });
    assert.deepEqual(appearance, { color: 'rgb(122, 31, 31)', background: 'rgb(255, 255, 255)', border: 'rgb(122, 31, 31)', shadow: 'none' });
  }
  await assertLayout(f.page);
  await assertContrast(f.page.locator('.customer-detail'));
});

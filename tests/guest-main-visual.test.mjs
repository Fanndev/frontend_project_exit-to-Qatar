import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createRequire } from 'node:module';
import { mkdir, realpath } from 'node:fs/promises';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
let server, browser, base;
const screenshots = process.env.GUEST_SCREENSHOT_DIR;
before(async () => {
  server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, fs: { allow: [process.cwd(), await realpath('node_modules')] } } });
  await server.listen();
  base = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({ headless: true, channel: 'msedge' });
  if (screenshots) await mkdir(screenshots, { recursive: true });
});
after(async () => { await browser?.close(); await server?.close(); });

const fullPackage = {
  id: 41, name: 'Paket Main Desember', group: 'A', description: 'Rincian paket dari BE main.',
  is_active: true, is_open: true, has_full_package: true, has_visa_only: false, full_package_stage: 'departure_preparation',
  package_stage: 'departure_preparation', is_registration_closed: false, is_full_package_registration_open: true,
  departure_date: '2026-12-20', quota: 34, max_bus: 3, price: '8500000', dp: '1500000',
  terms_and_conditions: '<p>Ketentuan paket main.</p>', variants: [],
};
const visaPackage = { ...fullPackage, id: 42, name: 'Visa Main Desember', has_full_package: false, has_visa_only: true, visa_price: '2500000', visa_dp: null, is_visa_only_registration_open: true };
const invoice = { id: 71, invoice_number: 'INV-MAIN-71', status: 'pending', total_amount: 8500000, dp_amount: 1500000, remaining_amount: 8500000 };
const jamaah = { id: 81, full_name: 'Jamaah Pengujian', passport_number: 'A1234567', status: 'pending_approval', service_type: 'full_package', invoice, bus: { id: 1, bus_number: 1 }, seat_number: 1, qr_token: 'PENDING' };
const articles = [
  { id: 501, title: 'Destinasi Qatar Main', content: '<p>Informasi perjalanan dari main.</p>', category: 'qatar', category_display: 'Destinasi Qatar', is_active: true, image: '/images/Team.jpeg', location: 'Doha', place_name: 'Doha', map_link: '', created_at: '2026-10-30T00:00:00Z' },
  { id: 502, title: 'Informasi Saudi Main', content: '<p>Persiapan perjalanan.</p>', category: 'saudi', category_display: 'Info Saudi', is_active: true, image: '', location: 'Makkah', created_at: null },
];

async function open(t, width = 390, options = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(15000);
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/api/**', async route => {
    const request = route.request(), url = new URL(request.url()), path = url.pathname;
    requests.push({ method: request.method(), path, data: request.postData() });
    let data = [];
    if (path === '/api/v1/informasi-terkini/') {
      if (options.infoError) return route.fulfill({ status: 503, json: { detail: 'Fixture error' } });
      data = { results: options.emptyInfo ? [] : articles };
    } else if (/\/informasi-terkini\/\d+\/$/.test(path)) data = options.article ?? articles.find(item => path.endsWith(`/${item.id}/`));
    else if (path === '/api/v1/paket/') data = { results: [fullPackage, visaPackage] };
    else if (/\/staff-contacts\//.test(path)) data = { results: [] };
    else if (path === '/api/v1/jamaah/pre-check/') data = { status: true, message: 'Identitas tersedia' };
    else if (path === '/api/v1/jamaah/payment/select/') data = { status: true, data: { payment_method: 'cash' } };
    else if (path === '/api/v1/guest/jamaah-detail/') data = { status: true, data: jamaah };
    else if (path === '/api/v1/guest/departure-checklist/') data = { status: false, data: null };
    else if (path.includes('/invoice/by-number/')) data = { data: invoice };
    else if (/\/visa\/packages\/\d+\/public_detail\//.test(path)) data = { data: { id: 1, full_name: jamaah.full_name, visa_price: '2500000', visa_dp: null, payment_status: 'pending', package_name: visaPackage.name } };
    else if (path.includes('settings')) data = { COMPANY_WA: '6287824111114', ADMIN_WA: '6287824111114', SAR_RATE: '4500', data: { COMPANY_WA: '6287824111114', ADMIN_WA: '6287824111114', SAR_RATE: '4500' } };
    return route.fulfill({ status: 200, json: data ?? {} });
  });
  return { page, errors, requests };
}

async function ready(page) {
  await page.locator('footer').waitFor();
  await page.waitForFunction(() => document.body.classList.contains('guest-page'));
}
async function screenshot(page, name) {
  if (!screenshots) return;
  await page.locator('img').evaluateAll(images => images.forEach(image => { image.loading = 'eager'; }));
  await page.evaluate(() => Promise.all(Array.from(document.images, image => image.decode().catch(() => {}))));
  await page.screenshot({ path: `${screenshots}/${name}.png`, fullPage: true, animations: 'disabled' });
}
async function seedBooking(page, selectedPaket = fullPackage) {
  await page.evaluate(async ({ selectedPaket, jamaah, invoice }) => {
    const { useBookingStore } = await import('/src/stores/bookingStore.ts');
    useBookingStore.setState({ selectedPaket, currentJamaah: jamaah, currentInvoice: invoice });
  }, { selectedPaket, jamaah, invoice });
}
async function navigate(page, path) {
  await page.evaluate(path => { history.pushState(null, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await ready(page);
}

for (const width of [390, 1440]) test(`public pages render main data without overflow at ${width}px`, async t => {
  const { page, errors, requests } = await open(t, width);
  const routes = ['/', '/tentang-kami', '/kontak', '/infoterkini', '/infoterkini/501', '/jadwal-bus', '/calculator', '/refund', '/syarat-ketentuan', '/kebijakan-privasi', '/kebijakan-pembatalan'];
  for (const path of routes) {
    await page.goto(base + path);
    await ready(page);
    assert.equal(await page.locator('footer').count(), 1, path);
    assert.match(await page.locator('footer').innerText(), /PT NURIS TRAVEL WISATA/);
    const dimensions = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
    assert.ok(dimensions.content <= dimensions.viewport + 1, `${path}: ${JSON.stringify(dimensions)}`);
    assert.equal(await page.locator('h1').count(), 1, `${path}: one page title`);
    if (screenshots && ['/', '/kontak', '/infoterkini', '/tentang-kami'].includes(path)) {
      await screenshot(page, `${path === '/' ? 'home' : path.slice(1)}-${width}`);
    }
  }
  assert.deepEqual(errors, []);
  assert.ok(!requests.some(request => /guest-support|feedback|registration-documents|register-visa-only/.test(request.path)));
});

test('inactive services stay unbookable and removed contact sections stay absent', async t => {
  const { page } = await open(t);
  for (const path of ['/', '/tentang-kami']) {
    await page.goto(base + path); await ready(page);
    assert.ok(await page.getByText('Segera hadir', { exact: true }).count() >= 2);
    assert.equal(await page.getByRole('link', { name: /Reservasi Grup|Konsultasi Syarat/ }).count(), 0);
  }
  await page.goto(base + '/kontak'); await ready(page);
  assert.equal(await page.getByText('Misykat AI Bot', { exact: true }).count(), 0);
  assert.equal(await page.getByRole('heading', { name: 'Kontak Resmi Exit By Misykat' }).count(), 0);
  assert.equal(await page.getByRole('heading', { name: 'Kontak Admin', exact: true }).count(), 1);
});

test('information search and main-shaped detail data work', async t => {
  const { page, errors } = await open(t);
  await page.goto(base + '/infoterkini'); await ready(page);
  await page.getByText('Destinasi Qatar Main', { exact: true }).first().waitFor();
  const search = page.getByPlaceholder(/Cari/).first();
  await search.fill('Saudi');
  assert.equal(await page.getByText('Destinasi Qatar Main', { exact: true }).count(), 0);
  await page.getByText('Informasi Saudi Main', { exact: true }).first().click();
  await page.waitForURL('**/infoterkini/502');
  await page.getByRole('heading', { name: 'Informasi Saudi Main', exact: true }).waitFor();
  assert.deepEqual(errors, []);
});

for (const options of [{ emptyInfo: true }, { infoError: true }]) test(`information ${Object.keys(options)[0]} state stays readable`, async t => {
  const { page, errors } = await open(t, 390, options);
  await page.goto(base + '/infoterkini'); await ready(page);
  await page.getByText(/Belum ada|Tidak ada|Gagal|belum dapat/i).first().waitFor();
  if (options.infoError) {
    const colors = await page.getByRole('button', { name: 'Coba lagi', exact: true }).evaluate(button => ({ background: getComputedStyle(button).backgroundColor, text: getComputedStyle(button).color }));
    assert.notEqual(colors.background, 'rgba(0, 0, 0, 0)');
    assert.notEqual(colors.background, colors.text);
  }
  assert.deepEqual(errors, []);
});

test('registration/payment/check-in preserve main state and unapproved QR gating', async t => {
  const { page, errors } = await open(t);
  await page.goto(base); await ready(page);
  await seedBooking(page);
  for (const path of ['/register', '/package-payment/INV-MAIN-71', '/invoice-detail', '/check-in']) {
    await navigate(page, path);
    await page.locator('header h1').waitFor();
    assert.equal(await page.locator('footer').count(), 1);
    if (path === '/check-in') assert.equal(await page.locator('canvas, svg[role="img"]').count(), 0);
    if (screenshots) await screenshot(page, `${path.split('/')[1]}-390`);
  }
  await seedBooking(page, visaPackage);
  await navigate(page, '/daftar-visa');
  await page.getByRole('heading', { name: 'Pendaftaran Visa Only', exact: true }).waitFor();
  assert.deepEqual(errors, []);
});

test('homepage lookup carries the passport into the main tracker without adding it to the URL', async t => {
  const { page, requests } = await open(t);
  await page.goto(base); await ready(page);
  await page.getByRole('textbox', { name: 'Nomor paspor terdaftar' }).fill('a1234567');
  const lookup = page.waitForResponse(response => response.url().includes('/guest/jamaah-detail/'));
  await page.getByRole('button', { name: 'Cek Pendaftaran', exact: true }).click();
  await page.waitForURL('**/calculator');
  await page.waitForFunction(() => document.querySelector('input')?.value === 'A1234567');
  await lookup;
  assert.ok(requests.some(request => request.path === '/api/v1/guest/jamaah-detail/' && JSON.parse(request.data).passport_number === 'A1234567'));
  assert.equal(new URL(page.url()).search, '');
});

test('catalog retains Full Package and Visa Only switching on legacy main packages', async t => {
  const { page } = await open(t);
  await page.goto(base + '/jadwal-bus'); await ready(page);
  await page.getByText(fullPackage.name, { exact: true }).waitFor();
  await page.getByRole('button', { name: /^Visa Only/ }).click();
  await page.getByText(visaPackage.name, { exact: true }).waitFor();
  assert.equal(await page.getByText(fullPackage.name, { exact: true }).count(), 0);
  await page.getByRole('button', { name: /^Exit to Qatar/ }).click();
  await page.getByText(fullPackage.name, { exact: true }).waitFor();
});

test('payment selection keeps the main request contract and themed confirmation dialog', async t => {
  const { page, requests, errors } = await open(t);
  await page.goto(base); await ready(page); await seedBooking(page);
  await navigate(page, '/package-payment/INV-MAIN-71');
  await page.getByRole('button', { name: /Bayar di Tempat Bayar tunai/ }).click();
  await page.getByRole('button', { name: 'Mengerti', exact: true }).waitFor();
  const font = await page.locator('.swal2-popup').evaluate(element => getComputedStyle(element).fontFamily);
  assert.match(font, /Inter/);
  await page.getByRole('button', { name: 'Mengerti', exact: true }).click();
  const selected = page.waitForResponse(response => response.url().includes('/jamaah/payment/select/'));
  await page.getByRole('button', { name: 'Selesaikan Pembayaran', exact: true }).click();
  await selected;
  await page.waitForURL('**/payment-status?method=cash&invoice=INV-MAIN-71');
  const request = requests.find(request => request.path === '/api/v1/jamaah/payment/select/');
  assert.deepEqual(JSON.parse(request.data), { invoice_number: 'INV-MAIN-71', payment_method: 'bayar_di_tempat', payment_type: 'dp', amount: 1500000 });
  assert.deepEqual(errors, []);
});

test('long main rich content stays inside the mobile article card', async t => {
  const longText = 'A'.repeat(200);
  const { page } = await open(t, 390, { article: { ...articles[1], content: `<p>${longText}</p><div style="width:1200px"><p>Lebar konten</p></div>` } });
  await page.goto(base + '/infoterkini/502'); await ready(page);
  const content = page.getByText(longText, { exact: true });
  await content.waitFor();
  const rect = await content.boundingBox();
  assert.ok(rect.x + rect.width <= 390, JSON.stringify(rect));
  const wide = await page.getByText('Lebar konten', { exact: true }).boundingBox();
  assert.ok(wide.x + wide.width <= 390, JSON.stringify(wide));
  assert.equal(await page.getByText('Belum tersedia pada informasi ini.', { exact: true }).count(), 0);
});

test('guest theme is removed when navigating to the unchanged admin login', async t => {
  const { page } = await open(t, 1440);
  await page.goto(base + '/admin/login');
  const readStyle = () => page.evaluate(() => ({ font: getComputedStyle(document.body).fontFamily, background: getComputedStyle(document.body).backgroundColor }));
  await page.locator('input').first().waitFor();
  const before = await readStyle();
  await navigate(page, '/kontak');
  await page.evaluate(() => { history.pushState(null, '', '/admin/login'); dispatchEvent(new PopStateEvent('popstate')); });
  await page.locator('input').first().waitFor();
  await page.waitForFunction(() => !document.body.classList.contains('guest-page'));
  assert.deepEqual(await readStyle(), before);
});

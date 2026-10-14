import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
let server, browser, baseUrl;
const confirmed = { jamaah_id: 42, is_confirmed: true, confirmed_at: '2026-10-14T01:23:00Z', confirmed_by: 11, confirmed_by_name: 'Petugas server' };
const unconfirmed = { jamaah_id: 42, is_confirmed: false, confirmed_at: null, confirmed_by: null, confirmed_by_name: null };

before(async () => {
  server = await createServer({ server: { host: '127.0.0.1', port: 5284, strictPort: true }, logLevel: 'error' });
  await server.listen();
  baseUrl = 'http://127.0.0.1:5284';
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : { channel: 'msedge' }) });
});
after(async () => { await browser?.close(); await server?.close(); });

async function open(t, { role = 'staff', customer = {}, handover = async () => ({ body: unconfirmed }), waitUntil = 'networkidle' } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  t.after(() => context.close());
  const token = `e30.${Buffer.from(JSON.stringify({ user_id: 7, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')}.fixture`;
  await context.addInitScript(({ token, role }) => {
    if (!role) return;
    localStorage.setItem('accessToken', token);
    localStorage.setItem('adminSession', JSON.stringify({ accessToken: token, role }));
  }, { token, role });
  const requests = [], errors = [];
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== baseUrl) return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    requests.push({ method: request.method(), url: url.pathname, body: request.postDataJSON(), authorization: request.headers().authorization });
    let result = { body: { status: true, data: [], pagination: { count: 0, num_pages: 1, next: null, previous: null }, unread_count: 0 } };
    if (url.pathname.endsWith('/accounts/me/')) {
      const identity = JSON.parse(Buffer.from(request.headers().authorization.split('.')[1], 'base64url').toString());
      result = { body: { id: identity.user_id, role, is_active: true } };
    }
    else if (url.pathname.endsWith('/visa-handover/')) result = await handover(request);
    else if (/\/jamaah\/42\/?$/.test(url.pathname)) result = { body: { id: 42, full_name: 'Jamaah Fixture', service_type: 'visa_only', status: 'registered', visa_status: 'visa_issued', visa_document: '/fixture-visa.pdf', invoice: { status: 'fully_paid' }, package: { name: 'Paket Fixture' }, ...customer } };
    await route.fulfill({ status: result.status || 200, contentType: 'application/json', body: JSON.stringify(result.body) }).catch(() => {});
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(baseUrl + '/admin/customers/42', { waitUntil, timeout: 30000 });
  if (role) await page.getByRole('heading', { name: 'Jamaah Fixture', exact: true }).waitFor();
  const panel = page.getByRole('region', { name: 'Penyerahan Visa Only', includeHidden: true });
  return { page, panel, requests, token, errors };
}

for (const role of ['staff', 'admin']) test(`${role}: explicit dialog confirms once with server actor and time`, async t => {
  let saved = false, release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  const f = await open(t, { role, handover: async request => {
    if (request.method() === 'POST') { await gate; saved = true; return { body: confirmed }; }
    return { body: saved ? confirmed : unconfirmed };
  } });
  assert.equal(await f.panel.count(), 1, 'Visa Only detail must expose the handover panel');
  await f.panel.getByText('Belum dikonfirmasi', { exact: true }).waitFor();
  assert.equal(f.requests.filter(r => r.method === 'POST').length, 0, 'GET must not confirm handover');
  await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).click();
  let dialog = f.page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Batal', exact: true }).click();
  assert.equal(f.requests.filter(r => r.method === 'POST').length, 0, 'Cancelling must not confirm');
  await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).click();
  dialog = f.page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Catat Penyerahan', exact: true }).evaluate(button => { button.click(); button.click(); });
  await dialog.getByRole('button', { name: 'Mencatat…', exact: true }).waitFor();
  const posts = f.requests.filter(r => r.method === 'POST');
  assert.equal(posts.length, 1, 'Double click must produce exactly one mutation');
  assert.deepEqual(posts[0].body, {});
  assert.equal(posts[0].authorization, 'Bearer ' + f.token);
  assert.equal(posts[0].url, '/api/v1/jamaah/42/visa-handover/');
  release();
  await f.panel.getByText('Petugas server', { exact: true }).waitFor();
  assert.equal(await f.panel.locator('time').getAttribute('datetime'), confirmed.confirmed_at);
  assert.ok(f.requests.filter(r => r.url.endsWith('/visa-handover/') && r.method === 'GET').length >= 2, 'Status must reload after confirmation');
  assert.equal(await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).count(), 0);
  await f.page.reload({ waitUntil: 'networkidle' });
  await f.panel.getByText('Petugas server', { exact: true }).waitFor();
  assert.equal(f.requests.filter(r => r.method === 'POST').length, 1, 'Reload must not confirm again');
  assert.deepEqual(f.errors, []);
});

test('Full Package and guests do not expose handover actions or request its API', async t => {
  for (const options of [{ customer: { service_type: 'full_package' } }, { role: null }]) {
    const f = await open(t, options);
    assert.equal(await f.panel.count(), 0);
    assert.equal(f.requests.filter(r => r.url.endsWith('/visa-handover/')).length, 0);
  }
});

test('unissued visa or absent document disables confirmation without overwriting server state', async t => {
  for (const customer of [{ visa_status: 'visa_processing' }, { visa_document: null }]) {
    const f = await open(t, { customer });
    await f.panel.getByText('Belum dikonfirmasi', { exact: true }).waitFor();
    assert.equal(await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).isDisabled(), true);
    assert.equal(f.requests.filter(r => r.method === 'POST').length, 0);
  }
});

test('historical handover survives missing document and deleted account ID', async t => {
  const f = await open(t, { customer: { visa_document: null, visa_status: 'visa_processing' }, handover: async () => ({ body: { ...confirmed, confirmed_by: null } }) });
  await f.panel.getByText('Petugas server', { exact: true }).waitFor();
  assert.equal(await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).count(), 0);
});

test('server rejection remains an error and never shows a recorded handover', async t => {
  const f = await open(t, { handover: async request => request.method() === 'POST' ? { status: 400, body: { detail: 'Dokumen visa belum tersedia.' } } : { body: unconfirmed } });
  await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).click();
  await f.page.getByRole('dialog').getByRole('button', { name: 'Catat Penyerahan', exact: true }).click();
  await f.page.getByRole('dialog').getByRole('alert').filter({ hasText: 'Dokumen visa belum tersedia.' }).waitFor();
  assert.equal(await f.panel.getByText('Belum dikonfirmasi', { exact: true }).count(), 1);
  assert.equal(await f.panel.locator('time').count(), 0);
});

test('staff can retry a rejected POST from the same confirmation dialog', async t => {
  let attempts = 0;
  const f = await open(t, { handover: async request => {
    if (request.method() === 'POST') {
      attempts++;
      return attempts === 1 ? { status: 503, body: { detail: 'Penyimpanan belum berhasil.' } } : { body: confirmed };
    }
    return { body: attempts > 1 ? confirmed : unconfirmed };
  } });
  await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).click();
  const dialog = f.page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Catat Penyerahan', exact: true }).click();
  await dialog.getByRole('alert').waitFor();
  await dialog.getByRole('button', { name: 'Catat Penyerahan', exact: true }).click();
  await f.panel.getByText('Petugas server', { exact: true }).waitFor();
  assert.equal(attempts, 2);
});

test('failed or malformed GET blocks confirmation until status reload succeeds', async t => {
  for (const response of [{ status: 503, body: { detail: 'Status belum tersedia.' } }, { body: { ...confirmed, jamaah_id: 99 } }, { body: { ...unconfirmed, is_confirmed: 'false' } }]) {
    let broken = true;
    const f = await open(t, { handover: async () => broken ? response : { body: unconfirmed } });
    await f.panel.getByRole('alert').waitFor();
    assert.equal(await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).isDisabled(), true);
    broken = false;
    await f.panel.getByRole('button', { name: 'Muat Ulang Status', exact: true }).click();
    await f.panel.getByText('Belum dikonfirmasi', { exact: true }).waitFor();
    assert.equal(await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).isEnabled(), true);
  }
});

test('successful POST followed by failed GET preserves server confirmation and prevents another POST', async t => {
  let saved = false;
  const f = await open(t, { handover: async request => {
    if (request.method() === 'POST') { saved = true; return { body: confirmed }; }
    return saved ? { status: 503, body: { detail: 'Pemuatan status gagal.' } } : { body: unconfirmed };
  } });
  await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).click();
  await f.page.getByRole('dialog').getByRole('button', { name: 'Catat Penyerahan', exact: true }).click();
  await f.panel.getByRole('alert').waitFor();
  assert.equal(await f.panel.getByText('Petugas server', { exact: true }).count(), 1);
  assert.equal(await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).count(), 0);
  assert.equal(f.requests.filter(r => r.method === 'POST').length, 1);
});

test('mobile dialog supports keyboard cancellation without horizontal overflow', async t => {
  const f = await open(t);
  const button = f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true });
  await button.focus(); await f.page.keyboard.press('Enter');
  await f.page.getByRole('dialog').waitFor();
  assert.equal(await f.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await f.page.keyboard.press('Escape');
  await f.page.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal(await button.evaluate(element => element === document.activeElement), true);
  assert.equal(f.requests.filter(r => r.method === 'POST').length, 0);
});

test('successful keyboard handover focuses its recorded status even when the follow-up GET fails', async t => {
  for (const reloadFails of [false, true]) {
    let saved = false;
    const f = await open(t, { handover: async request => {
      if (request.method() === 'POST') { saved = true; return { body: confirmed }; }
      return saved ? reloadFails ? { status: 503, body: { detail: 'Pemuatan status gagal.' } } : { body: confirmed } : { body: unconfirmed };
    } });
    await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).focus();
    await f.page.keyboard.press('Enter');
    await f.page.getByRole('dialog').getByRole('button', { name: 'Catat Penyerahan', exact: true }).focus();
    await f.page.keyboard.press('Enter');
    await f.panel.getByText('Sudah dikonfirmasi', { exact: true }).waitFor();
    await f.page.waitForFunction(() => document.activeElement?.textContent === 'Sudah dikonfirmasi');
    assert.equal(await f.panel.getByText('Sudah dikonfirmasi', { exact: true }).evaluate(element => element === document.activeElement), true);
    assert.equal(f.requests.filter(request => request.method === 'POST').length, 1);
  }
});

test('permission denial is distinct from an unconfirmed status and disables mutation', async t => {
  const f = await open(t, { handover: async () => ({ status: 403, body: { detail: 'Forbidden' } }) });
  await f.panel.getByRole('alert').filter({ hasText: 'Akses penyerahan visa ditolak.' }).waitFor();
  assert.equal(await f.panel.getByText('Belum dikonfirmasi', { exact: true }).count(), 0);
  assert.equal(await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).isDisabled(), true);
  assert.equal(f.requests.filter(r => r.method === 'POST').length, 0);
});

test('logout discards a pending status request and hides the handover panel', async t => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  const f = await open(t, { waitUntil: 'domcontentloaded', handover: async () => { await gate; return { body: confirmed }; } });
  await f.panel.getByText('Memuat status penyerahan…', { exact: true }).waitFor();
  await f.page.evaluate(() => {
    localStorage.removeItem('accessToken'); localStorage.removeItem('adminSession');
    dispatchEvent(new StorageEvent('storage', { key: 'adminSession' }));
  });
  await f.page.waitForURL(baseUrl + '/admin/login');
  release();
  assert.equal(await f.panel.count(), 0);
  assert.equal(f.requests.filter(r => r.method === 'POST').length, 0);
});

test('account switch cannot expose an old pending confirmation or send it under the new token', async t => {
  let oldToken, release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  const f = await open(t, { handover: async request => {
    if (request.method() === 'POST') { await gate; return { body: confirmed }; }
    return { body: oldToken && request.headers().authorization !== 'Bearer ' + oldToken ? { ...confirmed, confirmed_by_name: 'Petugas sesi baru' } : unconfirmed };
  } });
  oldToken = f.token;
  await f.panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).click();
  await f.page.getByRole('dialog').getByRole('button', { name: 'Catat Penyerahan', exact: true }).click();
  await f.page.getByRole('dialog').getByRole('button', { name: 'Mencatat…', exact: true }).waitFor();
  const nextToken = `e30.${Buffer.from(JSON.stringify({ user_id: 8, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')}.fixture`;
  await f.page.evaluate(token => {
    localStorage.setItem('accessToken', token);
    localStorage.setItem('adminSession', JSON.stringify({ accessToken: token, role: 'staff' }));
    dispatchEvent(new StorageEvent('storage', { key: 'adminSession' }));
  }, nextToken);
  await f.panel.getByText('Petugas sesi baru', { exact: true }).waitFor();
  release();
  await f.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await f.panel.getByText('Petugas server', { exact: true }).count(), 0);
  const posts = f.requests.filter(r => r.method === 'POST');
  assert.equal(posts.length, 1);
  assert.equal(posts[0].authorization, 'Bearer ' + oldToken);
});

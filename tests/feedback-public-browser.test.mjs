import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { feedbackToken, publicForm, answers } from './fixtures/feedback-public.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
let server, browser;
const origin = 'http://127.0.0.1:5285';
before(async () => {
  server = await createServer({ server: { host: '127.0.0.1', port: 5285, strictPort: true }, logLevel: 'error' });
  await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : { channel: 'msedge' }) });
});
after(async () => { await browser?.close(); await server?.close(); });

async function open(t, { hash = '#token=' + feedbackToken, query = '', form = publicForm, resolve, submit, admin = false, waitUntil = 'networkidle' } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  t.after(() => context.close());
  if (admin) await context.addInitScript(() => {
    const token = 'e30.' + btoa(JSON.stringify({ user_id: 7, exp: Math.floor(Date.now() / 1000) + 3600 })) + '.fixture';
    localStorage.setItem('accessToken', token); localStorage.setItem('adminSession', JSON.stringify({ accessToken: token, role: 'admin' }));
  });
  const requests = [], external = [], logs = [], errors = [];
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== origin) { external.push({ url: request.url(), referrer: request.headers().referer || '' }); return route.abort(); }
    if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/__feedback_demo/')) return route.continue();
    requests.push({ method: request.method(), url: request.url(), headers: request.headers(), body: request.postDataJSON() });
    let response = { status: 404, body: { code: 'invalid_token', message: 'Undangan tidak tersedia.' } };
    if (url.pathname === '/api/v1/feedback/form/') response = resolve ? await resolve(request) : { body: form };
    if (url.pathname === '/api/v1/feedback/responses/') response = submit ? await submit(request) : { status: 201, body: { status: true, message: 'Terima kasih. Masukan Anda telah tersimpan.' } };
    if (url.pathname === '/api/v1/jamaah/register-step1/') response = { status: 429, body: { detail: 'Terlalu banyak permintaan registrasi.' } };
    if (response.abort) return route.abort();
    await route.fulfill({ status: response.status || 200, contentType: 'application/json', headers: response.headers, body: JSON.stringify(response.body) }).catch(() => {});
  });
  const page = await context.newPage(); page.setDefaultTimeout(5000);
  page.on('console', message => logs.push(message.text())); page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin + '/pesan-dan-kesan' + query + hash, { waitUntil, timeout: 30000 });
  await page.getByRole('heading', { name: 'Bagikan Pesan & Kesan', exact: true }).waitFor();
  return { page, requests, external, logs, errors };
}
const posts = f => f.requests.filter(r => r.method === 'POST');
async function fill(page, message = '  Terima kasih  ') {
  await page.getByRole('group', { name: 'Pengalaman layanan', exact: true }).getByRole('radio', { name: '5 dari 5', exact: true }).check();
  await page.getByRole('group', { name: 'Komunikasi tim', exact: true }).getByRole('radio', { name: '4 dari 5', exact: true }).check();
  await page.getByLabel('Pesan dan kesan', { exact: true }).fill(message);
  await page.getByRole('group', { name: 'Izin dihubungi', exact: true }).getByRole('radio', { name: 'Tidak, saya tidak bersedia', exact: true }).check();
}

for (const service of ['full_package', 'visa_only']) test(`${service}: invitation context resolves and saves five fields without identity or admin auth`, async t => {
  const form = { ...publicForm, service_type: service, jamaah_name: 'PRIVATE-NAME', phone: 'PRIVATE-PHONE', token: feedbackToken };
  let saved = false;
  const f = await open(t, { admin: true,
    resolve: async () => saved ? { status: 409, body: { code: 'used_token', message: 'Masukan sudah tersimpan.' } } : { body: form },
    submit: async () => { saved = true; return { status: 201, body: { status: true, message: 'Tersimpan.' } }; },
  });
  assert.ok(f.requests.some(r => r.url.endsWith('/api/v1/feedback/form/')), 'The invitation form must resolve via the real API path');
  await f.page.getByRole('group', { name: 'Pengalaman layanan', exact: true }).waitFor();
  assert.equal(posts(f).length, 0, 'Preview GET must not submit');
  assert.equal(await f.page.getByLabel('Nomor invoice', { exact: true }).count(), 0);
  assert.equal(await f.page.getByText(/PRIVATE-NAME|PRIVATE-PHONE|Identitas terverifikasi|transportasi|fasilitas perjalanan/i).count(), 0);
  assert.equal(await f.page.locator('input[type="radio"]:checked').count(), 0);
  await fill(f.page);
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
  await f.page.getByRole('heading', { name: 'Masukan Anda sudah tersimpan', exact: true }).waitFor();
  assert.deepEqual(posts(f).map(r => r.body), [answers]);
  for (const request of f.requests) {
    assert.equal(request.headers['x-feedback-token'], feedbackToken);
    assert.equal(request.headers.authorization, undefined);
    assert.equal(request.url.includes(feedbackToken), false);
  }
  assert.ok(f.external.every(request => new URL(request.url).hostname === 'fonts.googleapis.com' && !request.url.includes(feedbackToken) && !request.referrer.includes(feedbackToken)));
  assert.ok(f.logs.every(log => !log.includes(feedbackToken) && !log.includes(answers.message)));
  assert.deepEqual(f.errors, []);
  assert.deepEqual(await f.page.evaluate(() => Object.keys(localStorage).sort()), ['accessToken', 'adminSession']);
  assert.equal(await f.page.evaluate(() => sessionStorage.length), 0);
  await f.page.reload({ waitUntil: 'networkidle' });
  await f.page.getByRole('heading', { name: 'Undangan sudah digunakan', exact: true }).waitFor();
  assert.equal(posts(f).length, 1, 'Reload must follow the server used-token state without resubmission');
});

test('missing, malformed, duplicate, and query-only tokens never resolve or submit', async t => {
  for (const options of [{ hash: '' }, { hash: '#token=bad' }, { hash: '#token=' + feedbackToken + '&token=' + feedbackToken }, { hash: '', query: '?token=' + feedbackToken }]) {
    const f = await open(t, options);
    await f.page.getByRole('heading', { name: 'Undangan tidak tersedia', exact: true }).waitFor();
    assert.equal(f.requests.length, 0);
    assert.equal(await f.page.getByRole('textbox').count(), 0);
  }
});

for (const [status, code, title] of [[404, 'invalid_token', 'Undangan tidak tersedia'], [410, 'expired_token', 'Undangan sudah kedaluwarsa'], [409, 'used_token', 'Undangan sudah digunakan']]) test(`${code}: resolve shows a terminal state without answers`, async t => {
  const f = await open(t, { resolve: async () => ({ status, body: { code, message: 'Undangan tidak dapat digunakan.' } }) });
  await f.page.getByRole('heading', { name: title, exact: true }).waitFor();
  assert.equal(await f.page.getByRole('textbox').count(), 0);
  assert.equal(posts(f).length, 0);
});

test('required ratings, whitespace-only message, explicit consent, and Unicode limits block invalid submissions', async t => {
  const f = await open(t);
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
  await f.page.getByRole('alert').waitFor();
  assert.equal(posts(f).length, 0);
  await fill(f.page, '\u0085\u001c   ');
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
  assert.equal(await f.page.getByLabel('Pesan dan kesan', { exact: true }).getAttribute('aria-invalid'), 'true');
  assert.equal(posts(f).length, 0);
  await f.page.getByLabel('Pesan dan kesan', { exact: true }).fill('😀'.repeat(2001));
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
  assert.equal(posts(f).length, 0);
  await f.page.getByLabel('Pesan dan kesan', { exact: true }).fill('😀'.repeat(2000));
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
  await f.page.getByRole('heading', { name: 'Masukan Anda sudah tersimpan', exact: true }).waitFor();
  assert.equal(posts(f)[0].body.message, '😀'.repeat(2000));
});

test('double click sends one POST and success waits for persisted acknowledgement', async t => {
  let release; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
  const f = await open(t, { submit: async () => { await gate; return { status: 201, body: { status: true, message: 'Tersimpan.' } }; } });
  await fill(f.page);
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).evaluate(button => { button.click(); button.click(); });
  await f.page.getByRole('button', { name: 'Menyimpan…', exact: true }).waitFor();
  assert.equal(posts(f).length, 1);
  assert.equal(await f.page.getByRole('heading', { name: 'Masukan Anda sudah tersimpan', exact: true }).count(), 0);
  release();
  await f.page.getByRole('heading', { name: 'Masukan Anda sudah tersimpan', exact: true }).waitFor();
});

test('server field errors and failed network preserve answers for an explicit retry', async t => {
  let attempts = 0;
  const f = await open(t, { submit: async () => {
    attempts++;
    if (attempts === 1) return { status: 400, body: { code: 'validation_error', message: 'Periksa kembali isian formulir.', errors: { message: ['Periksa pesan dari server.'], [feedbackToken]: ['PRIVATE-FIELD'] } } };
    if (attempts === 2) return { abort: true };
    return { status: 201, body: { status: true, message: 'Tersimpan.' } };
  } });
  await fill(f.page);
  const button = f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true });
  await button.click();
  await f.page.getByRole('alert').filter({ hasText: 'Periksa pesan dari server.' }).waitFor();
  assert.equal(await f.page.getByLabel('Pesan dan kesan', { exact: true }).inputValue(), '  Terima kasih  ');
  assert.equal(await f.page.getByText('PRIVATE-FIELD', { exact: true }).count(), 0);
  assert.equal(await f.page.getByLabel('Pesan dan kesan', { exact: true }).getAttribute('aria-invalid'), 'true');
  await button.click();
  await f.page.getByRole('alert').filter({ hasText: /koneksi|jaringan/i }).waitFor();
  assert.equal(await f.page.getByLabel('Pesan dan kesan', { exact: true }).inputValue(), '  Terima kasih  ');
  await button.click();
  await f.page.getByRole('heading', { name: 'Masukan Anda sudah tersimpan', exact: true }).waitFor();
  assert.deepEqual(posts(f).map(r => r.body), [answers, answers, answers]);
});

test('malformed or non-201 acknowledgements never claim successful storage', async t => {
  for (const response of [{ status: 200, body: { status: true } }, { status: 201, body: { status: false } }]) {
    const f = await open(t, { submit: async () => response });
    await fill(f.page);
    await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
    await f.page.getByRole('alert').waitFor();
    assert.equal(await f.page.getByRole('heading', { name: 'Masukan Anda sudah tersimpan', exact: true }).count(), 0);
    assert.equal(await f.page.getByLabel('Pesan dan kesan', { exact: true }).inputValue(), '  Terima kasih  ');
  }
});

test('token used or expired during submit ends the form without displaying earlier answers', async t => {
  for (const [status, code, title] of [[409, 'used_token', 'Undangan sudah digunakan'], [410, 'expired_token', 'Undangan sudah kedaluwarsa']]) {
    const f = await open(t, { submit: async () => ({ status, body: { code, message: 'Undangan tidak tersedia.' } }) });
    await fill(f.page);
    await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
    await f.page.getByRole('heading', { name: title, exact: true }).waitFor();
    assert.equal(await f.page.getByRole('textbox').count(), 0);
    assert.equal(await f.page.getByText('Terima kasih', { exact: true }).count(), 0);
  }
});

test('load errors can be retried while an unsupported form never renders identity inputs', async t => {
  let failed = true;
  const f = await open(t, { resolve: async () => failed ? { status: 503, body: { code: 'save_failed', message: 'Coba lagi.' } } : { body: publicForm } });
  await f.page.getByRole('alert').waitFor(); failed = false;
  await f.page.getByRole('button', { name: 'Coba Lagi', exact: true }).click();
  await f.page.getByLabel('Pesan dan kesan', { exact: true }).waitFor();
  const invalid = await open(t, { form: { ...publicForm, form: { version: 1, fields: [...publicForm.form.fields, { name: 'passport_number', type: 'text', label: 'Nomor paspor', required: true }] } } });
  await invalid.page.getByRole('alert').waitFor();
  assert.equal(await invalid.page.getByRole('textbox').count(), 0);
});

test('loading is explicit; switching invitations discards late old resolve responses', async t => {
  let release; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
  const f = await open(t, { waitUntil: 'domcontentloaded', resolve: async request => {
    if (request.headers()['x-feedback-token'] === feedbackToken) { await gate; return { body: { ...publicForm, context: { ...publicForm.context, package_name: 'Paket Lama' } } }; }
    return { body: { ...publicForm, service_type: 'visa_only', context: { package_name: '', package_group: '', departure_date: null } } };
  } });
  await f.page.getByRole('status').filter({ hasText: 'Memuat undangan' }).waitFor();
  await f.page.evaluate(() => { location.hash = 'token=' + 'b'.repeat(64); });
  await f.page.getByText('Visa Only', { exact: true }).waitFor();
  release();
  await f.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await f.page.getByText('Paket Lama', { exact: true }).count(), 0);
  assert.equal(await f.page.getByLabel('Pesan dan kesan', { exact: true }).inputValue(), '');
  assert.equal(posts(f).length, 0);
});

test('switching invitations clears entered answers and ignores a late old submission', async t => {
  let release; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
  const f = await open(t, { submit: async () => { await gate; return { status: 201, body: { status: true, message: 'Tersimpan.' } }; } });
  await fill(f.page, 'Jawaban undangan lama');
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
  await f.page.getByRole('button', { name: 'Menyimpan…', exact: true }).waitFor();
  await f.page.evaluate(() => { location.hash = 'token=' + 'b'.repeat(64); });
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).waitFor();
  release();
  await f.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await f.page.getByLabel('Pesan dan kesan', { exact: true }).inputValue(), '');
  assert.equal(await f.page.locator('input[type="radio"]:checked').count(), 0);
  assert.equal(await f.page.getByRole('heading', { name: 'Masukan Anda sudah tersimpan', exact: true }).count(), 0);
  assert.equal(posts(f).length, 1);
  assert.equal(posts(f)[0].headers['x-feedback-token'], feedbackToken);
});

test('mobile keyboard form uses safe text and error navigation does not replace the invitation token', async t => {
  const f = await open(t);
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).focus(); await f.page.keyboard.press('Enter');
  await f.page.getByRole('alert').waitFor();
  assert.equal(await f.page.getByRole('alert').evaluate(element => document.activeElement === element), true);
  await f.page.getByRole('alert').getByRole('button', { name: /pesan/i }).click();
  assert.equal(await f.page.getByLabel('Pesan dan kesan', { exact: true }).evaluate(element => document.activeElement === element), true);
  assert.equal(new URL(f.page.url()).hash, '#token=' + feedbackToken);
  await fill(f.page, '<script>window.feedbackInjected=true</script>');
  assert.equal(await f.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await f.page.evaluate(() => window.feedbackInjected), undefined);
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
  await f.page.getByRole('heading', { name: 'Masukan Anda sudah tersimpan', exact: true }).waitFor();
  assert.equal(posts(f)[0].body.message, '<script>window.feedbackInjected=true</script>');
  assert.equal(await f.page.evaluate(() => window.feedbackInjected), undefined);
});

test('rate limit preserves answers and does not show the unrelated registration limit', async t => {
  const f = await open(t, { submit: async () => ({ status: 429, headers: { 'Retry-After': '2' }, body: { code: 'rate_limited', message: 'Terlalu banyak permintaan. Coba lagi nanti.' } }) });
  await fill(f.page);
  await f.page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
  await f.page.getByRole('form', { name: 'Form feedback jamaah' }).getByRole('alert').filter({ hasText: 'Terlalu banyak permintaan' }).waitFor();
  assert.equal(await f.page.getByLabel('Pesan dan kesan', { exact: true }).inputValue(), '  Terima kasih  ');
  assert.equal(await f.page.getByText(/Maksimal 5x per menit/).count(), 0);
  assert.equal(await f.page.getByRole('button', { name: /Coba lagi dalam/ }).isDisabled(), true);
});

test('registration throttling keeps its existing global notification outside feedback', async t => {
  const f = await open(t);
  await f.page.evaluate(async () => {
    const { publicApi } = await import('/src/services/axios.ts');
    await publicApi.post('/v1/jamaah/register-step1/', {}).catch(() => {});
  });
  await f.page.getByRole('alert').filter({ hasText: 'Maksimal 5x per menit' }).waitFor();
});

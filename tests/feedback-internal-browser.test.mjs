import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { invitation, invitationDetail, response, responseDetail, attempt, note, summary, page as envelope, invitationId, responseId } from './fixtures/feedback-internal.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const origin = 'http://127.0.0.1:5286', base = '/api/v1/feedback/internal/';
let server, browser;
before(async () => {
  server = await createServer({ server: { host: '127.0.0.1', port: 5286, strictPort: true }, logLevel: 'error' }); await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : { channel: 'msedge' }) });
});
after(async () => { await browser?.close(); await server?.close(); });
const tokenFor = id => `e30.${Buffer.from(JSON.stringify({ user_id: id, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')}.fixture`;

async function open(t, { role = 'staff', handle, waitUntil = 'networkidle', width = 390 } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 844 } }); t.after(() => context.close());
  const token = tokenFor(7), requests = [], errors = [];
  await context.addInitScript(({ token, role }) => {
    if (!role) return; localStorage.setItem('accessToken', token); localStorage.setItem('adminSession', JSON.stringify({ accessToken: token, role }));
  }, { token, role });
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/__feedback_demo/')) return route.continue();
    requests.push({ method: request.method(), path: url.pathname, params: Object.fromEntries(url.searchParams), body: request.postDataJSON(), authorization: request.headers().authorization });
    let result = handle ? await handle(request, url) : undefined;
    if (!result && url.pathname.endsWith('/accounts/me/')) {
      const payload = JSON.parse(Buffer.from(request.headers().authorization.split('.')[1], 'base64url').toString());
      result = { body: { id: payload.user_id, role, is_active: true } };
    }
    if (!result && url.pathname === '/api/v1/paket/') {
      const current = Number(url.searchParams.get('page') || 1);
      const items = current === 1 ? Array.from({ length: 100 }, (_, i) => ({ id: i + 1, name: 'Paket ' + (i + 1), group: '' })) : [{ id: 101, name: 'Paket Halaman Kedua', group: 'Gelombang A' }];
      result = { body: envelope(items, 101, 2, current) };
    }
    if (!result && url.pathname === base + 'invitations/') result = { body: envelope([invitation]) };
    if (!result && url.pathname === base + 'responses/') result = { body: envelope([response]) };
    if (!result && url.pathname === base + 'summary/') result = { body: summary };
    if (!result && url.pathname === base + `invitations/${invitationId}/`) result = { body: invitationDetail };
    if (!result && url.pathname === base + `responses/${responseId}/`) result = { body: responseDetail };
    if (!result) result = { body: { status: true, data: [], unread_count: 0, pagination: { count: 0, num_pages: 1, next: null, previous: null } } };
    if (result.abort) return route.abort();
    await route.fulfill({ status: result.status || 200, contentType: 'application/json', body: JSON.stringify(result.body) }).catch(() => {});
  });
  const page = await context.newPage(); page.setDefaultTimeout(5000); page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin + '/admin/feedback', { waitUntil, timeout: 30000 });
  if (role) await page.getByRole('heading', { name: /Pesan.*Kesan/ }).waitFor();
  return { page, requests, token, errors };
}
const mutations = f => f.requests.filter(request => request.path.startsWith(base) && request.method !== 'GET');
const openInvitation = async f => f.page.getByRole('button', { name: 'Buka detail undangan Jamaah Fixture', exact: true }).click();
const openResponse = async f => {
  await f.page.getByRole('tab', { name: 'Respons', exact: true }).click();
  await f.page.getByRole('button', { name: 'Buka detail respons Jamaah Fixture', exact: true }).click();
};

for (const role of ['staff', 'admin']) test(`${role}: existing module loads real invitation/response APIs and review remains explicit`, async t => {
  let reviewed = false;
  const saved = { ...responseDetail, reviewed_at: '2026-10-14T03:00:00Z', reviewed_by: 11, reviewed_by_name: 'Peninjau server' };
  const f = await open(t, { role, handle: async (_request, url) => {
    if (url.pathname === base + `responses/${responseId}/review/`) { reviewed = true; return { body: saved }; }
    if (url.pathname === base + `responses/${responseId}/`) return { body: reviewed ? saved : responseDetail };
  } });
  assert.ok(f.requests.some(request => request.path === base + 'invitations/'), 'Inbox must use authenticated backend invitations');
  assert.equal(await f.page.getByRole('checkbox').count(), 0, 'Feedback has no bulk selection feature');
  assert.equal(await f.page.getByText('DATA DEMO', { exact: false }).count(), 0);
  await openResponse(f);
  const dialog = f.page.getByRole('dialog');
  await dialog.getByText(response.message, { exact: true }).waitFor();
  assert.equal(mutations(f).length, 0, 'GET detail must not review');
  assert.equal(await dialog.getByRole('button', { name: /publikasi|website|hapus/i }).count(), 0);
  await dialog.getByRole('button', { name: 'Tandai Ditinjau', exact: true }).evaluate(button => { button.click(); button.click(); });
  await dialog.getByText('Peninjau server', { exact: true }).waitFor();
  assert.deepEqual(mutations(f).map(request => ({ path: request.path, body: request.body })), [{ path: base + `responses/${responseId}/review/`, body: {} }]);
  assert.equal(mutations(f)[0].authorization, 'Bearer ' + f.token);
  assert.equal(await dialog.getByRole('button', { name: 'Tandai Ditinjau', exact: true }).count(), 0);
  assert.equal(await dialog.locator('time[datetime="2026-10-14T03:00:00Z"]').count(), 1);
  assert.equal(await f.page.evaluate(() => window.feedbackInjected), undefined);
  assert.deepEqual(f.errors, []);
});

test('filters use server parameters, package choices include later pages, and changing filters resets pagination', async t => {
  const all = Array.from({ length: 25 }, (_, i) => ({ ...invitation, id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`, jamaah_name: i ? 'Jamaah ' + i : invitation.jamaah_name }));
  const f = await open(t, { width: 320, handle: async (_request, url) => {
    if (url.pathname === base + 'invitations/') {
      const current = Number(url.searchParams.get('page') || 1);
      return { body: envelope(current === 1 ? all : [{ ...invitation, jamaah_name: 'Halaman kedua' }], 26, 2, current) };
    }
  } });
  await f.page.getByRole('link', { name: 'Go to next page', exact: true }).click();
  await f.page.getByRole('button', { name: 'Buka detail undangan Halaman kedua', exact: true }).waitFor();
  await f.page.getByLabel('Layanan', { exact: true }).click(); await f.page.getByRole('option', { name: 'Visa Only', exact: true }).click();
  await f.page.getByLabel('Paket/perjalanan', { exact: true }).click(); await f.page.getByRole('option', { name: 'Paket Halaman Kedua · Gelombang A', exact: true }).click();
  await f.page.getByLabel('Cari undangan atau respons', { exact: true }).fill('  Jamaah Fixture  ');
  await f.page.getByLabel('Tanggal mulai', { exact: true }).fill('2026-10-01');
  await f.page.getByLabel('Tanggal akhir', { exact: true }).fill('2026-10-14');
  await f.page.getByLabel('Status peninjauan', { exact: true }).click(); await f.page.getByRole('option', { name: 'Belum ditinjau', exact: true }).click();
  await f.page.getByLabel('Status pengiriman', { exact: true }).click(); await f.page.getByRole('option', { name: 'Gagal', exact: true }).click();
  const called = f.page.waitForRequest(request => { const url = new URL(request.url()); return url.pathname === base + 'invitations/' && url.searchParams.get('search') === 'Jamaah Fixture'; });
  await f.page.getByRole('button', { name: 'Terapkan Filter', exact: true }).click(); await called;
  const last = f.requests.filter(request => request.path === base + 'invitations/').at(-1);
  assert.deepEqual(last.params, { page: '1', page_size: '25', search: 'Jamaah Fixture', service_type: 'visa_only', package_id: '101', date_from: '2026-10-01', date_to: '2026-10-14', reviewed: 'false', delivery_status: 'failed' });
  await f.page.getByRole('tab', { name: 'Respons', exact: true }).click();
  await f.page.getByRole('button', { name: 'Buka detail respons Jamaah Fixture', exact: true }).waitFor();
  assert.equal(f.requests.filter(request => request.path === base + 'responses/').at(-1).params.delivery_status, undefined);
  assert.ok(f.requests.some(request => request.path === '/api/v1/paket/' && request.params.page === '2'));
  assert.equal(await f.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
});

test('summary uses server totals and visibly explains invitation cohort dates', async t => {
  const f = await open(t);
  for (const [label, value] of [['Undangan', '26'], ['Respons masuk', '7'], ['Belum ditinjau', '3']]) {
    const stat = f.page.getByRole('region', { name: 'Ringkasan ' + label, exact: true });
    await stat.getByText(value, { exact: true }).waitFor();
  }
  await f.page.getByText(/Ringkasan.*tanggal undangan/i).waitFor();
});

test('internal notes are separate, Unicode validated, and display server author/time without auto-review', async t => {
  let stored = false;
  const f = await open(t, { handle: async (request, url) => {
    if (url.pathname === base + `responses/${responseId}/notes/`) { stored = true; return { status: 201, body: note }; }
    if (url.pathname === base + `responses/${responseId}/`) return { body: { ...responseDetail, notes: stored ? [note] : [] } };
  } });
  await openResponse(f); const dialog = f.page.getByRole('dialog'), composer = dialog.getByLabel('Catatan tindak lanjut', { exact: true });
  await composer.fill('\u0085   '); await dialog.getByRole('button', { name: 'Simpan Catatan', exact: true }).click();
  assert.equal(mutations(f).length, 0);
  await composer.fill('😀'.repeat(1001)); await dialog.getByRole('button', { name: 'Simpan Catatan', exact: true }).click();
  assert.equal(mutations(f).length, 0);
  await composer.fill('  <b>Catatan internal</b>  ');
  await dialog.getByRole('button', { name: 'Simpan Catatan', exact: true }).evaluate(button => { button.click(); button.click(); });
  await dialog.getByText('Penulis server', { exact: false }).waitFor();
  assert.deepEqual(mutations(f).map(request => request.body), [{ body: '<b>Catatan internal</b>' }]);
  assert.equal(await dialog.getByText(response.message, { exact: true }).count(), 1);
  assert.equal(await dialog.getByRole('button', { name: 'Tandai Ditinjau', exact: true }).count(), 1);
  assert.equal(await dialog.locator('b').filter({ hasText: 'Catatan internal' }).count(), 0);
  assert.equal(await dialog.locator('time[datetime="2026-10-14T02:00:00Z"]').count(), 1);
});

test('failed mutations retain note text, show error, and never invent review metadata', async t => {
  const f = await open(t, { handle: async (_request, url) => url.pathname.endsWith('/notes/') || url.pathname.endsWith('/review/') ? { status: 503, body: { code: 'save_failed', message: 'Operasi belum berhasil.' } } : undefined });
  await openResponse(f); const dialog = f.page.getByRole('dialog');
  await dialog.getByLabel('Catatan tindak lanjut', { exact: true }).fill('Catatan belum tersimpan');
  await dialog.getByRole('button', { name: 'Simpan Catatan', exact: true }).click();
  await dialog.getByRole('alert').waitFor();
  assert.equal(await dialog.getByLabel('Catatan tindak lanjut', { exact: true }).inputValue(), 'Catatan belum tersimpan');
  await dialog.getByRole('button', { name: 'Tandai Ditinjau', exact: true }).click();
  await dialog.getByRole('alert').waitFor();
  assert.equal(await dialog.getByText('Peninjau server', { exact: true }).count(), 0);
  assert.equal(await dialog.getByRole('button', { name: 'Tandai Ditinjau', exact: true }).count(), 1);
});

test('restricted retry requires confirmation and 202 means pending, never delivered/read', async t => {
  let queued = false, release; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
  const f = await open(t, { handle: async (_request, url) => {
    if (url.pathname === base + `invitations/${invitationId}/retry/`) { await gate; queued = true; return { status: 202, body: { status: true, message: 'Undangan menunggu giliran pengiriman.' } }; }
    if (url.pathname === base + `invitations/${invitationId}/`) return { body: { ...invitationDetail, delivery_status: queued ? 'pending' : 'failed' } };
  } });
  await openInvitation(f); const dialog = f.page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Coba Ulang Pengiriman', exact: true }).click();
  assert.equal(mutations(f).length, 0);
  await dialog.getByRole('button', { name: 'Batal', exact: true }).click(); assert.equal(mutations(f).length, 0);
  await dialog.getByRole('button', { name: 'Coba Ulang Pengiriman', exact: true }).click();
  await dialog.getByRole('button', { name: 'Jadwalkan Ulang', exact: true }).evaluate(button => { button.click(); button.click(); });
  await dialog.getByRole('button', { name: 'Menjadwalkan…', exact: true }).waitFor(); assert.equal(mutations(f).length, 1);
  release(); await dialog.getByText('Undangan menunggu giliran pengiriman.', { exact: true }).waitFor();
  assert.deepEqual(mutations(f)[0].body, {});
  assert.equal(await dialog.getByText('Menunggu pengiriman', { exact: true }).count(), 1);
  assert.equal(await dialog.getByRole('button', { name: 'Coba Ulang Pengiriman', exact: true }).count(), 0);
});

test('retry is absent for answered, expired, exhausted, accepted, and uncertain invitations', async t => {
  for (const change of [{ response_id: responseId }, { expires_at: '2020-01-01T00:00:00Z' }, { delivery_attempts: [attempt, { ...attempt, attempt_number: 2 }, { ...attempt, attempt_number: 3 }] }, { delivery_status: 'accepted' }, { delivery_status: 'unknown' }]) {
    const f = await open(t, { handle: async (_request, url) => url.pathname === base + `invitations/${invitationId}/` ? { body: { ...invitationDetail, ...change } } : undefined });
    await openInvitation(f); const dialog = f.page.getByRole('dialog');
    await dialog.getByText('Jamaah Fixture', { exact: true }).waitFor();
    assert.equal(await dialog.getByRole('button', { name: 'Coba Ulang Pengiriman', exact: true }).count(), 0);
    assert.equal(mutations(f).length, 0);
    if (change.delivery_status === 'accepted') await dialog.getByText(/belum membuktikan.*dibaca/i).waitFor();
  }
});

test('backend retry refusal is shown without changing delivery status', async t => {
  const f = await open(t, { handle: async (_request, url) => url.pathname.endsWith('/retry/') ? { status: 409, body: { code: 'retry_not_allowed', message: 'Undangan ini tidak dapat dikirim ulang.' } } : undefined });
  await openInvitation(f); const dialog = f.page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Coba Ulang Pengiriman', exact: true }).click();
  await dialog.getByRole('button', { name: 'Jadwalkan Ulang', exact: true }).click();
  await dialog.getByRole('alert').filter({ hasText: 'Undangan ini tidak dapat dikirim ulang.' }).waitFor();
  assert.equal(await dialog.getByText('Gagal', { exact: true }).count() >= 1, true);
});

test('empty, filtered no-match, API error, and permission denial are distinct', async t => {
  const empty = await open(t, { handle: async (_request, url) => url.pathname === base + 'invitations/' ? { body: envelope([]) } : undefined });
  await empty.page.getByRole('heading', { name: 'Belum ada undangan', exact: true }).waitFor();
  await empty.page.getByLabel('Cari undangan atau respons', { exact: true }).fill('   ');
  await empty.page.getByRole('button', { name: 'Terapkan Filter', exact: true }).click();
  await empty.page.getByRole('heading', { name: 'Belum ada undangan', exact: true }).waitFor();
  await empty.page.getByLabel('Cari undangan atau respons', { exact: true }).fill('tidak cocok');
  await empty.page.getByRole('button', { name: 'Terapkan Filter', exact: true }).click();
  await empty.page.getByRole('heading', { name: 'Tidak ada hasil sesuai filter', exact: true }).waitFor();
  for (const status of [503, 403]) {
    const f = await open(t, { handle: async (_request, url) => url.pathname.startsWith(base) ? { status, body: { code: 'request_error', message: 'Permintaan feedback tidak dapat diproses.' } } : undefined });
    await f.page.getByRole('alert').filter({ hasText: status === 403 ? /akses.*ditolak/i : /tidak dapat diproses/i }).first().waitFor();
    assert.equal(await f.page.getByRole('button', { name: 'Buka detail undangan Jamaah Fixture', exact: true }).count(), 0);
    assert.equal(await f.page.getByRole('heading', { name: 'Belum ada undangan', exact: true }).count(), 0);
  }
});

test('guest cannot load internal data', async t => {
  const f = await open(t, { role: null }); await f.page.waitForURL(origin + '/admin/login');
  assert.equal(f.requests.filter(request => request.path.startsWith(base)).length, 0);
});

test('account switch and logout clear a pending internal response and its private details', async t => {
  let oldToken, release; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
  const f = await open(t, { waitUntil: 'domcontentloaded', handle: async (request, url) => {
    if (url.pathname === base + 'invitations/') {
      if (!oldToken || request.headers().authorization === 'Bearer ' + oldToken) { await gate; return { body: envelope([invitation]) }; }
      return { body: envelope([{ ...invitation, jamaah_name: 'Jamaah sesi baru' }]) };
    }
  } });
  oldToken = f.token; await f.page.getByRole('status').filter({ hasText: 'Memuat undangan' }).waitFor();
  await f.page.evaluate(token => { localStorage.setItem('accessToken', token); localStorage.setItem('adminSession', JSON.stringify({ accessToken: token, role: 'staff' })); dispatchEvent(new StorageEvent('storage', { key: 'adminSession' })); }, tokenFor(8));
  await f.page.getByRole('button', { name: 'Buka detail undangan Jamaah sesi baru', exact: true }).waitFor(); release();
  await f.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await f.page.getByRole('button', { name: 'Buka detail undangan Jamaah Fixture', exact: true }).count(), 0);
  await f.page.evaluate(() => { localStorage.removeItem('accessToken'); localStorage.removeItem('adminSession'); dispatchEvent(new StorageEvent('storage', { key: 'adminSession' })); });
  await f.page.waitForURL(origin + '/admin/login');
  assert.equal(await f.page.getByText('Jamaah sesi baru', { exact: true }).count(), 0);
});

test('mobile detail has no overflow and keyboard tabs/dialog remain usable', async t => {
  const f = await open(t);
  await f.page.getByRole('tab', { name: 'Undangan', exact: true }).focus(); await f.page.keyboard.press('ArrowRight');
  await f.page.getByRole('tab', { name: 'Respons', exact: true }).waitFor();
  await f.page.getByRole('button', { name: 'Buka detail respons Jamaah Fixture', exact: true }).focus(); await f.page.keyboard.press('Enter');
  await f.page.getByRole('dialog').getByText(response.message, { exact: true }).waitFor();
  assert.equal(await f.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await f.page.keyboard.press('Escape'); await f.page.getByRole('dialog').waitFor({ state: 'hidden' });
  await f.page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Buka detail respons Jamaah Fixture');
  assert.equal(await f.page.getByRole('button', { name: 'Buka detail respons Jamaah Fixture', exact: true }).evaluate(button => document.activeElement === button), true);
  assert.equal(await f.page.evaluate(() => window.feedbackInjected), undefined);
});

test('acknowledged notes survive a failed reload and block duplicate saves until detail refresh', async t => {
  let saved = false, broken = true;
  const f = await open(t, { handle: async (_request, url) => {
    if (url.pathname.endsWith('/notes/')) { saved = true; return { status: 201, body: note }; }
    if (url.pathname === base + `responses/${responseId}/` && saved) return broken ? { status: 503, body: { code: 'save_failed', message: 'Detail belum dapat dimuat.' } } : { body: { ...responseDetail, notes: [note] } };
  } });
  await openResponse(f); const dialog = f.page.getByRole('dialog');
  await dialog.getByLabel('Catatan tindak lanjut', { exact: true }).fill(note.body);
  await dialog.getByRole('button', { name: 'Simpan Catatan', exact: true }).click();
  await dialog.getByRole('alert').filter({ hasText: 'sudah tersimpan' }).waitFor();
  assert.equal(await dialog.getByText(note.body, { exact: true }).count(), 1);
  assert.equal(await dialog.getByRole('button', { name: 'Simpan Catatan', exact: true }).isDisabled(), true);
  broken = false; await dialog.getByRole('button', { name: 'Muat Ulang Detail', exact: true }).click();
  await dialog.getByRole('button', { name: 'Simpan Catatan', exact: true }).waitFor();
  assert.equal(mutations(f).length, 1);
});

test('queued retry with failed reload cannot resend until a fresh server state is read', async t => {
  let queued = false, broken = true;
  const f = await open(t, { handle: async (_request, url) => {
    if (url.pathname.endsWith('/retry/')) { queued = true; return { status: 202, body: { status: true, message: 'Undangan menunggu giliran pengiriman.' } }; }
    if (url.pathname === base + `invitations/${invitationId}/` && queued) return broken ? { status: 503, body: { code: 'save_failed', message: 'Detail belum dapat dimuat.' } } : { body: { ...invitationDetail, delivery_status: 'pending' } };
  } });
  await openInvitation(f); const dialog = f.page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Coba Ulang Pengiriman', exact: true }).click();
  await dialog.getByRole('button', { name: 'Jadwalkan Ulang', exact: true }).click();
  await dialog.getByRole('alert').waitFor();
  assert.equal(await dialog.getByRole('button', { name: 'Coba Ulang Pengiriman', exact: true }).count(), 0);
  broken = false; await dialog.getByRole('button', { name: 'Muat Ulang Detail', exact: true }).click();
  await dialog.getByText('Menunggu pengiriman', { exact: true }).waitFor();
  assert.equal(mutations(f).length, 1);
});

test('late review from a previous account cannot populate the new account session', async t => {
  let oldToken, release; const gate = new Promise(resolve => { release = resolve; }); t.after(() => release());
  const f = await open(t, { handle: async (request, url) => {
    if (url.pathname.endsWith('/review/')) { await gate; return { body: { ...responseDetail, reviewed_at: '2026-10-14T03:00:00Z', reviewed_by: 11, reviewed_by_name: 'Peninjau sesi lama' } }; }
    if (url.pathname === base + 'invitations/' && oldToken && request.headers().authorization !== 'Bearer ' + oldToken) return { body: envelope([{ ...invitation, jamaah_name: 'Jamaah sesi baru' }]) };
  } });
  oldToken = f.token; await openResponse(f); const dialog = f.page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Tandai Ditinjau', exact: true }).click();
  assert.equal(await dialog.getByRole('button', { name: 'Tutup Detail', exact: true }).isDisabled(), true);
  await f.page.evaluate(token => { localStorage.setItem('accessToken', token); localStorage.setItem('adminSession', JSON.stringify({ accessToken: token, role: 'staff' })); dispatchEvent(new StorageEvent('storage', { key: 'adminSession' })); }, tokenFor(8));
  await f.page.getByRole('button', { name: 'Buka detail undangan Jamaah sesi baru', exact: true }).waitFor();
  release(); await f.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await f.page.getByText('Peninjau sesi lama', { exact: true }).count(), 0);
  assert.equal(mutations(f).length, 1); assert.equal(mutations(f)[0].authorization, 'Bearer ' + oldToken);
});

test('reviewing the last filtered page reloads page one when the reviewed row leaves the cohort', async t => {
  let reviewed = false;
  const remaining = Array.from({ length: 25 }, (_, i) => ({ ...response, id: `00000000-0000-4000-8000-${String(i + 10).padStart(12, '0')}`, jamaah_name: 'Respons lain ' + i }));
  const f = await open(t, { handle: async (_request, url) => {
    if (url.pathname.endsWith('/review/')) { reviewed = true; return { body: { ...responseDetail, reviewed_at: '2026-10-14T03:00:00Z', reviewed_by: 11, reviewed_by_name: 'Peninjau server' } }; }
    if (url.pathname === base + 'responses/') {
      const current = Number(url.searchParams.get('page') || 1);
      if (reviewed && current > 1) return { status: 404, body: { code: 'request_error', message: 'Halaman tidak tersedia.' } };
      return { body: envelope(current > 1 ? [response] : remaining, reviewed ? 25 : 26, reviewed ? 1 : 2, current) };
    }
  } });
  await f.page.getByRole('tab', { name: 'Respons', exact: true }).click();
  await f.page.getByLabel('Status peninjauan', { exact: true }).click(); await f.page.getByRole('option', { name: 'Belum ditinjau', exact: true }).click();
  await f.page.getByRole('link', { name: 'Go to next page', exact: true }).click();
  await f.page.getByRole('button', { name: 'Buka detail respons Jamaah Fixture', exact: true }).click();
  const dialog = f.page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Tandai Ditinjau', exact: true }).click();
  await dialog.getByText('Peninjau server', { exact: true }).waitFor();
  await dialog.getByRole('button', { name: 'Tutup Detail', exact: true }).click();
  assert.equal(f.requests.filter(request => request.path === base + 'responses/').at(-1).params.page, '1');
  await f.page.getByRole('button', { name: 'Buka detail respons Respons lain 0', exact: true }).waitFor();
});

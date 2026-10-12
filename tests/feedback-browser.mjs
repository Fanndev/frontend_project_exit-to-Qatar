import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createDashboardDemo } from '../scripts/dashboard-demo-data.mjs';
import { startDashboardDemo } from '../scripts/preview-dashboard-demo.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const dir = 'docs/qa/feedback'; await mkdir(dir, { recursive: true });
const seedPath = path.join(await mkdtemp(path.join(tmpdir(), 'exit-feedback-browser-')), 'seed.json');
await writeFile(seedPath, JSON.stringify(createDashboardDemo('2026-10-12')));
const servers = await Promise.all(['admin', 'staff', 'guest'].map((role, i) => startDashboardDemo({ role, port: 5251 + i, guestPort: 5253, seedPath })));
const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : {}) });
const page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' }); page.setDefaultTimeout(5000);
const errors = [], requests = [], results = [];
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => { if (request.url().includes('/api/')) requests.push({ method: request.method(), url: request.url() }); });
async function check(name, run) { try { await run(); results.push({ name, status: 'PASS' }); console.log('PASS ' + name); } catch (error) { process.exitCode = 1; results.push({ name, status: 'FAIL', error: String(error) }); console.log('FAIL ' + name + ': ' + error.message); } }
async function identify(invoice) {
  await page.goto('http://127.0.0.1:5253/pesan-dan-kesan', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.getByLabel('Nomor invoice', { exact: true }).fill(invoice);
  await page.getByRole('button', { name: 'Minta Kode Demo', exact: true }).click();
  await page.getByLabel('Kode verifikasi', { exact: true }).waitFor();
}
async function verify() {
  await page.getByLabel('Kode verifikasi', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Verifikasi', exact: true }).click();
}
try {
  await check('Guest demo has no admin session and handles unfinished journeys and duplicate reviews', async () => {
    await identify('DEMO-BELUM-002'); await verify();
    await page.getByRole('alert').filter({ hasText: 'Perjalanan belum selesai' }).waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), null);
    await identify('DEMO-SUDAH-003'); await verify();
    await page.getByRole('alert').filter({ hasText: 'sudah diterima' }).waitFor();
  });
  await check('Guest validates code/rating/comment and saves internal review without consent', async () => {
    await identify('DEMO-SELESAI-001');
    await page.getByLabel('Kode verifikasi', { exact: true }).fill('000000');
    await page.getByRole('button', { name: 'Verifikasi', exact: true }).click();
    await page.getByRole('alert').waitFor(); await verify();
    await page.getByLabel('Pesan dan kesan', { exact: true }).waitFor();
    assert.ok(!(await page.getByRole('checkbox').isChecked()));
    await page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
    await page.locator('#rating-error').waitFor();
    await page.locator('#comment-error').waitFor();
    await page.getByRole('radio', { name: '5 bintang', exact: true }).check();
    await page.getByLabel('Pesan dan kesan', { exact: true }).fill('Perjalanan nyaman, tim membantu dengan ramah.');
    assert.equal(await page.getByRole('alert').count(), 0);
    await page.screenshot({ path: dir + '/guest-mobile.png', fullPage: true });
    await page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
    await page.getByRole('heading', { name: 'Terima kasih atas ceritanya', exact: true }).waitFor();
    const response = await page.request.get('http://127.0.0.1:5251/__feedback_demo/internal');
    const item = (await response.json()).feedback.find(item => item.jamaahId === 900101);
    assert.equal(item.consent, false); assert.equal(item.published, false);
  });
  await check('Failed submission keeps form and allows retry; ratings work by keyboard and layout reflows', async () => {
    await identify('DEMO-SELESAI-004'); await verify();
    await page.getByRole('radio', { name: '4 bintang', exact: true }).focus(); await page.keyboard.press('Space');
    assert.ok(await page.getByRole('radio', { name: '4 bintang', exact: true }).isChecked());
    await page.getByLabel('Pesan dan kesan', { exact: true }).fill('x'.repeat(2000));
    let releaseSubmit, submitSeen;
    const gate = new Promise(resolve => { releaseSubmit = resolve; });
    const seen = new Promise(resolve => { submitSeen = resolve; });
    await page.route('**/__feedback_demo/submit', async route => { submitSeen(); await gate; await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ detail: 'Gagal demo. Coba lagi.' }) }); });
    await page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
    await seen;
    assert.ok(await page.getByRole('button', { name: 'Memproses…', exact: true }).isDisabled());
    assert.ok(await page.getByRole('button', { name: 'Ubah invoice', exact: true }).isDisabled());
    releaseSubmit();
    await page.getByRole('alert').filter({ hasText: 'Gagal demo' }).waitFor();
    assert.equal((await page.getByLabel('Pesan dan kesan', { exact: true }).inputValue()).length, 2000);
    for (const width of [375, 768, 1440]) { await page.setViewportSize({ width, height: 900 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); }
    await page.unroute('**/__feedback_demo/submit');
    await page.getByLabel('Pesan dan kesan', { exact: true }).fill('<script>window.feedbackInjected=true</script> Pelayanan lapangan sangat membantu.');
    await page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).click();
    await page.getByRole('heading', { name: 'Terima kasih atas ceritanya', exact: true }).waitFor();
    assert.ok(!requests.some(request => request.method !== 'GET'));
  });
  await check('Changing invoice aborts pending verification without opening the old identity', async () => {
    await identify('DEMO-STALE');
    let release, started;
    const gate = new Promise(resolve => { release = resolve; });
    const seen = new Promise(resolve => { started = resolve; });
    await page.route('**/__feedback_demo/verify-code', async route => { started(); await gate; await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sessionToken: 'synthetic-stale', jamaahName: 'Old identity', packageName: 'Old trip' }) }).catch(() => {}); });
    await verify(); await seen;
    await page.getByRole('button', { name: 'Ubah invoice', exact: true }).click();
    release();
    await page.getByLabel('Nomor invoice', { exact: true }).waitFor();
    assert.equal(await page.getByText('Old identity', { exact: true }).count(), 0);
    await page.unroute('**/__feedback_demo/verify-code');
  });
  await check('Admin filters internal feedback and cannot publish without consent; Staff reads only', async () => {
    const admin = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const staff = await browser.newPage({ viewport: { width: 375, height: 812 } });
    for (const p of [admin, staff]) { p.setDefaultTimeout(5000); p.on('pageerror', error => errors.push(error.message)); }
    await admin.goto('http://127.0.0.1:5251/admin/feedback', { waitUntil: 'domcontentloaded' });
    assert.equal(await admin.getByRole('link', { name: 'Lihat Form Jamaah', exact: true }).getAttribute('href'), 'http://127.0.0.1:5253/pesan-dan-kesan');
    await admin.getByLabel('Cari pesan dan kesan', { exact: true }).fill('Muhammad');
    await admin.getByTestId('feedback-card').filter({ hasText: 'Muhammad Rizaldi' }).waitFor();
    assert.equal(await admin.getByTestId('feedback-card').count(), 1);
    await admin.getByRole('button', { name: 'Buka masukan', exact: true }).click();
    await admin.getByRole('dialog').waitFor();
    assert.ok(await admin.getByRole('button', { name: 'Pilih untuk Website', exact: true }).isDisabled());
    await admin.getByRole('button', { name: 'Tutup detail', exact: true }).click();
    await admin.getByLabel('Cari pesan dan kesan', { exact: true }).fill('');
    await admin.getByLabel('Filter rating', { exact: true }).selectOption('2');
    assert.equal(await admin.getByTestId('feedback-card').count(), 1);
    await admin.getByRole('button', { name: 'Buka masukan', exact: true }).click();
    await admin.getByRole('button', { name: 'Tandai Ditinjau', exact: true }).click();
    await admin.getByRole('status').filter({ hasText: 'berhasil diperbarui' }).waitFor();
    await admin.getByRole('button', { name: 'Tutup detail', exact: true }).click();
    await admin.getByLabel('Filter rating', { exact: true }).selectOption('');
    await admin.getByLabel('Filter paket', { exact: true }).selectOption('Paket LA — September');
    assert.equal(await admin.getByTestId('feedback-card').count(), 1);
    await admin.getByLabel('Filter status', { exact: true }).selectOption('published');
    await admin.getByText('Tidak ada masukan sesuai filter', { exact: true }).waitFor();
    await admin.getByLabel('Filter paket', { exact: true }).selectOption('');
    assert.equal(await admin.getByTestId('feedback-card').count(), 1);
    await admin.getByLabel('Filter status', { exact: true }).selectOption('');
    assert.equal(await admin.evaluate(() => window.feedbackInjected), undefined);
    await admin.screenshot({ path: dir + '/admin-desktop.png', fullPage: true });
    await staff.goto('http://127.0.0.1:5252/admin/feedback', { waitUntil: 'domcontentloaded' });
    await staff.getByTestId('feedback-card').filter({ hasText: 'Dini Maharani' }).getByRole('button', { name: 'Buka masukan', exact: true }).click();
    await staff.getByRole('dialog').waitFor();
    assert.equal(await staff.getByRole('button', { name: 'Hapus dari Website', exact: true }).count(), 0);
    assert.equal(await staff.getByRole('button', { name: 'Tandai Ditinjau', exact: true }).count(), 0);
    assert.ok(await staff.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await staff.screenshot({ path: dir + '/staff-detail-mobile.png' });
    await admin.close(); await staff.close();
  });
  await check('Curating requires confirmation; failures retain detail and public DTO updates after unpublish', async () => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('http://127.0.0.1:5251/admin/feedback', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('feedback-card').filter({ hasText: 'Dini Maharani' }).getByRole('button', { name: 'Buka masukan', exact: true }).click();
    await page.getByRole('button', { name: 'Hapus dari Website', exact: true }).click();
    await page.getByRole('dialog').screenshot({ path: dir + '/admin-confirmation.png' });
    await page.getByRole('button', { name: 'Batal', exact: true }).click();
    assert.ok(await page.getByRole('button', { name: 'Hapus dari Website', exact: true }).isVisible());
    await page.route('**/__feedback_demo/internal/feedback-1', route => route.request().method() === 'PATCH' ? route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ detail: 'Kurasi gagal demo.' }) }) : route.continue());
    await page.getByRole('button', { name: 'Hapus dari Website', exact: true }).click();
    await page.getByRole('button', { name: 'Konfirmasi Pilihan', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Kurasi gagal demo' }).waitFor();
    assert.ok(await page.getByRole('dialog').isVisible());
    await page.unroute('**/__feedback_demo/internal/feedback-1');
    await page.getByRole('button', { name: 'Konfirmasi Pilihan', exact: true }).click();
    await page.getByRole('button', { name: 'Pilih untuk Website', exact: true }).waitFor();
    const response = await page.request.get('http://127.0.0.1:5253/__feedback_demo/public');
    assert.equal((await response.json()).testimonials.length, 0);
    await page.getByRole('button', { name: 'Pilih untuk Website', exact: true }).click();
    await page.getByRole('button', { name: 'Konfirmasi Pilihan', exact: true }).click();
    await page.getByRole('button', { name: 'Hapus dari Website', exact: true }).waitFor();
    await page.goto('http://127.0.0.1:5253/', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('public-testimonial').filter({ hasText: 'Dini M.' }).waitFor();
    await page.getByTestId('public-testimonial').filter({ hasText: 'Dini M.' }).screenshot({ path: dir + '/public-testimonial.png' });
    assert.equal(await page.getByText('Dini Maharani', { exact: true }).count(), 0);
    assert.equal(await page.getByText('Muhammad R.', { exact: true }).count(), 0);
  });
  await check('Changing registration resets draft, rating and publication consent', async () => {
    const resetSeed = path.join(path.dirname(seedPath), 'reset-seed.json');
    await writeFile(resetSeed, JSON.stringify(createDashboardDemo('2026-10-12')));
    const resetServer = await startDashboardDemo({ role: 'guest', port: 5263, guestPort: 5263, seedPath: resetSeed });
    try {
      await page.goto('http://127.0.0.1:5263/pesan-dan-kesan', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.getByLabel('Nomor invoice', { exact: true }).fill('DEMO-SELESAI-001');
      await page.getByRole('button', { name: 'Minta Kode Demo', exact: true }).click(); await verify();
      await page.getByRole('radio', { name: '5 bintang', exact: true }).check();
      await page.getByLabel('Pesan dan kesan', { exact: true }).fill('Cerita perjalanan milik jamaah pertama.');
      await page.getByRole('checkbox').check();
      await page.getByRole('button', { name: 'Ubah invoice', exact: true }).click();
      await page.getByLabel('Nomor invoice', { exact: true }).fill('DEMO-SELESAI-004');
      await page.getByRole('button', { name: 'Minta Kode Demo', exact: true }).click(); await verify();
      await page.getByText('Ahmad Fikri', { exact: true }).waitFor();
      assert.equal(await page.getByLabel('Pesan dan kesan', { exact: true }).inputValue(), '');
      assert.ok(!(await page.getByRole('checkbox').isChecked()));
      assert.equal(await page.getByRole('radio').evaluateAll(elements => elements.filter(el => el.checked).length), 0);
    } finally { await resetServer.close(); }
  });
  await check('No client runtime errors', async () => assert.deepEqual(errors, []));
} finally {
  await writeFile(dir + '/browser-results.json', JSON.stringify({ results, errors, requests }, null, 2));
  await browser.close(); await Promise.all(servers.map(server => server.close()));
}

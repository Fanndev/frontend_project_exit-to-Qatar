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
const servers = await Promise.all(['admin', 'staff', 'guest'].map((role, i) => startDashboardDemo({ role, port: 5251 + i, seedPath })));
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
  await check('No client runtime errors', async () => assert.deepEqual(errors, []));
} finally {
  await writeFile(dir + '/browser-results.json', JSON.stringify({ results, errors, requests }, null, 2));
  await browser.close(); await Promise.all(servers.map(server => server.close()));
}

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'vite';

// Use the bundled browser runtime without adding a product dependency.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const records = Array.from({ length: 61 }, (_, index) => ({
  id: index + 1, username: `account-${String(index + 1).padStart(2, '0')}`,
  email: `account-${index + 1}@example.test`, role: index < 2 ? 'admin' : 'staff', is_active: index % 2 === 0,
}));
const requests = [];
let mode = 'paginated';
let releaseSlow;
const server = await createServer({
  server: { host: '127.0.0.1', port: 5189, strictPort: true },
  plugins: [{ name: 'isolated-account-api', configureServer(vite) {
    vite.middlewares.use(async (request, response, next) => {
      const url = new URL(request.url, 'http://127.0.0.1');
      if (url.pathname === '/__qa/staff-directory') {
        response.setHeader('Content-Type', 'text/html');
        return response.end(await vite.transformIndexHtml(url.pathname, '<div id="root"></div><script type="module" src="/tests/staff-directory-harness.tsx"></script>'));
      }
      if (!url.pathname.startsWith('/api/')) return next();
      response.setHeader('Content-Type', 'application/json');
      if (url.pathname === '/api/v1/accounts/contacts/') {
        return response.end(JSON.stringify([{ id: 1, name: 'Public Contact', title: 'Kontak Operasional', phone: '628000000001', photo: null, is_active: true, is_urgent: false, is_complaint_recipient: false, order: 1, saudi_shift: '', egypt_shift: '', wib_shift: '' }]));
      }
      if (url.pathname !== '/api/v1/accounts/staff/') return response.end('{}');
      assert.equal(request.method, 'GET');
      requests.push(Object.fromEntries(url.searchParams));
      const claims = JSON.parse(Buffer.from(request.headers.authorization.split('.')[1], 'base64url').toString());
      if (mode === 'forbidden') { response.statusCode = 403; return response.end('{"detail":"Forbidden"}'); }
      if (mode === 'error') { response.statusCode = 500; return response.end('{"detail":"Failure"}'); }
      if (mode === 'slow') await new Promise(resolve => { releaseSlow = resolve; });
      const allowed = mode === 'empty' ? [] : claims.role === 'staff' ? records.filter(row => row.id === claims.user_id) : records;
      if (mode === 'legacy') return response.end(JSON.stringify(allowed));
      const search = (url.searchParams.get('search') || '').toLowerCase();
      const role = url.searchParams.get('role');
      const active = url.searchParams.get('is_active');
      const filtered = allowed.filter(row => (!search || row.username.includes(search) || row.email.includes(search)) && (!role || row.role === role) && (!active || String(row.is_active) === active));
      const page = Number(url.searchParams.get('page') || 1);
      const pages = Math.ceil(filtered.length / 25);
      response.end(JSON.stringify({ data: filtered.slice((page - 1) * 25, page * 25), pagination: {
        count: filtered.length, num_pages: pages,
        next: page < pages ? '/api/v1/accounts/staff/?page=' + (page + 1) : null,
        previous: page > 1 ? '/api/v1/accounts/staff/?page=' + (page - 1) : null,
      } }));
    });
  } }],
});
let browser;
const errors = [];
const outputDir = 'docs/qa/staff-directory';
try {
  await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : {}) });
  await mkdir(outputDir, { recursive: true });
  const base = 'http://127.0.0.1:5189';
  async function open(role, userId = 1, viewport = { width: 1440, height: 1000 }) {
    const context = await browser.newContext({ viewport });
    const token = 'header.' + Buffer.from(JSON.stringify({ user_id: userId, exp: Math.floor(Date.now() / 1000) + 3600, ...(role ? { role } : {}) })).toString('base64url') + '.signature';
    await context.addInitScript(({ accessToken, role }) => {
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('adminSession', JSON.stringify({ accessToken, role }));
    }, { accessToken: token, role });
    await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/admin/staffs', { waitUntil: 'domcontentloaded', timeout: 60000 });
    return { page, context };
  }
  const { page, context } = await open('admin');
  await page.getByText('61 akun ditemukan', { exact: true }).waitFor();
  assert.equal(await page.getByRole('tab', { name: 'Akun & Akses' }).evaluate(element => getComputedStyle(element).backgroundColor), 'rgba(0, 0, 0, 0)');
  assert.equal(await page.getByRole('table').locator('tbody tr').count(), 25);
  await page.getByRole('button', { name: 'Edit akun account-03', exact: true }).waitFor();
  await page.screenshot({ path: outputDir + '/desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Go to next page' }).click();
  await page.getByText('Halaman 2 dari 3 · 61 hasil', { exact: true }).waitFor();
  await page.getByLabel('Username atau email').fill('account');
  await page.getByLabel('Role', { exact: true }).selectOption('staff');
  await page.getByLabel('Status', { exact: true }).selectOption('inactive');
  await page.getByText('Halaman 1 dari 2 · 29 hasil', { exact: true }).waitFor();
  assert.equal(requests.at(-1).page, '1');
  assert.equal(requests.at(-1).search, 'account');
  assert.equal(requests.at(-1).role, 'staff');
  assert.equal(requests.at(-1).is_active, 'false');
  await page.getByRole('link', { name: 'Go to next page' }).click();
  await page.getByText('Halaman 2 dari 2 · 29 hasil', { exact: true }).waitFor();
  assert.equal(requests.at(-1).search, 'account');
  await Promise.all([page.waitForResponse(response => response.url().includes('/api/v1/accounts/staff/')), page.getByRole('button', { name: 'Refresh Akun' }).click()]);
  await page.getByText('Halaman 2 dari 2 · 29 hasil', { exact: true }).waitFor();
  await page.getByLabel('Username atau email').fill('no-such-account');
  await page.getByText('Tidak ada akun yang sesuai filter', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Reset Filter' }).click();
  await page.getByText('61 akun ditemukan', { exact: true }).waitFor();
  mode = 'forbidden';
  await page.getByRole('button', { name: 'Refresh Akun' }).click();
  await page.getByRole('heading', { name: 'Akses ditolak', exact: true }).waitFor();
  assert.equal(await page.getByRole('table').count(), 0);
  assert.equal(await page.getByText('0 akun ditemukan', { exact: true }).count(), 0);
  await page.screenshot({ path: outputDir + '/403.png', fullPage: true });
  mode = 'error';
  await page.getByRole('button', { name: 'Coba Lagi' }).click();
  await page.getByRole('heading', { name: 'Daftar akun gagal dimuat' }).waitFor();
  mode = 'paginated';
  await page.getByRole('button', { name: 'Coba Lagi' }).click();
  await page.getByText('61 akun ditemukan', { exact: true }).waitFor();
  mode = 'empty';
  await page.getByRole('button', { name: 'Refresh Akun' }).click();
  await page.getByText('Belum ada akun yang dapat ditampilkan', { exact: true }).waitFor();
  mode = 'legacy';
  await page.getByRole('button', { name: 'Refresh Akun' }).click();
  await page.getByText('61 akun ditemukan', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Go to next page' }).click();
  await page.getByText('Halaman 2 dari 3 · 61 hasil', { exact: true }).waitFor();
  await page.getByRole('tab', { name: 'Akun & Akses' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.getByText('Public Contact', { exact: true }).waitFor();
  assert.equal(await page.getByRole('tab', { name: 'Kontak Tampilan Web' }).getAttribute('aria-selected'), 'true');
  await page.keyboard.press('Home');
  assert.equal(await page.getByRole('tab', { name: 'Akun & Akses' }).getAttribute('aria-selected'), 'true');
  await context.close();

  mode = 'paginated';
  const mobile = await open('staff', 3, { width: 375, height: 812 });
  await mobile.page.getByRole('heading', { name: 'Akses halaman dibatasi', exact: true }).waitFor();
  await mobile.page.goto(base + '/__qa/staff-directory', { waitUntil: 'domcontentloaded' });
  await mobile.page.getByText('1 akun ditemukan', { exact: true }).waitFor();
  assert.equal(await mobile.page.getByRole('button', { name: /^Edit akun/ }).count(), 0);
  assert.equal(await mobile.page.getByRole('button', { name: /^Lihat detail akun/ }).count(), 0);
  assert.equal(await mobile.page.getByRole('list', { name: 'Daftar akun login' }).locator('li').count(), 1);
  assert.equal(await mobile.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await mobile.page.getByLabel('Role', { exact: true }).selectOption('admin');
  await mobile.page.getByText('Tidak ada akun yang sesuai filter', { exact: true }).waitFor();
  await mobile.page.getByRole('button', { name: 'Reset Filter' }).click();
  await mobile.page.getByText('1 akun ditemukan', { exact: true }).waitFor();
  await mobile.page.screenshot({ path: outputDir + '/mobile-staff.png', fullPage: true });
  await mobile.page.setViewportSize({ width: 768, height: 1024 });
  assert.equal(await mobile.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await mobile.page.setViewportSize({ width: 375, height: 812 });
  mode = 'slow';
  await mobile.page.getByRole('button', { name: 'Refresh Akun' }).click();
  await mobile.page.getByText('Memuat daftar akun…', { exact: true }).first().waitFor();
  assert.equal(await mobile.page.getByText('0 akun ditemukan', { exact: true }).count(), 0);
  await mobile.page.waitForFunction(() => document.querySelector('section[aria-busy="true"]') !== null);
  mode = 'paginated';
  while (!releaseSlow) await new Promise(resolve => setTimeout(resolve, 20));
  releaseSlow();
  await mobile.page.getByText('1 akun ditemukan', { exact: true }).waitFor();
  mode = 'forbidden';
  await mobile.page.getByRole('button', { name: 'Refresh Akun' }).click();
  await mobile.page.getByRole('heading', { name: 'Akses ditolak', exact: true }).waitFor();

  await mobile.context.close();

  mode = 'paginated';
  const sessionOnly = await open('admin');
  await sessionOnly.page.evaluate(() => { const session = JSON.parse(localStorage.getItem('adminSession')); const payload = JSON.parse(atob(session.accessToken.split('.')[1])); delete payload.role; const accessToken = 'header.' + btoa(JSON.stringify(payload)) + '.signature'; localStorage.setItem('accessToken', accessToken); localStorage.setItem('adminSession', JSON.stringify({ accessToken, role: 'admin' })); });
  await sessionOnly.page.reload({ waitUntil: 'domcontentloaded' });
  await sessionOnly.page.getByText('61 akun ditemukan', { exact: true }).waitFor();
  await sessionOnly.page.getByRole('button', { name: 'Edit akun account-03', exact: true }).waitFor();
  await sessionOnly.context.close();
  const unknownSession = await open(null);
  await unknownSession.page.getByLabel("Username", { exact: true }).waitFor();
  assert.equal(await unknownSession.page.getByRole("heading", { name: "Daftar Akun", exact: true }).count(), 0);
  await unknownSession.context.close();
  assert.deepEqual(errors, []);
  console.log('PASS: Super Admin page, Staff component and dev guard, combined filters, page reset, API totals, legacy array, refresh, empty/no-results, retry/403, contacts, keyboard tabs, mobile layout, loading, and missing JWT role.');
  console.log('Browser evidence: ' + outputDir);
} finally {
  await browser?.close();
  await server.close();
}

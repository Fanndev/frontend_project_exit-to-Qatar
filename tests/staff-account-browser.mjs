import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, realpath } from 'node:fs/promises';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const base = 'http://127.0.0.1:5190';
const requests = [];
const accounts = new Map();
let nextId = 100;
let mode = 'normal';
let releaseSave;
function seed() {
  accounts.clear();
  for (const [id, username, role] of [[3, 'self-staff', 'staff'], [7, 'self-admin', 'admin'], [10, 'staff-ten', 'staff'], [11, 'other-admin', 'admin'], [12, 'last-admin', 'admin']]) {
    accounts.set(id, { id, username, email: username + '@example.test', role, is_active: true, report_format: null });
  }
  mode = 'normal';
}
seed();
const server = await createServer({ server: { host: '127.0.0.1', port: 5190, strictPort: true, fs: { allow: [process.cwd(), await realpath('node_modules')] } }, plugins: [{ name: 'account-flow-api', configureServer(vite) {
  vite.middlewares.use(async (request, response, next) => {
    const url = new URL(request.url, base);
    if (url.pathname === '/__qa/staff-form') {
      response.setHeader('Content-Type', 'text/html');
      return response.end(await vite.transformIndexHtml(url.pathname, '<div id="root"></div><script type="module" src="/tests/staff-account-harness.tsx"></script>'));
    }
    if (!url.pathname.startsWith('/api/')) return next();
    response.setHeader('Content-Type', 'application/json');
    const fail = (status, body) => { response.statusCode = status; response.end(JSON.stringify(body)); };
    const claims = JSON.parse(Buffer.from(request.headers.authorization?.split('.')[1] || 'e30', 'base64url').toString());
    const actor = accounts.get(Number(claims.user_id));
    if (url.pathname === '/api/v1/accounts/me/') return response.end(JSON.stringify(actor || {}));
    if (!/^\/api\/v1\/accounts\/(staff|users)\//.test(url.pathname)) return response.end(JSON.stringify({ data: [], results: [], count: 0 }));
    if (actor?.role !== 'admin') return fail(403, { detail: 'Pengelolaan akun hanya untuk Super Admin.' });
    const idText = url.pathname.match(/\/(staff|users)\/(\d+)\//)?.[2];
    const id = idText ? Number(idText) : null;
    let body = {};
    if (request.method !== 'GET') {
      let raw = '';
      for await (const chunk of request) raw += chunk;
      body = JSON.parse(raw || '{}');
    }
    requests.push({ method: request.method, id, body });
    if (request.method === 'GET') {
      if (mode === 'read-forbidden') return fail(403, { detail: 'Akses ditolak untuk akun ini.' });
      if (id === null) return response.end(JSON.stringify([...accounts.values()]));
      const account = accounts.get(id);
      if (!account) return fail(404, { detail: 'Akun tidak ditemukan.' });
      return response.end(JSON.stringify({ ...account, password: 'must-never-be-shown' }));
    }
    if (mode === 'field-error') return fail(400, { username: ['Username sudah digunakan.'], email: ['Email tidak valid.'] });
    if (mode === 'save-forbidden') return fail(403, { detail: 'Akses ditolak untuk perubahan akun.' });
    if (mode === 'last-admin') return fail(400, { detail: 'Super Admin aktif terakhir tidak dapat diubah.' });
    if (mode === 'slow') await new Promise(resolve => { releaseSave = resolve; });
    const current = id === null ? { id: nextId++, username: '', email: '', role: 'staff', is_active: true } : accounts.get(id);
    if (!current) return fail(404, { detail: 'Akun tidak ditemukan.' });
    const updated = { ...current, username: body.username, email: body.email, is_active: body.is_active,
      report_format: body.report_format === undefined ? current.report_format : body.report_format,
      role: mode === 'ignore-role' ? current.role : body.role ?? current.role };
    accounts.set(updated.id, updated);
    response.end(JSON.stringify(updated));
  });
} }] });
let browser;
const errors = [];
const outputDir = '.qa_runtime/z8qu5d4v3x-account';
try {
  await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : { channel: 'msedge' }) });
  await mkdir(outputDir, { recursive: true });
  async function open(path, role = 'admin', userId = 7, viewport = { width: 1440, height: 1000 }) {
    const context = await browser.newContext({ viewport });
    const accessToken = 'header.' + Buffer.from(JSON.stringify({ user_id: userId, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url') + '.signature';
    await context.addInitScript(({ accessToken, role }) => {
      if (localStorage.getItem('_accountQaSeed')) return;
      localStorage.setItem('_accountQaSeed', 'seeded');
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('adminSession', JSON.stringify({ accessToken, role }));
    }, { accessToken, role });
    await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + path, { waitUntil: 'domcontentloaded' });
    return { page, context };
  }
  const writes = () => requests.filter(row => row.method === 'POST' || row.method === 'PATCH');
  const confirm = page => page.getByRole('button', { name: 'Konfirmasi & Simpan', exact: true }).click();

  // Account-bound format is Admin-only, confirmed, persisted and reloaded.
  const formatAccount = await open('/admin/staffs/form?id=10', 'admin', 7, { width: 375, height: 812 });
  const format = formatAccount.page.getByLabel('Format laporan akun', { exact: true });
  await format.selectOption('hotel');
  assert.equal(await format.locator('option[value="visa"]').count(), 0);
  await formatAccount.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  const beforeFormatCancel = writes().length;
  await formatAccount.page.keyboard.press('Escape');
  assert.equal(writes().length, beforeFormatCancel);
  await formatAccount.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await confirm(formatAccount.page);
  await formatAccount.page.waitForURL(/\/admin\/staffs\/10$/);
  assert.equal(writes().at(-1).body.report_format, 'hotel');
  assert.equal(accounts.get(10).role, 'staff');
  await formatAccount.page.goto(base + '/admin/staffs/form?id=10');
  assert.equal(await format.inputValue(), 'hotel');
  await formatAccount.context.close();
  seed();

  // Required create password, both fixed roles, confirmed grant, and confirmed success navigation.
  const create = await open('/admin/staffs/form');
  await create.page.locator('#account-username').fill('created-staff');
  await create.page.locator('#account-email').fill('created-staff@example.test');
  const beforeMissingPassword = writes().length;
  await create.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  assert.equal(writes().length, beforeMissingPassword);
  await create.page.locator('#account-password').fill('fixture-password');
  await create.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await create.page.waitForURL(/\/admin\/staffs\/100$/);
  await create.page.locator('dl').getByText('created-staff', { exact: true }).waitFor();
  assert.equal(writes().at(-1).body.role, 'staff');
  await create.context.close();

  const createAdmin = await open('/admin/staffs/form');
  await createAdmin.page.locator('#account-username').fill('created-admin');
  await createAdmin.page.locator('#account-password').fill('fixture-password');
  await createAdmin.page.locator('#account-role').selectOption('admin');
  await createAdmin.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await createAdmin.page.getByRole('dialog').getByText('created-admin', { exact: true }).waitFor();
  await confirm(createAdmin.page);
  await createAdmin.page.waitForURL(/\/admin\/staffs\/101$/);
  await createAdmin.page.locator('dl').getByText('Super Admin', { exact: true }).waitFor();
  await createAdmin.context.close();

  // Fresh direct URL; editing after a reload must not rely on directory cache.
  const edit = await open('/admin/staffs/form?id=10');
  await edit.page.locator('#account-username').waitFor();
  assert.equal(await edit.page.locator('#account-username').inputValue(), 'staff-ten');
  assert.equal(await edit.page.locator('#account-password').inputValue(), '');
  assert.equal(await edit.page.getByText('must-never-be-shown', { exact: true }).count(), 0);
  await edit.page.reload({ waitUntil: 'domcontentloaded' });
  await edit.page.locator('#account-username').waitFor();
  assert.equal(await edit.page.locator('#account-username').inputValue(), 'staff-ten');
  await edit.page.screenshot({ path: outputDir + '/edit-desktop.png', fullPage: true });
  await edit.page.locator('#account-role').selectOption('admin');
  await edit.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await edit.page.getByRole('dialog').getByText('staff-ten', { exact: true }).waitFor();
  assert.match(await edit.page.getByRole('dialog').innerText(), /profit/);
  const beforeCancel = writes().length;
  await edit.page.keyboard.press('Escape');
  assert.equal(writes().length, beforeCancel);
  assert.equal(await edit.page.locator('#account-role').inputValue(), 'admin');
  await edit.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await edit.page.screenshot({ path: outputDir + '/confirmation.png', fullPage: true });
  await confirm(edit.page);
  await edit.page.waitForURL(/\/admin\/staffs\/10$/);
  await edit.page.locator('dl').getByText('Super Admin', { exact: true }).waitFor();
  assert.equal('password' in writes().at(-1).body, false);
  assert.equal('id' in writes().at(-1).body, false);
  await edit.page.reload({ waitUntil: 'domcontentloaded' });
  await edit.page.locator('dl').getByText('Super Admin', { exact: true }).waitFor();
  await edit.context.close();

  seed();
  const failure = await open('/admin/staffs/form?id=10');
  await failure.page.locator('#account-username').fill('input-must-stay');
  await failure.page.locator('#account-password').fill('input-password-must-stay');
  mode = 'field-error';
  await failure.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await failure.page.getByText('Username sudah digunakan.', { exact: true }).waitFor();
  assert.equal(await failure.page.locator('#account-username').inputValue(), 'input-must-stay');
  assert.equal(await failure.page.locator('#account-password').inputValue(), 'input-password-must-stay');
  assert.ok(failure.page.url().endsWith('/admin/staffs/form?id=10'));
  assert.equal(await failure.page.getByText('Akun berhasil diperbarui.', { exact: true }).count(), 0);
  await failure.page.screenshot({ path: outputDir + '/validation-error.png', fullPage: true });
  mode = 'save-forbidden';
  await failure.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await failure.page.getByText('Akses ditolak untuk perubahan akun.', { exact: true }).waitFor();
  assert.equal(await failure.page.locator('#account-username').inputValue(), 'input-must-stay');
  mode = 'ignore-role';
  await failure.page.locator('#account-role').selectOption('admin');
  await failure.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await confirm(failure.page);
  await failure.page.getByText(/Server belum menerapkan role yang diminta/).waitFor();
  assert.ok(failure.page.url().endsWith('/admin/staffs/form?id=10'));
  await failure.context.close();

  mode = 'normal';
  const lastAdmin = await open('/admin/staffs/form?id=12');
  await lastAdmin.page.locator('#account-role').selectOption('staff');
  await lastAdmin.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  mode = 'last-admin';
  await confirm(lastAdmin.page);
  await lastAdmin.page.getByText('Super Admin aktif terakhir tidak dapat diubah.', { exact: true }).waitFor();
  assert.equal(await lastAdmin.page.locator('#account-role').inputValue(), 'staff');
  assert.equal(accounts.get(12).role, 'admin');
  await lastAdmin.context.close();

  mode = 'normal';
  const slow = await open('/admin/staffs/form?id=10');
  await slow.page.locator('#account-username').fill('single-request');
  const beforeSlow = writes().length;
  mode = 'slow';
  await slow.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await slow.page.getByRole('button', { name: 'Menyimpan…', exact: true }).waitFor();
  assert.equal(await slow.page.getByRole('button', { name: 'Menyimpan…', exact: true }).isDisabled(), true);
  await slow.page.locator('form[aria-busy="true"]').evaluate(form => form.requestSubmit());
  assert.equal(writes().length, beforeSlow + 1);
  while (!releaseSave) await new Promise(resolve => setTimeout(resolve, 20));
  mode = 'normal'; releaseSave();
  await slow.page.waitForURL(/\/admin\/staffs\/10$/);
  await slow.context.close();

  const missing = await open('/admin/staffs/999');
  await missing.page.getByRole('heading', { name: 'Akun tidak ditemukan', exact: true }).waitFor();
  assert.equal(await missing.page.getByRole('button', { name: 'Edit Akun', exact: true }).count(), 0);
  await missing.context.close();
  const forbidden = await open('/admin/staffs/10');
  await forbidden.page.getByRole('button', { name: 'Edit Akun', exact: true }).waitFor();
  mode = 'read-forbidden';
  await forbidden.page.getByRole('button', { name: 'Edit Akun', exact: true }).click();
  await forbidden.page.getByText('Akses ditolak untuk akun ini.', { exact: true }).waitFor();
  assert.equal(await forbidden.page.locator('#account-username').count(), 0);
  mode = 'normal';
  await forbidden.page.getByRole('button', { name: 'Coba Lagi', exact: true }).click();
  await forbidden.page.locator('#account-username').waitFor();
  await forbidden.context.close();

  // Staff remains denied even when a component harness bypasses the route guard.
  seed();
  const beforeStaff = requests.length;
  const staff = await open('/admin/staffs/form?id=10', 'staff', 3, { width: 375, height: 812 });
  await staff.page.getByRole('heading', { name: 'Akses halaman dibatasi', exact: true }).waitFor();
  await staff.page.goto(base + '/__qa/staff-form?id=10', { waitUntil: 'domcontentloaded' });
  await staff.page.getByText('Akses ditolak', { exact: true }).waitFor();
  assert.equal(await staff.page.locator('#account-username, #account-role').count(), 0);
  assert.equal(requests.length, beforeStaff);
  await staff.page.screenshot({ path: outputDir + '/staff-mobile.png', fullPage: true });
  await staff.context.close();

  seed();
  const ownRole = await open('/admin/staffs/form?id=7');
  await ownRole.page.locator('#account-role').selectOption('staff');
  await ownRole.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await confirm(ownRole.page);
  await ownRole.page.waitForURL(/\/admin\/dashboard$/);
  assert.equal(await ownRole.page.evaluate(() => JSON.parse(localStorage.getItem('adminSession')).role), 'staff');
  await ownRole.page.goto(base + '/admin/staffs/7', { waitUntil: 'domcontentloaded' });
  await ownRole.page.getByRole('heading', { name: 'Akses halaman dibatasi', exact: true }).waitFor();
  await ownRole.page.reload({ waitUntil: 'domcontentloaded' });
  await ownRole.page.getByRole('heading', { name: 'Akses halaman dibatasi', exact: true }).waitFor();
  assert.equal(await ownRole.page.getByRole('heading', { name: 'Detail Akun', exact: true }).count(), 0);
  await ownRole.context.close();

  seed();
  const ownStatus = await open('/admin/staffs/form?id=7');
  await ownStatus.page.locator('#account-active').uncheck();
  await ownStatus.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
  await confirm(ownStatus.page);
  await ownStatus.page.waitForURL(/\/admin\/login$/);
  assert.equal(await ownStatus.page.evaluate(() => localStorage.getItem('accessToken')), null);
  assert.equal(await ownStatus.page.locator('#account-username').count(), 0);
  await ownStatus.context.close();
  assert.deepEqual(errors, []);
  console.log('PASS: create roles, required/omitted password, direct URL/reload, confirmation/cancel, retained field errors/403/last-admin, ignored role, duplicate submit, Staff payload/guard, keyboard/mobile, own downgrade/deactivation.');
  console.log('Browser evidence: ' + outputDir);
} finally {
  await browser?.close();
  await server.close();
}

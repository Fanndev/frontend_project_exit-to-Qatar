// Integration acceptance probes: real FE, Django views, JWT and private PostgreSQL.
// Failed acceptance probes are reported and do not get converted to fixture passes.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
if (!process.env.QA_FIXTURE_MANIFEST) throw new Error('QA_FIXTURE_MANIFEST from the isolated backend server is required.');
const fixture = JSON.parse(await readFile(process.env.QA_FIXTURE_MANIFEST, 'utf8'));
if (!fixture.database.startsWith('qa_accounts_') || fixture.backend_url !== 'http://127.0.0.1:8015') throw new Error('Refusing a non-QA backend.');
const backend = fixture.backend_url;
const safety = await fetch(backend + '/api/v1/accounts/contacts/');
if (safety.headers.get('x-account-qa-run') !== fixture.run || safety.headers.get('x-account-qa-database') !== fixture.database) throw new Error('Backend QA attestation does not match the fixture manifest.');

const password = 'Fixture-Accounts9!Only';
const base = 'http://127.0.0.1:5191';
const output = 'docs/qa/z8qu5d2vz5';
await mkdir(output, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 5191, strictPort: true, proxy: { '/api': { target: backend, changeOrigin: true } } } });
const results = [];
const traffic = [];
const pendingLogs = [];
const contexts = [];
const requests = [];
const requestCases = new WeakMap();
let currentProbe;
let sequence = 0;
let browser;

function redact(value) {
  if (typeof value === 'string') return value.replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '<redacted-jwt>');
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, ['password', 'access', 'refresh', 'authorization'].includes(key.toLowerCase()) && typeof item === 'string' ? '<redacted>' : redact(item)]));
  return value;
}

async function open(actor = 'admin', path = '/admin/staffs', mobile = false, delayStorageEvents = false) {
  const context = await browser.newContext({ viewport: mobile ? { width: 375, height: 812 } : { width: 1440, height: 1000 }, extraHTTPHeaders: { 'X-Forwarded-For': '127.0.0.' + (++sequence + 10) } });
  contexts.push(context);
  if (delayStorageEvents) await context.addInitScript(() => window.addEventListener('storage', event => event.stopImmediatePropagation(), true));
  await context.route('**/*', route => route.request().url().startsWith(base) || route.request().url().startsWith(backend) ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('request', request => {
    if (!request.url().includes('/api/v1/accounts/')) return;
    requestCases.set(request, currentProbe);
    requests.push({ case: currentProbe, actor, method: request.method(), path: new URL(request.url()).pathname });
  });
  page.on('requestfailed', request => {
    if (!request.url().includes('/api/v1/accounts/')) return;
    traffic.push({ case: requestCases.get(request), actor, request: { method: request.method(), path: new URL(request.url()).pathname }, response: { status: null, transport_error: request.failure()?.errorText } });
  });
  page.on('response', response => {
    if (!response.url().includes('/api/v1/accounts/')) return;
    pendingLogs.push((async () => {
      const request = response.request();
      let requestBody;
      try { requestBody = request.postDataJSON(); } catch { requestBody = request.postData() ? '<multipart or non-JSON body>' : null; }
      let body;
      try { body = await response.json(); } catch { body = { non_json: true }; }
      traffic.push({ case: requestCases.get(request), actor, request: { method: request.method(), path: new URL(request.url()).pathname + new URL(request.url()).search, body: redact(requestBody) },
        response: { status: response.status(), body: redact(body), qa_run: response.headers()['x-account-qa-run'] } });
    })());
  });
  if (actor) {
    await page.goto(base + '/admin/login', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.getByLabel('Username', { exact: true }).fill(fixture.actors[actor].username);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Masuk ke Dashboard', exact: true }).click();
    if (actor === 'disabled') return { page, context };
    await page.waitForURL(/\/admin\/dashboard$/);
    await page.locator('header').waitFor();
  }
  await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
  return { page, context };
}

async function api(session, method, suffix, data) {
  const caseId = currentProbe;
  const storage = await session.context.storageState();
  const token = storage.origins.find(origin => origin.origin === base)?.localStorage.find(item => item.name === 'accessToken')?.value;
  const response = await session.context.request.fetch(backend + '/api/v1/accounts/' + suffix, { method, data,
    headers: token ? { Authorization: 'Bearer ' + token } : {} });
  let body;
  try { body = await response.json(); } catch { body = { non_json: true }; }
  traffic.push({ case: caseId, actor: 'direct-real-api', request: { method, path: '/api/v1/accounts/' + suffix, body: redact(data) }, response: { status: response.status(), body: redact(body), qa_run: response.headers()['x-account-qa-run'] } });
  return { status: response.status(), body };
}

async function probe(id, acceptance, run) {
  if (process.env.QA_CASES && !process.env.QA_CASES.split(',').includes(id)) return;
  currentProbe = id;
  console.log('RUN ' + id);
  const openedAt = contexts.length;
  try {
    const detail = await run();
    results.push({ id, acceptance, status: 'PASS', detail });
    console.log('PASS ' + id);
  } catch (error) {
    const status = error.qaBlocked ? 'BLOCKED' : 'FAIL';
    for (const context of contexts.slice(openedAt)) for (const page of context.pages()) {
      await page.screenshot({ path: output + '/failure-' + id + '.png', fullPage: true }).catch(() => {});
      console.log('Failure page: ' + page.url());
    }
    results.push({ id, acceptance, status, error: redact(error.message) });
    console.log(status + ' ' + id + ': ' + redact(error.message));
  } finally {
    await Promise.allSettled(pendingLogs.splice(0));
    await Promise.allSettled(contexts.splice(openedAt).map(context => context.close()));
  }
}

try {
  await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : {}) });

  await probe('UI-01', 'Admin list includes both roles and uses the admin contract', async () => {
    const session = await open();
    const canonical = await api(session, 'GET', 'users/');
    assert.equal(canonical.status, 200);
    await session.page.getByRole('heading', { name: 'Daftar Akun', exact: true }).waitFor();
    await session.page.screenshot({ path: output + '/real-admin-list.png', fullPage: true });
    const parsed = await session.page.evaluate(async () => {
      const module = await import('/src/utils/staffDirectory.ts');
      return module.readAccountSession(localStorage.getItem('accessToken'));
    });
    assert.ok(parsed, 'Server-issued JWT has string user_id; FE readAccountSession rejects it and never requests the directory.');
    await session.page.getByText(/akun ditemukan/).first().waitFor();
    const renderedCount = await session.page.getByText(/\d+ akun ditemukan/).innerText();
    assert.equal(renderedCount, canonical.body.pagination.count + ' akun ditemukan');
    assert.ok(requests.some(entry => entry.case === 'UI-01' && entry.method === 'GET' && entry.path === '/api/v1/accounts/users/'));
  });

  await probe('UI-02', 'Search/status/role reset and pagination work on the rendered data', async () => {
    const session = await open();
    const canonical = await api(session, 'GET', 'users/');
    assert.equal(canonical.status, 200);
    const parsed = await session.page.evaluate(async () => {
      const module = await import('/src/utils/staffDirectory.ts');
      return module.readAccountSession(localStorage.getItem('accessToken'));
    });
    if (!parsed) { const error = new Error('Blocked by rejected string JWT user_id; filter/pagination cannot reach real data.'); error.qaBlocked = true; throw error; }
    await session.page.getByText(/akun ditemukan/).first().waitFor();
    await session.page.getByRole('link', { name: 'Go to next page' }).click();
    await session.page.getByText(/Halaman 2 dari/).waitFor();
    await session.page.getByLabel('Username atau email').fill(fixture.actors.disabled.username);
    await session.page.getByLabel('Role', { exact: true }).selectOption('staff');
    await session.page.getByLabel('Status', { exact: true }).selectOption('inactive');
    await session.page.getByText('1 akun ditemukan', { exact: true }).waitFor();
    await session.page.getByText(/Halaman 1 dari/).waitFor();
    await session.page.getByRole('button', { name: 'Reset Filter', exact: true }).click();
    await session.page.getByText(canonical.body.pagination.count + ' akun ditemukan', { exact: true }).waitFor();
  });

  await probe('UI-03', 'Admin can create an Admin account through the UI', async () => {
    const session = await open('admin', '/admin/staffs/form');
    await session.page.locator('#account-username').fill('qa_ui_created_admin');
    await session.page.locator('#account-password').fill(password);
    await session.page.locator('#account-role').selectOption('admin');
    await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
    const response = session.page.waitForResponse(item => item.request().method() === 'POST' && item.url().includes('/api/v1/accounts/'));
    await session.page.getByRole('button', { name: 'Konfirmasi & Simpan', exact: true }).click();
    const saved = await response;
    if (saved.status() !== 201) await session.page.screenshot({ path: output + '/real-admin-create-error.png', fullPage: true });
    assert.equal(saved.status(), 201, 'Creating Admin must use /users/, not the Staff-only serializer.');
    assert.equal(new URL(saved.url()).pathname, '/api/v1/accounts/users/');
    assert.equal(saved.request().postDataJSON().role, 'admin');
    const account = await saved.json();
    assert.equal(account.role, 'admin');
    await session.page.waitForURL(new RegExp('/admin/staffs/' + account.id + '$'));
    await session.page.locator('dl').getByText('Super Admin', { exact: true }).waitFor();
    const persisted = await api(session, 'GET', 'users/' + account.id + '/');
    assert.equal(persisted.status, 200);
    assert.equal(persisted.body.role, 'admin');
  });

  await probe('UI-04', 'Existing Admin direct URL/detail/edit loads the real account', async () => {
    const session = await open('admin', '/admin/staffs/' + fixture.actors.spare_admin.id);
    const canonical = await api(session, 'GET', 'users/' + fixture.actors.spare_admin.id + '/');
    assert.equal(canonical.status, 200);
    await session.page.getByRole('button', { name: 'Edit Akun', exact: true }).or(session.page.getByRole('heading', { name: 'Akun tidak ditemukan', exact: true })).first().waitFor();
    await session.page.screenshot({ path: output + '/real-admin-detail.png', fullPage: true });
    assert.equal(await session.page.getByRole('button', { name: 'Edit Akun', exact: true }).count(), 1, 'The account exists on /users/ but FE requests /staff/.');
    await session.page.locator('dl').getByText(canonical.body.username, { exact: true }).waitFor();
    await session.page.locator('dl').getByText('Super Admin', { exact: true }).waitFor();
    await session.page.reload({ waitUntil: 'domcontentloaded' });
    await session.page.locator('dl').getByText(canonical.body.username, { exact: true }).waitFor();
    await session.page.getByRole('button', { name: 'Edit Akun', exact: true }).click();
    await session.page.locator('#account-username').waitFor();
    assert.equal(new URL(session.page.url()).searchParams.get('id'), String(canonical.body.id));
    assert.equal(await session.page.locator('#account-username').inputValue(), canonical.body.username);
    assert.equal(await session.page.locator('#account-role').inputValue(), 'admin');
  });

  await probe('UI-05', 'Staff has UI access to operations allowed by the actual server', async () => {
    const session = await open('staff');
    const allowed = await api(session, 'GET', 'staff/');
    assert.equal(allowed.status, 200);
    await session.page.getByRole('heading', { name: 'Daftar Akun', exact: true }).or(session.page.getByRole('heading', { name: 'Akses halaman dibatasi', exact: true })).first().waitFor();
    await session.page.screenshot({ path: output + '/real-staff-list.png', fullPage: true });
    assert.equal(await session.page.getByRole('heading', { name: 'Daftar Akun', exact: true }).count(), 1, 'Staff API is allowed but the FE guard denies the entire account page.');
  });

  await probe('UI-06', 'Guest denied management, public contacts remain visible', async () => {
    const session = await open(null, '/kontak');
    await session.page.getByText('QA Public Contact', { exact: true }).first().waitFor();
    assert.equal((await api(session, 'GET', 'users/')).status, 401);
    assert.equal((await api(session, 'GET', 'staff/')).status, 401);
    await session.page.goto(base + '/admin/staffs', { waitUntil: 'domcontentloaded' });
    await session.page.getByLabel('Username', { exact: true }).waitFor();
  });

  await probe('UI-07', 'Staff create/password requirement/direct URL/reload works for Admin', async () => {
    const session = await open('admin', '/admin/staffs/form');
    await session.page.locator('#account-username').fill('qa_ui_created_staff');
    const postsBefore = requests.filter(entry => entry.case === 'UI-07' && entry.method === 'POST' && !entry.path.endsWith('/login/')).length;
    await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
    // Native required validation blocks submit synchronously; dashboard background requests are unrelated.
    await session.page.locator('#account-password:invalid').waitFor();
    await session.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await session.page.locator('#account-password').evaluate(input => input.validity.valueMissing), true);
    assert.equal(requests.filter(entry => entry.case === 'UI-07' && entry.method === 'POST' && !entry.path.endsWith('/login/')).length, postsBefore);
    await session.page.locator('#account-password').fill(password);
    await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
    await session.page.waitForURL(/\/admin\/staffs\/\d+$/);
    await session.page.locator('dl').getByText('qa_ui_created_staff', { exact: true }).waitFor();
    await session.page.reload({ waitUntil: 'domcontentloaded' });
    await session.page.getByRole('button', { name: 'Edit Akun', exact: true }).click();
    await session.page.locator('#account-username').waitFor();
    assert.equal(await session.page.locator('#account-password').inputValue(), '');
    await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
    await session.page.waitForURL(/\/admin\/staffs\/\d+$/);
  });

  await probe('UI-08', 'Duplicate username/API failure retains input and never shows success', async () => {
    const session = await open('admin', '/admin/staffs/form?id=' + fixture.actors.target.id);
    await session.page.locator('#account-username').fill(fixture.actors.staff.username);
    await session.page.locator('#account-password').fill(password);
    await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
    await session.page.locator('#account-username[aria-invalid="true"]').waitFor();
    assert.equal(await session.page.locator('#account-username').inputValue(), fixture.actors.staff.username);
    assert.equal(await session.page.locator('#account-password').inputValue(), password);
    assert.ok(session.page.url().includes('/admin/staffs/form?id='));
    assert.equal(await session.page.getByText('Akun berhasil diperbarui.', { exact: true }).count(), 0);
    await session.page.screenshot({ path: output + '/real-validation-error.png', fullPage: true });
  });

  await probe('UI-09', 'Cancel status confirmation sends no PATCH and status stays active', async () => {
    const session = await open('admin', '/admin/staffs/form?id=' + fixture.actors.target.id);
    await session.page.locator('#account-username').waitFor();
    await session.page.waitForLoadState('networkidle');
    const writes = requests.filter(entry => entry.case === 'UI-09' && ['PATCH', 'PUT', 'DELETE', 'POST'].includes(entry.method)).length;
    await session.page.locator('#account-active').uncheck();
    await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
    await session.page.getByRole('dialog').waitFor();
    await session.page.getByRole('dialog').getByText(fixture.actors.target.username, { exact: true }).waitFor();
    await session.page.getByRole('dialog').getByText('Tidak Aktif', { exact: true }).waitFor();
    assert.equal(requests.filter(entry => entry.case === 'UI-09' && ['PATCH', 'PUT', 'DELETE', 'POST'].includes(entry.method)).length, writes);
    await session.page.keyboard.press('Escape');
    await session.page.getByRole('dialog').waitFor({ state: 'hidden' });
    await session.page.waitForLoadState('networkidle');
    assert.equal(requests.filter(entry => entry.case === 'UI-09' && ['PATCH', 'PUT', 'DELETE', 'POST'].includes(entry.method)).length, writes);
    const current = await api(session, 'GET', 'users/' + fixture.actors.target.id + '/');
    assert.equal(current.body.is_active, true);
  });

  await probe('UI-10', 'Desktop/mobile form/detail remain usable with keyboard', async () => {
    const session = await open('admin', '/admin/staffs/form?id=' + fixture.actors.target.id, true);
    await session.page.locator('#account-username').waitFor();
    await session.page.locator('#account-username').focus();
    await session.page.keyboard.press('Tab');
    assert.equal(await session.page.evaluate(() => document.activeElement.id), 'account-email');
    await session.page.keyboard.press('Tab');
    assert.equal(await session.page.evaluate(() => document.activeElement.id), 'account-password');
    await session.page.keyboard.press('Tab');
    assert.equal(await session.page.evaluate(() => document.activeElement.id), 'account-role');
    await session.page.keyboard.press('Tab');
    assert.equal(await session.page.evaluate(() => document.activeElement.id), 'account-active');
    await session.page.keyboard.press('Space');
    await session.page.keyboard.press('Tab');
    await session.page.keyboard.press('Tab');
    assert.equal(await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).evaluate(button => document.activeElement === button), true);
    await session.page.keyboard.press('Enter');
    await session.page.getByRole('dialog').waitFor();
    await session.page.keyboard.press('Escape');
    await session.page.getByRole('dialog').waitFor({ state: 'hidden' });
    assert.equal(await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).evaluate(button => document.activeElement === button), true);
    assert.equal(await session.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await session.page.screenshot({ path: output + '/real-mobile-form.png', fullPage: true });
    await session.page.goto(base + '/admin/staffs/' + fixture.actors.target.id, { waitUntil: 'domcontentloaded' });
    await session.page.locator('dl').waitFor();
    await session.page.getByRole('button', { name: 'Edit Akun', exact: true }).focus();
    await session.page.keyboard.press('Enter');
    await session.page.locator('#account-username').waitFor();
    assert.equal(new URL(session.page.url()).searchParams.get('id'), String(fixture.actors.target.id));
  });

  await probe('UI-14', 'Staff create/edit/detail/reload uses Staff-only payloads and never offers role changes', async () => {
    const session = await open('staff');
    await session.page.getByRole('button', { name: 'Tambah Akun', exact: true }).click();
    await session.page.locator('#account-username').fill('qa_ui_created_by_staff');
    assert.equal(await session.page.locator('#account-role').count(), 0);
    await session.page.locator('#account-password').fill(password);
    const saving = session.page.waitForResponse(response => response.request().method() === 'POST' && response.url().endsWith('/accounts/staff/'));
    await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
    const response = await saving;
    assert.equal(response.status(), 201);
    assert.equal('role' in response.request().postDataJSON(), false);
    const account = await response.json();
    assert.equal(account.role, 'staff');
    await session.page.waitForURL(/\/admin\/dashboard$/);
    await session.page.goto(base + '/admin/staffs/' + account.id);
    await session.page.locator('dl').getByText(account.username, { exact: true }).waitFor();
    await session.page.reload();
    await session.page.getByRole('button', { name: 'Edit Akun', exact: true }).click();
    await session.page.locator('#account-email').fill('staff-edited@qa.invalid');
    assert.equal(await session.page.locator('#account-role').count(), 0);
    const editing = session.page.waitForResponse(item => item.request().method() === 'PATCH' && item.url().endsWith('/staff/' + account.id + '/'));
    await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
    const edited = await editing;
    assert.equal(edited.status(), 200);
    assert.equal('role' in edited.request().postDataJSON(), false);
    assert.equal('password' in edited.request().postDataJSON(), false);
    const current = await api(session, 'GET', 'staff/' + account.id + '/');
    assert.equal(current.body.email, 'staff-edited@qa.invalid');
    await session.page.goto(base + '/admin/staffs/form?id=' + fixture.actors.spare_admin.id);
    await session.page.getByText('Akun tidak dapat dimuat', { exact: true }).waitFor();
    assert.equal(await session.page.locator('#account-username').count(), 0);
  });

  await probe('UI-15', 'Admin role confirmation persists both promotion and downgrade; Staff cannot load an Admin', async () => {
    const session = await open('admin', '/admin/staffs/form?id=' + fixture.actors.target.id);
    try {
      await session.page.locator('#account-role').selectOption('admin');
      await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
      const dialog = session.page.getByRole('dialog');
      await dialog.getByText(fixture.actors.target.username, { exact: true }).waitFor();
      await dialog.getByText('Super Admin', { exact: true }).waitFor();
      await dialog.getByRole('button', { name: 'Konfirmasi & Simpan', exact: true }).click();
      await session.page.locator('dl').getByText('Super Admin', { exact: true }).waitFor();
      assert.equal((await api(session, 'GET', 'users/' + fixture.actors.target.id + '/')).body.role, 'admin');
      const staff = await open('staff', '/admin/staffs/' + fixture.actors.target.id);
      await staff.page.getByRole('heading', { name: 'Akun tidak ditemukan', exact: true }).waitFor();
      assert.equal(await staff.page.getByRole('button', { name: 'Edit Akun', exact: true }).count(), 0);
      await session.page.getByRole('button', { name: 'Edit Akun', exact: true }).click();
      await session.page.locator('#account-role').selectOption('staff');
      await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
      await session.page.getByRole('dialog').getByText('Staff', { exact: true }).waitFor();
      await session.page.getByRole('button', { name: 'Konfirmasi & Simpan', exact: true }).click();
      await session.page.locator('dl').getByText('Staff', { exact: true }).waitFor();
      await session.page.reload();
      await session.page.locator('dl').getByText('Staff', { exact: true }).waitFor();
    } finally { await api(session, 'PATCH', 'users/' + fixture.actors.target.id + '/', { role: 'staff', is_active: true }); }
  });

  await probe('UI-16', 'Last active Admin rejection is visible and preserves input without false success', async () => {
    const session = await open();
    const others = (await api(session, 'GET', 'users/?role=admin&page_size=100')).body.data.filter(account => account.id !== fixture.actors.admin.id && account.is_active);
    try {
      for (const account of others) assert.equal((await api(session, 'PATCH', 'users/' + account.id + '/', { is_active: false })).status, 200);
      await session.page.goto(base + '/admin/staffs/form?id=' + fixture.actors.admin.id);
      await session.page.locator('#account-active').uncheck();
      await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
      await session.page.getByRole('button', { name: 'Konfirmasi & Simpan', exact: true }).click();
      await session.page.locator('form [role="alert"]').waitFor();
      await session.page.locator('#error-is_active').waitFor();
      assert.match(await session.page.locator('#error-is_active').innerText(), /(?:Super )?Admin aktif terakhir/i);
      assert.equal(await session.page.locator('#account-active').isChecked(), false);
      assert.ok(session.page.url().includes('/staffs/form?id='));
      const canonical = await api(session, 'GET', 'users/' + fixture.actors.admin.id + '/');
      assert.equal(canonical.body.is_active, true);
      assert.equal(canonical.body.role, 'admin');
      await session.page.screenshot({ path: output + '/real-last-admin-rejected.png', fullPage: true });
    } finally { for (const account of others) await api(session, 'PATCH', 'users/' + account.id + '/', { is_active: true }); }
  });

  await probe('UI-17', 'Mobile directory/no-result/filter reset and public-contact tab work with real data', async () => {
    const session = await open('staff', '/admin/staffs', true);
    await session.page.getByRole('list', { name: 'Daftar akun login', exact: true }).waitFor();
    await session.page.getByLabel('Username atau email').fill('qa_ui_no_account_matches');
    await session.page.getByRole('heading', { name: 'Tidak ada akun yang sesuai filter', exact: true }).waitFor();
    await session.page.getByText('0 akun ditemukan', { exact: true }).waitFor();
    await session.page.getByRole('button', { name: 'Reset Filter', exact: true }).click();
    await session.page.getByRole('list', { name: 'Daftar akun login', exact: true }).waitFor();
    assert.equal(await session.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await session.page.getByRole('tab', { name: 'Kontak Tampilan Web', exact: true }).click();
    await session.page.getByText('QA Public Contact', { exact: true }).first().waitFor();
    assert.equal((await api(session, 'GET', 'me/')).body.role, 'staff');
    await session.page.screenshot({ path: output + '/real-mobile-public-contacts.png', fullPage: true });
  });

  await probe('UI-18', 'Account directory transport error clears totals/rows and retry uses real response', async () => {
    const session = await open('admin', '/admin/staffs/' + fixture.actors.target.id);
    await session.page.locator('dl').waitFor();
    await session.page.route('**/api/v1/accounts/users/?**', route => route.abort('failed'));
    await session.page.getByRole('button', { name: 'Kembali ke Daftar Akun', exact: true }).click();
    await session.page.getByRole('heading', { name: 'Daftar akun gagal dimuat', exact: true }).waitFor();
    await session.page.getByText('Jumlah akun belum tersedia.', { exact: true }).waitFor();
    assert.equal(await session.page.getByText('0 akun ditemukan', { exact: true }).count(), 0);
    await session.page.unroute('**/api/v1/accounts/users/?**');
    await session.page.getByRole('button', { name: 'Coba Lagi', exact: true }).click();
    await session.page.getByText(/\d+ akun ditemukan/).waitFor();
  });

  await probe('UI-19', 'Logout/login/refresh aligns the Staff role and clears previous session storage', async () => {
    const session = await open('staff');
    await session.page.getByRole('heading', { name: 'Daftar Akun', exact: true }).waitFor();
    await session.page.getByRole('button', { name: /^Keluar dari akun/ }).click();
    await session.page.getByLabel('Username', { exact: true }).waitFor();
    assert.equal(await session.page.evaluate(() => localStorage.getItem('accessToken')), null);
    await session.page.getByLabel('Username', { exact: true }).fill(fixture.actors.staff.username);
    await session.page.getByLabel('Password', { exact: true }).fill(password);
    await session.page.getByRole('button', { name: 'Masuk ke Dashboard', exact: true }).click();
    await session.page.waitForURL(/\/admin\/dashboard$/);
    await session.page.goto(base + '/admin/staffs');
    await session.page.getByRole('heading', { name: 'Daftar Akun', exact: true }).waitFor();
    await session.page.reload();
    await session.page.getByRole('heading', { name: 'Daftar Akun', exact: true }).waitFor();
    assert.equal(await session.page.evaluate(() => JSON.parse(localStorage.getItem('adminSession')).role), 'staff');
  });

  await probe('UI-20', 'A real 403 after external downgrade revalidates role and discards Admin account cache', async () => {
    const supervisor = await open('spare_admin');
    const created = await api(supervisor, 'POST', 'users/', { username: 'qa_ui_created_live_revoke', password, role: 'admin' });
    assert.equal(created.status, 201);
    fixture.actors.live_revoke = created.body;
    const target = await open('live_revoke');
    await target.page.getByText(/\d+ akun ditemukan/).waitFor();
    assert.equal((await api(supervisor, 'PATCH', 'users/' + created.body.id + '/', { role: 'staff' })).status, 200);
    const forbidden = target.page.waitForResponse(response => response.url().includes('/accounts/users/') && response.status() === 403);
    await target.page.getByRole('button', { name: 'Refresh Akun', exact: true }).click();
    await forbidden;
    await target.page.waitForFunction(() => JSON.parse(localStorage.getItem('adminSession') || 'null')?.role === 'staff');
    await target.page.getByText(/\d+ akun ditemukan/).waitFor();
    const cached = await target.page.evaluate(async () => (await import('/src/stores/staffStore.ts')).default.getState().staffs);
    assert.equal(cached.some(account => account.role === 'admin'), false);
  });

  await probe('UI-21', 'Back navigation cannot mount account detail before its fresh server session check', async () => {
    const session = await open('admin', '/admin/staffs/' + fixture.actors.target.id);
    await session.page.locator('dl').waitFor();
    const releases = [];
    let began;
    const beganChecking = new Promise(resolve => { began = resolve; });
    await session.page.route('**/api/v1/accounts/me/', async route => {
      began();
      await new Promise(resolve => releases.push(resolve));
      await route.continue().catch(() => {}); // Back may cancel the previous navigation's held request.
    });
    try {
      await session.page.getByRole('button', { name: 'Edit Akun', exact: true }).click();
      await Promise.race([beganChecking, new Promise((_, reject) => setTimeout(() => reject(new Error('Fresh session check did not start after Edit navigation.')), 20000))]);
      await session.page.getByText('Memeriksa akses akun…', { exact: true }).waitFor();
      await session.page.evaluate(() => {
        window.__qaAccountFlash = false;
        window.__qaObserver = new MutationObserver(() => { if (document.querySelector('dl')) window.__qaAccountFlash = true; });
        window.__qaObserver.observe(document.body, { childList: true, subtree: true });
      });
      await session.page.goBack({ waitUntil: 'domcontentloaded' });
      await session.page.getByText('Memeriksa akses akun…', { exact: true }).waitFor();
      assert.equal(await session.page.locator('dl').count(), 0);
      assert.equal(await session.page.evaluate(() => window.__qaAccountFlash), false);
    } finally {
      await session.page.evaluate(() => window.__qaObserver?.disconnect());
      await session.page.unroute('**/api/v1/accounts/me/');
      releases.forEach(resolve => resolve());
    }
    await session.page.locator('dl').waitFor();
  });

  await probe('UI-22', 'Self downgrade and deactivation immediately clear revoked controls/cache or session', async () => {
    const supervisor = await open('spare_admin');
    const created = await api(supervisor, 'POST', 'users/', { username: 'qa_ui_created_self_session', password, role: 'admin' });
    assert.equal(created.status, 201);
    fixture.actors.self_session = created.body;
    const session = await open('self_session', '/admin/staffs/form?id=' + created.body.id);
    await session.page.locator('#account-role').selectOption('staff');
    await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
    await session.page.getByRole('button', { name: 'Konfirmasi & Simpan', exact: true }).click();
    await session.page.waitForURL(/\/admin\/dashboard$/);
    assert.equal(await session.page.evaluate(() => JSON.parse(localStorage.getItem('adminSession')).role), 'staff');
    await session.page.goto(base + '/admin/staffs/form?id=' + created.body.id);
    await session.page.locator('#account-active').uncheck();
    assert.equal(await session.page.locator('#account-role').count(), 0);
    await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
    await session.page.getByRole('button', { name: 'Konfirmasi & Simpan', exact: true }).click();
    await session.page.getByLabel('Username', { exact: true }).waitFor();
    assert.equal(await session.page.evaluate(() => localStorage.getItem('accessToken')), null);
    assert.equal((await api(supervisor, 'GET', 'users/' + created.body.id + '/')).body.is_active, false);
    await session.page.getByLabel('Username', { exact: true }).fill(created.body.username);
    await session.page.getByLabel('Password', { exact: true }).fill(password);
    const deniedLogin = session.page.waitForResponse(response => response.url().endsWith('/accounts/login/'));
    await session.page.getByRole('button', { name: 'Masuk ke Dashboard', exact: true }).click();
    assert.equal((await deniedLogin).status(), 401);
    assert.equal(await session.page.evaluate(() => localStorage.getItem('accessToken')), null);
  });

  await probe('UI-23', 'Unknown account produces a visible not-found state and retry never shows another account', async () => {
    const session = await open('admin', '/admin/staffs/999999999');
    await session.page.getByRole('heading', { name: 'Akun tidak ditemukan', exact: true }).waitFor();
    await session.page.getByRole('button', { name: 'Coba Lagi', exact: true }).click();
    await session.page.getByRole('heading', { name: 'Akun tidak ditemukan', exact: true }).waitFor();
    assert.equal(await session.page.locator('dl').count(), 0);
  });

  await probe('UI-24', 'A real login in another tab reconciles the older tab without leaking its Admin cache', async () => {
    const session = await open();
    await session.page.getByText(/\d+ akun ditemukan/).waitFor();
    let started, release;
    const checking = new Promise(resolve => { started = resolve; });
    await session.page.route('**/api/v1/accounts/me/', async route => {
      started();
      await new Promise(resolve => { release = resolve; });
      await route.continue().catch(() => {});
    });
    await session.page.getByRole('button', { name: 'Edit akun ' + fixture.actors.target.username, exact: true }).first().click();
    await checking;
    const other = await session.context.newPage();
    await other.goto(base + '/admin/staffs');
    await other.getByRole('button', { name: /^Keluar dari akun/ }).click();
    await session.page.getByLabel('Username', { exact: true }).waitFor();
    assert.equal(await session.page.evaluate(async () => (await import('/src/stores/staffStore.ts')).default.getState().staffs.length), 0);
    await other.getByLabel('Username', { exact: true }).fill(fixture.actors.staff.username);
    await other.getByLabel('Password', { exact: true }).fill(password);
    const login = other.waitForResponse(response => response.url().endsWith('/accounts/login/'));
    await other.getByRole('button', { name: 'Masuk ke Dashboard', exact: true }).click();
    const loggedIn = await login;
    assert.equal(loggedIn.status(), 200);
    traffic.push({ case: 'UI-24', actor: 'staff-second-tab', request: { method: 'POST', path: '/api/v1/accounts/login/', body: redact(loggedIn.request().postDataJSON()) }, response: { status: loggedIn.status(), body: redact(await loggedIn.json()), qa_run: loggedIn.headers()['x-account-qa-run'] } });
    await other.waitForURL(/\/admin\/dashboard$/);
    await session.page.unroute('**/api/v1/accounts/me/');
    release();
    await session.page.goto(base + '/admin/staffs/form?id=' + fixture.actors.target.id);
    await session.page.locator('#account-username').waitFor();
    assert.equal(await session.page.locator('#account-role').count(), 0);
    const state = await session.page.evaluate(async () => {
      const auth = (await import('/src/stores/authStore.ts')).useAuthStore.getState();
      const cached = (await import('/src/stores/staffStore.ts')).default.getState().staffs;
      return { role: auth.role, userId: auth.userId, tokenMatchesStorage: !!auth.accessToken && auth.accessToken === localStorage.getItem('accessToken'), cachedAdmin: cached.some(account => account.role === 'admin') };
    });
    assert.equal(state.role, 'staff');
    assert.equal(state.userId, fixture.actors.staff.id);
    assert.equal(state.tokenMatchesStorage, true);
    assert.equal(state.cachedAdmin, false);
  });

  await probe('UI-25', 'Delayed storage events cannot authorize an old Admin refresh or stale form submission', async () => {
    for (const action of ['refresh', 'save']) {
      const session = await open('admin', action === 'save' ? '/admin/staffs/form' : '/admin/staffs', false, true);
      if (action === 'save') {
        await session.page.locator('#account-username').fill('qa_ui_created_forbidden_stale_form');
        await session.page.locator('#account-password').fill(password);
        await session.page.locator('#account-role').selectOption('admin');
        await session.page.getByRole('button', { name: 'Simpan Akun', exact: true }).click();
        await session.page.getByRole('dialog').waitFor();
      } else await session.page.getByText(/\d+ akun ditemukan/).waitFor();
      const other = await session.context.newPage();
      await other.goto(base + '/admin/staffs');
      await other.getByRole('button', { name: /^Keluar dari akun/ }).click();
      await other.getByLabel('Username', { exact: true }).fill(fixture.actors.staff.username);
      await other.getByLabel('Password', { exact: true }).fill(password);
      await other.getByRole('button', { name: 'Masuk ke Dashboard', exact: true }).click();
      await other.waitForURL(/\/admin\/dashboard$/);
      const start = requests.length;
      if (action === 'save') await session.page.getByRole('button', { name: 'Konfirmasi & Simpan', exact: true }).click();
      else await session.page.getByRole('button', { name: 'Refresh Akun', exact: true }).click();
      await session.page.waitForFunction(async () => (await import('/src/stores/authStore.ts')).useAuthStore.getState().role === 'staff');
      console.log('UI-25 ' + action + ': synchronized at ' + session.page.url());
      await session.page.screenshot({ path: output + '/real-stale-session-' + action + '.png', fullPage: true });
      if (action === 'save') await session.page.locator('#account-username').waitFor();
      else await session.page.getByText(/\d+ akun ditemukan/).waitFor();
      assert.equal(requests.slice(start).some(request => request.path === '/api/v1/accounts/users/' || ['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method)), false);
      const cache = await session.page.evaluate(async () => (await import('/src/stores/staffStore.ts')).default.getState().staffs);
      assert.equal(cache.some(account => account.role === 'admin'), false);
      assert.equal(await session.page.locator('#account-role').count(), 0);
      await session.context.close();
    }
  });

  await probe('UI-13', 'Session account identity matches the actual API model for self synchronization', async () => {
    const session = await open('admin', '/admin/staffs/form?id=' + fixture.actors.target.id);
    const current = await api(session, 'GET', 'me/');
    const identity = await session.page.evaluate(async () => {
      const module = await import('/src/stores/authStore.ts');
      return module.useAuthStore.getState().userId;
    });
    assert.equal(identity, current.body.id, 'JWT user_id string remains unnormalized in authStore; numeric account.id cannot match syncCurrentAccount.');
  });

  await probe('UI-11', 'External downgrade + reload does not retain Admin role/control', async () => {
    const target = await open('admin', '/admin/staffs/form?id=' + fixture.actors.target.id);
    const supervisor = await open('spare_admin');
    const demoted = await api(supervisor, 'PATCH', 'users/' + fixture.actors.admin.id + '/', { role: 'staff' });
    assert.equal(demoted.status, 200);
    await target.page.reload({ waitUntil: 'domcontentloaded' });
    await target.page.locator('#account-username').or(target.page.getByLabel('Username', { exact: true })).or(target.page.getByRole('heading', { name: 'Akses halaman dibatasi', exact: true })).first().waitFor();
    const actual = await api(supervisor, 'GET', 'users/' + fixture.actors.admin.id + '/');
    assert.equal(actual.body.role, 'staff');
    const stored = await target.page.evaluate(() => JSON.parse(localStorage.getItem('adminSession') || 'null')?.role ?? null);
    await target.page.screenshot({ path: output + '/real-downgrade-stale-role.png', fullPage: true });
    assert.ok(stored === 'staff' || stored === null, 'Reload must align to current Staff role or clear the revoked Admin session.');
    assert.equal(await target.page.locator('#account-role').count(), 0);
  });

  await probe('UI-12', 'Deactivation rejects existing token and FE removes the old session', async () => {
    const target = await open('staff', '/admin/feedback');
    const supervisor = await open('spare_admin');
    const disabled = await api(supervisor, 'PATCH', 'users/' + fixture.actors.staff.id + '/', { is_active: false });
    assert.equal(disabled.status, 200);
    assert.equal((await api(target, 'GET', 'me/')).status, 401);
    await target.page.goto(base + '/admin/staffs', { waitUntil: 'domcontentloaded' });
    await target.page.getByLabel('Username', { exact: true }).or(target.page.getByRole('heading', { name: 'Akses halaman dibatasi', exact: true })).first().waitFor();
    // A denied guard makes no authenticated account API request: stale local session survives.
    const stale = await target.page.evaluate(() => localStorage.getItem('accessToken'));
    assert.equal(stale === null, true, 'Without /me/ revalidation, restricted routes keep the revoked token in storage.');
  });
} finally {
  await Promise.allSettled(pendingLogs);
  await Promise.allSettled(contexts.map(context => context.close()));
  await browser?.close();
  await server.close();
  const report = { frontend_commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), backend_commit: fixture.backend_commit,
    database: fixture.database, postgresql: fixture.postgresql, real_api: true, response_mocking: false,
    pass: results.filter(row => row.status === 'PASS').length, fail: results.filter(row => row.status === 'FAIL').length,
    blocked: results.filter(row => row.status === 'BLOCKED').length, cases: results };
  await writeFile(output + '/browser-real.json', JSON.stringify(redact(report), null, 2));
  await writeFile(output + '/browser-real-requests.json', JSON.stringify(redact(traffic), null, 2));
}
console.log(JSON.stringify({ pass: results.filter(row => row.status === 'PASS').length, fail: results.filter(row => row.status === 'FAIL').length, blocked: results.filter(row => row.status === 'BLOCKED').length }));
if (results.some(row => row.status !== 'PASS')) process.exitCode = 1;

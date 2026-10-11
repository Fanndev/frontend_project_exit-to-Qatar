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

async function open(actor = 'admin', path = '/admin/staffs', mobile = false) {
  const context = await browser.newContext({ viewport: mobile ? { width: 375, height: 812 } : { width: 1440, height: 1000 }, extraHTTPHeaders: { 'X-Forwarded-For': '127.0.0.' + (++sequence + 10) } });
  contexts.push(context);
  await context.route('**/*', route => route.request().url().startsWith(base) || route.request().url().startsWith(backend) ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('request', request => {
    if (!request.url().includes('/api/v1/accounts/')) return;
    requestCases.set(request, currentProbe);
    requests.push({ case: currentProbe, actor, method: request.method(), path: new URL(request.url()).pathname });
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
  }
  await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
  return { page, context };
}

async function api(session, method, suffix, data) {
  const caseId = currentProbe;
  const token = await session.page.evaluate(() => localStorage.getItem('accessToken'));
  const response = await session.context.request.fetch(backend + '/api/v1/accounts/' + suffix, { method, data,
    headers: token ? { Authorization: 'Bearer ' + token } : {} });
  let body;
  try { body = await response.json(); } catch { body = { non_json: true }; }
  traffic.push({ case: caseId, actor: 'direct-real-api', request: { method, path: '/api/v1/accounts/' + suffix, body: redact(data) }, response: { status: response.status(), body: redact(body), qa_run: response.headers()['x-account-qa-run'] } });
  return { status: response.status(), body };
}

async function probe(id, acceptance, run) {
  currentProbe = id;
  try {
    const detail = await run();
    results.push({ id, acceptance, status: 'PASS', detail });
    console.log('PASS ' + id);
  } catch (error) {
    const status = error.qaBlocked ? 'BLOCKED' : 'FAIL';
    results.push({ id, acceptance, status, error: redact(error.message) });
    console.log(status + ' ' + id + ': ' + redact(error.message).split('\n')[0]);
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
    await session.page.screenshot({ path: output + '/real-admin-detail-404.png', fullPage: true });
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
    await session.page.screenshot({ path: output + '/real-staff-guard.png', fullPage: true });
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

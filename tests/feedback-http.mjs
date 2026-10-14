// Real browser -> Vite proxy -> Django HTTP -> disposable PostgreSQL.
// No API responses are fulfilled by Playwright; providers and Celery delivery stay disabled.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const backendRoot = path.resolve(process.env.FEEDBACK_BACKEND_ROOT || path.join(root, '..', 'project-exit-to-Qatar'));
await stat(path.join(backendRoot, 'manage.py'));
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const run = randomBytes(6).toString('hex'), database = 'qa_feedback_' + run;
const network = 'feedback-http-' + run, db = network + '-db', api = network + '-api', gateway = network + '-gateway';
const directory = await mkdtemp(path.join(tmpdir(), 'exit-feedback-http-'));
const backend = 'http://127.0.0.1:8019', origin = 'http://127.0.0.1:5287', internal = '/api/v1/feedback/internal/';
const created = [], contexts = [], errors = [], responses = [], traffic = [], logs = [];
let server, browser, fixture, passed = 0, networkCreated = false;
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 });
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function body(response) {
  assert.ok(response.headers.get('x-feedback-http-run') === run, 'Response must come from this isolated HTTP run.');
  assert.ok(response.headers.get('x-feedback-http-database') === database, 'Response must use the disposable database.');
  return response.json();
}
async function request(suffix, actor, method = 'GET', data) {
  const response = await fetch(backend + suffix, { method, headers: { ...(actor ? { Authorization: 'Bearer ' + fixture.actors[actor].token } : {}), ...(data === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
  return { status: response.status, body: await body(response) };
}
async function health() { return (await request('/__feedback_http_health/')).body; }
async function check(name, action) {
  await action(); passed++; console.log('PASS ' + name);
}
async function open(actor, route, width = 390) {
  const context = await browser.newContext({ viewport: { width, height: 844 } }); contexts.push(context);
  if (actor) await context.addInitScript(({ token, role }) => {
    localStorage.setItem('accessToken', token); localStorage.setItem('adminSession', JSON.stringify({ accessToken: token, role }));
  }, { token: fixture.actors[actor].token, role: actor });
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const page = await context.newPage(); page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(error.message)); page.on('console', entry => logs.push(entry.text()));
  page.on('request', req => {
    if (!new URL(req.url()).pathname.startsWith('/api/')) return;
    traffic.push({ path: new URL(req.url()).pathname, url: req.url(), method: req.method(), headers: req.headers(), payload: req.postData() });
  });
  page.on('response', response => {
    if (new URL(response.url()).pathname.startsWith('/api/')) responses.push(response);
  });
  await page.goto(origin + route, { waitUntil: 'networkidle', timeout: 60000 }); return page;
}
async function search(page, value) {
  await page.getByLabel('Cari undangan atau respons', { exact: true }).fill(value);
  await page.getByRole('button', { name: 'Terapkan Filter', exact: true }).click();
}

try {
  docker('network', 'create', '--internal', network); networkCreated = true;
  docker('run', '-d', '--name', db, '--network', network, '--network-alias', 'feedback-http-db',
    '--tmpfs', '/var/lib/postgresql/data', '-e', 'POSTGRES_DB=' + database, '-e', 'POSTGRES_USER=postgres',
    '-e', 'POSTGRES_PASSWORD=feedback-http-fixture-only', 'postgres:15-alpine'); created.push(db);
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try { docker('exec', db, 'pg_isready', '-U', 'postgres', '-d', database); ready = true; break; } catch { await delay(250); }
  }
  assert.ok(ready, 'Disposable PostgreSQL must become ready.');
  docker('run', '-d', '--name', api, '--network', network,
    '--mount', `type=bind,source=${backendRoot},target=/app,readonly`,
    '--mount', `type=bind,source=${path.join(root, 'tests', 'fixtures')},target=/fixtures,readonly`,
    '--mount', `type=bind,source=${directory},target=/qa`, '--tmpfs', '/tmp', '-w', '/app',
    '-e', 'PYTHONDONTWRITEBYTECODE=1', '-e', 'PYTHONPATH=/app', '-e', 'FEEDBACK_HTTP_RUN=' + run,
    '-e', 'DB_NAME=' + database, '-e', 'DB_USER=postgres', '-e', 'DB_PASSWORD=feedback-http-fixture-only',
    '-e', 'DB_HOST=feedback-http-db', '-e', 'DB_PORT=5432', 'exittoqatar-test-runner:local', 'python', '/fixtures/feedback-http-backend.py'); created.push(api);
  // Docker internal networks do not publish ports. A fixed-upstream gateway exposes
  // HTTP only; Django and PostgreSQL retain their single internal-only network.
  const apiInfo = JSON.parse(docker('inspect', api))[0], apiAddress = apiInfo.NetworkSettings.Networks[network].IPAddress;
  await writeFile(path.join(directory, 'gateway.conf'), `events {}\nhttp { access_log off; error_log /dev/stderr crit; server { listen 8000; location / { proxy_pass http://${apiAddress}:8000; proxy_set_header Host 127.0.0.1; } } }\n`);
  docker('run', '-d', '--name', gateway, '--network', 'bridge', '-p', '127.0.0.1:8019:8000',
    '--mount', `type=bind,source=${directory},target=/qa,readonly`, 'nginx:1.29-alpine', 'nginx', '-c', '/qa/gateway.conf', '-g', 'daemon off;'); created.push(gateway);
  docker('network', 'connect', network, gateway);
  ready = false;
  for (let i = 0; i < 180; i++) {
    try { await health(); ready = true; break; } catch { await delay(250); }
  }
  if (!ready) { console.error(docker('logs', api)); throw new Error('Isolated Django HTTP server did not start.'); }
  fixture = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
  assert.ok(fixture.run === run && fixture.database === database, 'Fixture manifest must belong to this run.');
  const networkInfo = JSON.parse(docker('network', 'inspect', network))[0]; assert.equal(networkInfo.Internal, true);
  assert.deepEqual(Object.keys(apiInfo.NetworkSettings.Networks), [network]);
  server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 5287, strictPort: true, proxy: { '/api': { target: backend, changeOrigin: true } } } });
  await server.listen(); browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE_PATH ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH } : { channel: 'msedge' }) });

  await check('Visa handover persists server actor/time, stays idempotent, and schedules one invitation', async () => {
    const page = await open('staff', '/admin/customers/' + fixture.handover_id);
    const panel = page.getByRole('region', { name: 'Penyerahan Visa Only' });
    await panel.getByText('Belum dikonfirmasi', { exact: true }).waitFor();
    assert.equal((await health()).handovers, 0);
    await panel.getByRole('button', { name: 'Konfirmasi Visa Sudah Diserahkan', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Catat Penyerahan', exact: true }).evaluate(button => { button.click(); button.click(); });
    await panel.getByText(fixture.actors.staff.name, { exact: true }).waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === 'Sudah dikonfirmasi');
    const saved = await request('/api/v1/jamaah/' + fixture.handover_id + '/visa-handover/', 'staff');
    assert.equal(saved.status, 200); assert.equal(saved.body.is_confirmed, true); assert.equal(saved.body.confirmed_by, fixture.actors.staff.id);
    assert.equal(await panel.locator('time').getAttribute('datetime'), saved.body.confirmed_at);
    await page.reload({ waitUntil: 'networkidle' }); await panel.getByText(fixture.actors.staff.name, { exact: true }).waitFor();
    const repeated = await request('/api/v1/jamaah/' + fixture.handover_id + '/visa-handover/', 'admin', 'POST', {});
    assert.deepEqual(repeated.body, saved.body);
    assert.equal((await health()).handovers, 1); assert.equal((await health()).invitations, 32);
    assert.equal(traffic.filter(req => req.path.endsWith('/visa-handover/') && req.method === 'POST').length, 1);
  });

  for (const service of ['full_package', 'visa_only']) await check(service + ': guest form resolves real snapshot and persists one response without identity/OTP', async () => {
    const token = fixture.public[service].token;
    const page = await open(null, '/pesan-dan-kesan#token=' + token, 320);
    await page.locator('#feedback-overall_rating').getByRole('radio', { name: '5 dari 5', exact: true }).check();
    await page.locator('#feedback-staff_rating').getByRole('radio', { name: '4 dari 5', exact: true }).check();
    await page.locator('#feedback-message').fill('HTTP pesan ' + service);
    await page.locator('#feedback-suggestion').fill('HTTP saran ' + service);
    await page.getByRole('radio', { name: 'Tidak, saya tidak bersedia', exact: true }).check();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.getByRole('button', { name: 'Kirim Pesan dan Kesan', exact: true }).evaluate(button => { button.click(); button.click(); });
    await page.getByRole('heading', { name: 'Masukan Anda sudah tersimpan', exact: true }).waitFor();
    const list = await request(internal + 'responses/?service_type=' + service + '&search=' + encodeURIComponent('HTTP pesan ' + service), 'staff');
    assert.equal(list.status, 200); assert.equal(list.body.pagination.count, 1);
    const saved = list.body.data[0]; assert.equal(saved.message, 'HTTP pesan ' + service); assert.equal(saved.allow_follow_up, false); assert.equal(saved.overall_rating, 5);
    const publicRequests = traffic.filter(req => req.path === '/api/v1/feedback/form/' || req.path === '/api/v1/feedback/responses/');
    assert.equal(publicRequests.filter(req => req.method === 'POST' && req.headers['x-feedback-token'] === token).length, 1);
    assert.ok(publicRequests.every(req => !req.headers.authorization && !req.url.includes(token) && !(req.payload || '').includes(token)), 'Bearer token must only travel in its header.');
    assert.equal(await page.locator('input[type=email],input[type=tel],input[type=password]').count(), 0);
    await page.reload({ waitUntil: 'networkidle' }); await page.getByRole('heading', { name: 'Undangan sudah digunakan', exact: true }).waitFor();
  });

  await check('real backend returns invalid, expired, and used token terminal states', async () => {
    for (const [token, title] of [['0'.repeat(64), 'Undangan tidak tersedia'], [fixture.expired_token, 'Undangan sudah kedaluwarsa'], [fixture.used_token, 'Undangan sudah digunakan']]) {
      const page = await open(null, '/pesan-dan-kesan#token=' + token);
      await page.getByRole('heading', { name: title, exact: true }).waitFor(); assert.equal(await page.getByRole('textbox').count(), 0);
    }
    const response = await fetch(backend + '/api/v1/feedback/responses/', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Feedback-Token': fixture.public.full_package.token }, body: JSON.stringify({ overall_rating: 5, staff_rating: 5, message: 'Duplicate', suggestion: '', allow_follow_up: false }) });
    assert.equal(response.status, 409); assert.equal((await body(response)).code, 'used_token'); assert.equal((await health()).responses, 3);
  });

  await check('Staff/Admin read the same real data; pagination, filtering, and summary match backend totals', async () => {
    const staff = await request(internal + 'invitations/', 'staff'), admin = await request(internal + 'invitations/', 'admin');
    assert.deepEqual(staff.body, admin.body); assert.equal(staff.body.pagination.count, 32); assert.equal(staff.body.pagination.num_pages, 2);
    const page = await open('admin', '/admin/feedback');
    await page.getByRole('link', { name: 'Go to next page', exact: true }).click(); await page.getByText('32 undangan · Halaman 2 dari 2', { exact: true }).waitFor();
    await search(page, 'HTTP Pagination'); await page.getByText('26 undangan · Halaman 1 dari 2', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Go to next page', exact: true }).click(); await page.getByText('26 undangan · Halaman 2 dari 2', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Reset Filter', exact: true }).click();
    await page.getByRole('tab', { name: 'Respons', exact: true }).click(); await page.getByText('3 respons · Halaman 1 dari 1', { exact: true }).waitFor();
    const stats = (await request(internal + 'summary/', 'admin')).body;
    assert.equal(stats.invitations_count, 32); assert.equal(stats.responses_count, 3); assert.equal(stats.unreviewed_count, 3);
    await page.getByRole('region', { name: 'Ringkasan Undangan', exact: true }).getByText('32', { exact: true }).waitFor();
    await search(page, 'no-matching-http-feedback'); await page.getByRole('heading', { name: 'Tidak ada hasil sesuai filter', exact: true }).waitFor();
  });

  await check('explicit review and append-only notes retain original answers and server actor/time after reload', async () => {
    const page = await open('staff', '/admin/feedback'); await page.getByRole('tab', { name: 'Respons', exact: true }).click(); await search(page, 'HTTP Used');
    await page.getByRole('button', { name: 'Buka detail respons HTTP Used', exact: true }).click();
    const dialog = page.getByRole('dialog'); await dialog.getByText('HTTP jawaban asli', { exact: true }).waitFor();
    const before = (await request(internal + 'responses/' + fixture.response_id + '/', 'staff')).body; assert.equal(before.reviewed_at, null);
    await dialog.getByRole('button', { name: 'Tandai Ditinjau', exact: true }).click(); await dialog.getByText('Respons sudah ditinjau.', { exact: true }).waitFor();
    await dialog.getByLabel('Catatan tindak lanjut', { exact: true }).fill('  HTTP catatan pertama  ');
    await dialog.getByRole('button', { name: 'Simpan Catatan', exact: true }).click(); await dialog.getByText('HTTP catatan pertama', { exact: true }).waitFor();
    const first = (await request(internal + 'responses/' + fixture.response_id + '/', 'admin')).body;
    assert.equal(first.reviewed_by, fixture.actors.staff.id); assert.equal(first.notes[0].author, fixture.actors.staff.id); assert.equal(first.notes[0].author_name, fixture.actors.staff.name);
    assert.ok(first.reviewed_at && first.notes[0].created_at); assert.equal(first.notes[0].body, 'HTTP catatan pertama');
    const second = await request(internal + 'responses/' + fixture.response_id + '/notes/', 'admin', 'POST', { body: 'HTTP catatan kedua' }); assert.equal(second.status, 201);
    await page.reload({ waitUntil: 'networkidle' }); await page.getByRole('tab', { name: 'Respons', exact: true }).click(); await search(page, 'HTTP Used');
    await page.getByRole('button', { name: 'Buka detail respons HTTP Used', exact: true }).click(); await page.getByRole('dialog').getByText('HTTP catatan kedua', { exact: true }).waitFor();
    const after = (await request(internal + 'responses/' + fixture.response_id + '/', 'staff')).body;
    for (const key of ['overall_rating', 'staff_rating', 'message', 'suggestion', 'allow_follow_up', 'submitted_at']) assert.deepEqual(after[key], before[key]);
    assert.equal(after.notes.length, 2); assert.equal(after.reviewed_at, first.reviewed_at); assert.equal((await health()).notes, 2);
  });

  await check('failed-only retry queues 202 once, keeps its fixed expiry, and never performs provider delivery', async () => {
    const before = (await request(internal + 'invitations/' + fixture.retry_id + '/', 'staff')).body;
    const page = await open('admin', '/admin/feedback'); await search(page, 'HTTP Retry');
    await page.getByRole('button', { name: 'Buka detail undangan HTTP Retry', exact: true }).click();
    const dialog = page.getByRole('dialog'); await dialog.getByRole('button', { name: 'Coba Ulang Pengiriman', exact: true }).click();
    await dialog.getByRole('button', { name: 'Jadwalkan Ulang', exact: true }).evaluate(button => { button.click(); button.click(); });
    await dialog.getByText('Undangan menunggu giliran pengiriman.', { exact: true }).waitFor(); await dialog.getByText('Menunggu pengiriman', { exact: true }).waitFor();
    const after = (await request(internal + 'invitations/' + fixture.retry_id + '/', 'admin')).body;
    assert.equal(after.delivery_status, 'pending'); assert.equal(after.expires_at, before.expires_at); assert.equal(after.delivery_attempts.length, 1);
    assert.equal(traffic.filter(req => req.path.endsWith('/retry/') && req.method === 'POST').length, 1);
    const repeat = await request(internal + 'invitations/' + fixture.retry_id + '/retry/', 'staff', 'POST', {}); assert.equal(repeat.status, 409);
    assert.equal((await health()).queued, 2); assert.equal((await health()).outbound_attempts, 0);
  });

  await check('guest internal access is denied and every frontend API response is attested to the isolated backend', async () => {
    for (const [suffix, method, data] of [['invitations/', 'GET'], ['responses/', 'GET'], ['summary/', 'GET'], ['responses/' + fixture.response_id + '/review/', 'POST', {}], ['responses/' + fixture.response_id + '/notes/', 'POST', { body: 'Unauthenticated' }], ['invitations/' + fixture.retry_id + '/retry/', 'POST', {}]]) {
      assert.equal((await request(internal + suffix, null, method, data)).status, 401);
    }
    const page = await open(null, '/admin/feedback'); await page.waitForURL(origin + '/admin/login');
    for (const response of responses) assert.ok(response.headers()['x-feedback-http-run'] === run, 'Frontend must never silently use the existing application server.');
    const secrets = [...Object.values(fixture.public).map(item => item.token), fixture.expired_token, fixture.used_token, ...Object.values(fixture.actors).map(actor => actor.token)];
    assert.ok(logs.every(log => secrets.every(secret => !log.includes(secret))), 'Browser logs must not expose bearer tokens.');
    assert.deepEqual(errors, []); assert.equal((await health()).outbound_attempts, 0);
  });
  console.log(`${passed}/${passed} real HTTP acceptance checks passed; outbound provider attempts: 0.`);
} finally {
  for (const context of contexts) await context.close().catch(() => {});
  await browser?.close(); await server?.close();
  for (const name of created.reverse()) { try { docker('rm', '-f', name); } catch { console.error('Could not remove owned test container: ' + name); process.exitCode = 1; } }
  if (networkCreated) { try { docker('network', 'rm', network); } catch { console.error('Could not remove owned test network: ' + network); process.exitCode = 1; } }
  const resolved = path.resolve(directory), tempRoot = path.resolve(tmpdir()) + path.sep;
  if (!resolved.startsWith(tempRoot) || !path.basename(resolved).startsWith('exit-feedback-http-')) throw new Error('Refusing unsafe temporary directory cleanup.');
  await rm(resolved, { recursive: true, force: true });
}

import assert from 'node:assert/strict';
import { test, beforeEach } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const storage = new Map();
const storageListeners = [];
globalThis.window = { addEventListener: (event, callback) => { if (event === 'storage') storageListeners.push(callback); } };
globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
const token = id => 'header.' + Buffer.from(JSON.stringify({ user_id: id, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url') + '.signature';
const account = { id: 10, username: 'staff-ten', email: 'ten@example.test', role: 'staff', is_active: true };
const runtime = { calls: [], success: [], get: async () => ({ data: account }), post: async () => ({ data: account }), patch: async () => ({ data: account }) };
globalThis.__accountFlowTest = runtime;
const bundle = await build({
  stdin: { contents: 'export { default as staffStore } from "./src/stores/staffStore"; export { useAuthStore as authStore } from "./src/stores/authStore";', resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, platform: 'node', format: 'esm',
  plugins: [{ name: 'isolated-http', setup(builder) {
    builder.onResolve({ filter: /services\/axios|utils\/handleError|react-toastify/ }, args => ({ path: args.path, namespace: 'test-boundary' }));
    builder.onLoad({ filter: /.*/, namespace: 'test-boundary' }, args => ({ contents: args.path.includes('axios')
      ? 'const api = Object.fromEntries(["get", "post", "patch", "delete"].map(method => [method, (...args) => { const rt = globalThis.__accountFlowTest; rt.calls.push({ method, url: args[0], data: args[1] }); return rt[method](...args); }])); export default api; export const publicApi = api;'
      : args.path.includes('handleError') ? 'export const handleApiError = () => {};'
        : 'export const toast = { success: msg => globalThis.__accountFlowTest.success.push(msg), error() {}, info() {} };', loader: 'js' }));
  } }],
});
const { staffStore, authStore } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const input = { username: 'staff-ten', email: 'ten@example.test', password: '', is_active: true };
test('format updates require the exact server confirmation; omission never pretends success', async () => {
  const result = await staffStore.getState().updateData({ ...input, id: 10, report_format: 'hotel' });
  assert.equal(runtime.calls.find(call => call.method === 'patch').data.report_format, 'hotel');
  assert.equal(result.ok, false);
  assert.ok(result.fieldErrors.report_format);
  runtime.patch = async () => ({ data: { ...account, report_format: 'hotel' } });
  const saved = await staffStore.getState().updateData({ ...input, id: 10, report_format: 'hotel' });
  assert.equal(saved.ok, true);
  assert.equal(saved.account.report_format, 'hotel');
  runtime.patch = async () => ({ data: { ...account, report_format: null } });
  assert.equal((await staffStore.getState().updateData({ ...input, id: 10, report_format: null })).ok, true);
});
function session(role = 'admin', id = 7) {
  const accessToken = token(id);
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('adminSession', JSON.stringify({ accessToken, role }));
  authStore.setState({ accessToken, role, userId: id, isError: false });
}
beforeEach(() => {
  session();
  staffStore.getState().resetDirectory();
  runtime.calls = []; runtime.success = [];
  runtime.get = async url => ({ data: url.endsWith('/me/') ? { ...account, id: authStore.getState().userId, role: authStore.getState().role } : account });
  runtime.post = async () => ({ data: account });
  runtime.patch = async () => ({ data: account });
});

test('create failures return field errors and do not show success', async () => {
  runtime.post = async () => { throw { response: { status: 400, data: { username: ['Username sudah digunakan.'] } } }; };
  const result = await staffStore.getState().createData({ ...input, password: 'fixture-password', role: 'staff' });
  assert.equal(result?.ok, false);
  assert.equal(result.fieldErrors.username, 'Username sudah digunakan.');
  assert.deepEqual(runtime.success, []);
});

function peerLogin() {
  const accessToken = token(99);
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('adminSession', JSON.stringify({ accessToken, role: 'staff' }));
}

test('a stale directory cannot request Admin data after a peer login', async () => {
  staffStore.setState({ directoryStaffs: [{ ...account, role: 'admin' }], staffs: [{ ...account, role: 'admin' }] });
  peerLogin();
  await staffStore.getState().getAllData();
  assert.equal(runtime.calls.length, 0);
  assert.equal(authStore.getState().role, 'staff');
  assert.deepEqual(staffStore.getState().staffs, []);
});

test('a stale form cannot send any mutation after a peer login', async () => {
  peerLogin();
  const result = await staffStore.getState().createData({ ...input, password: 'fixture-only', role: 'admin' });
  assert.equal(result.ok, false);
  assert.equal(result.sessionChanged, true);
  assert.equal(runtime.calls.filter(call => call.method === 'post' || call.method === 'patch').length, 0);
});

test('storage events clear the previous account cache and update the idle tab identity', () => {
  staffStore.setState({ staffs: [{ ...account, role: 'admin' }] });
  peerLogin();
  storageListeners.forEach(callback => callback({ key: 'adminSession' }));
  assert.equal(authStore.getState().userId, 99);
  assert.equal(authStore.getState().role, 'staff');
  assert.deepEqual(staffStore.getState().staffs, []);
  localStorage.removeItem('accessToken');
  localStorage.removeItem('adminSession');
  storageListeners.forEach(callback => callback({ key: 'adminSession' }));
  assert.equal(authStore.getState().accessToken, '');
});

test('direct detail/edit requests always fetch the target and never use a stale cache fallback', async () => {
  assert.equal(typeof staffStore.getState().getDataById, 'function');
  staffStore.setState({ staffs: [{ ...account, username: 'stale-cache' }] });
  const result = await staffStore.getState().getDataById(10);
  assert.equal(result.ok, true);
  assert.equal(result.account.username, 'staff-ten');
  assert.equal(runtime.calls[0].url, '/v1/accounts/users/10/');
});

test('Super Admin uses the account endpoint and Staff detail never sends a request', async () => {
  await staffStore.getState().createData({ ...input, password: 'fixture-password', role: 'staff' });
  assert.equal(runtime.calls.find(call => call.method === 'post').url, '/v1/accounts/users/');
  session('staff');
  runtime.calls = [];
  const denied = await staffStore.getState().getDataById(10);
  assert.equal(denied.ok, false);
  assert.equal(denied.status, 403);
  assert.equal(runtime.calls.length, 0);
});

test('credential validation normalizes identity and applies the current server role', async () => {
  session('admin', '7');
  staffStore.setState({ staffs: [account] });
  runtime.get = async () => ({ data: { ...account, id: 7, role: 'staff' } });
  assert.equal(await authStore.getState().checkCredential(), true);
  assert.equal(authStore.getState().userId, 7);
  assert.equal(authStore.getState().role, 'staff');
  assert.equal(runtime.calls.at(-1).url, '/v1/accounts/me/');
  assert.deepEqual(staffStore.getState().staffs, []);
});

test('revoked credentials remove the session and sensitive account cache', async () => {
  staffStore.setState({ staffs: [account] });
  runtime.get = async () => { throw { response: { status: 401 } }; };
  assert.equal(await authStore.getState().checkCredential(), false);
  assert.equal(authStore.getState().accessToken, '');
  assert.equal(localStorage.getItem('adminSession'), null);
  assert.deepEqual(staffStore.getState().staffs, []);
});

test('an old credential response cannot clear a newer login', async () => {
  let reject;
  runtime.get = () => new Promise((_, fail) => { reject = fail; });
  const checking = authStore.getState().checkCredential();
  session('staff', 99);
  reject({ response: { status: 401 } });
  assert.equal(await checking, false);
  assert.equal(authStore.getState().accessToken, token(99));
});

test('a login in another tab replaces local identity without erasing its persisted session', async () => {
  staffStore.setState({ staffs: [account] });
  const accessToken = token(99);
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('adminSession', JSON.stringify({ accessToken, role: 'staff' }));
  await authStore.getState().checkCredential();
  assert.equal(authStore.getState().accessToken, accessToken);
  assert.equal(authStore.getState().userId, 99);
  assert.equal(authStore.getState().role, 'staff');
  assert.equal(localStorage.getItem('accessToken'), accessToken);
  assert.deepEqual(staffStore.getState().staffs, []);
  assert.equal(await authStore.getState().checkCredential(), true);
});

async function assertPendingCheckPreservesOtherTab(fails) {
  let resolve, reject;
  runtime.get = () => new Promise((done, fail) => { resolve = done; reject = fail; });
  const checking = authStore.getState().checkCredential();
  const latest = token(99);
  localStorage.setItem('accessToken', latest);
  localStorage.setItem('adminSession', JSON.stringify({ accessToken: latest, role: 'staff' }));
  if (fails) reject({ response: { status: 401 } });
  else resolve({ data: { ...account, id: 7, role: 'admin' } });
  assert.equal(await checking, false);
  assert.equal(localStorage.getItem('accessToken'), latest);
  assert.equal(authStore.getState().accessToken, latest);
  assert.equal(authStore.getState().role, 'staff');
}

test('a late credential success cannot overwrite a login made in another tab', () => assertPendingCheckPreservesOtherTab(false));
test('a late credential failure cannot erase a login made in another tab', () => assertPendingCheckPreservesOtherTab(true));

test('same-token peer role changes are reconciled with the authoritative current account', async () => {
  const accessToken = authStore.getState().accessToken;
  localStorage.setItem('adminSession', JSON.stringify({ accessToken, role: 'staff' }));
  runtime.get = async () => ({ data: { ...account, id: 7, role: 'staff' } });
  assert.equal(await authStore.getState().checkCredential(), true);
  assert.equal(authStore.getState().role, 'staff');
});

async function assertOldSelfMutationPreservesPeer(disable) {
  let finish;
  runtime.patch = () => new Promise(resolve => { finish = resolve; });
  const pending = staffStore.getState().updateData({ ...input, id: 7, role: disable ? 'admin' : 'staff', is_active: !disable });
  const latest = token(99);
  localStorage.setItem('accessToken', latest);
  localStorage.setItem('adminSession', JSON.stringify({ accessToken: latest, role: 'staff' }));
  finish({ data: { ...account, id: 7, role: disable ? 'admin' : 'staff', is_active: !disable } });
  const result = await pending;
  assert.equal(result.ok, false);
  assert.equal(result.sessionChanged, true);
  assert.equal(localStorage.getItem('accessToken'), latest);
  assert.equal(JSON.parse(localStorage.getItem('adminSession')).accessToken, latest);
  assert.equal(authStore.getState().role, 'staff');
  assert.deepEqual(staffStore.getState().staffs, []);
}
test('a pending own downgrade cannot overwrite a peer login', () => assertOldSelfMutationPreservesPeer(false));
test('a pending own deactivation cannot remove a peer login', () => assertOldSelfMutationPreservesPeer(true));

test('password is required for create and empty edit password is omitted from PATCH', async () => {
  const missing = await staffStore.getState().createData({ ...input, role: 'staff' });
  assert.equal(missing?.ok, false);
  assert.equal(runtime.calls.length, 0);
  const saved = await staffStore.getState().updateData({ ...input, id: 10 });
  assert.equal(saved?.ok, true);
  const patch = runtime.calls.find(call => call.method === 'patch');
  assert.equal('password' in patch.data, false);
  assert.equal('id' in patch.data, false);
});

test('Staff cannot send an admin role or modify an Admin target', async () => {
  session('staff');
  const promoted = await staffStore.getState().createData({ ...input, password: 'fixture-password', role: 'admin' });
  assert.equal(promoted?.ok, false);
  assert.equal(runtime.calls.length, 0);
  staffStore.setState({ staffs: [{ ...account, role: 'admin' }] });
  const target = await staffStore.getState().updateData({ ...input, id: 10 });
  assert.equal(target?.ok, false);
  assert.equal(runtime.calls.filter(call => call.method === 'patch').length, 0);
});

test('Staff cannot list or mutate accounts even when the requested role is staff', async () => {
  session('staff');
  staffStore.setState({ staffs: [account] });
  const result = await staffStore.getState().updateData({ ...input, id: 10, role: 'staff' });
  assert.equal(result?.ok, false);
  assert.equal(result.status, 403);
  await staffStore.getState().getAllData();
  await staffStore.getState().createData({ ...input, password: 'fixture-only', role: 'staff' });
  await staffStore.getState().deleteData(10);
  await staffStore.getState().bulkUpdateData({ ids: [10], is_active: false });
  assert.equal(staffStore.getState().errorStatus, 403);
  assert.equal(runtime.calls.length, 0);
  assert.deepEqual(runtime.success, []);
});

test('Super Admin role requests must be confirmed by the response, not silently ignored', async () => {
  const ignored = await staffStore.getState().createData({ ...input, password: 'fixture-password', role: 'admin' });
  assert.equal(ignored?.ok, false);
  assert.match(ignored.message, /role/i);
  runtime.post = async () => ({ data: { ...account, role: 'admin' } });
  const saved = await staffStore.getState().createData({ ...input, password: 'fixture-password', role: 'admin' });
  assert.equal(saved?.ok, true);
  assert.equal(saved.account.role, 'admin');
});

test('a pending save cannot produce duplicate requests', async () => {
  const pendingResponses = [];
  runtime.post = () => new Promise(done => { pendingResponses.push(done); });
  const first = staffStore.getState().createData({ ...input, password: 'fixture-password' });
  const second = staffStore.getState().createData({ ...input, password: 'fixture-password' });
  const requests = runtime.calls.filter(call => call.method === 'post').length;
  pendingResponses.forEach(resolve => resolve({ data: account }));
  const [saved, duplicate] = await Promise.all([first, second]);
  assert.equal(requests, 1);
  assert.equal(duplicate?.ok, false);
  assert.equal(saved?.ok, true);
});

test('last-admin, 403, and 404 results remain failures with readable server messages', async () => {
  for (const [status, message] of [[400, 'Super Admin terakhir tidak dapat dinonaktifkan.'], [403, 'Akses ditolak.'], [404, 'Akun tidak ditemukan.']]) {
    runtime.patch = async () => { throw { response: { status, data: { detail: message } } }; };
    const result = await staffStore.getState().updateData({ ...input, id: 10, is_active: false });
    assert.equal(result?.ok, false);
    assert.equal(result.status, status);
    assert.match(result.message, new RegExp(message.replaceAll('.', '\\.')));
  }
  assert.deepEqual(runtime.success, []);
});

test('own role changes persist the server-confirmed session role and clear private caches', async () => {
  staffStore.setState({ staffs: [account] });
  runtime.patch = async () => ({ data: { ...account, id: 7, role: 'staff' } });
  const result = await staffStore.getState().updateData({ ...input, id: 7, role: 'staff' });
  assert.equal(result?.ok, true);
  assert.equal(authStore.getState().role, 'staff');
  assert.equal(JSON.parse(localStorage.getItem('adminSession')).role, 'staff');
  assert.deepEqual(staffStore.getState().staffs, []);
  await authStore.getState().checkCredential();
  assert.equal(authStore.getState().role, 'staff');
});

test('own deactivation clears the token, persisted session, and previous account data', async () => {
  runtime.patch = async () => ({ data: { ...account, id: 7, role: 'admin', is_active: false } });
  const result = await staffStore.getState().updateData({ ...input, id: 7, is_active: false });
  assert.equal(result?.ok, true);
  assert.equal(authStore.getState().accessToken, '');
  assert.equal(localStorage.getItem('adminSession'), null);
  assert.deepEqual(staffStore.getState().staffs, []);
});

test('a late mutation from an old session cannot populate the new session or show success', async () => {
  let resolve;
  runtime.post = () => new Promise(done => { resolve = done; });
  const pending = staffStore.getState().createData({ ...input, password: 'fixture-password' });
  session('staff', 99);
  resolve({ data: account });
  const result = await pending;
  assert.equal(result?.ok, false);
  assert.equal(result.sessionChanged, true);
  assert.deepEqual(staffStore.getState().staffs, []);
});

test('a directory refresh failure does not unlock an in-flight account save', async () => {
  const responses = [];
  runtime.post = () => new Promise(resolve => responses.push(resolve));
  const first = staffStore.getState().createData({ ...input, password: 'fixture-password' });
  runtime.get = async () => { throw { response: { status: 500 } }; };
  await staffStore.getState().getAllData();
  const second = staffStore.getState().createData({ ...input, password: 'fixture-password' });
  const requests = runtime.calls.filter(call => call.method === 'post').length;
  responses.forEach(resolve => resolve({ data: account }));
  await Promise.all([first, second]);
  assert.equal(requests, 1);
});

test('session persistence failure after own downgrade fails closed instead of retaining Admin access', async () => {
  runtime.patch = async () => ({ data: { ...account, id: 7, role: 'staff' } });
  const write = localStorage.setItem;
  localStorage.setItem = () => { throw new Error('Storage unavailable'); };
  try {
    await staffStore.getState().updateData({ ...input, id: 7, role: 'staff' });
    assert.equal(authStore.getState().accessToken, '');
    assert.equal(authStore.getState().role, null);
    assert.deepEqual(staffStore.getState().staffs, []);
  } finally { localStorage.setItem = write; }
});

test('create responses cannot change the existing authenticated account role', async () => {
  session('staff', 3);
  runtime.post = async () => ({ data: { ...account, id: 3, role: 'admin' } });
  const result = await staffStore.getState().createData({ ...input, password: 'fixture-password' });
  assert.equal(result.ok, false);
  assert.equal(authStore.getState().role, 'staff');
});

test('fresh own-account reads synchronize a revoked role and discard previous account cache', async () => {
  runtime.get = async () => ({ data: { ...account, id: 7, role: 'staff', password: 'never-cache' } });
  staffStore.setState({ staffs: [account] });
  const result = await staffStore.getState().getDataById(7);
  assert.equal(result.ok, true);
  assert.equal(authStore.getState().role, 'staff');
  assert.equal('password' in result.account, false);
  assert.deepEqual(staffStore.getState().staffs, []);
});

test('a same-session detail 404 cannot release the pending mutation lock', async () => {
  const responses = [];
  runtime.post = () => new Promise(resolve => responses.push(resolve));
  const first = staffStore.getState().createData({ ...input, password: 'fixture-password' });
  runtime.get = async () => { throw { response: { status: 404, data: { detail: 'Akun tidak ditemukan.' } } }; };
  const detail = await staffStore.getState().getDataById(999);
  assert.equal(detail.ok, false);
  const second = staffStore.getState().createData({ ...input, password: 'fixture-password' });
  const requests = runtime.calls.filter(call => call.method === 'post').length;
  responses.forEach(resolve => resolve({ data: account }));
  const [saved] = await Promise.all([first, second]);
  assert.equal(requests, 1);
  assert.equal(saved.ok, true);
});

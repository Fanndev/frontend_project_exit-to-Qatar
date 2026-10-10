import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const tokenFor = claims => `header.${Buffer.from(JSON.stringify({ user_id: 9, exp: Math.floor(Date.now() / 1000) + 3600, ...claims })).toString('base64url')}.signature`;

// Bundle the real store with an isolated HTTP boundary; no live accounts are changed.
const runtime = {
  token: tokenFor({ role: 'admin' }),
  role: 'admin',
  listeners: [],
  get: async () => ({ data: [] }),
};
globalThis.__staffDirectoryTest = runtime;
globalThis.localStorage = { getItem: key => key === 'accessToken' ? runtime.token : key === 'adminSession' ? JSON.stringify({ accessToken: runtime.token, role: runtime.role }) : null };
const bundle = await build({
  stdin: { contents: 'export { default } from "./src/stores/staffStore"; export * from "./src/utils/staffDirectory";', resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false,
  platform: 'node', format: 'esm',
  plugins: [{ name: 'http-boundary', setup(builder) {
    builder.onResolve({ filter: /services\/axios|stores\/authStore|\.\/authStore|utils\/handleError|react-toastify/ }, args => ({ path: args.path, namespace: 'test-boundary' }));
    builder.onLoad({ filter: /.*/, namespace: 'test-boundary' }, args => ({ contents:
      args.path.includes('authStore')
        ? 'export const useAuthStore = { getState: () => ({ accessToken: globalThis.__staffDirectoryTest.token, role: globalThis.__staffDirectoryTest.role, userId: 9, syncStoredSession: () => false, checkCredential: async () => true }), subscribe: fn => { globalThis.__staffDirectoryTest.listeners.push(fn); return () => {}; } };'
        : args.path.includes('axios')
          ? 'export default { get: (...args) => globalThis.__staffDirectoryTest.get(...args) };'
          : args.path.includes('handleError')
            ? 'export const handleApiError = () => {};'
            : 'export const toast = { success() {}, error() {} };', loader: 'js' }));
  } }],
});
const { default: store, readAccountSession, accountRoleLabel, canManageAccount } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const staff = { id: 1, username: 'staff-one', email: 'one@example.test', role: 'staff', is_active: true };

test('two application roles use exact labels; Django flags never grant account management', () => {
  assert.equal(accountRoleLabel('admin'), 'Super Admin');
  assert.equal(accountRoleLabel('staff'), 'Staff');
  assert.equal(readAccountSession(tokenFor({ role: 'admin' })).role, 'admin');
  assert.equal(readAccountSession(tokenFor({ is_superuser: true, is_staff: true })).role, null);
  assert.equal(readAccountSession(tokenFor({ role: 'owner' })).role, null);
  assert.equal(readAccountSession(tokenFor({ exp: 1 })), null);
  assert.equal(canManageAccount('admin', staff), true);
  assert.equal(canManageAccount('staff', staff), false);
  assert.equal(canManageAccount('admin', { ...staff, role: 'admin' }), true);
  assert.equal(canManageAccount('staff', { ...staff, role: 'admin' }), false);
  assert.equal(canManageAccount(null, staff), false);
});

test('server JWT string identity is normalized and invalid identities fail closed', () => {
  assert.equal(readAccountSession(tokenFor({ user_id: '9' })).userId, 9);
  for (const user_id of ['9x', '', '0', -1, null, '1.5']) assert.equal(readAccountSession(tokenFor({ user_id })), null);
});

test('loading clears previous totals instead of showing zero accounts', async () => {
  let resolve;
  runtime.get = () => new Promise(done => { resolve = done; });
  const loading = store.getState().getAllData();
  assert.equal(store.getState().isLoading, true);
  assert.equal(store.getState().count, null);
  assert.deepEqual(store.getState().staffs, []);
  resolve({ data: [] });
  await loading;
});

test('paginated results use API total, not current page length; combined query reaches HTTP', async () => {
  let request;
  runtime.get = async (url, options) => {
    request = { url, options };
    return { data: { data: [staff], pagination: { count: 51, num_pages: 3, next: '/api/v1/accounts/staff/?page=2', previous: null } } };
  };
  await store.getState().getAllData({ search: 'one', role: 'staff', status: 'active', page: 1 });
  assert.equal(store.getState().count, 51);
  assert.equal(store.getState().totalPages, 3);
  assert.equal(request.options.params.search, 'one');
  assert.equal(request.options.params.role, 'staff');
  assert.equal(request.options.params.is_active, 'true');
  assert.equal(request.options.params.page, 1);
});

test('403 clears old rows and totals; retry clears the previous error', async () => {
  runtime.get = async () => { throw { response: { status: 403, data: { detail: 'Forbidden' } } }; };
  await store.getState().getAllData();
  assert.deepEqual(store.getState().staffs, []);
  assert.equal(store.getState().count, null);
  assert.equal(store.getState().errorStatus, 403);
  runtime.get = async () => ({ data: [] });
  await store.getState().getAllData();
  assert.equal(store.getState().isError, false);
  assert.equal(store.getState().errorStatus, null);
  assert.equal(store.getState().count, 0);
});

test('unpaginated contract filters the full authorized response and paginates locally', async () => {
  const rows = Array.from({ length: 31 }, (_, index) => ({ ...staff, id: index + 1 }));
  runtime.get = async () => ({ data: [...rows, { ...staff, id: 99, role: 'admin' }] });
  await store.getState().getAllData({ search: 'one', role: 'staff', status: 'active', page: 2 });
  assert.equal(store.getState().count, 31);
  assert.equal(store.getState().directoryStaffs.length, 6);
  assert.equal(store.getState().totalPages, 2);
  assert.equal(store.getState().directoryStaffs[0].id, 26);
});

test('a late response cannot overwrite a newer filter result', async () => {
  let resolveOld;
  runtime.get = () => new Promise(resolve => { resolveOld = resolve; });
  const old = store.getState().getAllData({ search: 'old' });
  runtime.get = async () => ({ data: [{ ...staff, username: 'new' }] });
  await store.getState().getAllData({ search: 'new' });
  resolveOld({ data: [{ ...staff, username: 'old' }] });
  await old;
  assert.equal(store.getState().staffs[0].username, 'new');
});

test('a session change clears account data and rejects the previous session response', async () => {
  let resolveOld;
  runtime.get = () => new Promise(resolve => { resolveOld = resolve; });
  const pending = store.getState().getAllData();
  const previous = runtime.token;
  runtime.token = tokenFor({ role: 'staff' });
  runtime.listeners.forEach(listener => listener({ accessToken: runtime.token }, { accessToken: previous }));
  resolveOld({ data: [staff] });
  await pending;
  assert.deepEqual(store.getState().staffs, []);
  assert.equal(store.getState().count, null);
});

test('DRF pagination uses the supplied total and never filters a partial server page', async () => {
  runtime.get = async () => ({ data: { results: [staff], count: 102, next: '?page=2', previous: null } });
  await store.getState().getAllData({ search: 'server-match', role: 'all', status: 'all', page: 1 });
  assert.equal(store.getState().count, 102);
  assert.equal(store.getState().totalPages, 5);
  assert.deepEqual(store.getState().staffs, [staff]);
});

test('malformed responses are errors rather than successful empty lists', async () => {
  runtime.get = async () => ({ data: { results: [staff], next: '?page=2' } });
  await store.getState().getAllData();
  assert.equal(store.getState().isError, true);
  assert.equal(store.getState().count, null);
  runtime.get = async () => ({ data: { unexpected: [] } });
  await store.getState().getAllData();
  assert.equal(store.getState().isError, true);
  assert.equal(store.getState().count, null);
});

test('existing edit forms retain the full authorized account cache outside the filtered page', async () => {
  const rows = Array.from({ length: 31 }, (_, index) => ({ ...staff, id: index + 1, username: `staff-${index + 1}` }));
  runtime.get = async () => ({ data: rows });
  await store.getState().getAllData({ search: '', role: 'all', status: 'all', page: 1 });
  assert.equal(store.getState().staffs.find(row => row.id === 31)?.username, 'staff-31');
  await store.getState().getAllData({ search: 'staff-1', page: 1 });
  assert.equal(store.getState().staffs.find(row => row.id === 31)?.username, 'staff-31');
});

test('directory uses the login session role even when JWT has no role claim', async () => {
  store.getState().resetDirectory();
  runtime.token = tokenFor({});
  runtime.role = 'admin';
  runtime.get = async () => ({ data: [staff] });
  await store.getState().getAllData();
  assert.equal(store.getState().viewerRole, 'admin');
});

test('a role change with the same token clears both directory and edit caches', () => {
  const previousRole = runtime.role;
  runtime.role = 'staff';
  runtime.listeners.forEach(listener => listener({ accessToken: runtime.token, role: runtime.role }, { accessToken: runtime.token, role: previousRole }));
  assert.deepEqual(store.getState().directoryStaffs, []);
  assert.deepEqual(store.getState().staffs, []);
  assert.equal(store.getState().count, null);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const result = await build({ stdin: { contents: 'export * from "./src/utils/reportFormats"; export * from "./src/utils/staffAccountFlow"; export { availableFormats } from "./src/features/team-notes/report-editor/editorData";', resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, platform: 'node', format: 'esm' });
const model = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
const account = { id: 2, username: 'Hotel Staff', email: '', role: 'staff', is_active: true, report_format: 'hotel' };
test('account assignment is nullable, strictly validated and preserved without password', () => {
  assert.equal(model.parseAccountResponse({ ...account, password: 'never' }).report_format, 'hotel');
  assert.equal(model.parseAccountResponse({ ...account, report_format: null }).report_format, null);
  assert.equal('password' in model.parseAccountResponse({ ...account, password: 'never' }), false);
  assert.equal(model.parseAccountResponse({ ...account, report_format: 'visa' }).report_format, 'visa');
  assert.throws(() => model.parseAccountResponse({ ...account, report_format: 'unknown' }));
  assert.equal(model.parseAccountError({ response: { status: 400, data: { report_format: ['Format tidak valid.'] } } }).fieldErrors.report_format, 'Format tidak valid.');
});
test('editor identity is authoritative, active and bound to the authenticated account', () => {
  assert.equal(model.readReportIdentity(account, 2, 'staff').report_format, 'hotel');
  for (const data of [{ ...account, id: 3 }, { ...account, role: 'admin' }, { ...account, is_active: false }, { ...account, report_format: undefined }]) assert.throws(() => model.readReportIdentity(data, 2, 'staff'));
  assert.equal(model.readReportIdentity({ ...account, report_format: null }, 2, 'staff').report_format, null);
});
test('package grants do not select formats, account assignment and official Visa category do', () => {
  const pkg = { id: 12, is_archived: false, variants: [{ variant_type: 'full_package' }] };
  const grants = [{ package: 12, report_type: 'visa', is_active: true }];
  assert.deepEqual(model.availableFormats(pkg, grants, 'staff', 'hotel'), ['hotel']);
  assert.deepEqual(model.availableFormats(pkg, grants, 'staff', null), []);
  assert.deepEqual(model.availableFormats(pkg, [], 'staff', 'hotel'), []);
  assert.deepEqual(model.availableFormats(pkg, [], 'admin'), ['full_package', 'hotel', 'field_1', 'field_2']);
  assert.deepEqual(model.availableFormats({ ...pkg, package_type: 'visa_only' }, grants, 'staff', 'visa'), ['visa']);
});

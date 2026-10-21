import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const bundle = await build({
  entryPoints: ['src/features/admin-finance/adminFinance.ts'],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
});
const finance = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

test('admin finance displays only the stored currency and never converts', () => {
  assert.equal(finance.invoiceMoney({ currency: 'SAR' }, '1500.25'), 'SAR 1.500,25');
  assert.equal(finance.invoiceMoney({ currency: 'IDR' }, '1500.25'), 'Rp 1.500,25');
  assert.equal(finance.invoiceMoney({ currency: null }, '1500.25'), '1.500,25 (Mata uang belum terverifikasi)');
});

test('admin finance limits payment actions to the invoice currency', () => {
  assert.deepEqual(finance.allowedAdminPaymentMethods('SAR'), ['cash']);
  assert.deepEqual(finance.allowedAdminPaymentMethods('IDR'), ['manual_transfer']);
  assert.deepEqual(finance.allowedAdminPaymentMethods(null), []);
  assert.deepEqual(finance.currencyPayload({ currency: 'SAR' }, { action: 'approve' }), { action: 'approve', currency: 'SAR' });
  assert.equal(finance.currencyPayload({ currency: null }, { action: 'approve' }), null);
});

test('admin finance keeps invoice payment decimals exact', () => {
  assert.equal(finance.invoicePaid({ total_amount: '1000000.30', remaining_amount: '1000000.10' }), '0.20');
});

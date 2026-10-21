import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
const bundle = await build({
  entryPoints: ['src/features/admin-finance/reportFinance.ts'],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
});
const reports = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

const totals = {
  SAR: { value: '1500.25' },
  IDR: { value: '7200000' },
};

test('report values remain separate in their stored currencies', () => {
  assert.equal(reports.reportMoney(totals, 'SAR'), 'SAR 1.500,25');
  assert.equal(reports.reportMoney(totals, 'IDR'), 'Rp 7.200.000');
});

test('chart series selects one explicit currency without falling back to another', () => {
  assert.deepEqual(
    reports.reportChartData([
      { label: 'Oktober', by_currency: totals },
      { label: 'November', by_currency: { SAR: { value: '1.50' } } },
    ], 'SAR'),
    [
      { label: 'Oktober', value: 1500.25 },
      { label: 'November', value: 1.5 },
    ],
  );
  assert.deepEqual(
    reports.reportChartData([
      { label: 'Oktober', by_currency: totals },
      { label: 'November', by_currency: { SAR: { value: '1.50' } } },
    ], 'IDR'),
    [
      { label: 'Oktober', value: 7200000 },
      { label: 'November', value: null },
    ],
  );
});

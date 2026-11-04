import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardAmount, dashboardChartRows, dashboardPaymentRows, dashboardSummaryAmount } from '../src/pages/admin/sections/dashboardFinance.ts';

test('dashboard keeps SAR and IDR payment shares separate', () => {
  const response = { by_currency: {
    SAR: [{ method: 'cash', amount: '22050.00', percentage: 100 }],
    IDR: [{ method: 'Bank Transfer', amount: '41000000.00', percentage: 39.4 }],
  }, unresolved_count: 1 };
  assert.deepEqual(dashboardPaymentRows(response, 'SAR').map((row) => row.method), ['cash']);
  assert.deepEqual(dashboardPaymentRows(response, 'IDR').map((row) => row.method), ['Bank Transfer']);
  assert.deepEqual(dashboardPaymentRows({ by_currency: { SAR: null } }, 'SAR'), []);
});

test('dashboard reads per-currency revenue when the legacy combined value is null', () => {
  const money = { value: null, by_currency: { SAR: { value: '1800.00' }, IDR: { value: '181000000.00' } } };
  assert.equal(dashboardAmount(money, 'SAR'), 1800);
  assert.equal(dashboardAmount(money, 'IDR'), 181000000);
  assert.deepEqual(dashboardChartRows([{ label: 'Nov', ...money }], 'SAR'), [{ label: 'Nov', value: 1800 }]);
  assert.equal(dashboardAmount({ value: null }, 'IDR'), 0);
});

test('report summary uses the selected currency without combining currencies', () => {
  const summary = { highest_peak: null, average: null, total_period: null, by_currency: {
    SAR: { highest_peak: '55250.00', average: '25466.67', total_period: '152800.00' },
    IDR: { highest_peak: '124800000.00', average: '50000000.00', total_period: '300000000.00' },
  } };
  assert.equal(dashboardSummaryAmount(summary, 'highest_peak', 'SAR'), 55250);
  assert.equal(dashboardSummaryAmount(summary, 'total_period', 'IDR'), 300000000);
  assert.equal(dashboardSummaryAmount(null, 'average', 'IDR'), 0);
});

import { formatMoney } from '../../utils/currency';
import type { Currency } from '../../types/currency';

export type CurrencyTotals = Partial<Record<Currency, { value?: unknown }>>;

function reportValue(totals: CurrencyTotals | undefined, currency: Currency) {
  const value = totals?.[currency]?.value;
  if (typeof value === 'number' || (typeof value === 'string' && /^-?\d{1,13}(?:\.\d{1,2})?$/.test(value))) {
    return value;
  }
  return null;
}

export function reportMoney(totals: CurrencyTotals | undefined, currency: Currency) {
  return reportAmount(reportValue(totals, currency), currency);
}

export function reportAmount(value: unknown, currency: Currency) {
  const validValue = typeof value === 'number' || (typeof value === 'string' && /^-?\d{1,13}(?:\.\d{1,2})?$/.test(value))
    ? value
    : null;
  return formatMoney(validValue, currency);
}

export function reportChartData(
  rows: Array<{ label: string; by_currency?: CurrencyTotals }>,
  currency: Currency,
) {
  return rows.map((row) => {
    const value = reportValue(row.by_currency, currency);
    return { label: row.label, value: value === null ? null : Number(value) };
  });
}

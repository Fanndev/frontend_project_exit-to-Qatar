import { formatMoney, readCurrency } from '../../utils/currency';
import type { StoredCurrency } from '../../types/currency';

type CurrencyRecord = { currency?: unknown };

export function invoiceCurrency(record: CurrencyRecord): StoredCurrency {
  return readCurrency(record.currency);
}

export function invoiceMoney(record: CurrencyRecord, amount: number | string | null | undefined) {
  return formatMoney(amount, invoiceCurrency(record));
}

export function invoicePaid(record: { total_amount?: unknown; remaining_amount?: unknown }) {
  const minor = (value: unknown) => {
    if (typeof value !== 'string' || !/^\d{1,13}(?:\.\d{1,2})?$/.test(value)) return null;
    const [whole, fraction = ''] = value.split('.');
    return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  };
  const total = minor(record.total_amount);
  const remaining = minor(record.remaining_amount);
  if (total === null || remaining === null || remaining > total) return null;
  const value = total - remaining;
  return `${value / 100n}.${(value % 100n).toString().padStart(2, '0')}`;
}

export function allowedAdminPaymentMethods(currency: StoredCurrency) {
  if (currency === 'SAR') return ['cash'] as const;
  if (currency === 'IDR') return ['manual_transfer'] as const;
  return [] as const;
}

export function currencyPayload<T extends object>(record: CurrencyRecord, payload: T): (T & { currency: StoredCurrency }) | null {
  const currency = invoiceCurrency(record);
  return currency ? { ...payload, currency } : null;
}

import type { Invoice } from '../types/invoice';
import { readCurrency } from './currency';

export function moneyMinor(value: unknown): bigint | null {
  if (typeof value !== 'string' || !/^\d{1,13}(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
}

export function moneyDifference(total: unknown, remaining: unknown): string | null {
  const all = moneyMinor(total), left = moneyMinor(remaining);
  if (all === null || left === null || left > all) return null;
  const paid = all - left;
  return `${paid / 100n}.${String(paid % 100n).padStart(2, '0')}`;
}

export function registrationRate(variant: any, currency: unknown): string | null {
  const code = readCurrency(currency);
  const value = code ? variant?.[`price_${code.toLowerCase()}`] : null;
  return (moneyMinor(value) ?? 0n) > 0n ? value : null;
}

export function guestPaymentTypes(invoice: Invoice, serviceType?: string): ('full' | 'dp' | 'installment')[] {
  const remaining = moneyMinor(invoice.remaining_amount);
  if (!readCurrency(invoice.currency) || remaining === null || remaining <= 0n ||
    !['pending', 'dp_paid'].includes(invoice.status)) return [];
  if (serviceType === 'visa_only' || serviceType === 'reactivation_visa') return ['full'];
  const dp = moneyMinor(invoice.dp_amount);
  if (invoice.status === 'pending' && dp !== null && dp > 0n && dp <= remaining) return ['full', 'dp'];
  return invoice.status === 'dp_paid' ? ['full', 'installment'] : ['full'];
}

export function validateGuestPayment(invoice: Invoice, serviceType: string | undefined, type: string, amount?: unknown) {
  if (!guestPaymentTypes(invoice, serviceType).some(item => item === type)) throw Error('Jenis pembayaran tidak tersedia untuk invoice ini.');
  if (type === 'dp' && amount !== undefined) {
    const minor = moneyMinor(amount);
    const minimum = moneyMinor(invoice.dp_amount);
    const remaining = moneyMinor(invoice.remaining_amount);
    if (minor === null || minimum === null || remaining === null || minor < minimum || minor >= remaining)
      throw Error('Nominal DP khusus harus minimal sebesar DP invoice dan lebih kecil dari sisa tagihan.');
  }
  if (type === 'installment') {
    const minor = moneyMinor(amount);
    if (minor === null || minor <= 0n || minor > moneyMinor(invoice.remaining_amount)!) throw Error('Nominal cicilan tidak valid atau melebihi sisa tagihan.');
  }
}

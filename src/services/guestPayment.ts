import { useBookingStore } from '../stores/bookingStore';
import { readCurrency } from '../utils/currency';
import { validateGuestPayment } from '../utils/guestPayment';
import { publicApi } from './axios';

export function guestInvoice(invoiceNumber?: string, invoiceId?: number) {
  const context = useBookingStore.getState();
  const invoice = context.currentInvoice;
  if (!invoice || !context.currentJamaah?.id || !context.registrationToken ||
    (invoiceNumber !== undefined && invoice.invoice_number !== invoiceNumber) ||
    (invoiceId !== undefined && invoice.id !== invoiceId)) throw Error('Sesi pemilik invoice tidak tersedia. Hubungi operator untuk melanjutkan pembayaran.');
  const currency = readCurrency(invoice.currency);
  if (!currency) throw Error('Mata uang invoice belum terverifikasi. Hubungi operator.');
  return { invoice, currency, context, headers: { 'X-Registration-Token': context.registrationToken } };
}

let paymentPending = false;
export async function guestPaymentRequest(payload: { invoice_number?: string; invoice_id?: number; payment_type: string; payment_method?: string; amount?: unknown }, path: string, body: FormData | Record<string, unknown>) {
  const owner = guestInvoice(payload.invoice_number, payload.invoice_id);
  validateGuestPayment(owner.invoice, owner.context.currentJamaah?.service_type, payload.payment_type, payload.amount);
  const selection = path === '/v1/jamaah/payment/select/';
  if (payload.payment_type === 'installment' && (selection || path === '/v1/payment/qris-manual/')) throw Error('Cicilan hanya tersedia melalui unggah bukti transfer.');
  const allowed = selection
    ? owner.currency === 'SAR' ? ['cash', 'bayar_di_tempat'] : ['manual_transfer']
    : owner.currency === 'IDR' ? ['bank_transfer', 'manual_qris'] : [];
  if (!allowed.includes(payload.payment_method ?? 'bank_transfer')) throw Error('Metode pembayaran tidak tersedia untuk mata uang invoice ini.');
  if (paymentPending) throw Error('Pembayaran sedang diproses. Tunggu hasil permintaan sebelumnya.');
  if (body instanceof FormData) {
    body.set('currency', owner.currency);
    if (payload.payment_type !== 'installment' && payload.payment_type !== 'dp') body.delete('amount');
  } else {
    body.currency = owner.currency;
    if (payload.payment_type !== 'installment' && payload.payment_type !== 'dp') delete body.amount;
  }
  paymentPending = true;
  try {
    const response = await publicApi.post(path, body, { headers: owner.headers });
    if (owner.context.bookingVersion !== useBookingStore.getState().bookingVersion) return null;
    if (response.data?.status === false) throw Error(response.data.message || 'Pembayaran ditolak.');
    return response.data;
  } finally {
    paymentPending = false;
  }
}

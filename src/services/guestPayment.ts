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
  if (payload.payment_type === 'installment' && selection) throw Error('Cicilan hanya tersedia melalui unggah bukti transfer.');
  const allowed = selection
    ? owner.currency === 'SAR' ? ['cash', 'bayar_di_tempat'] : ['manual_transfer']
    : owner.currency === 'IDR' ? ['bank_transfer'] : [];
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

export interface GuestPaymentSessionStatus {
  status: 'pending' | 'dp_paid' | 'fully_paid' | 'cancelled';
  remaining_amount: string;
  total_amount?: string;
  dp_amount?: string | null;
  currency?: string;
  gateway_pending?: boolean;
  manual_payment?: {
    status: 'pending' | 'failed' | 'success';
    payment_method: 'bank_transfer' | 'cash' | 'bayar_di_tempat' | string;
    proof_uploaded?: boolean;
    rejection_reason?: string;
  } | null;
}

export async function fetchPaymentSessionStatus(invoiceNumber: string, token: string): Promise<GuestPaymentSessionStatus | null> {
  try {
    const response = await publicApi.get('/v1/guest/payment-session/', {
      params: { invoice_number: invoiceNumber },
      headers: { 'X-Registration-Token': token },
    });
    const data = response.data?.data ?? response.data;
    if (data && typeof data.status === 'string') {
      return data as GuestPaymentSessionStatus;
    }
    return null;
  } catch (error: any) {
    if (error?.response?.status === 401) {
      throw Error('SESSION_EXPIRED');
    }
    return null;
  }
}

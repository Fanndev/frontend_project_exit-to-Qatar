import api from '../../services/axios';
import { useAuthStore } from '../../stores/authStore';
import { readData, readPage, validDate, type TeamRole } from '../team-notes/teamData';
import { readReportDownload, reportDownloadError } from '../team-notes/reportDownloads';
import { financeQuery, readFinanceRow, type FinanceFilters, type FinanceRow } from './financeTransactions';
import { reportAmount } from '../team-notes/reportAmount';

export function paymentMoney(record: {currency?: unknown}, value: unknown) {
  const formatted = reportAmount(value);
  if (formatted === '—') return formatted;
  return record.currency === 'SAR' ? `SAR ${formatted}` : record.currency === 'IDR' ? `Rp ${formatted}` : `${formatted} (Mata uang belum terverifikasi)`;
}

export type PaymentFilters = Omit<FinanceFilters, 'source' | 'currency'> & {
  search?: string; source?: string; currency?: string; record_type?: string;
  invoice_status?: string; transaction_status?: string; inclusion_status?: string;
};
export const paymentFilterKeys = ['search', 'date_from', 'date_to', 'package_id', 'staff_id', 'source', 'currency', 'record_type', 'invoice_status', 'transaction_status', 'inclusion_status'] as const;
export type InvoiceMetadata = {
  id: number; invoice_number: string; currency: 'SAR' | 'IDR' | null; currency_status: 'known' | 'unresolved';
  total_amount: string; remaining_amount: string | null; status: string; due_date: string | null;
  created_at: string; updated_at: string; package: FinanceRow['package'];
};
export type PaymentRecord = Omit<FinanceRow, 'source' | 'direction' | 'amount' | 'status' | 'inclusion_status'> & {
  record_type: 'invoice' | 'payment' | 'field'; source: FinanceRow['source'] | 'invoice';
  direction: FinanceRow['direction'] | null; amount: string | null; transaction_status: string | null;
  inclusion_status: FinanceRow['inclusion_status'] | 'not_applicable';
  date_basis: 'invoice_created_at' | 'occurred_on'; date_timezone: 'UTC' | null;
  jamaah: { id: number; full_name: string } | null; invoice: InvoiceMetadata | null;
};
export type InvoicePayment = {
  id: number; amount: string; currency: 'SAR' | 'IDR' | null; payment_type: string; payment_method: string;
  status: string; reference: string | null; note: string | null; transfer_proof: string | null;
  created_at: string; verified_at?: string | null;
};
export type OperationalInvoice = Omit<InvoiceMetadata, 'currency_status' | 'package'> & {
  jamaah: number; jamaah_name: string; jamaah_ktp?: string; package_name?: string;
  dp_amount: string | null; payment_histories: InvoicePayment[];
};
const object = (v: unknown): Record<string, unknown> => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Data pembayaran tidak lengkap.');
  return v as Record<string, unknown>;
};
const text = (v: unknown): string => { if (typeof v !== 'string') throw new Error('Teks pembayaran tidak valid.'); return v; };
const id = (v: unknown): number => { if (!Number.isSafeInteger(v) || Number(v) < 1) throw new Error('ID pembayaran tidak valid.'); return v as number; };
const amount = (v: unknown): string => { const s = text(v); if (!/^-?\d+\.\d{2}$/.test(s)) throw new Error('Nominal pembayaran tidak valid.'); return s; };
const currency = (v: unknown): InvoiceMetadata['currency'] => { if (v !== null && v !== 'SAR' && v !== 'IDR') throw new Error('Mata uang tidak valid.'); return v; };
const identityPattern = /^(invoice:[1-9]\d*|payment:[1-9]\d*|field:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
function metadata(value: unknown): InvoiceMetadata {
  const v = object(value), cur = currency(v.currency);
  if (v.currency_status !== (cur === null ? 'unresolved' : 'known') || (v.due_date !== null && !validDate(text(v.due_date)))) throw new Error('Metadata invoice tidak valid.');
  const pkg = v.package === null ? null : object(v.package);
  return {id:id(v.id),invoice_number:text(v.invoice_number),currency:cur,currency_status:cur === null ? 'unresolved' : 'known',total_amount:amount(v.total_amount),remaining_amount:v.remaining_amount === null ? null : amount(v.remaining_amount),status:text(v.status),due_date:v.due_date as string | null,created_at:text(v.created_at),updated_at:text(v.updated_at),package:pkg ? {id:id(pkg.id),name:text(pkg.name)} : null};
}
export function readPaymentRecord(value: unknown): PaymentRecord {
  const v = object(value), identity = text(v.identity);
  if (!identityPattern.test(identity) || !['invoice','payment','field'].includes(String(v.record_type)) || !['UTC',null].includes(v.date_timezone as string | null)) throw new Error('Catatan pembayaran tidak valid.');
  const inv = v.invoice === null ? null : metadata(v.invoice), person = v.jamaah === null ? null : object(v.jamaah);
  const common = {date_basis:v.date_basis as PaymentRecord['date_basis'],date_timezone:v.date_timezone as PaymentRecord['date_timezone'],invoice:inv,jamaah:person ? {id:id(person.id),full_name:text(person.full_name)} : null};
  if (v.record_type === 'invoice') {
    if (!inv || !person || identity !== `invoice:${inv.id}` || v.invoice_id !== inv.id || v.source !== 'invoice' || v.kind !== 'invoice' || v.amount !== null || v.direction !== null || v.transaction_status !== null || v.payment_history_id !== null || v.staff !== null || !Array.isArray(v.origin_reports) || v.origin_reports.length || v.date_basis !== 'invoice_created_at' || !['not_applicable','unresolved'].includes(String(v.inclusion_status)) || !validDate(text(v.occurred_on)) || !Array.isArray(v.exclusion_reasons)) throw new Error('Tagihan tanpa transaksi tidak valid.');
    return {...common,identity,record_type:'invoice',source:'invoice',kind:'invoice',amount:null,direction:null,transaction_status:null,inclusion_status:v.inclusion_status as PaymentRecord['inclusion_status'],exclusion_reasons:v.exclusion_reasons.map(text),occurred_on:text(v.occurred_on),description:text(v.description),currency:currency(v.currency),staff:null,package:inv.package,origin_reports:[],invoice_id:inv.id,payment_history_id:null};
  }
  const parsed = readFinanceRow({...v,status:v.transaction_status});
  if (v.date_basis !== 'occurred_on' || (v.record_type === 'payment' ? v.source !== 'payment' || !inv || !person || inv.id !== parsed.invoice_id : v.source === 'payment' || inv !== null || person !== null)) throw new Error('Relasi catatan pembayaran tidak sesuai.');
  const {status, ...rest} = parsed;
  return {...rest,...common,record_type:v.record_type as 'payment' | 'field',transaction_status:status};
}
const options: Partial<Record<keyof PaymentFilters, readonly string[]>> = {
  source:['invoice','payment','field_1','field_2'],currency:['SAR','IDR','unresolved'],record_type:['invoice','payment','field'],
  invoice_status:['pending','dp_paid','fully_paid','cancelled','refunded'],transaction_status:['pending','success','failed','expired','refunded','cancelled','recorded'],inclusion_status:['included','pending','excluded','unresolved','not_applicable'],
};
export function paymentRecordsQuery(filters: PaymentFilters, role: TeamRole) {
  if (role !== 'admin' && filters.staff_id) throw new Error('Filter petugas hanya tersedia untuk Super Admin.');
  const common = financeQuery({page:filters.page,date_from:filters.date_from,date_to:filters.date_to,package_id:filters.package_id,staff_id:filters.staff_id});
  const result: Record<string,string | number> = {...common,page_size:10};
  if (filters.search?.trim()) result.search = filters.search.trim();
  for (const key of Object.keys(options) as (keyof typeof options)[]) {
    const value = filters[key];
    if (value) { if (!options[key]!.includes(String(value))) throw new Error('Filter pembayaran tidak valid.'); result[key] = value; }
  }
  return result;
}
// New list-only filters must never silently be sent to the existing aggregate API.
export function summaryFilters(filters: PaymentFilters): FinanceFilters {
  const result: FinanceFilters = {page:1};
  for (const key of ['date_from','date_to','package_id','staff_id'] as const) if (filters[key]) result[key] = filters[key];
  if (filters.source && filters.source !== 'invoice') result.source = filters.source;
  if (filters.currency && filters.currency !== 'unresolved') result.currency = filters.currency;
  return result;
}
export function createPaymentRecordsApi(token: string, role: TeamRole, signal: AbortSignal | (() => AbortSignal)) {
  const userId = useAuthStore.getState().userId;
  const currentSignal = () => typeof signal === 'function' ? signal() : signal;
  const active = () => !currentSignal().aborted && ['admin','staff'].includes(role) && useAuthStore.getState().accessToken === token && useAuthStore.getState().role === role && useAuthStore.getState().userId === userId;
  async function request(method: 'get' | 'patch' | 'post', url: string, params?: Record<string,string | number>, data?: unknown, binary = false) {
    if (!active()) throw new Error('Sesi berubah. Permintaan pembayaran dibatalkan.');
    const captured = currentSignal();
    const response = await api.request({method,url,params,data,signal:captured,headers:{Authorization:`Bearer ${token}`},...(binary ? {responseType:'blob' as const} : {})});
    if (captured.aborted || !active()) throw new Error('Sesi berubah. Data pembayaran dibatalkan.');
    return response;
  }
  return {
    active,
    signal: currentSignal,
    list: async (filters: PaymentFilters) => {
      const page = readPage((await request('get','/v1/admin/reports/payment-records/',paymentRecordsQuery(filters,role))).data,readPaymentRecord);
      if (page.items.length > 10) throw new Error('Halaman pembayaran melebihi 10 catatan.');
      return page;
    },
    detail: async (identity: string) => {
      if (!identityPattern.test(identity)) throw new Error('Identitas catatan tidak valid.');
      const row = readPaymentRecord(readData((await request('get',`/v1/admin/reports/payment-records/${identity}/`)).data));
      if (row.identity !== identity) throw new Error('Catatan tidak sesuai permintaan.');
      return row;
    },
    invoice: async (invoiceId: number): Promise<OperationalInvoice> => {
      const v = object((await request('get',`/v1/invoice/${id(invoiceId)}/`)).data);
      if (v.id !== invoiceId || !Array.isArray(v.payment_histories)) throw new Error('Detail invoice tidak sesuai permintaan.');
      return v as unknown as OperationalInvoice;
    },
    payment: async (paymentId: number, invoiceId: number) => {
      const v = object((await request('get',`/v1/payment/${id(paymentId)}/`)).data);
      if (v.id !== paymentId || v.invoice !== invoiceId) throw new Error('Pembayaran tidak sesuai invoice.');
      return v as unknown as InvoicePayment;
    },
    update: async (invoiceId: number, data: {due_date: string | null} | {status: string}) => request('patch',`/v1/invoice/${id(invoiceId)}/`,undefined,data),
    cancel: async (invoiceId: number) => request('patch',`/v1/invoice/${id(invoiceId)}/cancel/`),
    blacklist: async (invoiceId: number, reason: string) => request('post',`/v1/invoice/${id(invoiceId)}/blacklist/`,undefined,{reason}),
    pdf: async (invoiceId: number) => {
      try {
        const response = await request('get',`/v1/invoice/${id(invoiceId)}/download-pdf/`,undefined,undefined,true);
        if (response.status !== 200) throw {response};
        const file = await readReportDownload(response,'pdf');
        if (!active()) throw new Error('Sesi berubah. Unduhan dibatalkan.');
        return file;
      } catch (error) { throw new Error(await reportDownloadError(error)); }
    },
  };
}
export type PaymentRecordsApi = ReturnType<typeof createPaymentRecordsApi>;

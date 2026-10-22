import { moneyMinor, type Currency } from "./editorData";
import { validDate } from "../teamData";

export type FieldPayment = { id: number; amount: string; currency: Currency | null; status: string;
  payment_type: string; payment_method: string; created_at: string };
export type FieldInvoice = { id: number; invoice_number: string; jamaah_name: string; package_id: number;
  currency: Currency | null; remaining_amount: string; status: string; payment_histories: FieldPayment[] };
export type FieldCashBalance = { amount: string | null; known_amount: string; opening: { amount: string } | null;
  status: string; reasons: string[] };
export type FieldCashScope = { package_id: number; as_of: string; by_currency: Record<Currency, FieldCashBalance> };
export type FieldPaymentSource = { amount: string; currency: Currency | null; occurred_on: string; status: string };
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Data sumber keuangan tidak lengkap.");
  return value as Record<string, unknown>;
}
function text(value: unknown) {
  if (typeof value !== "string") throw new Error("Teks sumber keuangan tidak lengkap.");
  return value;
}
function id(value: unknown): number {
  if (!Number.isSafeInteger(value) || Number(value) < 1) throw new Error("Identitas sumber tidak valid.");
  return value as number;
}
function currency(value: unknown): Currency | null {
  if (value !== null && value !== "SAR" && value !== "IDR") throw new Error("Mata uang sumber tidak valid.");
  return value as Currency | null;
}
function amount(value: unknown, signed = false) {
  const result = text(value);
  moneyMinor(signed && result.startsWith("-") ? result.slice(1) : result);
  return result;
}
export function readFieldInvoice(value: unknown, packageId: number): FieldInvoice {
  const data = record(value);
  if (data.package_id !== packageId) throw new Error("Invoice tidak sesuai paket penugasan.");
  if (!Array.isArray(data.payment_histories)) throw new Error("Riwayat payment tidak lengkap.");
  return { id: id(data.id), invoice_number: text(data.invoice_number), jamaah_name: text(data.jamaah_name),
    package_id: packageId, currency: currency(data.currency), remaining_amount: amount(data.remaining_amount), status: text(data.status),
    payment_histories: data.payment_histories.map(value => {
      const row = record(value), created = text(row.created_at);
      if (!Number.isFinite(Date.parse(created))) throw new Error("Tanggal payment tidak valid.");
      return { id: id(row.id), amount: amount(row.amount), currency: currency(row.currency), status: text(row.status),
        payment_type: text(row.payment_type), payment_method: text(row.payment_method), created_at: created };
    }) };
}
export function readFieldCashScope(value: unknown, packageId: number, asOf: string): FieldCashScope {
  const data = record(value), balances = record(data.by_currency);
  if (data.package_id !== packageId || data.as_of !== asOf) throw new Error("Saldo kas tidak sesuai konteks laporan.");
  const read = (value: unknown): FieldCashBalance => {
    const row = record(value);
    if (!Array.isArray(row.reasons) || row.reasons.some(reason => typeof reason !== "string")) throw new Error("Cakupan kas tidak lengkap.");
    return { amount: row.amount === null ? null : amount(row.amount, true), known_amount: amount(row.known_amount, true),
      opening: row.opening === null ? null : { amount: amount(record(row.opening).amount) }, status: text(row.status), reasons: row.reasons as string[] };
  };
  return { package_id: packageId, as_of: asOf, by_currency: { SAR: read(balances.SAR), IDR: read(balances.IDR) } };
}
export function readFieldPaymentSource(value: unknown, packageId: number, invoiceId: number, paymentId: number): FieldPaymentSource {
  const row = record(value), occurred = text(row.occurred_on);
  if (row.identity !== `payment:${paymentId}` || row.invoice_id !== invoiceId || row.payment_history_id !== paymentId
    || record(row.package).id !== packageId || !validDate(occurred)) throw new Error("Sumber payment tidak sesuai invoice atau paket penugasan.");
  return { amount: amount(row.amount), currency: currency(row.currency), occurred_on: occurred, status: text(row.status) };
}

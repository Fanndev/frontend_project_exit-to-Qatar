import React from "react";
import { Banknote, CreditCard, QrCode } from "lucide-react";
import type { Customer } from "../../../../../types/customer";

export const PAYMENT_BADGE: Record<string, string> = {
  fully_paid: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  dp_paid: "bg-blue-100 text-blue-800 border border-blue-300",
  pending: "bg-amber-100 text-amber-800 border border-amber-300",
  cancelled: "bg-red-100 text-red-800 border border-red-300",
  refunded: "bg-purple-100 text-purple-800 border border-purple-300",
};

export function PaymentBadge({ value }: { value: string }) {
  const cls = PAYMENT_BADGE[value?.toLowerCase()] ?? "bg-gray-100 text-gray-700 border border-gray-300";
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${cls}`}>
      {value?.replace("_", " ").toUpperCase() || "PENDING"}
    </span>
  );
}

export function getCustomerPaymentMethod(item: Customer): string {
  if (item.payment_method) return String(item.payment_method).toLowerCase();
  if ((item as any).pending_payment_method) return String((item as any).pending_payment_method).toLowerCase();
  if ((item.invoice as any)?.payment_method) return String((item.invoice as any).payment_method).toLowerCase();
  if ((item.invoice as any)?.pending_payment_method) return String((item.invoice as any).pending_payment_method).toLowerCase();

  const histories = (item.invoice as any)?.payment_histories || (item as any).payment_histories;
  if (Array.isArray(histories) && histories.length > 0) {
    for (let i = histories.length - 1; i >= 0; i--) {
      if (histories[i]?.payment_method) {
        return String(histories[i].payment_method).toLowerCase();
      }
    }
  }
  return "";
}

export function isCashPaymentMethod(method: string): boolean {
  const m = (method || "").toLowerCase().trim();
  return (
    m === "cash" ||
    m === "bayar_di_tempat" ||
    m === "bayar_ditempat" ||
    m === "cash_sar" ||
    m.includes("bayar di tempat") ||
    m.includes("bayar ditempat") ||
    m.includes("tunai")
  );
}

export function renderPaymentMethodBadge(method: string) {
  const m = (method || "").toLowerCase().trim();
  if (!m) {
    return (
      <span className="text-[11px] text-gray-400 italic">
        Metode: Belum dipilih
      </span>
    );
  }

  if (m === "bayar_di_tempat" || m === "bayar_ditempat" || m.includes("bayar di tempat") || m.includes("bayar ditempat")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shadow-xs" title="Bayar tunai di lokasi keberangkatan bus">
        <Banknote className="w-3 h-3 text-amber-600 shrink-0" />
        Bayar di Tempat
      </span>
    );
  }

  if (m === "cash" || m === "cash_sar" || m.includes("tunai")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs" title="Pembayaran tunai di kantor / langsung">
        <Banknote className="w-3 h-3 text-emerald-600 shrink-0" />
        Cash (Tunai)
      </span>
    );
  }

  if (m === "bank_transfer" || m === "manual_transfer" || m.includes("transfer")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 shadow-xs" title="Transfer rekening bank">
        <CreditCard className="w-3 h-3 text-blue-600 shrink-0" />
        Transfer Bank
      </span>
    );
  }

  if (m.includes("qris")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 shadow-xs" title="QRIS">
        <QrCode className="w-3 h-3 text-purple-600 shrink-0" />
        QRIS
      </span>
    );
  }

  if (m === "midtrans_va" || m.includes("va") || m.includes("virtual")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-xs" title="Virtual Account">
        <CreditCard className="w-3 h-3 text-indigo-600 shrink-0" />
        Virtual Account
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-gray-50 text-gray-700 border border-gray-200">
      <CreditCard className="w-3 h-3 text-gray-500 shrink-0" />
      {m.replace(/_/g, " ").toUpperCase()}
    </span>
  );
}

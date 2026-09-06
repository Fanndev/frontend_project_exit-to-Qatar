/**
 * Centralized Currency & Exchange Rate Utility (SAR <-> IDR)
 */

export const DEFAULT_SAR_RATE = 4750; // 1 SAR = Rp 4.750 default

/**
 * Get active SAR to IDR exchange rate.
 * Priority: Passed custom rate > settings object > localStorage > DEFAULT_SAR_RATE (4750)
 */
export function getSarRate(settings?: Record<string, string> | null, customRate?: number | string): number {
  if (customRate !== undefined && customRate !== null && customRate !== "") {
    const num = typeof customRate === "number" ? customRate : parseFloat(customRate.toString().replace(/\D/g, ""));
    if (!isNaN(num) && num > 0) return num;
  }

  if (settings) {
    const fromSettings = settings.SAR_EXCHANGE_RATE || settings.KURS_SAR_TO_IDR || settings.SAR_RATE;
    if (fromSettings) {
      const num = parseFloat(fromSettings.replace(/\D/g, ""));
      if (!isNaN(num) && num > 0) return num;
    }
  }

  try {
    const stored = localStorage.getItem("SAR_EXCHANGE_RATE") || localStorage.getItem("KURS_SAR_TO_IDR");
    if (stored) {
      const num = parseFloat(stored.replace(/\D/g, ""));
      if (!isNaN(num) && num > 0) return num;
    }
  } catch {
    // ignore
  }

  return DEFAULT_SAR_RATE;
}

/**
 * Save SAR rate to localStorage for fast client-side caching
 */
export function setCachedSarRate(rate: number | string): void {
  try {
    const num = typeof rate === "number" ? rate : parseFloat(rate.toString().replace(/\D/g, ""));
    if (!isNaN(num) && num > 0) {
      localStorage.setItem("SAR_EXCHANGE_RATE", num.toString());
      localStorage.setItem("KURS_SAR_TO_IDR", num.toString());
    }
  } catch {
    // ignore
  }
}

/**
 * Convert IDR amount to SAR
 * Rounds up to the nearest 5 SAR for clean package and DP prices (e.g. Rp 7.5jt -> 1.580 SAR, Rp 1.5jt -> 320 SAR)
 */
export function convertIdrToSar(idrAmount: number, rate?: number): number {
  const activeRate = rate && rate > 0 ? rate : getSarRate();
  if (!idrAmount || idrAmount <= 0) return 0;
  const rawSar = idrAmount / activeRate;
  if (rawSar >= 50) {
    return Math.ceil(rawSar / 5) * 5;
  }
  return Math.round(rawSar);
}

/**
 * Convert SAR amount to IDR
 */
export function convertSarToIdr(sarAmount: number, rate?: number): number {
  const activeRate = rate && rate > 0 ? rate : getSarRate();
  if (!sarAmount || sarAmount <= 0) return 0;
  return Math.round(sarAmount * activeRate);
}

/**
 * Format IDR currency
 */
export function formatRupiah(val: number | string | null | undefined): string {
  const num = typeof val === "number" ? val : parseFloat(val || "0") || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Format SAR currency
 */
export function formatSar(val: number | string | null | undefined): string {
  const num = typeof val === "number" ? val : parseFloat(val || "0") || 0;
  return `SAR ${num.toLocaleString("id-ID")}`;
}

/**
 * Detect what currency was used/selected for payment
 * Returns "SAR" | "IDR" | "UNSPECIFIED"
 */
export function detectPaymentCurrency(itemOrInvoice: any): "SAR" | "IDR" | "UNSPECIFIED" {
  if (!itemOrInvoice) return "UNSPECIFIED";

  // Direct currency field
  const curr = (
    itemOrInvoice.payment_currency ||
    itemOrInvoice.currency ||
    itemOrInvoice.invoice?.payment_currency ||
    itemOrInvoice.invoice?.currency ||
    itemOrInvoice.invoice?.paid_currency ||
    itemOrInvoice.paid_currency ||
    ""
  ).toString().toUpperCase();

  if (curr === "SAR" || curr === "REAL" || curr === "RIYAL") return "SAR";
  if (curr === "IDR" || curr === "RUPIAH" || curr === "RP") return "IDR";

  // Check payment method
  const method = (
    itemOrInvoice.payment_method ||
    itemOrInvoice.invoice?.payment_method ||
    itemOrInvoice.pending_payment_method ||
    ""
  ).toString().toLowerCase();

  if (method === "cash_sar" || method === "bayar_di_tempat" || method === "cash" || method.includes("sar") || method.includes("real")) {
    return "SAR";
  }

  if (
    method === "bank_transfer" ||
    method === "manual_transfer" ||
    method === "manual_qris" ||
    method === "midtrans_qris" ||
    method === "midtrans_va" ||
    method === "payment_gateway" ||
    method.includes("transfer") ||
    method.includes("qris") ||
    method.includes("va")
  ) {
    return "IDR";
  }

  // Check note or proof remarks
  const note = (
    itemOrInvoice.note ||
    itemOrInvoice.invoice?.note ||
    itemOrInvoice.invoice_note ||
    ""
  ).toString().toUpperCase();

  if (note.includes("SAR") || note.includes("REAL")) return "SAR";
  if (note.includes("IDR") || note.includes("RUPIAH") || note.includes("TRANSFER")) return "IDR";

  return "UNSPECIFIED";
}

import type { Currency, StoredCurrency } from "../types/currency";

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
 * Rounds to clean numbers, preserving exact integers when converting back and forth
 */
export function convertIdrToSar(idrAmount: number, rate?: number): number {
  const activeRate = rate && rate > 0 ? rate : getSarRate();
  if (!idrAmount || idrAmount <= 0) return 0;
  const rawSar = idrAmount / activeRate;
  
  // If it's already an exact integer or close to it (e.g. 300 from 1.425.000 / 4750), keep it!
  if (Math.abs(rawSar - Math.round(rawSar)) < 0.05) {
    return Math.round(rawSar);
  }

  // Otherwise, round to nearest 5 SAR for clean package pricing
  if (rawSar >= 50) {
    return Math.round(rawSar / 5) * 5;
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

export function readCurrency(value: unknown): StoredCurrency {
  return value === "SAR" || value === "IDR" ? value : null;
}

export function formatMoney(
  value: number | string | null | undefined,
  currency: StoredCurrency | undefined,
): string {
  const raw = typeof value === "number" ? String(value) : value;
  // The API permits 13 integer digits and 2 decimals; never round malformed values.
  if (typeof raw !== "string" || !/^-?\d{1,13}(?:\.\d{1,2})?$/.test(raw)) return "—";
  const amount = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(Number(raw));
  const verifiedCurrency = readCurrency(currency);
  if (!verifiedCurrency) return `${amount} (Mata uang belum terverifikasi)`;
  return `${verifiedCurrency === "IDR" ? "Rp" : "SAR"} ${amount}`;
}

export function formatRupiah(value: number | string | null | undefined): string {
  return formatMoney(value, "IDR");
}

export function formatSar(value: number | string | null | undefined): string {
  return formatMoney(value, "SAR");
}

/**
 * Local storage key helpers for DP & Currency caching per invoice / jamaah
 */
export function getStoredDpInfo(itemOrInvoice: any) {
  if (!itemOrInvoice) return null;
  const invId =
    itemOrInvoice.invoice?.id ||
    itemOrInvoice.invoice_id ||
    (typeof itemOrInvoice.invoice === "number" || typeof itemOrInvoice.invoice === "string" ? itemOrInvoice.invoice : null) ||
    itemOrInvoice.id;
  const jamId = itemOrInvoice.id;

  try {
    const cur =
      (invId ? localStorage.getItem(`invoice_currency_${invId}`) : null) ||
      (jamId ? localStorage.getItem(`jamaah_currency_${jamId}`) : null);

    const dpSarStr =
      (invId ? localStorage.getItem(`invoice_dp_sar_${invId}`) : null) ||
      (jamId ? localStorage.getItem(`jamaah_dp_sar_${jamId}`) : null);

    const dpIdrStr =
      (invId ? localStorage.getItem(`invoice_dp_amount_${invId}`) : null) ||
      (jamId ? localStorage.getItem(`jamaah_dp_amount_${jamId}`) : null);

    const remIdrStr =
      (invId ? localStorage.getItem(`invoice_remaining_${invId}`) : null) ||
      (jamId ? localStorage.getItem(`jamaah_remaining_${jamId}`) : null);

    return {
      currency: cur === "SAR" || cur === "IDR" ? (cur as "SAR" | "IDR") : undefined,
      dpSar: dpSarStr ? parseFloat(dpSarStr) : undefined,
      dpAmount: dpIdrStr ? parseFloat(dpIdrStr) : undefined,
      remainingAmount: remIdrStr ? parseFloat(remIdrStr) : undefined,
    };
  } catch {
    return null;
  }
}

export function setStoredDpInfo(
  invoiceId: string | number | null | undefined,
  jamaahId: string | number | null | undefined,
  data: {
    currency?: "IDR" | "SAR";
    dpSar?: number;
    dpAmount?: number;
    remainingAmount?: number;
  }
) {
  try {
    const targets = [
      invoiceId ? `invoice_` : null,
      jamaahId ? `jamaah_` : null,
    ].filter(Boolean);

    if (invoiceId) {
      if (data.currency) localStorage.setItem(`invoice_currency_${invoiceId}`, data.currency);
      if (data.dpSar !== undefined) localStorage.setItem(`invoice_dp_sar_${invoiceId}`, String(data.dpSar));
      if (data.dpAmount !== undefined) localStorage.setItem(`invoice_dp_amount_${invoiceId}`, String(data.dpAmount));
      if (data.remainingAmount !== undefined) localStorage.setItem(`invoice_remaining_${invoiceId}`, String(data.remainingAmount));
    }

    if (jamaahId) {
      if (data.currency) localStorage.setItem(`jamaah_currency_${jamaahId}`, data.currency);
      if (data.dpSar !== undefined) localStorage.setItem(`jamaah_dp_sar_${jamaahId}`, String(data.dpSar));
      if (data.dpAmount !== undefined) localStorage.setItem(`jamaah_dp_amount_${jamaahId}`, String(data.dpAmount));
      if (data.remainingAmount !== undefined) localStorage.setItem(`jamaah_remaining_${jamaahId}`, String(data.remainingAmount));
    }
  } catch (e) {
    console.error("Failed to save DP cache to localStorage:", e);
  }
}

/**
 * Get exact SAR DP value (checks localStorage, payment histories, or converts)
 */
export function getExactDpSar(itemOrInvoice: any, dpAmount: number, sarRate?: number): number {
  const cached = getStoredDpInfo(itemOrInvoice);
  if (cached && typeof cached.dpSar === "number" && cached.dpSar > 0) {
    return cached.dpSar;
  }

  // Check payment histories for a note like "DP 300 SAR"
  const histories = itemOrInvoice?.payment_histories || itemOrInvoice?.invoice?.payment_histories || [];
  if (Array.isArray(histories) && histories.length > 0) {
    for (const h of histories) {
      const match = (h.note || "").match(/DP\s+(\d+(?:\.\d+)?)\s*SAR/i);
      if (match && match[1]) {
        const val = parseFloat(match[1]);
        if (!isNaN(val) && val > 0) return val;
      }
    }
  }

  return convertIdrToSar(dpAmount, sarRate);
}

export function detectPaymentCurrency(itemOrInvoice: unknown): Currency | "UNSPECIFIED" {
  if (!itemOrInvoice || typeof itemOrInvoice !== "object") return "UNSPECIFIED";
  const record = itemOrInvoice as { currency?: unknown; invoice?: { currency?: unknown } | null };
  // An explicit unresolved history must not inherit its invoice's currency.
  const currency = "currency" in record ? record.currency : record.invoice?.currency;
  return readCurrency(currency) ?? "UNSPECIFIED";
}

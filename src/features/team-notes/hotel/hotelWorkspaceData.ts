import { readData, readPage, validDate } from "../teamData";
import {
  readRental,
  readStay,
  type HotelRental,
  type HotelStay,
} from "./hotelData";

export const attentionLabels = {
  none: "Belum mulai",
  normal: "Normal",
  warning: "Peringatan",
  urgent: "Mendesak",
  ends_today: "Berakhir hari ini",
  expired: "Lewat periode",
} as const;
export const conditionLabels = {
  upcoming: "Belum mulai",
  ongoing: "Berlangsung",
  ends_today: "Berakhir hari ini",
  expired: "Lewat periode",
} as const;
export type Attention = keyof typeof attentionLabels;
export type Condition = keyof typeof conditionLabels;
export const attentionFilters = [
  "warning",
  "urgent",
  "ends_today",
  "expired",
] as const;
export const hotelFilterKeys = [
  "search",
  "hotel",
  "rental_from",
  "rental_to",
  "rental_condition",
  "stay_condition",
  "rental_attention",
  "stay_attention",
] as const;
type FilterKey = (typeof hotelFilterKeys)[number];
export type HotelFilters = Partial<Record<FilterKey, string>> & {
  page: number;
};
export type Period = {
  condition: Condition;
  attention_level: Attention;
  days_remaining: number;
};
export type MonitorRental = HotelRental &
  Period & {
    expired_rental_with_recorded_stays: boolean;
    review_label: string | null;
  };
export type MonitorStay = HotelStay &
  Period & {
    rental_id: number;
    room_id: number;
    hotel: string;
    number: string;
    rental_start_date: string;
    rental_end_date: string;
    placement_version: number;
    ends_after_rental: boolean;
  };
export type HotelSummary = {
  rooms_total: number;
  stays_total: number;
  rooms_needing_attention: number;
  stays_needing_attention: number;
  expired_rentals_with_recorded_stays: number;
  rooms_by_rental_attention: Record<Attention, number>;
  stays_by_attention: Record<Attention, number>;
};
export type HotelMeta = { reference_date: string; timezone: string };

export function hotelFilters(params: URLSearchParams): HotelFilters {
  const value: HotelFilters = { page: Number(params.get("hotel_page") || 1) };
  for (const key of hotelFilterKeys)
    if (params.get(`hotel_${key}`)) value[key] = params.get(`hotel_${key}`)!;
  return value;
}
export function changeHotelFilters(
  params: URLSearchParams,
  patch: Partial<HotelFilters>,
  reset = false,
) {
  const next = new URLSearchParams(params);
  if (reset) for (const key of hotelFilterKeys) next.delete(`hotel_${key}`);
  for (const [key, value] of Object.entries(patch)) {
    if (value) next.set(`hotel_${key}`, String(value));
    else next.delete(`hotel_${key}`);
  }
  next.set("hotel_page", String(patch.page || 1));
  next.delete("hotel_detail");
  next.set("tab", "hotel");
  return next;
}
export function hotelQuery(
  filters: HotelFilters,
  pagination = true,
): Record<string, string | number> {
  const query: Record<string, string | number> = {};
  for (const key of hotelFilterKeys) {
    const value = filters[key]?.trim();
    if (!value) continue;
    if (["search", "hotel"].includes(key) && [...value].length > 150)
      throw new Error("Pencarian/Hotel maksimal 150 karakter.");
    if (key === "rental_from" || key === "rental_to") {
      if (!validDate(value)) throw new Error("Filter tanggal tidak valid.");
    }
    if (key.endsWith("_condition") && !Object.hasOwn(conditionLabels, value))
      throw new Error("Kondisi Hotel tidak valid.");
    if (key.endsWith("_attention") && !Object.hasOwn(attentionLabels, value))
      throw new Error("Peringatan Hotel tidak valid.");
    query[key] = value;
  }
  if (
    filters.rental_from &&
    filters.rental_to &&
    filters.rental_from > filters.rental_to
  )
    throw new Error("Tanggal akhir filter tidak boleh sebelum tanggal awal.");
  if (pagination) {
    if (!Number.isSafeInteger(filters.page) || filters.page < 1)
      throw new Error("Halaman Hotel tidak valid.");
    query.page = filters.page;
    query.page_size = 12;
  }
  return query;
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Data Hotel dari layanan tidak valid.");
  return value as Record<string, unknown>;
}
function number(value: unknown, min = 0) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min)
    throw new Error("Angka Hotel dari layanan tidak valid.");
  return value;
}
function text(value: unknown) {
  if (typeof value !== "string")
    throw new Error("Teks Hotel dari layanan tidak valid.");
  return value;
}
function day(value: unknown) {
  const result = text(value);
  if (!validDate(result))
    throw new Error("Tanggal Hotel dari layanan tidak valid.");
  return result;
}
function bool(value: unknown) {
  if (typeof value !== "boolean")
    throw new Error("Status Hotel dari layanan tidak valid.");
  return value;
}
export function hotelMeta(value: unknown): HotelMeta {
  const d = record(value);
  if (d.timezone !== "Asia/Riyadh")
    throw new Error("Zona waktu Hotel dari layanan tidak valid.");
  return { reference_date: day(d.reference_date), timezone: d.timezone };
}
function period(d: Record<string, unknown>): Period {
  if (
    !Object.hasOwn(conditionLabels, text(d.condition)) ||
    !Object.hasOwn(attentionLabels, text(d.attention_level))
  )
    throw new Error("Status periode Hotel dari layanan tidak valid.");
  return {
    condition: d.condition as Condition,
    attention_level: d.attention_level as Attention,
    days_remaining: number(d.days_remaining, Number.MIN_SAFE_INTEGER),
  };
}
export function readMonitorRental(value: unknown): MonitorRental {
  const d = record(value);
  return {
    ...readRental(d),
    ...period(d),
    expired_rental_with_recorded_stays: bool(
      d.expired_rental_with_recorded_stays,
    ),
    review_label: d.review_label === null ? null : text(d.review_label),
  };
}
export function readMonitorStay(value: unknown): MonitorStay {
  const d = record(value);
  return {
    ...readStay(d),
    ...period(d),
    rental_id: number(d.rental_id, 1),
    room_id: number(d.room_id, 1),
    hotel: text(d.hotel),
    number: text(d.number),
    rental_start_date: day(d.rental_start_date),
    rental_end_date: day(d.rental_end_date),
    placement_version: number(d.placement_version),
    ends_after_rental: bool(d.ends_after_rental),
  };
}
export function readHotelPage<T>(value: unknown, parse: (v: unknown) => T) {
  return { ...readPage(value, parse), ...hotelMeta(value) };
}
export function readHotelSummary(value: unknown) {
  const d = record(readData(value));
  const data = {} as HotelSummary;
  for (const key of [
    "rooms_total",
    "stays_total",
    "rooms_needing_attention",
    "stays_needing_attention",
    "expired_rentals_with_recorded_stays",
  ] as const)
    data[key] = number(d[key]);
  for (const key of [
    "rooms_by_rental_attention",
    "stays_by_attention",
  ] as const) {
    const input = record(d[key]);
    data[key] = {} as Record<Attention, number>;
    for (const level of Object.keys(attentionLabels) as Attention[])
      data[key][level] = number(input[level]);
  }
  return { data, ...hotelMeta(value) };
}
export function readHotelOptions(value: unknown) {
  const d = record(readData(value));
  if (!Array.isArray(d.hotels))
    throw new Error("Pilihan Hotel dari layanan tidak valid.");
  return d.hotels.map(text);
}
export function hotelStatus(
  period: Pick<Period, "attention_level" | "days_remaining"> & {
    expired_rental_with_recorded_stays?: boolean;
  },
) {
  if (period.expired_rental_with_recorded_stays)
    return {
      label: "Sewa berakhir · masih tercatat penghuni",
      tone: "danger" as const,
    };
  return {
    label: attentionLabels[period.attention_level],
    tone:
      period.attention_level === "warning"
        ? ("warning" as const)
        : ["urgent", "ends_today", "expired"].includes(period.attention_level)
          ? ("danger" as const)
          : ("neutral" as const),
  };
}
export function hotelTransferInput(
  stay: Pick<MonitorStay, "rental_id" | "room_id" | "placement_version">,
  target: Pick<MonitorRental, "id" | "room_id">,
  requestId: string,
) {
  if (stay.room_id === target.room_id)
    throw new Error("Kamar tujuan harus berbeda dari kamar asal.");
  number(stay.rental_id, 1);
  number(target.id, 1);
  number(stay.placement_version);
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(requestId))
    throw new Error("Identitas permintaan pindah tidak valid.");
  return {
    source_rental_id: stay.rental_id,
    target_rental_id: target.id,
    expected_version: stay.placement_version,
    request_id: requestId,
  };
}

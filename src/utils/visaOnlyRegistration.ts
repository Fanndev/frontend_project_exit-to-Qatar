import type {
  VisaOnlyDraft,
  VisaOnlyRegistrationRequest,
  VisaOnlyVariant,
} from "../types/visaOnlyRegistration";
import { moneyMinor, registrationRate } from "./guestPayment";
import { readCurrency } from "./currency";

export class VisaRegistrationError extends Error {
  fieldErrors: Record<string, string>;
  constructor(fieldErrors: Record<string, string>) {
    super("Periksa isian yang ditandai.");
    this.fieldErrors = fieldErrors;
  }
}
const fail = (field: string, message: string): never => {
  throw new VisaRegistrationError({ [field]: message });
};
const pad = (value: number) => String(value).padStart(2, "0");
function localParts(instant: number, zone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}:${values.second}`;
}
function validDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export function validFlightTimezone(zone: string) {
  // Intl also accepts ambiguous aliases such as CST; only named IANA regions/UTC are offered.
  if (zone !== "UTC" && !/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+$/.test(zone))
    return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone }).format();
    return true;
  } catch {
    return false;
  }
}
function resolveWallTime(local: string, zone: string, field: string) {
  if (!validFlightTimezone(zone))
    fail(
      "flight_timezone",
      "Gunakan zona waktu IANA yang valid, misalnya Asia/Jakarta.",
    );
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(local) ||
    !validDate(local.slice(0, 10))
  )
    fail(field, "Tanggal dan jam tidak valid.");
  const wall = local.length === 16 ? local + ":00" : local;
  const guess = Date.parse(wall + "Z");
  if (!Number.isFinite(guess)) fail(field, "Tanggal dan jam tidak valid.");
  const offsets = new Set<number>();
  // Gather both sides of any timezone transition; never use the browser's local zone.
  for (let hours = -36; hours <= 36; hours += 6) {
    const sample = guess + hours * 3600000;
    offsets.add(Date.parse(localParts(sample, zone) + "Z") - sample);
  }
  const candidates = [...offsets]
    .map((offset) => ({ instant: guess - offset, offset }))
    .filter((item) => localParts(item.instant, zone) === wall);
  if (candidates.length !== 1)
    fail(
      field,
      "Jam ini ambigu atau tidak tersedia karena perubahan zona waktu. Pilih jam lain.",
    );
  return { ...candidates[0], wall };
}
export function flightDepartureISO(local: string, zone: string) {
  const { wall, offset } = resolveWallTime(
    local,
    zone,
    "visa_flight_departure_at",
  );
  const minutes = Math.abs(offset / 60000);
  return `${wall}${offset >= 0 ? "+" : "-"}${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}
export function visaOnlyQuote(
  variant: VisaOnlyVariant | null,
  currency: unknown,
  hotel: boolean,
) {
  const code = readCurrency(currency);
  const base = registrationRate(variant, code);
  if (!code || !base)
    return fail(
      "currency",
      "Pilih mata uang dengan tarif varian yang tersedia.",
    );
  const hotelValue =
    variant?.[
      `hotel_aziziyyah_price_${code.toLowerCase()}` as
        | "hotel_aziziyyah_price_sar"
        | "hotel_aziziyyah_price_idr"
    ];
  if (hotel && (moneyMinor(hotelValue) ?? 0n) <= 0n)
    return fail(
      "include_hotel_aziziyyah",
      `Tarif Hotel Aziziyyah ${code} belum tersedia. Pilih tanpa hotel atau mata uang lain.`,
    );
  const extra = hotel ? hotelValue! : "0.00";
  const total = moneyMinor(base)! + moneyMinor(extra)!;
  if (total > 999999999999999n)
    return fail(
      "include_hotel_aziziyyah",
      "Total harga melebihi kapasitas nominal invoice.",
    );
  return {
    base,
    hotel: extra,
    total: `${total / 100n}.${String(total % 100n).padStart(2, "0")}`,
  };
}

export interface VisaOnlyPackageAvailability {
  id: number;
  is_active: boolean;
  is_open?: boolean;
  package_type?: string;
  package_stage?: string;
  is_archived?: boolean;
  is_registration_closed?: boolean;
}

export function availableVisaOnlyPackage(pkg: VisaOnlyPackageAvailability) {
  return (
    pkg.id > 0 &&
    pkg.is_active &&
    pkg.is_open !== false &&
    !pkg.is_archived &&
    !pkg.is_registration_closed &&
    (!pkg.package_type || pkg.package_type === "visa_only") &&
    (!pkg.package_stage || pkg.package_stage === "preparation")
  );
}

export const visaOnlyFieldStep = (key: string) =>
  [
    "package",
    "variant",
    "currency",
    "ktp_number",
    "include_hotel_aziziyyah",
  ].includes(key)
    ? 1
    : [
          "full_name",
          "gender",
          "phone",
          "email",
          "place_of_birth",
          "date_of_birth",
          "passport_number",
          "passport_expiry_date",
          "passport_photo",
        ].includes(key)
      ? 2
      : 3;

export function mergeVisaPassportIdentity(
  current: VisaOnlyDraft,
  snapshot: VisaOnlyDraft,
  found: Record<string, unknown>,
): VisaOnlyDraft {
  const passport = (value: string) => value.replace(/\s+/g, "").toUpperCase();
  if (
    passport(current.passport_number) !== passport(snapshot.passport_number) ||
    typeof found.passport_number !== "string" ||
    passport(found.passport_number) !== passport(snapshot.passport_number)
  )
    return current;
  const next = { ...current };
  for (const field of [
    "full_name",
    "phone",
    "email",
    "date_of_birth",
    "place_of_birth",
    "passport_expiry_date",
  ] as const) {
    const value = found[field];
    if (
      !current[field] &&
      current[field] === snapshot[field] &&
      typeof value === "string"
    )
      next[field] = value;
  }
  if (!current.gender && current.gender === snapshot.gender) {
    if (found.gender === "male" || found.gender === "L") next.gender = "male";
    if (found.gender === "female" || found.gender === "P")
      next.gender = "female";
  }
  return next;
}
export async function validateVisaFile(
  file: File | null,
  field: "passport_photo" | "flight_ticket",
) {
  const photo = field === "passport_photo";
  if (!file || !file.size)
    return fail(
      field,
      photo ? "Foto paspor wajib diunggah." : "Tiket PDF wajib diunggah.",
    );
  if (file.size > (photo ? 5 : 10) * 1024 * 1024)
    return fail(
      field,
      photo ? "Foto paspor maksimal 5 MB." : "Tiket PDF maksimal 10 MB.",
    );
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (photo) {
    const jpeg =
      file.type === "image/jpeg" &&
      head[0] === 255 &&
      head[1] === 216 &&
      head[2] === 255;
    const png =
      file.type === "image/png" &&
      [137, 80, 78, 71, 13, 10, 26, 10].every(
        (value, index) => head[index] === value,
      );
    if (!jpeg && !png)
      return fail(
        field,
        "Paspor wajib berupa gambar JPG/PNG yang valid, maksimal 5 MB.",
      );
  } else {
    const trailer = await file.slice(Math.max(0, file.size - 1024)).text();
    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf") ||
      new TextDecoder().decode(head.slice(0, 5)) !== "%PDF-" ||
      !trailer.includes("%%EOF")
    )
      return fail(field, "Tiket wajib berupa PDF yang valid, maksimal 10 MB.");
  }
}
export async function prepareVisaOnlyRegistration(
  draft: VisaOnlyDraft,
  pkg: VisaOnlyPackageAvailability,
  variant: VisaOnlyVariant | null,
  now = new Date(),
): Promise<VisaOnlyRegistrationRequest> {
  const errors: Record<string, string> = {};
  if (!availableVisaOnlyPackage(pkg) || pkg.id !== draft.package)
    errors.package = "Pendaftaran paket tidak tersedia.";
  if (
    !variant ||
    variant.id !== draft.variant ||
    !variant.is_active ||
    variant.variant_type !== "visa_only" ||
    (variant.package !== undefined && variant.package !== pkg.id)
  )
    errors.variant = "Pilih varian Visa Only aktif dari paket ini.";
  else if (![9, 12, 16, 30, 60, 90].includes(variant.duration_days ?? 0))
    errors.variant = "Durasi varian belum dikonfigurasi. Hubungi operator.";
  for (const key of [
    "full_name",
    "phone",
    "passport_number",
    "place_of_birth",
    "flight_number",
    "flight_origin",
    "flight_destination",
  ] as const)
    if (!draft[key].trim()) errors[key] = "Wajib diisi.";
  const limits = {
    full_name: 200,
    phone: 20,
    email: 254,
    passport_number: 20,
    place_of_birth: 100,
  } as const;
  for (const key of Object.keys(limits) as (keyof typeof limits)[])
    if (draft[key].trim().length > limits[key])
      errors[key] = `Maksimal ${limits[key]} karakter.`;
  if (!/^\d{16}$/.test(draft.ktp_number))
    errors.ktp_number = "NIK harus 16 digit sesuai KTP.";
  if (!["male", "female"].includes(draft.gender))
    errors.gender = "Pilih jenis kelamin.";
  if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email))
    errors.email = "Alamat email tidak valid.";
  if (draft.flight_number.length > 30)
    errors.flight_number = "Nomor penerbangan maksimal 30 karakter.";
  for (const key of ["flight_origin", "flight_destination"] as const)
    if (draft[key].length > 100) errors[key] = "Maksimal 100 karakter.";
  try {
    visaOnlyQuote(variant, draft.currency, draft.include_hotel_aziziyyah);
  } catch (e) {
    Object.assign(errors, (e as VisaRegistrationError).fieldErrors);
  }
  const today = localParts(
    now.getTime(),
    validFlightTimezone(draft.flight_timezone) ? draft.flight_timezone : "UTC",
  ).slice(0, 10);
  if (!validDate(draft.date_of_birth) || draft.date_of_birth > today)
    errors.date_of_birth = "Tanggal lahir tidak valid.";
  else {
    const age =
      Number(today.slice(0, 4)) -
      Number(draft.date_of_birth.slice(0, 4)) -
      (today.slice(5) < draft.date_of_birth.slice(5) ? 1 : 0);
    if (age > 50)
      errors.date_of_birth = "Batas usia pendaftaran adalah 50 tahun.";
  }
  if (
    !validDate(draft.passport_expiry_date) ||
    draft.passport_expiry_date < draft.flight_local_departure.slice(0, 10)
  )
    errors.passport_expiry_date =
      "Paspor harus masih berlaku pada tanggal penerbangan.";
  if (
    !validDate(draft.visa_application_date) ||
    draft.visa_application_date < today
  )
    errors.visa_application_date =
      "Tanggal pengajuan tidak boleh sebelum tanggal submit di zona waktu penerbangan.";
  if (!draft.flight_local_departure)
    errors.visa_flight_departure_at =
      "Tanggal dan jam keberangkatan wajib diisi.";
  let departure = "";
  try {
    departure = flightDepartureISO(
      draft.flight_local_departure,
      draft.flight_timezone,
    );
    const localNow = localParts(now.getTime(), draft.flight_timezone);
    const today = localNow.slice(0, 10);
    if (
      !validDate(draft.visa_application_date) ||
      draft.visa_application_date < today
    )
      errors.visa_application_date =
        "Tanggal pengajuan tidak boleh sebelum tanggal submit di zona waktu penerbangan.";
    else {
      // Backend combines application date with the receipt clock, not midnight.
      const application =
        resolveWallTime(
          `${draft.visa_application_date}T${localNow.slice(11)}`,
          draft.flight_timezone,
          "visa_application_date",
        ).instant + now.getUTCMilliseconds();
      if (
        Date.parse(departure) <
        Math.max(application, now.getTime()) + 120 * 3600000
      )
        errors.visa_flight_departure_at =
          "Pengajuan wajib minimal genap 120 jam sebelum terbang; fast track tidak tersedia.";
    }
  } catch (e) {
    Object.assign(errors, (e as VisaRegistrationError).fieldErrors);
  }
  for (const field of ["passport_photo", "flight_ticket"] as const)
    try {
      await validateVisaFile(draft[field], field);
    } catch (e) {
      Object.assign(errors, (e as VisaRegistrationError).fieldErrors);
    }
  if (Object.keys(errors).length) throw new VisaRegistrationError(errors);
  // Explicit allowlist: never spread a general registration object into the request.
  return {
    package: pkg.id,
    variant: variant!.id,
    full_name: draft.full_name.trim(),
    gender: draft.gender as "male" | "female",
    phone: draft.phone.trim(),
    email: draft.email.trim(),
    ktp_number: draft.ktp_number,
    currency: readCurrency(draft.currency)!,
    passport_number: draft.passport_number.replace(/\s+/g, "").toUpperCase(),
    place_of_birth: draft.place_of_birth.trim(),
    date_of_birth: draft.date_of_birth,
    passport_expiry_date: draft.passport_expiry_date,
    passport_photo: draft.passport_photo!,
    flight_ticket: draft.flight_ticket!,
    visa_application_date: draft.visa_application_date,
    visa_flight_departure_at: departure,
    flight_timezone: draft.flight_timezone,
    flight_number: draft.flight_number.trim(),
    flight_origin: draft.flight_origin.trim(),
    flight_destination: draft.flight_destination.trim(),
    payment_type: "full",
    include_hotel_aziziyyah: draft.include_hotel_aziziyyah,
  };
}

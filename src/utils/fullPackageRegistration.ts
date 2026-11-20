import type { Currency } from "../types/currency";
import type { JamaahRegistrationPayload } from "../types/jamaah";
import { moneyMinor, registrationRate } from "./guestPayment";
import {
  guestRegistrationPath,
  type GuestCatalogPackage,
} from "./guestCatalog";
export interface FullPackageVariant {
  id: number;
  package: number;
  variant_type: string;
  is_active: boolean;
  name: string;
  price_sar?: string | null;
  price_idr?: string | null;
  dp_amount_sar?: string | null;
  dp_amount_idr?: string | null;
  benefits?: string[];
}
export interface FullPackageCatalog extends GuestCatalogPackage {
  package_stage?: string;
  is_registration_closed?: boolean;
  variants?: FullPackageVariant[];
}
export interface FullPackageDraft {
  package: FullPackageCatalog | null;
  variant: FullPackageVariant | null;
  currency: Currency | "";
  identity: Omit<
    JamaahRegistrationPayload,
    "currency" | "package_id" | "variant_id" | "payment_type" | "service_type"
  >;
  payment_type: "dp" | "full";
  reuseExistingDocuments?: { passport: boolean; ktp: boolean };
}
export function eligibleFullPackage(pkg: FullPackageCatalog) {
  return (
    pkg.id > 0 &&
    guestRegistrationPath(pkg) === "/register" &&
    !pkg.is_registration_closed &&
    (!pkg.package_stage || pkg.package_stage === "preparation") &&
    fullPackageVariants(pkg).some(
      (variant) =>
        registrationRate(variant, "SAR") || registrationRate(variant, "IDR"),
    )
  );
}
export function fullPackageVariants(pkg: FullPackageCatalog | null) {
  return (
    pkg?.variants?.filter(
      (variant) =>
        variant.id > 0 &&
        variant.is_active &&
        variant.package === pkg.id &&
        ["full_package", "plane_bus"].includes(variant.variant_type),
    ) ?? []
  );
}
export function fullPackageQuote(
  pkg: FullPackageCatalog | null,
  variant: FullPackageVariant | null,
  currency: unknown,
) {
  if (!pkg || !eligibleFullPackage(pkg))
    throw Error("Pilih paket Full Package aktif yang pendaftarannya tersedia.");
  if (
    !variant ||
    !fullPackageVariants(pkg).some((item) => item.id === variant.id) ||
    !variant.is_active ||
    variant.package !== pkg.id ||
    !["full_package", "plane_bus"].includes(variant.variant_type)
  )
    throw Error("Pilih varian Full Package aktif dari paket yang sama.");
  const price = registrationRate(variant, currency);
  if (!price || (currency !== "SAR" && currency !== "IDR"))
    throw Error(
      "Pilih SAR atau IDR dengan tarif yang tersedia pada varian terpilih.",
    );
  const dp =
    variant[currency === "SAR" ? "dp_amount_sar" : "dp_amount_idr"] ?? null;
  if (
    dp !== null &&
    ((moneyMinor(dp) ?? 0n) <= 0n || moneyMinor(dp)! >= moneyMinor(price)!)
  )
    throw Error(
      "Tarif DP varian tidak valid. Hubungi operator atau pilih varian lain.",
    );
  return { currency: currency as Currency, price, dp };
}
export function prepareFullPackageRegistration(
  draft: FullPackageDraft,
): JamaahRegistrationPayload {
  const { currency } = fullPackageQuote(
    draft.package,
    draft.variant,
    draft.currency,
  );
  if (
    draft.payment_type === "dp" &&
    !fullPackageQuote(draft.package, draft.variant, currency).dp
  )
    throw Error(
      "DP tidak tersedia untuk varian dan mata uang ini. Pilih pembayaran lunas.",
    );
  const identity = draft.identity;
  for (const [key, label] of [
    ["full_name", "Nama lengkap"],
    ["phone", "Nomor WhatsApp"],
    ["passport_number", "Nomor paspor"],
    ["place_of_birth", "Tempat lahir"],
  ] as const)
    if (!identity[key]?.trim())
      throw Error(`${label} wajib diisi sesuai identitas sebenarnya.`);
  if (!/^\d{16}$/.test(identity.ktp_number?.trim() ?? ""))
    throw Error("NIK sesuai KTP wajib berisi 16 digit.");
  if (!["male", "female"].includes(identity.gender ?? ""))
    throw Error("Jenis kelamin wajib dipilih.");
  if (
    identity.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity.email.trim())
  )
    throw Error("Alamat email tidak valid.");
  const birth = identity.date_of_birth ?? "";
  const date = new Date(birth);
  const today = new Date();
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(birth) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== birth ||
    date > today
  )
    throw Error("Tanggal lahir wajib valid dan tidak boleh di masa depan.");
  const age =
    today.getFullYear() -
    date.getUTCFullYear() -
    ((today.getMonth() + 1) * 100 + today.getDate() <
    (date.getUTCMonth() + 1) * 100 + date.getUTCDate()
      ? 1
      : 0);
  if (age > 50) throw Error("Batas usia pendaftaran adalah 50 tahun.");
  for (const [file, label, canReuse] of [
    [identity.passport_photo, "Foto paspor", draft.reuseExistingDocuments?.passport],
    [identity.ktp_photo, "Foto KTP", draft.reuseExistingDocuments?.ktp],
  ] as const)
    if (
      (!file && !canReuse) ||
      (file && (!["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size === 0 || file.size > 10 * 1024 * 1024))
    )
      throw Error(`${label} wajib berupa gambar JPG/PNG/WEBP maksimal 10 MB.`);
  return {
    ...identity,
    full_name: identity.full_name.trim(),
    ktp_number: identity.ktp_number!.trim(),
    email: identity.email.trim(),
    gender: identity.gender,
    place_of_birth: identity.place_of_birth!.trim(),
    package_id: draft.package!.id,
    variant_id: draft.variant!.id,
    currency,
    payment_type: draft.payment_type,
    service_type: "full_package",
  };
}

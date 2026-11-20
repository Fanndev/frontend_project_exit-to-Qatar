export type GuestCatalogTab =
  | "full_package"
  | "visa_only"
  | "reactivation_visa"
  | "paket_la";
export interface GuestCatalogPackage {
  id: number;
  package_type?: string | null;
  is_active: boolean;
  is_archived?: boolean;
  is_open?: boolean;
}
export const guestServiceLabels: Record<string, string> = {
  full_package: "Exit Qatar (Bus & Visa)",
  visa_only: "Visa Only",
  reactivation_visa: "Reactivation Visa",
  land_arrangement: "Paket LA",
};
export function guestServiceLabel(
  pkg: Pick<GuestCatalogPackage, "package_type">,
) {
  return guestServiceLabels[pkg.package_type ?? ""] ?? "Informasi layanan";
}
export function publicGuestPackages<T extends GuestCatalogPackage>(
  items: T[],
): T[] {
  // The public endpoint applies lifecycle visibility. Do not impose bus stages on document/LA services.
  return items.filter(
    (item) =>
      item.is_active &&
      !item.is_archived &&
      !!guestServiceLabels[item.package_type ?? ""],
  );
}
export function guestTabMatches(
  pkg: Pick<GuestCatalogPackage, "package_type">,
  tab: GuestCatalogTab,
) {
  return pkg.package_type === (tab === "paket_la" ? "land_arrangement" : tab);
}
export function guestRegistrationPath(pkg: GuestCatalogPackage) {
  if (!pkg.is_active || pkg.is_archived || pkg.is_open !== true) return null;
  if (pkg.package_type === "full_package") return "/register";
  if (pkg.package_type === "visa_only") return "/daftar-visa";
  return null;
}

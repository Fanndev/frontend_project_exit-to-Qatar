interface GuestVariant {
  variant_type?: string;
  is_active?: boolean;
}

interface GuestPackage {
  package_type?: string;
  variants?: GuestVariant[];
}

// Match the services supported by BE main. A legacy visa price alone does
// not make a Reactivation or Group variant bookable.
const supportedKinds = new Set(['full_package', 'plane_bus', 'visa_only']);

export function guestBookableVariants<T extends GuestVariant>(variants: T[] = []): T[] {
  return variants.filter(variant => variant.is_active !== false && supportedKinds.has(variant.variant_type ?? 'full_package'));
}

export function isGuestPackageBookable(pkg: GuestPackage): boolean {
  if (pkg.package_type && !supportedKinds.has(pkg.package_type)) return false;
  return !pkg.variants?.length || guestBookableVariants(pkg.variants).length > 0;
}

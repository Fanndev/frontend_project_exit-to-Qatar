import {
  guestRegistrationPath,
  guestServiceLabel,
  type GuestCatalogPackage,
} from "../../utils/guestCatalog";
import { catalogPriceText } from "../../features/package-catalog/packageCatalog";
export default function GuestCatalogInformation({
  pkg,
  onRegister,
}: {
  pkg: GuestCatalogPackage & {
    name: string;
    description?: string;
    variants?: {
      id: number;
      name: string;
      is_active: boolean;
      variant_type: string;
      benefits?: string[];
      price_sar?: string | null;
      price_idr?: string | null;
    }[];
  };
  onRegister: () => void;
}) {
  const route = guestRegistrationPath(pkg);
  return (
    <section className="px-6 sm:px-8 py-6 space-y-5">
      <div className="rounded-2xl bg-[#FAF6F0] border border-[#F0E6D8] p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
          {guestServiceLabel(pkg)}
        </p>
        <h3 className="text-xl font-serif font-bold text-gray-900">
          {pkg.name}
        </h3>
        {pkg.description && (
          <p className="text-sm text-gray-600 whitespace-pre-wrap break-words">
            {pkg.description}
          </p>
        )}
      </div>
      {pkg.variants
        ?.filter(
          (item) => item.is_active && item.variant_type === pkg.package_type,
        )
        .map((item) => (
          <div
            key={item.id}
            className="bg-white border border-gray-200 rounded-2xl p-4 space-y-2"
          >
            <h4 className="font-bold text-gray-900">{item.name}</h4>
            <p className="text-sm font-semibold text-brand-primary">
              {catalogPriceText(item, "price")}
            </p>
            {item.benefits?.length ? (
              <ul className="text-xs text-gray-600 list-disc pl-4 space-y-1">
                {item.benefits.map((benefit, index) => (
                  <li key={index}>{benefit}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      {route ? (
        <button
          type="button"
          onClick={onRegister}
          className="w-full btn-gradient-primary text-white rounded-full px-6 py-3.5 font-bold"
        >
          Daftar Visa Sekarang
        </button>
      ) : (
        <p
          role="status"
          className="rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600"
        >
          {pkg.package_type === "visa_only"
            ? "Pendaftaran Visa Only untuk paket ini sedang ditutup."
            : "Layanan ini tersedia sebagai informasi katalog. Pendaftaran melalui website belum tersedia."}
        </p>
      )}
    </section>
  );
}

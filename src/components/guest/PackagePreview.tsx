import { Link } from "react-router-dom";
import { company } from "../../config/company";
import { refundPolicy } from "../../config/refundPolicy";
import { catalogPriceText } from "../../features/package-catalog/packageCatalog";
import type { FullPackageVariant } from "../../utils/fullPackageRegistration";

type PreviewPackage = {
  name: string;
  departure_date?: string;
  package_type?: string | null;
  description?: string;
  terms_and_conditions?: string;
  variants?: (Omit<FullPackageVariant, "package"> & { package?: number; hotel_aziziyyah_price_sar?: string | null; hotel_aziziyyah_price_idr?: string | null })[];
};

export default function PackagePreview({ pkg }: { pkg: PreviewPackage }) {
  const variants = pkg.variants?.filter(item => item.is_active &&
    (item.variant_type === pkg.package_type || (pkg.package_type === "full_package" && item.variant_type === "plane_bus"))) ?? [];
  const date = pkg.departure_date ? new Date(`${pkg.departure_date}T00:00:00`) : null;
  const terms = pkg.terms_and_conditions?.replace(/<[^>]*>/g, " ").trim();
  return <section aria-label="Rincian layanan sebelum mengisi data" className="mb-8 space-y-5 rounded-3xl border border-brand-primary/15 bg-white p-5 shadow-sm sm:p-8">
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">Rincian layanan sebelum mengisi data</p>
      <h2 className="mt-2 font-serif text-2xl font-bold text-gray-900">{pkg.name}</h2>
      {date && !Number.isNaN(date.getTime()) && <p className="mt-2 text-sm font-semibold text-brand-primary">{pkg.package_type === "visa_only" ? "Tanggal layanan" : "Keberangkatan"}: {date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>}
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-700"><strong>Rute / cakupan layanan: </strong>{pkg.description || "Rincian rute belum dicantumkan pada jadwal ini. Hubungi layanan pelanggan sebelum mendaftar."}</p>
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      {variants.map(item => <article key={item.id} className="space-y-3 rounded-2xl border border-gray-200 bg-brand-bg p-4">
        <h3 className="font-bold text-gray-900">{item.name}</h3>
        <p className="text-sm font-bold text-brand-primary">{catalogPriceText({ ...item }, "price")} / jamaah</p>
        <p className="text-xs text-gray-700">{pkg.package_type === "visa_only" ? "Visa Only wajib lunas, tanpa DP." : item.dp_amount_idr || item.dp_amount_sar ? `DP tersedia: ${catalogPriceText({ ...item }, "dp_amount")}. Sisa tagihan dilunasi sebelum keberangkatan sesuai invoice.` : "Pembayaran penuh; tarif DP belum tersedia untuk pilihan ini."}</p>
        <div className="text-xs leading-relaxed text-gray-700"><strong>Termasuk:</strong>{item.benefits?.length ? <ul className="mt-1 list-disc space-y-1 pl-4">{item.benefits.map((text, i) => <li key={i}>{text}</li>)}</ul> : <p>Fasilitas belum dirinci pada pilihan ini. Hubungi layanan pelanggan sebelum mendaftar.</p>}</div>
        {(item.hotel_aziziyyah_price_sar || item.hotel_aziziyyah_price_idr) && <p className="text-xs text-gray-700">Tambahan hotel Aziziyyah (opsional): {catalogPriceText({ ...item }, "hotel_aziziyyah_price")}</p>}
      </article>)}
    </div>
    {!variants.length && <p role="status" className="text-sm text-amber-900">Belum ada varian aktif yang dapat ditampilkan. Hubungi layanan pelanggan sebelum mendaftar.</p>}
    <div className="space-y-2 text-sm leading-relaxed text-gray-700">
      <p><strong>Tidak termasuk dan biaya tambahan:</strong> Ikuti rincian paket dan ketentuan di bawah. Jika belum dirinci, minta penjelasan layanan pelanggan sebelum melanjutkan. Tarif SAR dan IDR berdiri sendiri.</p>
      <p className="whitespace-pre-wrap"><strong>Persyaratan dan ketentuan paket: </strong>{terms || "Siapkan identitas dan dokumen perjalanan sesuai layanan. Konfirmasikan persyaratan khusus kepada layanan pelanggan sebelum mendaftar."}</p>
      <p>{refundPolicy.summary}</p>
      <div className="flex flex-wrap gap-x-5 gap-y-2 font-semibold text-brand-primary">
        <Link to="/syarat-ketentuan" target="_blank" rel="noopener noreferrer" className="underline">Syarat & Ketentuan</Link>
        <Link to="/kebijakan-pembatalan" target="_blank" rel="noopener noreferrer" className="underline">Kebijakan pembatalan</Link>
        <Link to="/kebijakan-privasi" target="_blank" rel="noopener noreferrer" className="underline">Privasi</Link>
      </div>
      <p className="pt-2 text-xs">{company.brand} adalah brand perjalanan yang dikelola oleh {company.legalName}. <a className="font-semibold text-brand-primary underline" href={company.whatsappUrl} target="_blank" rel="noopener noreferrer">Hubungi layanan pelanggan</a>.</p>
    </div>
  </section>;
}

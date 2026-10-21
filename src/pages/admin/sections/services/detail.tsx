import AdminLayout from "../../../../layouts/AdminLayout";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { catalogPriceText, catalogRemainingText } from "../../../../features/package-catalog/packageCatalog";
import { formatDate } from "../../../../utils/formatDate";
import api from "../../../../services/axios";
import { Button } from "../../../../components/ui/button";
import { toast } from "react-toastify";
import { Switch } from "../../../../components/ui/switch";
import {
  ArrowLeft,
  Pencil,
  Bus,
  Users,
  CalendarDays,
  BadgeCheck,
  BadgeX,
  Wallet,
  CreditCard,
  MessageSquare,
  FileText,
  Layers,
  ExternalLink,
  Plus,
} from "lucide-react";
import ManageVariants from "./ManageVariants";

// ─── Sub-components ──────────────────────────────────────────────────────────

function InfoCard({ icon, label, value, sub, accent = false }: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className={`rounded-2xl p-5 border ${accent ? "bg-[#7a1f1f] text-white border-[#7a1f1f]/50" : "bg-white border-slate-200"} shadow-sm`}>
      <div className={`flex items-center gap-2 mb-2 ${accent ? "text-white/70" : "text-[#7a1f1f]"}`}>
        <span className="w-4 h-4 shrink-0">{icon}</span>
        <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
      </div>
      <div className={`text-lg font-bold ${accent ? "text-white" : "text-slate-900"}`}>{value}</div>
      {sub && <div className={`text-xs mt-1 ${accent ? "text-white/60" : "text-slate-400"}`}>{sub}</div>}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
      <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">{children}</h2>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function ServiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchService = () => {
    setLoading(true);
    api.get(`/v1/paket/${id}`)
      .then((res) => setService(res.data))
      .catch(() => setService(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchService();
  }, [id]);



  const isPastDeparture = service?.departure_date && new Date(service.departure_date) < new Date();
  const isVisaOnly = service?.package_type ? service.package_type === "visa_only" : service?.has_visa_only === true;
  const isLA = service?.package_type === "land_arrangement";
  const isFullPackage = service?.package_type ? service.package_type === "full_package" : !isVisaOnly;

  return (
    <AdminLayout>
      <div className="container mx-auto py-8 max-w-5xl">

        {/* ── Back + Actions header ── */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate("/admin/services")}
            className="flex items-center gap-1.5 text-sm text-white hover:text-[#7a1f1f] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Daftar Paket
          </button>

          <div className="flex gap-2">
            {isFullPackage && (
              <>
                <Button
                  className="flex items-center gap-1.5 text-sm text-white hover:text-[#7a1f1f] transition-colors"
                  onClick={() => navigate(`/admin/buses?package=${id}&packageName=${encodeURIComponent(service?.name ?? "")}`)}
                >
                  <Bus className="w-4 h-4 text-indigo-500" />
                  Lihat Bus
                </Button>
                <Button
                  className="flex items-center gap-1.5 text-sm text-white hover:text-[#7a1f1f] transition-colors bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => navigate(`/admin/buses?package=${id}&packageName=${encodeURIComponent(service?.name ?? "")}&bulkAdd=true`)}
                >
                  <Plus className="w-4 h-4 text-white" />
                  Tambah Banyak Bus
                </Button>
              </>
            )}
            {!isLA && <Button
              size="sm"
              className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white"
              onClick={() => navigate(`/admin/services/form?id=${id}`)}
            >
              <Pencil className="w-4 h-4" />
              Edit Paket
            </Button>}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Memuat data...</div>
        ) : !service ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Data tidak ditemukan.</div>
        ) : (
          <div className="space-y-6">

            {isLA && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Paket LA ditunda. Riwayat paket dan varian tersedia untuk dibaca.</p>}

            {/* ── Hero Card ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-[#7a1f1f] to-[#9b2c2c] px-6 py-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="text-white/60 text-xs font-semibold uppercase tracking-widest mb-1">
                      Paket {service.group || "Reguler"}
                    </div>
                    <h1 className="text-2xl md:text-3xl font-bold text-white">{service.name}</h1>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {service.is_archived && (
                      <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/10 text-white border border-white/20 text-sm font-semibold">
                        Diarsipkan
                      </span>
                    )}
                    {!isVisaOnly && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 text-white border border-white/20 text-sm font-semibold capitalize">
                        {service.package_stage?.replace('_', ' ')}
                      </span>
                    )}
                    {service.is_active ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 text-sm font-semibold">
                        <BadgeCheck className="w-4 h-4" /> Aktif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-400/20 text-red-200 border border-red-400/30 text-sm font-semibold">
                        <BadgeX className="w-4 h-4" /> Tidak Aktif
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-slate-100">
                {isVisaOnly ? (
                  [
                    { label: "Harga Visa Only", value: catalogPriceText(service, "visa_price") },
                    { label: "Uang Muka / DP", value: "Strictly No-DP" },
                    { label: "Kuota Slot", value: service.quota ? `${service.quota} Slot` : "Tanpa Batas" },
                    { label: "Tipe Layanan", value: "Visa Only Supported" },
                  ].map((s) => (
                    <div key={s.label} className="px-5 py-4">
                      <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-1">{s.label}</div>
                      <div className="text-base font-bold text-gray-900">{s.value}</div>
                    </div>
                  ))
                ) : (
                  [
                    { label: "Harga Penuh", value: catalogPriceText(service, "price") },
                    { label: "Down Payment", value: isFullPackage ? catalogPriceText(service, "dp") : "Wajib lunas" },
                    { label: "Kuota Kursi Paket", value: `${service.quota} orang` },
                    { label: "Jumlah Bus", value: `${service.bus_count} bus` },
                  ].map((s) => (
                    <div key={s.label} className="px-5 py-4">
                      <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-1">{s.label}</div>
                      <div className="text-base font-bold text-gray-900">{s.value}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* ── Info Cards Grid ── */}
            <div>
              <SectionTitle>Informasi Keberangkatan</SectionTitle>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <InfoCard
                  icon={<CalendarDays className="w-4 h-4" />}
                  label="Tanggal Keberangkatan"
                  value={formatDate(service.departure_date)}
                  sub={isPastDeparture ? "⚠️ Sudah lewat" : "Akan datang"}
                  accent={false}
                />
                {isVisaOnly ? (
                  <>
                    <InfoCard
                      icon={<Wallet className="w-4 h-4" />}
                      label="Harga Visa Only"
                      value={catalogPriceText(service, "visa_price")}
                      sub="Strictly No-DP (Wajib Lunas)"
                    />
                    <InfoCard
                      icon={<Users className="w-4 h-4" />}
                      label="Kapasitas Visa"
                      value={service.quota ? `${service.quota} Slot` : "Tanpa Batas"}
                      sub="Bebas dari Kuota Bus & Kursi"
                    />
                  </>
                ) : (
                  <>
                    <InfoCard
                      icon={<Wallet className="w-4 h-4" />}
                      label="Harga Paket"
                      value={catalogPriceText(service, "price")}
                      sub={isFullPackage && (service.dp_sar || service.dp_idr) ? `DP: ${catalogPriceText(service, "dp")}` : "Wajib lunas"}
                    />
                    <InfoCard
                      icon={<Users className="w-4 h-4" />}
                      label="Kapasitas"
                      value={`${service.quota} Jamaah`}
                      sub={`Total ${service.bus_count} bus`}
                    />
                  </>
                )}
                <InfoCard
                  icon={<Users className="w-4 h-4" />}
                  label="Ringkasan Jamaah"
                  value={
                    service.jamaah_summary && Object.keys(service.jamaah_summary).length > 0
                      ? `${Object.values(service.jamaah_summary).reduce((a: any, b: any) => a + b, 0)} Total`
                      : "0 Total"
                  }
                  sub={
                    service.jamaah_summary && Object.keys(service.jamaah_summary).length > 0
                      ? Object.entries(service.jamaah_summary)
                        .map(([status, count]) => `${count} ${status}`)
                        .join(', ')
                      : "Belum ada jamaah"
                  }
                />
              </div>
            </div>

            {/* ── Financial ── */}
            <div>
              <SectionTitle>Informasi Harga</SectionTitle>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="divide-y divide-slate-100">
                  {isVisaOnly ? (
                    [
                      { icon: <CreditCard className="w-4 h-4" />, label: "Harga Dokumen Visa Only", value: catalogPriceText(service, "visa_price") },
                      { icon: <Wallet className="w-4 h-4" />, label: "Uang Muka / DP Visa", value: "Strictly No-DP (Wajib Lunas)" },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between px-5 py-4">
                        <div className="flex items-center gap-2 text-gray-500 text-sm">
                          <span className="text-[#7a1f1f]">{row.icon}</span>
                          {row.label}
                        </div>
                        <div className="font-semibold text-gray-900 text-sm">{row.value}</div>
                      </div>
                    ))
                  ) : (
                    <>
                      {[
                        { icon: <CreditCard className="w-4 h-4" />, label: "Harga Full", value: catalogPriceText(service, "price") },
                        { icon: <Wallet className="w-4 h-4" />, label: "Down Payment (DP)", value: isFullPackage ? catalogPriceText(service, "dp") : "Wajib lunas" },
                        { icon: <CreditCard className="w-4 h-4" />, label: "Sisa Setelah DP", value: isFullPackage ? catalogRemainingText(service) : "—" },
                      ].map((row) => (
                        <div key={row.label} className="flex items-center justify-between px-5 py-4">
                          <div className="flex items-center gap-2 text-gray-500 text-sm">
                            <span className="text-[#7a1f1f]">{row.icon}</span>
                            {row.label}
                          </div>
                          <div className="font-semibold text-gray-900 text-sm">{row.value}</div>
                        </div>
                      ))}
                      {(service.visa_price_sar || service.visa_price_idr) && (
                        <div className="flex items-center justify-between px-5 py-4 bg-amber-50/30">
                          <div className="flex items-center gap-2 text-gray-500 text-sm">
                            <span className="text-[#7a1f1f]"><CreditCard className="w-4 h-4 text-amber-600" /></span>
                            Harga Opsi Visa Only Tambahan
                          </div>
                          <div className="font-semibold text-gray-900 text-sm">{catalogPriceText(service, "visa_price")}</div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* ── Variants Management ── */}
            <ManageVariants packageId={id!} variants={service.variants || []} onUpdate={fetchService} readOnly={isLA} packageType={service.package_type || (isVisaOnly ? "visa_only" : "full_package")} />

            {/* ── Whatsapp Group (Full Paket only) ── */}
            {!isVisaOnly && service.whatsapp_group && (
              <div>
                <SectionTitle>Komunikasi</SectionTitle>
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                        <MessageSquare className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <div className="font-semibold text-gray-800 text-sm">Grup WhatsApp Paket</div>
                        <div className="text-xs text-gray-400 mt-0.5 max-w-xs truncate">{service.whatsapp_group}</div>
                      </div>
                    </div>
                    <a
                      href={service.whatsapp_group}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-green-500 hover:bg-green-600 text-white text-sm font-semibold transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka Grup
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* ── Syarat & Ketentuan ── */}
            {service.terms_and_conditions && (
              <div>
                <SectionTitle>Syarat & Ketentuan</SectionTitle>
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <div className="flex items-center gap-2 mb-3 text-[#7a1f1f]">
                    <FileText className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-widest">Terms & Conditions</span>
                  </div>
                  <div 
                    className="text-sm text-gray-600 leading-relaxed max-w-none break-words whitespace-pre-wrap overflow-hidden [&>ul]:list-disc [&>ul]:pl-5 [&>ol]:list-decimal [&>ol]:pl-5 [&>p]:mb-2"
                    dangerouslySetInnerHTML={{ __html: service.terms_and_conditions }}
                  />
                </div>
              </div>
            )}

            {/* ── Description ── */}
            {service.description && (
              <div>
                <SectionTitle>Deskripsi Paket</SectionTitle>
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <div className="flex items-center gap-2 mb-3 text-[#7a1f1f]">
                    <Layers className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-widest">Deskripsi</span>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line break-words overflow-hidden">
                    {service.description}
                  </p>
                </div>
              </div>
            )}

            {/* ── Footer action ── */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                className="flex-1 gap-2"
                onClick={() => navigate("/admin/services")}
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Daftar
              </Button>
              {isFullPackage && (
                <Button
                  className="flex-1 gap-2 bg-indigo-600 hover:bg-indigo-700 text-white"
                  onClick={() => navigate(`/admin/buses?package=${id}&packageName=${encodeURIComponent(service?.name ?? "")}`)}
                >
                  <Bus className="w-4 h-4" />
                  Kelola Bus Paket Ini
                </Button>
              )}
              {!isLA && <Button
                className="flex-1 gap-2 bg-[#7a1f1f] hover:bg-[#651818] text-white"
                onClick={() => navigate(`/admin/services/form?id=${id}`)}
              >
                <Pencil className="w-4 h-4" />
                Edit Paket
              </Button>}
            </div>

          </div>
        )}
      </div>
    </AdminLayout>
  );
}

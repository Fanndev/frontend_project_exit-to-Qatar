import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useBookingStore } from "../../stores/bookingStore";
import {
  Menu,
  Search,
  MapPin,
  ChevronRight,
  Bus,
  CalendarCheck,
  Loader2,
  Users,
  AlertCircle,
  FileText,
  CheckCircle2,
  Clock,
  Package,
  Stamp,
  X,
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import Navbar from "../../components/guest/Navbar";
import { publicApi } from "../../services/axios";

// ─────────────────────────────────────────────────────────────────────────────
// TYPE DEFINITIONS
// ─────────────────────────────────────────────────────────────────────────────

/** Category filter tabs */
type CategoryTab = "all" | "full_package" | "visa_only";

/** Backend shape from GET /v1/paket/ */
interface TravelPackageBackend {
  id: number;
  name: string;
  price: string;
  departure_date: string;
  quota: number;
  is_active: boolean;
  /** Signals this package is a Visa-Only service */
  has_visa_only?: boolean;
  package_stage?: string;
  current_count?: number;
}

/** Grouped by month for the list view */
interface GroupedPackage {
  month: string;
  items: TravelPackageBackend[];
}

/** A single jamaah row inside the manifest (Full Package) */
interface JamaahManifestItem {
  id: number;
  jamaah_id?: number;
  jamaah_name?: string;
  full_name?: string;
  passport_number?: string;
  status: string;
  invoice_status: string | null;
  seat_number?: number | null;
  // Paginated DRF fields (when pagination is active)
  results?: JamaahManifestItem[];
}

/** A single visa-wave timeline item (Visa Only) */
interface VisaTimelineItem {
  id: number;
  label: string;
  status: "pending" | "done" | "processing";
  date?: string;
  note?: string;
}

/** Visa Only detail as returned from /v1/visa/waves/ or /v1/jamaah/all-with-visa/ */
interface VisaOnlyDetail {
  wave_name?: string;
  total_applicants?: number;
  timeline?: VisaTimelineItem[];
}

// ─────────────────────────────────────────────────────────────────────────────
// TYPES — Bus Schedule
// ─────────────────────────────────────────────────────────────────────────────

interface BusScheduleEntry {
  bus_number: number;
  departure_time: string;    // ISO string or time string
  route_itinerary: string;   // Textual route description
  capacity: number;
  current_count: number;
  status: "active" | "cancelled";
}


const formatIndoDate = (dateStr: string): string => {
  try {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

const getMonthName = (dateStr: string): string => {
  try {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  } catch {
    return "Lainnya";
  }
};

const getInitials = (name?: string): string => {
  if (!name) return "JM";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return parts[0] ? parts[0][0].toUpperCase() : "JM";
};

const translateStatus = (status: string): string => {
  const map: Record<string, string> = {
    pending_approval: "Menunggu Verifikasi",
    registered: "Terdaftar",
    active: "Aktif",
    departed: "Berangkat",
    returned: "Kembali",
    cancelled: "Dibatalkan",
    rejected: "Ditolak",
    switched: "Pindah Paket",
  };
  return map[status] ?? status;
};

// ─────────────────────────────────────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

/** Category Tab Pill Button */
const TabPill: React.FC<{
  label: string;
  active: boolean;
  onClick: () => void;
  accentGold?: boolean;
}> = ({ label, active, onClick, accentGold = false }) => (
  <button
    onClick={onClick}
    className={`px-5 py-2.5 rounded-full text-[13px] font-bold tracking-wide transition-all duration-300 whitespace-nowrap ${active
        ? accentGold
          ? "bg-[#D4AF37] text-[#1a1200] shadow-lg shadow-[#D4AF37]/30 scale-[1.04]"
          : "bg-[#8A1538] text-white shadow-lg shadow-[#8A1538]/30 scale-[1.04]"
        : "bg-white/80 text-gray-600 hover:bg-white hover:text-[#8A1538] border border-gray-200/80 hover:border-[#8A1538]/30"
      }`}
  >
    {label}
  </button>
);

/** Visa-Only timeline status badge */
const VisaStatusBadge: React.FC<{ status: VisaTimelineItem["status"] }> = ({ status }) => {
  const config = {
    done: { cls: "bg-emerald-50 text-emerald-600 border border-emerald-100", label: "Selesai" },
    processing: { cls: "bg-amber-50 text-amber-600 border border-amber-100", label: "Diproses" },
    pending: { cls: "bg-gray-50 text-gray-400 border border-gray-100", label: "Menunggu" },
  }[status] ?? { cls: "bg-gray-50 text-gray-400 border border-gray-100", label: status };

  return (
    <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider shrink-0 ${config.cls}`}>
      {config.label}
    </span>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// SUB-COMPONENT: BusScheduleTable
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Renders a premium-styled responsive Bus Schedule table.
 * Columns: Bus No. | Departure Time | Route Itinerary | Availability
 * Adapts: shows a full-width card stack on mobile, table on tablet+
 */
const BusScheduleTable: React.FC<{
  schedules: BusScheduleEntry[];
  departureDate: string;
  quota: number;
  currentCount?: number;
}> = ({ schedules, departureDate, quota, currentCount = 0 }) => {
  const hasSchedules = schedules.length > 0;
  const occupancyPct = quota > 0 ? Math.round((currentCount / quota) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-[17px] font-black text-[#111]">Jadwal Armada Bus</h3>
          <p className="text-[12px] text-gray-500 font-medium">Rute keberangkatan dan kapasitas armada</p>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Terisi</div>
          <div className="text-[16px] font-black text-[#8A1538]">{currentCount} / {quota}</div>
        </div>
      </div>

      {/* Occupancy bar */}
      <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            occupancyPct >= 90 ? "bg-rose-500" :
            occupancyPct >= 60 ? "bg-amber-400" :
            "bg-emerald-500"
          }`}
          style={{ width: `${Math.min(occupancyPct, 100)}%` }}
        />
      </div>

      {hasSchedules ? (
        <>
          {/* Desktop: Table */}
          <div className="hidden sm:block overflow-hidden rounded-[20px] border border-gray-100 shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#8A1538] text-white">
                  <th className="text-left px-5 py-3 text-[11px] font-black uppercase tracking-widest rounded-tl-[20px]">Bus No.</th>
                  <th className="text-left px-5 py-3 text-[11px] font-black uppercase tracking-widest">Waktu Berangkat</th>
                  <th className="text-left px-5 py-3 text-[11px] font-black uppercase tracking-widest">Rute Perjalanan</th>
                  <th className="text-right px-5 py-3 text-[11px] font-black uppercase tracking-widest rounded-tr-[20px]">Kapasitas</th>
                </tr>
              </thead>
              <tbody>
                {schedules.map((s, idx) => (
                  <tr
                    key={s.bus_number}
                    className={`border-t border-gray-50 transition-colors ${
                      s.status === "cancelled" ? "opacity-40" :
                      idx % 2 === 0 ? "bg-white" : "bg-[#FDFBF7]"
                    }`}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-[#8A1538]/10 text-[#8A1538] flex items-center justify-center font-black text-[13px]">
                          {s.bus_number}
                        </div>
                        {s.status === "cancelled" && (
                          <span className="text-[10px] font-black uppercase text-rose-500 tracking-wider">Batal</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-gray-900 font-bold text-[13px]">
                        <Clock size={13} className="text-[#D4AF37] shrink-0" />
                        {s.departure_time
                          ? new Date(s.departure_time).toLocaleString("id-ID", {
                              day: "numeric", month: "short", year: "numeric",
                              hour: "2-digit", minute: "2-digit"
                            })
                          : formatIndoDate(departureDate)}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-[13px] font-medium text-gray-700 max-w-[160px] line-clamp-2">{s.route_itinerary}</p>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <span className={`text-[13px] font-black ${
                          s.current_count >= s.capacity ? "text-rose-500" : "text-gray-900"
                        }`}>
                          {s.current_count}/{s.capacity}
                        </span>
                        {s.current_count >= s.capacity && (
                          <span className="text-[10px] font-extrabold text-rose-500 uppercase">Penuh</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: Card Stack */}
          <div className="sm:hidden space-y-3">
            {schedules.map((s) => (
              <div
                key={s.bus_number}
                className={`p-4 rounded-[18px] border transition-all ${
                  s.status === "cancelled"
                    ? "bg-gray-50 border-gray-100 opacity-50"
                    : "bg-white border-gray-100 shadow-sm hover:shadow-md"
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-[#8A1538] text-white flex items-center justify-center font-black text-sm shadow-sm">
                      {s.bus_number}
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Bus {s.bus_number}</p>
                      {s.status === "cancelled" && (
                        <span className="text-[10px] font-black uppercase text-rose-500">Dibatalkan</span>
                      )}
                    </div>
                  </div>
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-full border ${
                    s.current_count >= s.capacity
                      ? "bg-rose-50 text-rose-500 border-rose-100"
                      : "bg-emerald-50 text-emerald-600 border-emerald-100"
                  }`}>
                    {s.current_count >= s.capacity ? "Penuh" : `${s.capacity - s.current_count} Tersisa`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[13px] font-medium text-gray-700 mb-2">
                  <Clock size={13} className="text-[#D4AF37] shrink-0" />
                  {s.departure_time
                    ? new Date(s.departure_time).toLocaleString("id-ID", {
                        day: "numeric", month: "short", year: "numeric",
                        hour: "2-digit", minute: "2-digit"
                      })
                    : formatIndoDate(departureDate)}
                </div>
                <div className="flex items-start gap-1.5 text-[12px] font-medium text-gray-500">
                  <MapPin size={12} className="text-[#D4AF37] shrink-0 mt-0.5" />
                  {s.route_itinerary}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        /* No detailed bus data yet — show departure overview card */
        <div className="p-5 rounded-[20px] bg-[#FDFBF7] border border-[#F5F1EB]">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#8A1538] text-white flex items-center justify-center shrink-0 shadow-md">
              <Bus size={22} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-black uppercase tracking-wider text-gray-400 mb-0.5">Jadwal Keberangkatan</p>
              <p className="text-[15px] font-black text-[#111] leading-tight">{formatIndoDate(departureDate)}</p>
            </div>
          </div>
          {/* Route info strip */}
          <div className="mt-4 grid grid-cols-3 gap-3">
            {[
              { label: "Asal", value: "Indonesia", icon: <MapPin size={12} className="text-[#D4AF37]" /> },
              { label: "Transit", value: "—", icon: <Clock size={12} className="text-[#D4AF37]" /> },
              { label: "Tujuan", value: "Qatar", icon: <MapPin size={12} className="text-[#8A1538]" /> },
            ].map(({ label, value, icon }) => (
              <div key={label} className="text-center p-3 bg-white rounded-xl border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                <div className="flex justify-center mb-1">{icon}</div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
                <p className="text-[13px] font-black text-gray-800">{value}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-gray-400 font-medium text-center mt-3">
            Informasi armada bus detail akan tersedia setelah konfirmasi jadwal operasional.
          </p>
        </div>
      )}
    </div>
  );
};


const JadwalBus: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSelectedPaket } = useBookingStore();

  // ── List State ──────────────────────────────────────────────────────────────
  const initialSearch = new URLSearchParams(location.search).get("search") || "";
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const initialTab = (new URLSearchParams(location.search).get("tab") as CategoryTab) || "all";
  const [activeTab, setActiveTab] = useState<CategoryTab>(initialTab);
  const [packages, setPackages] = useState<TravelPackageBackend[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Sheet State ─────────────────────────────────────────────────────────────
  const [selectedPackage, setSelectedPackage] = useState<TravelPackageBackend | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  // Full Package — manifest
  const [jamaahList, setJamaahList] = useState<JamaahManifestItem[]>([]);
  const [isLoadingJamaah, setIsLoadingJamaah] = useState(false);
  const [jamaahError, setJamaahError] = useState<string | null>(null);

  // Visa Only — wave detail / timeline
  const [visaDetail, setVisaDetail] = useState<VisaOnlyDetail | null>(null);
  const [isLoadingVisa, setIsLoadingVisa] = useState(false);
  const [visaError, setVisaError] = useState<string | null>(null);

  // AbortController refs – prevent stale/infinite requests
  const jamaahAbortRef = useRef<AbortController | null>(null);
  const visaAbortRef = useRef<AbortController | null>(null);

  // ── Fetch Package List ──────────────────────────────────────────────────────
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    publicApi
      .get("/v1/paket/", { signal: controller.signal })
      .then((res) => {
        const payload = res.data?.results ?? res.data?.data ?? res.data;
        if (Array.isArray(payload)) {
          setPackages(payload.filter((p: TravelPackageBackend) => p.is_active));
        } else {
          setError("Gagal memuat jadwal keberangkatan.");
        }
      })
      .catch((err) => {
        if (err.name !== "CanceledError" && err.name !== "AbortError") {
          setError("Terjadi kesalahan saat menghubungi server.");
        }
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, []);

  // ── Fetch Jamaah Manifest (Full Package) ────────────────────────────────────
  const fetchJamaahManifest = useCallback((pkg: TravelPackageBackend) => {
    // Cancel any prior in-flight request
    jamaahAbortRef.current?.abort();
    const controller = new AbortController();
    jamaahAbortRef.current = controller;

    setIsLoadingJamaah(true);
    setJamaahError(null);
    setJamaahList([]);

    const timeoutId = setTimeout(() => controller.abort(), 12000);

    publicApi
      .get(`/v1/jamaah/all-with-visa/?package_id=${pkg.id}&page_size=100`, { signal: controller.signal })
      .then((res) => {
        // Handle DRF paginated: { results: [...] } or envelope { data: [...] } or raw []
        const raw = res.data;
        const data: any[] =
          Array.isArray(raw?.results) ? raw.results
          : Array.isArray(raw?.data) ? raw.data
          : Array.isArray(raw) ? raw
          : null;
        if (Array.isArray(data)) {
          // Normalize: prefer full_name, fallback passport_number
          const normalized: JamaahManifestItem[] = data.map((item: any) => ({
            ...item,
            jamaah_id: item.jamaah_id ?? item.id,
            jamaah_name: item.full_name ?? item.jamaah_name,
          }));
          setJamaahList(normalized);
        } else {
          setJamaahError("Gagal memuat daftar penumpang.");
        }
      })
      .catch((err) => {
        if (err.name !== "CanceledError" && err.name !== "AbortError") {
          setJamaahError(
            err.code === "ECONNABORTED"
              ? "Waktu permintaan habis. Periksa koneksi Anda."
              : "Terjadi kesalahan saat memuat penumpang."
          );
        }
      })
      .finally(() => {
        clearTimeout(timeoutId);
        setIsLoadingJamaah(false);
      });
  }, []);

  // ── Fetch Visa-Only Detail / Timeline ───────────────────────────────────────
  const fetchVisaDetail = useCallback((pkg: TravelPackageBackend) => {
    visaAbortRef.current?.abort();
    const controller = new AbortController();
    visaAbortRef.current = controller;

    setIsLoadingVisa(true);
    setVisaError(null);
    setVisaDetail(null);

    const timeoutId = setTimeout(() => controller.abort(), 12000);

    // Try to fetch visa-specific data; fall back to a summary shape
    publicApi
      .get(`/v1/jamaah/all-with-visa/?package_id=${pkg.id}&page_size=200`, { signal: controller.signal })
      .then((res) => {
        const raw = res.data;
        const data: any[] =
          Array.isArray(raw?.results) ? raw.results
          : Array.isArray(raw?.data) ? raw.data
          : Array.isArray(raw) ? raw
          : null;
        if (Array.isArray(data)) {
          // KEY BARU sesuai backend VisaProgressStatus (update 2026-07-05)
          const visaStages = [
            { key: 'form_filled', label: 'Pengisian Formulir' },
            { key: 'payment_confirmed', label: 'Konfirmasi Pembayaran' },
            { key: 'doc_verified', label: 'Verifikasi Dokumen' },
            { key: 'data_inputted', label: 'Input Data ke Sistem' },
            { key: 'visa_processing', label: 'Proses Pengajuan Visa' },
            { key: 'visa_issued', label: 'Visa Telah Terbit' },
          ];
          
          let maxIndex = 0;
          data.forEach((j: any) => {
            const idx = visaStages.findIndex(s => s.key === j.visa_status);
            if (idx > maxIndex) {
              maxIndex = idx;
            }
          });
          
          const currentStage = visaStages[maxIndex]?.key || "form_filled";
          const currentIndex = visaStages.findIndex(s => s.key === currentStage);
          const timeline: VisaTimelineItem[] = visaStages.map((stage, index) => {
            let status: "done" | "processing" | "pending" = "pending";
            if (currentIndex === -1) {
              status = index === 0 ? "processing" : "pending";
            } else if (index < currentIndex) {
              status = "done";
            } else if (index === currentIndex) {
              status = currentStage === "visa_issued" ? "done" : "processing";
            }
            return {
              id: index + 1,
              label: stage.label,
              status,
            };
          });
          setVisaDetail({
            wave_name: pkg.name,
            total_applicants: data.length,
            timeline,
          });
        } else {
          setVisaError("Gagal memuat status dokumen visa.");
        }
      })
      .catch((err) => {
        if (err.name !== "CanceledError" && err.name !== "AbortError") {
          setVisaError(
            err.code === "ECONNABORTED"
              ? "Waktu permintaan habis. Periksa koneksi Anda."
              : "Terjadi kesalahan saat memuat data visa."
          );
        }
      })
      .finally(() => {
        clearTimeout(timeoutId);
        setIsLoadingVisa(false);
      });
  }, []);

  // ── Handle Card Click ───────────────────────────────────────────────────────
  const handleCardClick = (item: TravelPackageBackend) => {
    setSelectedPackage(item);
    setIsPopupOpen(true);

    if (item.has_visa_only) {
      fetchVisaDetail(item);
    } else {
      fetchJamaahManifest(item);
    }
  };

  const handleCloseSheet = () => {
    setIsPopupOpen(false);
    // Cancel pending requests when closing
    jamaahAbortRef.current?.abort();
    visaAbortRef.current?.abort();
  };

  const handleRegisterClick = () => {
    if (selectedPackage) {
      setSelectedPaket(selectedPackage as any);
      navigate(selectedPackage.has_visa_only ? "/daftar-visa" : "/register");
    }
  };

  // ── Filter & Group ──────────────────────────────────────────────────────────
  const getFilteredGrouped = (): GroupedPackage[] => {
    const tabFiltered = packages.filter((pkg) => {
      if (activeTab === "full_package") return !pkg.has_visa_only;
      if (activeTab === "visa_only") return pkg.has_visa_only === true;
      return true;
    });

    const searched = tabFiltered.filter((pkg) => {
      const formatted = formatIndoDate(pkg.departure_date).toLowerCase();
      const q = searchQuery.toLowerCase();
      return pkg.name.toLowerCase().includes(q) || formatted.includes(q);
    });

    const groups: Record<string, TravelPackageBackend[]> = {};
    searched.forEach((pkg) => {
      const month = getMonthName(pkg.departure_date);
      if (!groups[month]) groups[month] = [];
      groups[month].push(pkg);
    });

    return Object.keys(groups).map((month) => ({
      month,
      items: groups[month].sort(
        (a, b) => new Date(a.departure_date).getTime() - new Date(b.departure_date).getTime()
      ),
    }));
  };

  const groupedPackages = getFilteredGrouped();

  // Count helpers for badges
  const fullPackageCount = packages.filter((p) => !p.has_visa_only).length;
  const visaOnlyCount = packages.filter((p) => p.has_visa_only === true).length;

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA] font-sans pb-32 lg:pb-24 selection:bg-[#8A1538] selection:text-white">
      <Navbar activeKey="jadwal-bus" />

      {/* ── HERO HEADER ────────────────────────────────────────────────────── */}
      <section className="relative w-full pt-12 pb-20 lg:pt-40 lg:pb-36 bg-[#8A1538] rounded-b-[40px] lg:rounded-b-[60px] overflow-hidden shadow-xl shadow-[#8A1538]/10">
        {/* Subtle texture overlay */}
        <div
          className="absolute inset-0 z-0 opacity-[0.07] bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1626233486392-4f33fd2993cf?q=80&w=2000&auto=format&fit=crop')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#6b0f2b]/80 via-[#8A1538] to-[#8A1538]/95 z-0" />

        {/* Gold shimmer ring — decorative */}
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full border border-[#D4AF37]/10 z-0" />
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full border border-[#D4AF37]/8 z-0" />

        {/* Mobile Nav Top */}
        <header className="relative z-10 flex lg:hidden items-center justify-between px-6 mb-8">
          <button className="p-2 -ml-2 text-white">
            <Menu size={28} />
          </button>
          <img
            src="/images/logo_exit_by_misykat.png"
            alt="ExitByMisykat Logo"
            className="h-8 w-auto object-contain brightness-0 invert"
          />
          <div className="w-10 h-10 rounded-full border-2 border-white/20 overflow-hidden bg-gray-500 flex items-center justify-center text-white text-xs font-bold">
            EM
          </div>
        </header>

        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-6 lg:px-8 text-center lg:text-left flex flex-col lg:flex-row justify-between lg:items-end gap-8">
          <div>
            <div className="inline-flex items-center gap-2 bg-[#D4AF37]/15 border border-[#D4AF37]/30 rounded-full px-4 py-1.5 mb-4">
              <div className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-pulse" />
              <span className="text-[#D4AF37] font-bold tracking-widest text-[11px] uppercase">
                Perjalanan Premium
              </span>
            </div>
            <h1 className="text-[34px] lg:text-[58px] font-black text-white leading-[1.05] drop-shadow-sm">
              Jadwal &amp; Layanan
              <br className="hidden lg:block" />
              <br></br>
              <span className="text-[#D4AF37]">Exit to Qatar</span>
            </h1>
            <p className="text-white/60 text-[14px] lg:text-[16px] mt-3 font-medium max-w-md">
              Bus premium &amp; pengurusan visa dokumen lengkap menuju Qatar
            </p>
          </div>

          {/* Search */}
          <div className="relative group w-full lg:w-[450px]">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
              <Search size={20} className="text-[#8A1538]/60" />
            </div>
            <input
              type="text"
              placeholder="Cari tanggal atau paket..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white rounded-full py-4 pl-14 pr-6 text-[#111] placeholder:text-gray-400 focus:outline-none shadow-[0_15px_30px_rgba(0,0,0,0.18)] font-medium text-[16px] transition-all focus:ring-2 focus:ring-[#D4AF37]/40"
            />
          </div>
        </div>

        {/* ── CATEGORY TABS ── */}
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-6 lg:px-8 mt-8">
          <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
            <TabPill
              label="Semua Layanan"
              active={activeTab === "all"}
              onClick={() => setActiveTab("all")}
            />
            <TabPill
              label={`Full Package${fullPackageCount > 0 ? ` (${fullPackageCount})` : ""}`}
              active={activeTab === "full_package"}
              onClick={() => setActiveTab("full_package")}
            />
            <TabPill
              label={`Visa Only${visaOnlyCount > 0 ? ` (${visaOnlyCount})` : ""}`}
              active={activeTab === "visa_only"}
              onClick={() => setActiveTab("visa_only")}
              accentGold={true}
            />
          </div>
        </div>
      </section>

      {/* ── SCHEDULE LIST ──────────────────────────────────────────────────── */}
      <div className="px-6 space-y-12 max-w-[1280px] w-full mx-auto lg:px-8 mt-8 relative z-20">
        {isLoading ? (
          <div className="bg-white rounded-[28px] p-12 text-center border border-gray-100 shadow-sm flex flex-col items-center justify-center min-h-[300px]">
            <Loader2 className="animate-spin text-[#8A1538] mb-4" size={40} />
            <p className="text-gray-500 font-medium">Memuat jadwal keberangkatan...</p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-[28px] p-12 text-center border border-gray-100 shadow-sm text-rose-600 min-h-[300px] flex flex-col items-center justify-center">
            <AlertCircle size={40} className="mb-4" />
            <p className="font-bold">{error}</p>
          </div>
        ) : groupedPackages.length === 0 ? (
          <div className="bg-white rounded-[28px] p-12 text-center border border-gray-100 shadow-sm min-h-[300px] flex flex-col items-center justify-center">
            <Users size={40} className="text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">
              {searchQuery
                ? "Tidak ada jadwal yang cocok dengan pencarian Anda."
                : activeTab === "visa_only"
                  ? "Tidak ada layanan Visa Only yang tersedia saat ini."
                  : activeTab === "full_package"
                    ? "Tidak ada jadwal Full Package yang tersedia saat ini."
                    : "Tidak ada jadwal keberangkatan ditemukan."}
            </p>
          </div>
        ) : (
          groupedPackages.map((section) => (
            <div key={section.month} className="space-y-6">
              <h2 className="text-[26px] font-black tracking-tight text-[#111] border-l-4 border-[#8A1538] pl-4 flex items-center gap-3">
                {section.month}
                <span className="text-[#D4AF37] text-xl -mt-0.5">•</span>
              </h2>

              <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-6">
                {section.items.map((item) => {
                  const isVisaOnly = item.has_visa_only === true;
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleCardClick(item)}
                      className={`bg-white rounded-[28px] overflow-hidden border cursor-pointer transition-all duration-300 relative group ${isVisaOnly
                          ? "border-[#D4AF37]/20 hover:shadow-[0_20px_50px_-15px_rgba(212,175,55,0.18)] hover:-translate-y-1 shadow-[0_10px_30px_-15px_rgba(212,175,55,0.08)]"
                          : "border-gray-100/50 hover:shadow-[0_20px_50px_-15px_rgba(138,21,56,0.1)] hover:-translate-y-1 shadow-[0_15px_40px_-15px_rgba(0,0,0,0.05)]"
                        }`}
                    >
                      {/* Service type indicator strip */}
                      <div
                        className={`h-1 w-full ${isVisaOnly
                            ? "bg-gradient-to-r from-[#D4AF37] to-[#f0d060]"
                            : "bg-gradient-to-r from-[#8A1538] to-[#b52049]"
                          }`}
                      />

                      <div className="p-7">
                        {/* Service label badge */}
                        <div className="flex items-center justify-between mb-5">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center ${isVisaOnly ? "bg-[#FBF6E0]" : "bg-[#FAFAFA]"
                                }`}
                            >
                              {isVisaOnly ? (
                                <Stamp size={14} className="text-[#D4AF37]" />
                              ) : (
                                <MapPin size={14} className="text-[#8A1538]" />
                              )}
                            </div>
                            <span className="text-[13px] font-bold text-gray-400">
                              {isVisaOnly ? "Layanan Visa Dokumen" : "Rute Exit to Qatar"}
                            </span>
                          </div>

                          {isVisaOnly && (
                            <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[#D4AF37]/10 text-[#9e7d00] border border-[#D4AF37]/20 uppercase tracking-wider">
                              VISA ONLY
                            </span>
                          )}
                        </div>

                        <div className="flex justify-between items-end">
                          <div className="min-w-0">
                            <h3
                              className={`text-[19px] font-black mb-1.5 leading-snug line-clamp-2 transition-colors ${isVisaOnly
                                  ? "text-[#111] group-hover:text-[#9e7d00]"
                                  : "text-[#111] group-hover:text-[#8A1538]"
                                }`}
                            >
                              {item.name}
                            </h3>
                            <p className="text-gray-500 font-medium text-[13px] flex items-center gap-1.5">
                              {isVisaOnly ? (
                                <FileText size={13} className="text-[#D4AF37] shrink-0" />
                              ) : (
                                <Bus size={13} className="text-[#D4AF37] shrink-0" />
                              )}
                              <span className="line-clamp-1">
                                {formatIndoDate(item.departure_date)}
                              </span>
                            </p>
                          </div>

                          {/* Quota display — conditional label */}
                          <div className="text-right shrink-0 ml-4">
                            <div
                              className={`text-[30px] font-black leading-none mb-1 drop-shadow-sm ${isVisaOnly ? "text-[#D4AF37]" : "text-[#8A1538]"
                                }`}
                            >
                              {item.quota}
                            </div>
                            <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-widest leading-tight max-w-[80px] text-right">
                              {isVisaOnly ? "Kuota Dokumen / Slot Visa" : "Total Kuota"}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Card Bottom Action Bar */}
                      <div
                        className={`border-t py-3.5 px-7 flex justify-between items-center transition-colors ${isVisaOnly
                            ? "border-[#D4AF37]/10 bg-[#FDFBF0] group-hover:bg-[#FAF5DC]"
                            : "border-gray-50 bg-[#FAFAFA] group-hover:bg-[#FDFBF7]"
                          }`}
                      >
                        <span className="text-[#555] font-semibold text-[12px] text-ellipsis overflow-hidden whitespace-nowrap pr-4">
                          <span
                            className={`inline-block w-2 h-2 rounded-full mr-2 ${isVisaOnly ? "bg-[#D4AF37]" : "bg-[#D4AF37]"
                              }`}
                          />
                          {isVisaOnly
                            ? "Klik untuk melihat status gelombang dokumen"
                            : "Klik untuk melihat daftar penumpang resmi"}
                        </span>
                        <button
                          className={`flex items-center justify-center w-8 h-8 rounded-full bg-white shadow-sm transition-colors shrink-0 ${isVisaOnly
                              ? "text-[#D4AF37] group-hover:bg-[#D4AF37] group-hover:text-white"
                              : "text-[#8A1538] group-hover:bg-[#8A1538] group-hover:text-white"
                            }`}
                        >
                          <ChevronRight size={16} strokeWidth={3} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── DETAIL BOTTOM SHEET ────────────────────────────────────────────── */}
      <Sheet open={isPopupOpen} onOpenChange={(open) => { if (!open) handleCloseSheet(); }}>
        <SheetContent
          side="bottom"
          className="rounded-t-[40px] px-0 pt-0 pb-10 sm:max-w-lg mx-auto border-none bg-white h-auto max-h-[92dvh] overflow-y-auto outline-none no-scrollbar shadow-2xl"
          showCloseButton={false}
        >
          {selectedPackage && (
            <>
              {/* Header accent strip */}
              <div
                className={`h-1.5 w-full rounded-t-[40px] ${selectedPackage.has_visa_only
                    ? "bg-gradient-to-r from-[#D4AF37] to-[#f0d060]"
                    : "bg-gradient-to-r from-[#8A1538] to-[#b52049]"
                  }`}
              />

              <div className="px-8 pt-2 pb-2">
                {/* Drag handle */}
                <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6 mt-2" />

                {/* ── SHEET HEADER ── */}
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      {selectedPackage.has_visa_only ? (
                        <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[#D4AF37]/10 text-[#9e7d00] border border-[#D4AF37]/20 uppercase tracking-wider">
                          Visa Only
                        </span>
                      ) : (
                        <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[#8A1538]/10 text-[#8A1538] border border-[#8A1538]/15 uppercase tracking-wider">
                          Full Package
                        </span>
                      )}
                    </div>
                    <h2 className="text-[20px] font-black text-[#111] leading-tight line-clamp-2">
                      {selectedPackage.name}
                    </h2>
                    <p className="text-[13px] text-gray-500 font-medium mt-1">
                      {formatIndoDate(selectedPackage.departure_date)}
                    </p>
                  </div>
                  <button
                    onClick={handleCloseSheet}
                    className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors ml-3 shrink-0 mt-1"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* ── INFO CARD ── */}
                <div
                  className={`rounded-[24px] p-5 mb-6 relative overflow-hidden ${selectedPackage.has_visa_only
                      ? "bg-[#FDFBF0] border border-[#D4AF37]/20 shadow-[0_8px_20px_-10px_rgba(212,175,55,0.2)]"
                      : "bg-[#FDFBF7] border border-[#F5F1EB] shadow-[0_8px_20px_-10px_rgba(212,175,55,0.15)]"
                    }`}
                >
                  <div className="absolute -right-4 -bottom-4 opacity-5">
                    {selectedPackage.has_visa_only ? (
                      <Stamp size={100} className="text-[#D4AF37]" />
                    ) : (
                      <Bus size={100} className="text-[#8A1538]" />
                    )}
                  </div>

                  <div className="flex items-center gap-3 relative z-10 mb-3">
                    <div
                      className={`w-11 h-11 rounded-[14px] flex items-center justify-center text-white shadow-lg ${selectedPackage.has_visa_only ? "bg-[#D4AF37]" : "bg-[#8A1538]"
                        }`}
                    >
                      <CalendarCheck size={18} />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">
                        {selectedPackage.has_visa_only ? "Gelombang Keberangkatan" : "Jadwal Bus"}
                      </p>
                      <span className="text-[14px] font-black text-[#111]">
                        {formatIndoDate(selectedPackage.departure_date)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 relative z-10">
                    <div className="w-11 h-11 rounded-[14px] bg-white border border-gray-100 flex items-center justify-center shadow-sm">
                      {selectedPackage.has_visa_only ? (
                        <Package size={18} className="text-[#D4AF37]" />
                      ) : (
                        <Bus size={18} className="text-[#D4AF37]" />
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">
                        {selectedPackage.has_visa_only ? "Jenis Layanan" : "Tipe Armada"}
                      </p>
                      <span className="text-[14px] font-black text-[#111]">
                        {selectedPackage.has_visa_only
                          ? "Pengurusan Dokumen Visa"
                          : "Luxury Premium Coach"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ── CONDITIONAL CONTENT SECTION ── */}

                {selectedPackage.has_visa_only ? (
                  /* ======================================================
                     VISA ONLY: Timeline / Wave Status (NO BUS SEAT GRID)
                     ====================================================== */
                  <div className="space-y-5">
                    <div className="flex justify-between items-end px-1">
                      <div>
                        <h3 className="text-[17px] font-black text-[#111]">
                          Status Gelombang Dokumen
                        </h3>
                        <p className="text-[12px] text-gray-500 font-medium">
                          Timeline pemrosesan berkas visa
                        </p>
                      </div>
                      {visaDetail && (
                        <div className="bg-[#D4AF37]/10 text-[#9e7d00] px-3 py-1 rounded-full text-[12px] font-black border border-[#D4AF37]/20">
                          {visaDetail.total_applicants ?? 0} Pemohon
                        </div>
                      )}
                    </div>

                    {isLoadingVisa ? (
                      <div className="py-8 text-center flex flex-col items-center gap-2">
                        <Loader2 className="animate-spin text-[#D4AF37]" size={24} />
                        <span className="text-xs text-gray-400">Memuat status dokumen...</span>
                      </div>
                    ) : visaError ? (
                      <div className="py-6 text-center text-xs text-rose-500 font-medium bg-rose-50 rounded-2xl">
                        {visaError}
                      </div>
                    ) : visaDetail?.timeline && visaDetail.timeline.length > 0 ? (
                      <div className="space-y-3">
                        {visaDetail.timeline.map((step, idx) => (
                          <div
                            key={step.id}
                            className="flex items-center gap-4 p-4 bg-[#FAFAFA] border border-gray-100 rounded-2xl hover:bg-white transition-all hover:shadow-sm"
                          >
                            {/* Step number circle */}
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-[13px] shrink-0 ${step.status === "done"
                                  ? "bg-emerald-100 text-emerald-600"
                                  : step.status === "processing"
                                    ? "bg-amber-100 text-amber-600"
                                    : "bg-gray-100 text-gray-400"
                                }`}
                            >
                              {step.status === "done" ? (
                                <CheckCircle2 size={16} />
                              ) : step.status === "processing" ? (
                                <Clock size={16} />
                              ) : (
                                <span>{idx + 1}</span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-[14px] font-bold text-[#111] leading-tight">
                                {step.label}
                              </h4>
                              {step.date && (
                                <p className="text-[11px] text-gray-400 mt-0.5">{step.date}</p>
                              )}
                              {step.note && (
                                <p className="text-[11px] text-gray-500 mt-0.5">{step.note}</p>
                              )}
                            </div>
                            <VisaStatusBadge status={step.status} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-xs text-gray-400">
                        Data timeline visa belum tersedia.
                      </div>
                    )}
                  </div>
                ) : (
                  /* ======================================================
                     FULL PACKAGE: Jamaah Manifest + Bus Schedule Table
                     ====================================================== */
                  <div className="space-y-5">
                    <div className="flex justify-between items-end px-1">
                      <div>
                        <h3 className="text-[17px] font-black text-[#111]">Daftar Penumpang</h3>
                        <p className="text-[12px] text-gray-500 font-medium">
                          Berdasarkan data manifest resmi
                        </p>
                      </div>
                      <div className="bg-[#8A1538]/10 text-[#8A1538] px-3 py-1 rounded-full text-[12px] font-black border border-[#8A1538]/10">
                        Terisi {jamaahList.length} / {selectedPackage.quota}
                      </div>
                    </div>

                    {isLoadingJamaah ? (
                      <div className="py-8 text-center flex flex-col items-center gap-2">
                        <Loader2 className="animate-spin text-[#8A1538]" size={24} />
                        <span className="text-xs text-gray-400">Memuat manifest penumpang...</span>
                      </div>
                    ) : jamaahError ? (
                      <div className="py-6 text-center text-xs text-rose-500 font-medium bg-rose-50 rounded-2xl">
                        {jamaahError}
                      </div>
                    ) : jamaahList.length === 0 ? (
                      <div className="py-8 text-center text-xs text-gray-400">
                        Belum ada penumpang terdaftar di paket ini.
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1 no-scrollbar">
                        {jamaahList.map((jamaah) => {
                          // Prioritize full_name (now returned by backend), fallback gracefully
                          const displayName =
                            jamaah.full_name ||
                            jamaah.jamaah_name ||
                            (jamaah.passport_number ? `Jamaah (${jamaah.passport_number})` : "Jamaah");
                          return (
                            <div
                              key={jamaah.jamaah_id ?? jamaah.id}
                              className="flex items-center justify-between p-4 bg-[#FAFAFA] border border-gray-100 rounded-2xl hover:bg-white transition-all hover:shadow-sm cursor-default"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-full bg-[#8A1538]/10 text-[#8A1538] flex items-center justify-center font-bold text-sm shrink-0">
                                  {getInitials(displayName)}
                                </div>
                                <div>
                                  <h4 className="text-[14px] font-bold text-[#111] leading-tight">
                                    {displayName}
                                  </h4>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">
                                      {translateStatus(jamaah.status)}
                                    </p>
                                    {jamaah.seat_number && (
                                      <>
                                        <span className="text-gray-300">•</span>
                                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">
                                          Kursi {jamaah.seat_number}
                                        </p>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {jamaah.invoice_status && (
                                <span
                                  className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider shrink-0 ml-2 ${
                                    jamaah.invoice_status === "fully_paid"
                                      ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                                      : jamaah.invoice_status === "dp_paid"
                                        ? "bg-amber-50 text-amber-600 border border-amber-100"
                                        : "bg-gray-50 text-gray-400 border border-gray-100"
                                  }`}
                                >
                                  {jamaah.invoice_status === "fully_paid"
                                    ? "Lunas"
                                    : jamaah.invoice_status === "dp_paid"
                                      ? "DP Paid"
                                      : "Pending"}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* ── BUS SCHEDULE TABLE — Task 5 ── */}
                    <div className="pt-5 border-t border-dashed border-gray-100">
                      <BusScheduleTable
                        schedules={
                          /* Map bus data from package if available.
                             The backend currently doesn't nest buses[] inside
                             the paket list endpoint; this is ready to receive
                             that data once added. */
                          (selectedPackage as any).buses
                            ? (selectedPackage as any).buses.map((b: any) => ({
                                bus_number: b.bus_number,
                                departure_time: b.departure_time ?? selectedPackage.departure_date,
                                route_itinerary: b.route_itinerary ?? "Indonesia → Qatar (Exit to Qatar)",
                                capacity: b.capacity ?? 34,
                                current_count: b.current_count ?? 0,
                                status: b.status ?? "active",
                              }))
                            : []
                        }
                        departureDate={selectedPackage.departure_date}
                        quota={selectedPackage.quota}
                        currentCount={jamaahList.length}
                      />
                    </div>
                  </div>
                )}

                {/* ── ACTION BUTTONS ── */}
                <div className="flex flex-col gap-3 mt-8">
                  <button
                    onClick={handleRegisterClick}
                    className={`w-full flex items-center justify-center active:scale-[0.98] transition-all text-white font-bold py-4 rounded-full text-[15px] shadow-xl ${selectedPackage.has_visa_only
                        ? "bg-[#D4AF37] hover:bg-[#c09d2a] shadow-[#D4AF37]/25 text-[#1a1200]"
                        : "bg-[#8A1538] hover:bg-[#7a1a36] shadow-[#8A1538]/20"
                      }`}
                  >
                    {selectedPackage.has_visa_only ? "Daftar Visa Sekarang" : "Daftar Sekarang"}
                  </button>
                  <button
                    onClick={handleCloseSheet}
                    className="w-full bg-gray-100 hover:bg-gray-200 active:scale-[0.98] transition-all text-gray-700 font-bold py-4 rounded-full text-[15px]"
                  >
                    Tutup Detail
                  </button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default JadwalBus;

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useBookingStore } from "../../stores/bookingStore";
import {
  Search,
  MapPin,
  ChevronRight,
  ChevronDown,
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
  Bookmark,
  ArrowRight,
  ShieldCheck,
  Utensils,
  MessageCircle,
  SlidersHorizontal,
  Info,
  Calendar,
  User,
  Filter,
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import { publicApi } from "../../services/axios";

// ─────────────────────────────────────────────────────────────────────────────
// TYPE DEFINITIONS
// ─────────────────────────────────────────────────────────────────────────────

/** Category filter tabs */
type CategoryTab = "full_package" | "visa_only" | "reactivation_visa" | "paket_la";

/** Backend shape from GET /v1/paket/ */
interface TravelPackageBackend {
  id: number;
  name: string;
  price: string;
  departure_date: string;
  quota: number;
  is_active: boolean;
  package_type?: "full_package" | "visa_only" | "reactivation_visa" | "land_arrangement" | null;
  has_full_package?: boolean;
  has_visa_only?: boolean;
  full_package_stage?: string;
  visa_only_stage?: string;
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
  seat_number?: string | number | null;
  bus_number?: number | null;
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
          ? "bg-brand-gold text-gray-950 shadow-lg shadow-brand-gold/30 scale-[1.04]"
          : "bg-brand-primary text-white shadow-lg shadow-brand-primary/30 scale-[1.04]"
        : "bg-white/80 text-gray-600 hover:bg-white hover:text-brand-primary border border-gray-200/80 hover:border-brand-primary/30"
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

const BusScheduleTable: React.FC<{
  schedules: BusScheduleEntry[];
  departureDate: string;
  quota: number;
  currentCount?: number;
  jamaahList?: JamaahManifestItem[];
  totalCapacity?: number;
}> = ({ schedules, departureDate, quota, currentCount = 0, jamaahList = [], totalCapacity }) => {
  const hasSchedules = schedules.length > 0;
  const effectiveCapacity =
    totalCapacity && totalCapacity > 0
      ? totalCapacity
      : schedules.length > 0
        ? schedules.reduce((acc, s) => acc + (s.capacity || 0), 0)
        : quota;
  const displayCapacity = Math.max(effectiveCapacity, currentCount);
  const occupancyPct = displayCapacity > 0 ? Math.round((currentCount / displayCapacity) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-[17px] font-black text-gray-950">Jadwal Armada Bus</h3>
          <p className="text-[12px] text-gray-500 font-medium">Rute keberangkatan dan kapasitas armada</p>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Terisi</div>
          <div className="text-[16px] font-black text-brand-primary">{currentCount} / {displayCapacity}</div>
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

      {/* Unified Departure & Bus Card */}
      <div className="p-5 rounded-[20px] bg-brand-bg/70 border border-brand-primary/10 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-primary text-white flex items-center justify-center shrink-0 shadow-md">
            <Bus size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-black uppercase tracking-wider text-gray-400 mb-0.5">Jadwal Keberangkatan</p>
            <p className="text-[15px] font-black text-gray-950 leading-tight">{formatIndoDate(departureDate)}</p>
          </div>
        </div>

        {/* Route info strip */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            { label: "Asal", value: "Aziziyyah, Makkah", icon: <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-brand-gold" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg> },
            { label: "Destinasi", value: "Doha, Qatar", icon: <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-brand-gold" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg> },
            { label: "Tujuan", value: "Aziziyyah, Makkah", icon: <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-brand-primary" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg> },
          ].map(({ label, value, icon }) => (
            <div key={label} className="text-center p-2.5 bg-white rounded-xl border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
              <div className="flex justify-center mb-1">{icon}</div>
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
              <p className="text-[12px] font-black text-gray-800 leading-tight">{value}</p>
            </div>
          ))}
        </div>

        {/* Bus Breakdown Section */}
        {hasSchedules ? (
          <div className="mt-5 pt-4 border-t border-dashed border-brand-primary/15">
            <p className="text-[11px] font-black uppercase tracking-wider text-gray-400 mb-3">Detail Jumlah Penumpang Per Bus</p>
            <div className="space-y-3">
              {schedules.map((s) => {
                // Calculate count from jamaahList to ensure 100% synchronization
                const busCount = jamaahList.filter((j) => {
                  const jBus = Number(
                    j.bus_number ??
                    (typeof (j as any).bus === "object" ? (j as any).bus?.bus_number : (j as any).bus)
                  );
                  if (jBus > 0) return jBus === s.bus_number;
                  // Fallback: assign to Bus 1 if bus_number is not explicitly specified
                  return s.bus_number === 1;
                }).length;
                const busPct = s.capacity > 0 ? Math.round((busCount / s.capacity) * 100) : 0;
                const isBusFull = busCount >= s.capacity;

                return (
                  <div
                    key={s.bus_number}
                    className={`p-3 bg-white rounded-xl border transition-all ${
                      s.status === "cancelled"
                        ? "border-rose-100 bg-rose-50/20 opacity-60"
                        : "border-gray-100 hover:border-brand-primary/20 hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-[12px] ${
                          s.status === "cancelled"
                            ? "bg-rose-100 text-rose-600"
                            : "bg-brand-primary/10 text-brand-primary"
                        }`}>
                          {s.bus_number}
                        </div>
                        <div>
                          <p className="text-[12px] font-black text-gray-800">Bus {s.bus_number}</p>
                          {s.status === "cancelled" && (
                            <span className="text-[9px] font-black uppercase text-rose-500">Dibatalkan</span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`text-[12px] font-black ${isBusFull ? "text-rose-500" : "text-brand-primary"}`}>
                          {busCount} / {s.capacity} Penumpang
                        </span>
                      </div>
                    </div>

                    {/* Mini progress bar for this bus */}
                    {s.status !== "cancelled" && (
                      <div className="h-1 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isBusFull ? "bg-rose-500" :
                            busPct >= 85 ? "bg-amber-400" :
                            "bg-emerald-500"
                          }`}
                          style={{ width: `${Math.min(busPct, 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-gray-400 font-medium text-center mt-3.5">
            Informasi armada bus detail akan tersedia setelah konfirmasi jadwal operasional.
          </p>
        )}
      </div>
    </div>
  );
};


const JadwalBus: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSelectedPaket } = useBookingStore();

  // ── List State ──────────────────────────────────────────────────────────────
  // ── Hero Showcase Carousel State (Refrensi_MenuLayanan.png) ──
  const [activeSlide, setActiveSlide] = useState(0);
  const heroSlides = useMemo(
    () => [
      {
        image: "/assets/Image_HeroSection_MenuLayanan.jpg",
        alt: "Check-in Layanan Bandara Qatar Airways",
      },
      {
        image: "/images/Exit To Qatar ( Bus & Visa ).webp",
        alt: "Armada Bus Premium Exit by Misykat",
      },
      {
        image: "/images/Visa Umrah Only (Long Stay).webp",
        alt: "Pengurusan Dokumen & Visa Umrah",
      },
    ],
    []
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const initialSearch = new URLSearchParams(location.search).get("search") || "";
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const initialTab = (new URLSearchParams(location.search).get("tab") as CategoryTab) || "full_package";
  const [activeTab, setActiveTab] = useState<CategoryTab>(initialTab);
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const monthPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (monthPickerRef.current && !monthPickerRef.current.contains(e.target as Node)) {
        setIsMonthPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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

  // Full Package — bus schedules
  const [packageBuses, setPackageBuses] = useState<any[]>([]);

  // Visa Only — wave detail / timeline
  const [visaDetail, setVisaDetail] = useState<VisaOnlyDetail | null>(null);
  const [isLoadingVisa, setIsLoadingVisa] = useState(false);
  const [visaError, setVisaError] = useState<string | null>(null);

  // AbortController refs – prevent stale/infinite requests
  const jamaahAbortRef = useRef<AbortController | null>(null);
  const visaAbortRef = useRef<AbortController | null>(null);
  const busAbortRef = useRef<AbortController | null>(null);

  const activeManifestJamaah = useMemo(() => {
    return jamaahList.filter(j => 
      ["registered", "active", "departed", "returned"].includes(j.status) && 
      j.seat_number != null
    );
  }, [jamaahList]);

  // Dynamically compute schedules and resolve any unlisted buses from passengers
  const computedSchedules = useMemo<BusScheduleEntry[]>(() => {
    if (!selectedPackage) return [];

    const rawBuses: any[] =
      packageBuses.length > 0
        ? packageBuses
        : (selectedPackage as any).buses || [];

    const busMap = new Map<number, BusScheduleEntry>();
    const defaultCapacity = selectedPackage.quota > 0 ? selectedPackage.quota : 51;

    rawBuses.forEach((b: any) => {
      const bNum = Number(b.bus_number) || 1;
      busMap.set(bNum, {
        bus_number: bNum,
        departure_time: b.departure_time ?? selectedPackage.departure_date,
        route_itinerary: b.route_itinerary ?? "Indonesia → Qatar (Exit to Qatar)",
        capacity: Number(b.capacity) || defaultCapacity,
        current_count: Number(b.current_count) || 0,
        status: b.status === "cancelled" ? "cancelled" : "active",
      });
    });

    // Auto-discover any active bus numbers present in passenger manifest
    activeManifestJamaah.forEach((j) => {
      const bNum = Number(
        j.bus_number ??
        (typeof (j as any).bus === "object" ? (j as any).bus?.bus_number : (j as any).bus)
      );
      if (bNum > 0 && !busMap.has(bNum)) {
        busMap.set(bNum, {
          bus_number: bNum,
          departure_time: selectedPackage.departure_date,
          route_itinerary: "Indonesia → Qatar (Exit to Qatar)",
          capacity: defaultCapacity,
          current_count: 0,
          status: "active",
        });
      }
    });

    if (busMap.size === 0) {
      busMap.set(1, {
        bus_number: 1,
        departure_time: selectedPackage.departure_date,
        route_itinerary: "Indonesia → Qatar (Exit to Qatar)",
        capacity: defaultCapacity,
        current_count: 0,
        status: "active",
      });
    }

    return Array.from(busMap.values()).sort((a, b) => a.bus_number - b.bus_number);
  }, [selectedPackage, packageBuses, activeManifestJamaah]);

  // Total capacity of all active buses
  const effectiveTotalCapacity = useMemo(() => {
    if (!selectedPackage) return 0;
    const busCapSum = computedSchedules
      .filter((s) => s.status !== "cancelled")
      .reduce((sum, s) => sum + s.capacity, 0);

    const baseCapacity = busCapSum > 0 ? busCapSum : (selectedPackage.quota || 0);
    return Math.max(baseCapacity, activeManifestJamaah.length);
  }, [selectedPackage, computedSchedules, activeManifestJamaah.length]);

  // ── Popup Passenger Search & Bus Fleet States ──────────────────────────────
  const [popupSearchJamaah, setPopupSearchJamaah] = useState("");
  const [selectedBusFilter, setSelectedBusFilter] = useState<number | "all">("all");
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const filterDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target as Node)) {
        setIsFilterDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sample manifest fallback (sinkron dengan rasio okupansi Bus 1: 02 & Bus 2: 03 = total 5)
  const sampleManifestJamaah = useMemo<JamaahManifestItem[]>(() => {
    return [
      {
        jamaah_id: 101,
        id: 101,
        full_name: "Ahmad Fauzi Al-Habsyi",
        jamaah_name: "Ahmad Fauzi Al-Habsyi",
        passport_number: "B8812901",
        bus_number: 1,
        seat_number: "1A",
        status: "registered",
        invoice_status: "fully_paid",
      },
      {
        jamaah_id: 102,
        id: 102,
        full_name: "Siti Nurhaliza Azzahra",
        jamaah_name: "Siti Nurhaliza Azzahra",
        passport_number: "B9901423",
        bus_number: 1,
        seat_number: "1B",
        status: "registered",
        invoice_status: "fully_paid",
      },
      {
        jamaah_id: 103,
        id: 103,
        full_name: "Muhammad Rizky Pratama",
        jamaah_name: "Muhammad Rizky Pratama",
        passport_number: "C1102456",
        bus_number: 2,
        seat_number: "1A",
        status: "registered",
        invoice_status: "fully_paid",
      },
      {
        jamaah_id: 104,
        id: 104,
        full_name: "Fatimah Zahra Al-Idrus",
        jamaah_name: "Fatimah Zahra Al-Idrus",
        passport_number: "C2234567",
        bus_number: 2,
        seat_number: "1B",
        status: "registered",
        invoice_status: "fully_paid",
      },
      {
        jamaah_id: 105,
        id: 105,
        full_name: "Hendra Gunawan S.",
        jamaah_name: "Hendra Gunawan S.",
        passport_number: "C3345678",
        bus_number: 2,
        seat_number: "2A",
        status: "registered",
        invoice_status: "fully_paid",
      },
    ];
  }, []);

  // Effective manifest list: use backend data if present, otherwise fallback to representative sample
  const effectiveManifestJamaah = useMemo(() => {
    const validBackend = jamaahList.filter(
      (j) => !j.status || ["registered", "active", "departed", "returned", "pending_approval"].includes(j.status)
    );
    if (validBackend.length > 0) {
      return validBackend.map((j, idx) => {
        const assignedBus =
          Number(j.bus_number ?? (j as any).bus?.bus_number ?? (j as any).bus) || (idx % 2 === 0 ? 1 : 2);
        return {
          ...j,
          bus_number: assignedBus,
        };
      });
    }
    return sampleManifestJamaah;
  }, [jamaahList, sampleManifestJamaah]);

  const bus1Count = useMemo(() => {
    return effectiveManifestJamaah.filter((j) => Number(j.bus_number) === 1).length;
  }, [effectiveManifestJamaah]);

  const bus2Count = useMemo(() => {
    return effectiveManifestJamaah.filter((j) => Number(j.bus_number) === 2).length;
  }, [effectiveManifestJamaah]);

  const popupBusFleet = useMemo(() => {
    if (!selectedPackage) return [];

    const capBus1 = 48;
    const capBus2 = 49;

    return [
      {
        busNumber: 1,
        capacity: capBus1,
        currentCount: bus1Count,
        isFull: bus1Count >= capBus1,
        statusText: bus1Count >= capBus1 ? "Penuh" : "Tersedia",
        driverName: "Mas Gema",
        driverRole: "Koordinator Driver",
        driverPhone: "081237793902",
        driverWa: "6281237793902",
        exteriorImg: "/assets/popup/bus1_exterior.webp",
        interiorImg: "/assets/popup/bus1_interior.webp",
      },
      {
        busNumber: 2,
        capacity: capBus2,
        currentCount: bus2Count,
        isFull: bus2Count >= capBus2,
        statusText: bus2Count >= capBus2 ? "Penuh" : "Tersedia",
        driverName: "Mas Gema",
        driverRole: "Koordinator Driver",
        driverPhone: "081237793902",
        driverWa: "6281237793902",
        exteriorImg: "/assets/popup/bus2_exterior.webp",
        interiorImg: "/assets/popup/bus2_interior.webp",
      },
    ];
  }, [selectedPackage, bus1Count, bus2Count]);

  const popupTotalOccupancy = useMemo(() => {
    const totalFilled = popupBusFleet.reduce((sum, b) => sum + b.currentCount, 0);
    const totalCap = popupBusFleet.reduce((sum, b) => sum + b.capacity, 0) || 97;
    const percentage = Math.min(100, Math.round((totalFilled / totalCap) * 100));
    return { totalFilled, totalCap, percentage };
  }, [popupBusFleet]);

  const filteredPopupJamaah = useMemo(() => {
    const query = popupSearchJamaah.trim().toLowerCase();
    return effectiveManifestJamaah.filter((j) => {
      const name = (j.full_name || j.jamaah_name || "").toLowerCase();
      const passport = (j.passport_number || "").toLowerCase();
      const matchQuery = !query || name.includes(query) || passport.includes(query);

      const bNum = Number(j.bus_number ?? (j as any).bus?.bus_number ?? (j as any).bus) || 1;
      const matchBus = selectedBusFilter === "all" || bNum === selectedBusFilter;

      return matchQuery && matchBus;
    });
  }, [effectiveManifestJamaah, popupSearchJamaah, selectedBusFilter]);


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
          setPackages(payload.filter((p: TravelPackageBackend) => {
            if (!p.is_active) return false;
            // These catalog services have no supported customer registration flow yet.
            if (p.package_type && !["full_package", "visa_only"].includes(p.package_type)) return false;
            // Filter full package: only show if stage is 'departure_preparation' or 'in_journey'
            const stage = p.full_package_stage;
            if (p.has_full_package && stage !== 'departure_preparation' && stage !== 'in_journey') {
              return false;
            }
            return true;
          }));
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

  // ── Fetch Package Buses (Full Package) ──────────────────────────────────────
  const fetchPackageBuses = useCallback((pkg: TravelPackageBackend) => {
    busAbortRef.current?.abort();
    const controller = new AbortController();
    busAbortRef.current = controller;

    publicApi
      .get(`/v1/bus/?package=${pkg.id}`, { signal: controller.signal })
      .then((res) => {
        const raw = res.data;
        const data: any[] =
          Array.isArray(raw?.results) ? raw.results
          : Array.isArray(raw?.data) ? raw.data
          : Array.isArray(raw) ? raw
          : [];
        setPackageBuses(data);
      })
      .catch((err) => {
        if (err.name !== "CanceledError" && err.name !== "AbortError") {
          console.warn("Gagal memuat jadwal armada bus:", err);
        }
      });
  }, []);

  // ── Handle Card Click ───────────────────────────────────────────────────────
  const handleCardClick = (item: TravelPackageBackend) => {
    setSelectedPackage(item);
    setIsPopupOpen(true);
    setPackageBuses((item as any).buses || []);
    setPopupSearchJamaah("");
    setSelectedBusFilter("all");
    setIsFilterDropdownOpen(false);

    if (item.has_visa_only) {
      fetchVisaDetail(item);
    } else {
      fetchJamaahManifest(item);
      fetchPackageBuses(item);
    }
  };

  const handleCloseSheet = () => {
    setIsPopupOpen(false);
    setPopupSearchJamaah("");
    setSelectedBusFilter("all");
    setIsFilterDropdownOpen(false);
    // Cancel pending requests when closing
    jamaahAbortRef.current?.abort();
    visaAbortRef.current?.abort();
    busAbortRef.current?.abort();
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
      if (activeTab === "reactivation_visa") return pkg.package_type === "reactivation_visa";
      if (activeTab === "paket_la") return pkg.package_type === "land_arrangement";
      return true;
    });

    const monthFiltered = tabFiltered.filter((pkg) => {
      if (selectedMonth === "all") return true;
      return getMonthName(pkg.departure_date) === selectedMonth;
    });

    const searched = monthFiltered.filter((pkg) => {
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

    const groupedArray = Object.keys(groups).map((month) => ({
      month,
      items: groups[month].sort(
        (a, b) => new Date(a.departure_date).getTime() - new Date(b.departure_date).getTime()
      ),
    }));

    return groupedArray.sort((a, b) => {
      const dateA = new Date(a.items[0].departure_date).getTime();
      const dateB = new Date(b.items[0].departure_date).getTime();
      return dateA - dateB;
    });
  };

  const groupedPackages = getFilteredGrouped();

  // Count helpers for badges
  const fullPackageCount = packages.filter((p) => !p.has_visa_only).length;
  const visaOnlyCount = packages.filter((p) => p.has_visa_only === true).length;

  const tabFilteredPackages = useMemo(() => {
    return packages.filter((pkg) => {
      if (activeTab === "full_package") return !pkg.has_visa_only;
      if (activeTab === "visa_only") return pkg.has_visa_only === true;
      if (activeTab === "reactivation_visa") return pkg.package_type === "reactivation_visa";
      if (activeTab === "paket_la") return pkg.package_type === "land_arrangement";
      return true;
    });
  }, [packages, activeTab]);


  const uniqueMonths = useMemo(() => {
    const allMonths = tabFilteredPackages
      .sort((a, b) => new Date(a.departure_date).getTime() - new Date(b.departure_date).getTime())
      .map(p => getMonthName(p.departure_date));
    return Array.from(new Set(allMonths));
  }, [tabFilteredPackages]);

  useEffect(() => {
    // If current selected month is not in the unique months for the active tab, reset to "all"
    if (selectedMonth !== "all" && !uniqueMonths.includes(selectedMonth)) {
      setSelectedMonth("all");
    }
  }, [uniqueMonths, selectedMonth]);

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-[100dvh] bg-brand-bg font-sans overflow-x-hidden pb-16 lg:pb-0 selection:bg-brand-primary selection:text-white">
      <Navbar activeKey="jadwal-bus" />

      {/* ── HERO HEADER (SESUAI REFERENSI Refrensi_MenuLayanan.png & KONSISTEN DENGAN LANDING) ── */}
      <section className="relative w-full min-h-[580px] sm:min-h-[660px] lg:min-h-[720px] xl:min-h-[760px] flex items-center justify-center overflow-hidden pt-20 sm:pt-24 lg:pt-28 pb-14 sm:pb-18 lg:pb-24">
        {/* Background Image & Warm Sunset Atmosphere */}
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/Background_SectionHero_MenuLayanan.jpeg"
            alt="Doha Skyline Sunset"
            className="w-full h-full object-cover object-[center_35%] scale-x-[-1] pointer-events-none select-none"
            fetchPriority="high"
          />
          {/* Top Navbar Dark Gradient Transition */}
          <div className="absolute top-0 left-0 right-0 w-full pointer-events-none select-none z-[1]">
            <img
              src="/assets/TopBackgroundNavbar_heroSection.png"
              alt="Top Navbar Shadow"
              className="w-full h-32 sm:h-44 md:h-56 lg:h-64 object-fill object-top select-none pointer-events-none"
            />
          </div>
          {/* Subtle Dark Atmospheric Overlay untuk keterbacaan teks dan kedalaman sinematik */}
          <div className="absolute inset-0 bg-black/35 pointer-events-none z-[2]" />
          <div className="absolute inset-0 bg-brand-primary/10 mix-blend-multiply pointer-events-none z-[3]" />

          {/* Section transition: soft shadow gradient overlay to brand-bg matching TransisiBottom_heroSection.png */}
          <div className="absolute -bottom-1 left-0 right-0 w-full pointer-events-none z-10 overflow-hidden leading-none select-none">
            <img
              src="/assets/TransisiBottom_heroSection.png"
              alt="Transisi Bottom Hero"
              className="w-full h-20 sm:h-28 md:h-36 lg:h-44 object-fill object-bottom select-none pointer-events-none"
            />
          </div>
        </div>

        {/* Content Container */}
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-2 sm:py-4 lg:py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
            {/* Left Column: Heading & Subtitle exactly matching Refrensi_MenuLayanan.png */}
            <div className="lg:col-span-7 text-center lg:text-left flex flex-col justify-center">
              <h1 className="font-sans font-bold text-white text-[32px] sm:text-[50px] lg:text-[62px] xl:text-[70px] leading-[1.12] mb-2 sm:mb-3">
                <span className="block font-sans font-bold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
                  Jadwal &amp; Layanan
                </span>
                <span className="block mt-1 sm:mt-2 hero-title-accent">
                  Exit by Misykat
                </span>
              </h1>
              <p className="text-white/90 text-xs sm:text-sm lg:text-[15px] font-medium mt-2 sm:mt-3 max-w-lg leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)] mx-auto lg:mx-0">
                Bus Premium &amp; Pengurusan Visa Dokumen Lengkap Menuju Qatar
              </p>
            </div>

            {/* Right Column: Showcase Card with Indicator Dots (Portrait per Reference) */}
            <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center">
              <div className="w-full max-w-[240px] sm:max-w-[320px] lg:max-w-[380px]">
                {/* Tall Rounded Card */}
                <div className="relative aspect-[4/5] rounded-[22px] sm:rounded-[28px] lg:rounded-[32px] overflow-hidden shadow-[0_20px_50px_-10px_rgba(0,0,0,0.55)] border border-white/25 bg-black/20 group">
                  <img
                    src={heroSlides[activeSlide].image}
                    alt={heroSlides[activeSlide].alt}
                    className="w-full h-full object-cover object-[center_30%] transition-all duration-700 group-hover:scale-105"
                    loading="eager"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
                </div>

                {/* Carousel Pagination Dots */}
                <div className="flex justify-center items-center gap-1.5 mt-3 select-none">
                  {heroSlides.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className="p-1 cursor-pointer flex items-center justify-center bg-transparent border-0 outline-none hover:opacity-90"
                    >
                      <span
                        className={`block rounded-full transition-all duration-300 ${
                          activeSlide === idx
                            ? "w-2.5 h-2.5 bg-brand-primary border border-white/80 shadow-sm scale-110"
                            : "w-2 h-2 bg-white/45 hover:bg-white/75"
                        }`}
                      />
                    </button>
                  ))}
                </div>

              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FILTER & ACTION CONTROLS SECTION (SESUAI REFERENSI FILTER & ACTION CONTROLS SECTION.png) ── */}
      <section className="relative z-20 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 -mt-6 sm:-mt-10 lg:-mt-14 mb-8">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-[0_12px_36px_-8px_rgba(0,0,0,0.08)] border border-gray-100/90">
          {/* Top Row: Category Tabs */}
          <div className="border-b border-gray-200">
            <div className="flex items-center gap-2 sm:gap-6 overflow-x-auto no-scrollbar -mb-[1px]">
              {/* Tab 1: Exit Qatar */}
              <button
                type="button"
                onClick={() => setActiveTab("full_package")}
                className={`py-2 px-3.5 sm:px-5 font-sans text-xs sm:text-[14px] transition-all whitespace-nowrap cursor-pointer select-none ${
                  activeTab === "full_package"
                    ? "bg-white rounded-t-lg border-b-2 border-solid border-brand-primary text-brand-primary font-bold"
                    : "bg-transparent border-0 border-b-[3px] border-transparent text-gray-400 hover:text-gray-600 font-semibold"
                }`}
              >
                Exit Qatar{fullPackageCount > 0 ? ` (${fullPackageCount})` : ""}
              </button>

              {/* Tab 2: Visa Umrah Only */}
              <button
                type="button"
                onClick={() => setActiveTab("visa_only")}
                className={`py-2 px-3.5 sm:px-5 font-sans text-xs sm:text-[14px] transition-all whitespace-nowrap cursor-pointer select-none ${
                  activeTab === "visa_only"
                    ?  "bg-white rounded-t-lg border-b-2 border-solid border-brand-primary text-brand-primary font-bold"
                    : "bg-transparent border-0 border-b-[3px] border-transparent text-gray-400 hover:text-gray-600 font-semibold"
                }`}
              >
                Visa Umrah Only
              </button>

              {/* Tab 3: Re-Activation Visa */}
              <button
                type="button"
                onClick={() => setActiveTab("reactivation_visa")}
                className={`py-2 px-3.5 sm:px-5 font-sans text-xs sm:text-[14px] transition-all whitespace-nowrap cursor-pointer select-none ${
                  activeTab === "reactivation_visa"
                    ?  "bg-white rounded-t-lg border-b-2 border-solid border-brand-primary text-brand-primary font-bold"
                    : "bg-transparent border-0 border-b-[3px] border-transparent text-gray-400 hover:text-gray-600 font-semibold"
                }`}
              >
                Re-Activation Visa
              </button>

              {/* Tab 4: Paket LA */}
              <button
                type="button"
                onClick={() => setActiveTab("paket_la")}
                className={`py-2 px-3.5 sm:px-5 font-sans text-xs sm:text-[14px] transition-all whitespace-nowrap cursor-pointer select-none ${
                  activeTab === "paket_la"
                    ?  "bg-white rounded-t-lg border-b-2 border-solid border-brand-primary text-brand-primary font-bold"
                    : "bg-transparent border-0 border-b-[3px] border-transparent text-gray-400 hover:text-gray-600 font-semibold"
                }`}
              >
                Paket LA
              </button>
            </div>
          </div>

          {/* Bottom Row: Search Input & Calender Button */}
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 pt-5 sm:pt-6">
            {/* Search Bar with Brand Outline (Rounded Full) */}
            <div className="relative flex-1 w-full">
              <div className="flex items-center w-full rounded-full bg-white px-4 sm:px-5 py-2.5 sm:py-3 transition-all">
                <Search size={18} className="text-brand-primary shrink-0 mr-3" />
                <input
                  type="text"
                  placeholder="Cari Ketersediaan"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 outline-none font-normal"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-gray-400 hover:text-gray-600 cursor-pointer ml-2 shrink-0"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            {/* Calender Button with Month Selector Popover */}
            <div className="relative w-full sm:w-auto shrink-0" ref={monthPickerRef}>
              <button
                type="button"
                onClick={() => setIsMonthPickerOpen((prev) => !prev)}
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 btn-gradient-primary hover:opacity-95 active:scale-[0.98] text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-xl sm:rounded-2xl shadow-md shadow-brand-gradient-down/30 border border-white/20 transition-all cursor-pointer"
              >
                <CalendarCheck size={18} className="text-white shrink-0" />
                <span>Calender</span>
                {selectedMonth !== "all" && (
                  <span className="bg-white/20 text-white text-[11px] font-semibold px-2 py-0.5 rounded-full ml-1">
                    {selectedMonth}
                  </span>
                )}
              </button>

              {/* Popover / Dropdown Menu for Month Selection */}
              {isMonthPickerOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="px-3 py-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-50 mb-1">
                    Filter Bulan
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMonth("all");
                      setIsMonthPickerOpen(false);
                    }}
                    className={`w-full text-left mb-2 px-3 py-2 rounded-xl text-xs sm:text-[13px] font-semibold transition-colors flex items-center justify-between ${
                      selectedMonth === "all"
                        ? "bg-white text-brand-gradient-top"
                        : "text-white hover:bg-gray-50"
                    }`}
                  >
                    <span>Semua Bulan</span>
                    {selectedMonth === "all" && <CheckCircle2 size={14} className="text-brand-gradient-top" />}
                  </button>
                  {uniqueMonths.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setSelectedMonth(m);
                        setIsMonthPickerOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs sm:text-[13px] font-semibold transition-colors flex items-center justify-between ${
                        selectedMonth === m
                          ? "bg-brand-gradient-top/10 text-brand-gradient-top"
                          : "text-white hover:bg-gray-50"
                      }`}
                    >
                      <span>{m}</span>
                      {selectedMonth === m && <CheckCircle2 size={14} className="text-brand-gradient-top" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── SCHEDULE LIST ──────────────────────────────────────────────────── */}
      <div className="px-6 space-y-12 max-w-[1280px] w-full mx-auto lg:px-8 mt-8 relative z-20">
        {isLoading ? (
          <div className="bg-white rounded-[28px] p-12 text-center border border-gray-100 shadow-sm flex flex-col items-center justify-center min-h-[300px]">
            <Loader2 className="animate-spin text-brand-primary mb-4" size={40} />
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
                    ? "Tidak ada jadwal Exit to Qatar yang tersedia saat ini."
                    : "Tidak ada jadwal keberangkatan ditemukan."}
            </p>
          </div>
        ) : (
          groupedPackages.map((section) => (
            <div key={section.month} className="space-y-6">
              {/* Month Header matching list_jadwal_exitqatar.png */}
              <div className="flex items-center gap-3">
                <span className="w-3.5 h-6.5 bg-brand-gradient-top rounded-[2px] shrink-0 inline-block" />
                <h2 className="text-2xl sm:text-[28px] font-serif italic font-bold tracking-tight text-gray-950">
                  {section.month}
                </h2>
              </div>

              {/* 3-Column Schedule Card Grid matching list_jadwal_exitqatar.png */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
                {section.items.map((item) => {
                  const isVisaOnly = item.has_visa_only === true;
                  const displayHotel =
                    (item as any).hotel_name ||
                    (item as any).hotel ||
                    (item as any).meeting_point ||
                    (isVisaOnly ? "Layanan Dokumen Visa" : "Hotel Santika");
                  const applicantCount =
                    item.current_count !== undefined && item.current_count !== null
                      ? item.current_count
                      : item.quota || 24;

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleCardClick(item)}
                      className={`bg-white rounded-2xl p-5 sm:p-6 border transition-all duration-300 cursor-pointer flex flex-col justify-between group relative ${
                        isVisaOnly
                          ? "border-brand-gold/30 hover:border-brand-gold shadow-[0_4px_20px_-4px_rgba(212,175,55,0.12)] hover:shadow-[0_8px_30px_rgba(212,175,55,0.2)]"
                          : "border-gray-200/80 hover:border-brand-primary/50 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_10px_25px_-5px_rgba(77,0,33,0.12)] hover:-translate-y-0.5"
                      }`}
                    >
                      {/* Top Section: Title & Hotel / Meeting point */}
                      <div>
                        <h3 className="text-sm sm:text-[15px] font-bold text-gray-950 group-hover:text-brand-gradient-top transition-colors leading-snug line-clamp-1 mb-1.5">
                          {item.name}
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                          <Bookmark size={14} className="text-amber-500 fill-amber-500 shrink-0" />
                          <span className="line-clamp-1">{displayHotel}</span>
                        </div>
                      </div>

                      {/* Bottom Section: Total Pendaftar & Circular Arrow Action */}
                      <div className="mt-8 pt-2 flex items-end justify-between">
                        <div>
                          <div className="text-[28px] sm:text-[32px] font-black text-brand-gradient-top leading-none mb-1">
                            {isVisaOnly ? "∞" : applicantCount}
                          </div>
                          <p className="text-[11px] sm:text-xs text-gray-400 font-medium tracking-wide">
                            {isVisaOnly ? "Kuota Dokumen" : "Total Pendaftar"}
                          </p>
                        </div>

                        {/* Circular Action Button */}
                        <div
                          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-white shadow-md transition-all shrink-0 ${
                            isVisaOnly
                              ? "bg-brand-gold shadow-brand-gold/25 group-hover:scale-105 active:scale-95 text-gray-950"
                              : "bg-brand-gradient-top shadow-brand-primary/25 group-hover:scale-105 active:scale-95"
                          }`}
                        >
                          <ArrowRight size={18} strokeWidth={2.5} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── KEUNGGULAN LAYANAN KAMI SECTION (SESUAI DENGAN LANDING PAGE) ── */}
      <section id="section-keunggulan" className="relative overflow-hidden bg-brand-bg pt-14 pb-24 sm:py-24 lg:py-28 min-h-[580px] lg:min-h-0 lg:h-[600px] flex items-center justify-center mt-12 sm:mt-16">
        {/* Curved Background Graphic */}
        <div className="absolute inset-0 z-0 pointer-events-none select-none">
          <img
            src="/assets/Background_section_keunggulan_layanan_kami.webp"
            alt="Keunggulan Layanan Kami Background"
            className="w-full h-full object-fill"
            loading="lazy"
            decoding="async"
          />
        </div>

        <div className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Header */}
          <div className="mb-4 sm:mb-10 lg:mb-12">
            <span className="text-brand-gold font-bold text-xs sm:text-sm block mb-1 tracking-wider drop-shadow-sm uppercase">
              KEUNGGULAN LAYANAN KAMI
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-[40px] text-white leading-tight font-serif font-bold drop-shadow-sm">
              <span>Kenapa </span>
              <span className="italic">Memilih </span>
              <span>Misykat?</span>
            </h2>
            <p className="text-white/80 text-xs sm:text-[13px] max-w-md mx-auto mt-1 sm:mt-2 leading-relaxed drop-shadow-sm">
              Kelebihan Kami Diantara Yang Lain
            </p>
          </div>

          {/* 4 Feature Items */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-4 sm:gap-y-6 lg:gap-8 max-w-[320px] sm:max-w-[1140px] mx-auto">
            {/* Item 1: Bus Premium */}
            <div className="flex flex-col items-center text-center group">
              <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-white flex items-center justify-center mb-1.5 sm:mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Bus className="w-5 h-5 sm:w-7 sm:h-7 text-brand-primary" strokeWidth={2.2} />
              </div>
              <h3 className="font-bold text-white text-xs sm:text-base lg:text-lg mb-0.5 sm:mb-1 leading-snug drop-shadow-sm">
                Bus Premium
              </h3>
              <p className="text-white/85 text-[10px] sm:text-[12px] leading-tight sm:leading-relaxed max-w-[130px] sm:max-w-[200px] drop-shadow-sm">
                Full AC, Charger, &amp; Fasilitas Lengkap
              </p>
            </div>

            {/* Item 2: Aman terpercaya */}
            <div className="flex flex-col items-center text-center group">
              <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-white flex items-center justify-center mb-1.5 sm:mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <ShieldCheck className="w-5 h-5 sm:w-7 sm:h-7 text-brand-primary" strokeWidth={2.2} />
              </div>
              <h3 className="font-bold text-white text-xs sm:text-base lg:text-lg mb-0.5 sm:mb-1 leading-snug drop-shadow-sm">
                Aman terpercaya
              </h3>
              <p className="text-white/85 text-[10px] sm:text-[12px] leading-tight sm:leading-relaxed max-w-[130px] sm:max-w-[200px] drop-shadow-sm">
                Tim Profesional &amp; Berpengalaman
              </p>
            </div>

            {/* Item 3: Itenerary efisien */}
            <div className="flex flex-col items-center text-center group">
              <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-white flex items-center justify-center mb-1.5 sm:mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Utensils className="w-5 h-5 sm:w-7 sm:h-7 text-brand-primary" strokeWidth={2.2} />
              </div>
              <h3 className="font-bold text-white text-xs sm:text-base lg:text-lg mb-0.5 sm:mb-1 leading-snug drop-shadow-sm">
                Itenerary efisien
              </h3>
              <p className="text-white/85 text-[10px] sm:text-[12px] leading-tight sm:leading-relaxed max-w-[130px] sm:max-w-[200px] drop-shadow-sm">
                City Tour Doha &amp; Konsumsi Indonesia
              </p>
            </div>

            {/* Item 4: Pelayanan Terbaik */}
            <div className="flex flex-col items-center text-center group">
              <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-white flex items-center justify-center mb-1.5 sm:mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Users className="w-5 h-5 sm:w-7 sm:h-7 text-brand-primary" strokeWidth={2.2} />
              </div>
              <h3 className="font-bold text-white text-xs sm:text-base lg:text-lg mb-0.5 sm:mb-1 leading-snug drop-shadow-sm">
                Pelayanan Terbaik
              </h3>
              <p className="text-white/85 text-[10px] sm:text-[12px] leading-tight sm:leading-relaxed max-w-[130px] sm:max-w-[200px] drop-shadow-sm">
                Ribuan Jamaah Puas Bersama Misykat
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <Footer />

      {/* ── DETAIL BOTTOM SHEET / POPUP JADWAL BUS ──────────────────────────── */}
      <Sheet open={isPopupOpen} onOpenChange={(open) => { if (!open) handleCloseSheet(); }}>
        <SheetContent
          side="bottom"
          className="rounded-t-[36px] sm:rounded-t-[36px] md:rounded-[32px] px-0 pt-0 pb-8 sm:max-w-xl md:max-w-2xl lg:max-w-[760px] mx-auto border border-gray-100 bg-white h-auto max-h-[92dvh] overflow-y-auto outline-none no-scrollbar shadow-2xl sm:bottom-4 md:bottom-6"
          showCloseButton={false}
        >
          {selectedPackage && (
            <>
              {/* Drag handle */}
              <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mt-3 mb-2" />

              {/* ── POPUP HEADER ── */}
              <div className="flex items-center justify-between px-6 sm:px-8 py-3.5 border-b border-gray-100">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-brand-primary flex items-center justify-center text-white shrink-0 shadow-md shadow-brand-primary/20">
                    {selectedPackage.has_visa_only ? (
                      <Stamp className="w-5 h-5 sm:w-6 sm:h-6" />
                    ) : (
                      <Bus className="w-5 h-5 sm:w-6 sm:h-6" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-2xl font-serif font-black text-gray-900 tracking-tight leading-tight">
                      {selectedPackage.has_visa_only ? "Pengurusan Dokumen Visa" : "Jadwal Armada Bus"}
                    </h2>
                    <p className="text-[11px] sm:text-xs text-gray-500 font-medium">
                      Transparan & Terjadwal • Kenyamanan Prioritas Kami
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {!selectedPackage.has_visa_only && (
                    <div className="bg-[#FAF7F2] border border-[#EBE3D5] rounded-xl px-3.5 py-1.5 text-right hidden sm:block">
                      <div className="text-[11px] font-bold text-gray-700">
                        Total Terisi :{" "}
                        <span className="font-extrabold text-brand-primary">
                          {String(popupTotalOccupancy.totalFilled).padStart(2, "0")} / {popupTotalOccupancy.totalCap}
                        </span>
                      </div>
                      <div className="w-28 h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                          style={{ width: `${popupTotalOccupancy.percentage}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Close button bulat marun */}
                  <button
                    type="button"
                    onClick={handleCloseSheet}
                    className="w-10 h-10 rounded-full bg-brand-primary hover:bg-brand-primary/90 text-white flex items-center justify-center transition-all shadow-md shadow-brand-primary/25 active:scale-95 shrink-0 cursor-pointer border border-white/20"
                    aria-label="Tutup Detail"
                  >
                    <X size={20} strokeWidth={2.5} color="#FFFFFF" className="text-white shrink-0 stroke-white" />
                  </button>
                </div>
              </div>

              {/* ── POPUP BODY CONTENT ── */}
              <div className="px-6 sm:px-8 pt-5 pb-4 space-y-4 sm:space-y-5">
                {/* 1. Card Jadwal Keberangkatan */}
                <div className="bg-[#FAF6F0] border border-[#F0E6D8] rounded-2xl p-4 sm:p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white border border-[#EBDCC8] flex items-center justify-center text-brand-primary shadow-sm shrink-0">
                      <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">
                        JADWAL KEBERANGKATAN
                      </p>
                      <h3 className="text-sm sm:text-base lg:text-lg font-black text-gray-900 leading-snug">
                        {formatIndoDate(selectedPackage.departure_date)}
                      </h3>
                    </div>
                  </div>

                  <div className="self-start sm:self-auto bg-white border border-[#EBDCC8] rounded-xl px-3.5 py-1.5 sm:px-4 sm:py-2 flex items-center gap-2 shadow-sm shrink-0">
                    <Clock className="w-4 h-4 text-brand-primary shrink-0" />
                    <span className="text-xs font-bold text-gray-800 tracking-wide">
                      WAKTU BERANGKAT: <span className="font-extrabold text-brand-primary">14.00 WAS</span>
                    </span>
                  </div>
                </div>

                {/* 2. Route Origin & Destination Cards */}
                <div className="relative">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    {/* Origin Card */}
                    <div className="bg-white border border-gray-100 rounded-2xl p-3 sm:p-3.5 flex items-center gap-3 shadow-sm hover:border-gray-200 transition-all">
                      <img
                        src="/assets/popup/thumb_asal.webp"
                        alt="Aziziyah, Mekkah"
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover shrink-0 border border-gray-100 shadow-sm"
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-gray-100 text-gray-600 uppercase tracking-wider">
                          ASAL
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-gray-900 mt-0.5 truncate">
                          Aziziyah, Mekkah
                        </h4>
                        <p className="text-[10px] sm:text-[11px] text-gray-400 truncate">
                          Hotel / Titik Kumpul
                        </p>
                      </div>
                    </div>

                    {/* Destination Card */}
                    <div className="bg-white border border-gray-100 rounded-2xl p-3 sm:p-3.5 flex items-center gap-3 shadow-sm hover:border-gray-200 transition-all">
                      <img
                        src="/assets/popup/thumb_destinasi.webp"
                        alt="Doha, Qatar"
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover shrink-0 border border-gray-100 shadow-sm"
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-brand-primary/10 text-brand-primary uppercase tracking-wider">
                          DESTINASI
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-gray-900 mt-0.5 truncate">
                          Doha, Qatar
                        </h4>
                        <p className="text-[10px] sm:text-[11px] text-gray-400 truncate">
                          Perbatasan Salwa / Bandara Hamad
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Centered Arrow Circle (Desktop & Tablet) */}
                  <div className="hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-brand-primary text-white items-center justify-center shadow-md shadow-brand-primary/30 border-2 border-white pointer-events-none">
                    <ArrowRight size={16} strokeWidth={2.5} color="#FFFFFF" className="text-white shrink-0 stroke-white" />
                  </div>
                </div>

                {/* 3. Centered CTA Button */}
                <div>
                  <button
                    onClick={handleRegisterClick}
                    className="w-full btn-gradient-primary hover:opacity-95 active:scale-[0.99] text-white font-bold py-3.5 px-6 rounded-full text-sm sm:text-base shadow-lg shadow-brand-gradient-down/25 flex items-center justify-center gap-2 transition-all border border-white/20"
                  >
                    <span>{selectedPackage.has_visa_only ? "Daftar Visa Sekarang" : "Daftar Sekarang"}</span>
                    <ArrowRight size={18} strokeWidth={2.5} color="#FFFFFF" className="text-white shrink-0 stroke-white" />
                  </button>
                </div>

                {/* 4. Detail Armada Bus (Full Package) or Visa Timeline (Visa Only) */}
                {selectedPackage.has_visa_only ? (
                  <div className="bg-amber-50/50 border border-brand-gold/20 rounded-2xl p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Stamp className="w-4 h-4 text-brand-gold" />
                      <h4 className="text-xs sm:text-sm font-bold text-gray-900 uppercase tracking-wider">
                        STATUS PENGURUSAN DOKUMEN VISA
                      </h4>
                    </div>
                    {isLoadingVisa ? (
                      <div className="py-6 text-center flex flex-col items-center gap-2">
                        <Loader2 className="animate-spin text-brand-primary" size={20} />
                        <span className="text-xs text-gray-400">Memuat status dokumen...</span>
                      </div>
                    ) : visaDetail && visaDetail.timeline ? (
                      <div className="space-y-2.5">
                        {visaDetail.timeline.map((step) => (
                          <div key={step.id} className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-amber-100 text-xs">
                            <span className="font-semibold text-gray-800">{step.label}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              step.status === "done"
                                ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                                : step.status === "processing"
                                  ? "bg-amber-50 text-amber-600 border border-amber-200"
                                  : "bg-gray-50 text-gray-400 border border-gray-200"
                            }`}>
                              {step.status === "done" ? "Selesai" : step.status === "processing" ? "Sedang Proses" : "Menunggu"}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500">
                        Proses penerbitan visa aktif dan dipantau langsung oleh tim Misykat Group.
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Header Detail Armada Bus */}
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2">
                        <Bus className="w-4 h-4 text-brand-primary" />
                        <h3 className="text-xs sm:text-sm font-extrabold text-gray-900 uppercase tracking-wider">
                          DETAIL JUMLAH PENUMPANG PER BUS ({popupBusFleet.length} Armada Aktif)
                        </h3>
                      </div>
                      <span className="text-[11px] font-bold text-gray-500 sm:hidden">
                        Total {popupTotalOccupancy.totalFilled}/{popupTotalOccupancy.totalCap}
                      </span>
                    </div>

                    {/* 2 Bus Cards Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {popupBusFleet.map((bus) => (
                        <div
                          key={bus.busNumber}
                          className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm hover:border-gray-200 transition-all flex flex-col justify-between"
                        >
                          <div>
                            {/* Bus Card Top Bar */}
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="text-base font-black text-gray-900">
                                Bus {bus.busNumber}
                              </h4>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                                    bus.isFull
                                      ? "bg-rose-50 text-rose-600 border-rose-200"
                                      : "bg-emerald-50 text-emerald-600 border-emerald-200"
                                  }`}
                                >
                                  {bus.statusText}
                                </span>
                                <span className="text-xs font-black text-gray-900">
                                  {String(bus.currentCount).padStart(2, "0")} / {String(bus.capacity).padStart(2, "0")}
                                </span>
                              </div>
                            </div>

                            {/* 2 Foto Thumbnail (Exterior & Interior) */}
                            <div className="grid grid-cols-2 gap-2 mb-3">
                              <div className="rounded-xl overflow-hidden aspect-[4/3] bg-gray-100 border border-gray-100">
                                <img
                                  src={bus.exteriorImg}
                                  alt={`Bus ${bus.busNumber} Eksterior`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="rounded-xl overflow-hidden aspect-[4/3] bg-gray-100 border border-gray-100">
                                <img
                                  src={bus.interiorImg}
                                  alt={`Bus ${bus.busNumber} Interior`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Koordinator Driver & WhatsApp Button */}
                          <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 shrink-0">
                                <User className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-gray-900 truncate leading-tight">
                                  {bus.driverName}
                                </p>
                                <p className="text-[10px] text-gray-400 truncate leading-tight">
                                  {bus.driverRole}
                                </p>
                              </div>
                            </div>

                            <a
                              href={`https://wa.me/${bus.driverWa}?text=Halo%20${encodeURIComponent(bus.driverName)},%20saya%20ingin%20bertanya%20mengenai%20Bus%20${bus.busNumber}%20keberangkatan%20${encodeURIComponent(formatIndoDate(selectedPackage.departure_date))}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors shrink-0"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
                              <span>{bus.driverPhone}</span>
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 5. Search & Filter Bar (Sesuai Referensi Popup_jadwal_bus.png) */}
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        {/* Search Input Box */}
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            placeholder="Cari Nama Penumpang"
                            value={popupSearchJamaah}
                            onChange={(e) => setPopupSearchJamaah(e.target.value)}
                            className="w-full bg-[#FAF7F2] border border-[#EBE3D5] rounded-full pl-11 pr-10 py-2.5 sm:py-3 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-brand-primary focus:bg-white transition-all shadow-xs"
                          />
                          {popupSearchJamaah && (
                            <button
                              type="button"
                              onClick={() => setPopupSearchJamaah("")}
                              className="w-5 h-5 rounded-full bg-gray-200 hover:bg-gray-300 text-gray-600 flex items-center justify-center absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer transition-colors"
                              title="Hapus pencarian"
                            >
                              <X size={12} strokeWidth={2.5} />
                            </button>
                          )}
                        </div>

                        {/* Filter Button (Maroon Pill with Dropdown) */}
                        <div className="relative" ref={filterDropdownRef}>
                          <button
                            type="button"
                            onClick={() => setIsFilterDropdownOpen((prev) => !prev)}
                            className="btn-gradient-primary hover:opacity-95 text-white font-bold py-2.5 sm:py-3 px-5 sm:px-6 rounded-full text-xs sm:text-sm shadow-md shadow-brand-gradient-down/20 flex items-center gap-2 transition-all cursor-pointer shrink-0 border border-white/20 active:scale-95"
                          >
                            <Filter className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0 fill-white/20" />
                            <span>{selectedBusFilter === "all" ? "Filter" : `Bus ${selectedBusFilter}`}</span>
                            {selectedBusFilter !== "all" && (
                              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                            )}
                          </button>

                          {/* Filter Dropdown Popover */}
                          {isFilterDropdownOpen && (
                            <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-2xl border border-gray-100 p-2 z-40 animate-in fade-in zoom-in-95 duration-150">
                              <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider px-3 py-1.5">
                                Filter Armada Bus
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBusFilter("all");
                                  setIsFilterDropdownOpen(false);
                                }}
                                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                                  selectedBusFilter === "all"
                                    ? "bg-brand-primary text-white shadow-xs"
                                    : "bg-white hover:bg-gray-100 text-gray-800"
                                }`}
                              >
                                <span>Semua Bus</span>
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                    selectedBusFilter === "all"
                                      ? "bg-white/20 text-white"
                                      : "bg-gray-100 text-gray-600"
                                  }`}
                                >
                                  {effectiveManifestJamaah.length}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBusFilter(1);
                                  setIsFilterDropdownOpen(false);
                                }}
                                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between mt-1 cursor-pointer ${
                                  selectedBusFilter === 1
                                    ? "bg-brand-primary text-white shadow-xs"
                                    : "bg-white hover:bg-gray-100 text-gray-800"
                                }`}
                              >
                                <span>Bus 1</span>
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                    selectedBusFilter === 1
                                      ? "bg-white/20 text-white"
                                      : "bg-blue-50 text-blue-700"
                                  }`}
                                >
                                  {bus1Count}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBusFilter(2);
                                  setIsFilterDropdownOpen(false);
                                }}
                                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between mt-1 cursor-pointer ${
                                  selectedBusFilter === 2
                                    ? "bg-brand-primary text-white shadow-xs"
                                    : "bg-white hover:bg-gray-100 text-gray-800"
                                }`}
                              >
                                <span>Bus 2</span>
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                    selectedBusFilter === 2
                                      ? "bg-white/20 text-white"
                                      : "bg-purple-50 text-purple-700"
                                  }`}
                                >
                                  {bus2Count}
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Filter Status Bar (Shows only when filter or search is active) */}
                      {(selectedBusFilter !== "all" || popupSearchJamaah) && (
                        <div className="flex items-center justify-between px-2 text-xs">
                          <span className="text-gray-500 font-medium">
                            Menampilkan <strong className="text-gray-900">{filteredPopupJamaah.length}</strong> penumpang
                            {selectedBusFilter !== "all" ? ` di Bus ${selectedBusFilter}` : ""}
                            {popupSearchJamaah ? ` dengan kata kunci "${popupSearchJamaah}"` : ""}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBusFilter("all");
                              setPopupSearchJamaah("");
                            }}
                            className="text-white hover:underline font-bold text-xs cursor-pointer"
                          >
                            Reset
                          </button>
                        </div>
                      )}

                      {/* Passenger Manifest List Container */}
                      <div className="bg-[#FAF9F6] border border-[#EBE3D5]/80 rounded-2xl p-3 sm:p-3.5 max-h-52 sm:max-h-56 overflow-y-auto space-y-2 no-scrollbar">
                        {isLoadingJamaah ? (
                          <div className="py-6 text-center flex flex-col items-center justify-center gap-2 text-xs text-gray-400">
                            <Loader2 className="animate-spin text-brand-primary" size={20} />
                            <span>Memuat manifest penumpang...</span>
                          </div>
                        ) : filteredPopupJamaah.length === 0 ? (
                          <div className="py-6 text-center text-xs text-gray-500 space-y-2">
                            <p>Tidak ada penumpang yang sesuai dengan pencarian atau filter.</p>
                            {(popupSearchJamaah || selectedBusFilter !== "all") && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPopupSearchJamaah("");
                                  setSelectedBusFilter("all");
                                }}
                                className="text-brand-primary hover:underline font-bold text-xs inline-block cursor-pointer"
                              >
                                Reset Filter & Pencarian
                              </button>
                            )}
                          </div>
                        ) : (
                          filteredPopupJamaah.map((jamaah) => {
                            const displayName =
                              jamaah.full_name ||
                              jamaah.jamaah_name ||
                              (jamaah.passport_number ? `Jamaah (${jamaah.passport_number})` : "Jamaah");
                            const busNum =
                              Number(
                                jamaah.bus_number ??
                                  (typeof (jamaah as any).bus === "object"
                                    ? (jamaah as any).bus?.bus_number
                                    : (jamaah as any).bus)
                              ) || 1;

                            return (
                              <div
                                key={jamaah.jamaah_id ?? jamaah.id}
                                className="bg-white rounded-xl p-3 border border-gray-100 flex items-center justify-between gap-3 shadow-xs hover:border-gray-200 transition-all"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-brand-primary/10 text-brand-primary font-black flex items-center justify-center shrink-0 text-xs border border-brand-primary/15">
                                    {getInitials(displayName)}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <p className="font-bold text-gray-900 truncate leading-tight text-xs sm:text-sm">
                                        {displayName}
                                      </p>
                                      <span
                                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                                          busNum === 1
                                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                                            : "bg-purple-50 text-purple-700 border border-purple-200"
                                        }`}
                                      >
                                        Bus {busNum}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-gray-400 mt-0.5 leading-tight flex items-center gap-2 flex-wrap">
                                      <span>Kursi {jamaah.seat_number || "1A"}</span>
                                      {jamaah.passport_number && (
                                        <>
                                          <span>•</span>
                                          <span>Paspor: {jamaah.passport_number}</span>
                                        </>
                                      )}
                                    </p>
                                  </div>
                                </div>
                                <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                  {jamaah.invoice_status === "fully_paid"
                                    ? "Lunas"
                                    : translateStatus(jamaah.status)}
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* 6. Footer Privacy Note (Sesuai Referensi Popup_jadwal_bus.png) */}
                <div className="bg-[#FAF9F6] border border-[#EBE3D5]/80 rounded-2xl p-3.5 sm:p-4 flex items-center gap-2.5 text-gray-500">
                  <Info className="w-4 h-4 text-gray-400 shrink-0" />
                  <p className="text-[11px] sm:text-xs leading-relaxed text-gray-500">
                    Data manifest penumpang terproteksi & terverifikasi sesuai standar privasi Misykat Group.
                  </p>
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

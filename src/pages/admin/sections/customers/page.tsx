import React from "react";
import axios from "axios";
import AdminLayout from "../../../../layouts/AdminLayout";
import { DemoJamaahPage } from "../../../../features/admin-dashboard/DemoJamaahPage";
import { getDashboardPreview } from "../../../../features/admin-dashboard/dashboardPreview";
import { CustomSelect } from "../../../../components/ui/custom-select";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../../components/ui/dropdown-menu";
import { useShallow } from "zustand/shallow";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { toast } from "react-toastify";
import MyPagination from "../../../../components/MyPagination";
import { MyTable } from "../../../../components/MyTable";
import PackageSearchCombobox from "../../../../components/PackageSearchCombobox";
import { Button } from "../../../../components/ui/button";
export type CustomerServiceType = 'paket' | 'visa-only' | 'reactivation' | 'paket-la';

import {
  Eye,
  RotateCw,
  Layers,
  RefreshCw,
  Pencil,
  MoreVertical,
  CreditCard,
  Send,
  Ban,
  Bus,
  Search,
  ChevronDown,
  X,
  FileText,
  FileSpreadsheet,
  Check,
  ArrowRightLeft,
  ShieldCheck,
  Luggage,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Plus,
  Calendar,
  CalendarDays,
  Timer,
  Loader2,
  Download,
  MessageSquare,
  Trash2,
  ArrowUpDown,
  Filter,
  SlidersHorizontal,
  Banknote,
  QrCode,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import useCustomerStore from "../../../../stores/customerStore";
import type { Customer } from "../../../../types/customer";
import debounce from "../../../../utils/debounce";
import api, { publicApi } from "../../../../services/axios";
import Swal from "sweetalert2";
import PindahKursiModal from "./PindahKursiModal";

// ─── Media URL helper ────────────────────────────────────────────────────────
// Converts a relative Django media path like /media/image/... to a full URL
// by stripping /api from the VITE_API_URL base (e.g. http://127.0.0.1:8000/api → http://127.0.0.1:8000)
const BACKEND_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/api\/?$/, "");
function getMediaUrl(src?: string | null): string {
  if (!src) return "";
  if (src.startsWith("http")) return src;
  return `${BACKEND_BASE}${src.startsWith("/") ? "" : "/"}${src}`;
}

// ─── Badge helpers ──────────────────────────────────────────────────────────


const PAYMENT_BADGE: Record<string, string> = {
  fully_paid: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  dp_paid: "bg-blue-100 text-blue-800 border border-blue-300",
  pending: "bg-amber-100 text-amber-800 border border-amber-300",
  cancelled: "bg-red-100 text-red-800 border border-red-300",
  refunded: "bg-purple-100 text-purple-800 border border-purple-300",
};



function PaymentBadge({ value }: { value: string }) {
  const cls = PAYMENT_BADGE[value?.toLowerCase()] ?? "bg-gray-100 text-gray-700 border border-gray-300";
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${cls}`}>
      {value?.replace("_", " ").toUpperCase() || "PENDING"}
    </span>
  );
}

// ─── Payment Method Helpers ──────────────────────────────────────────────────
export function getCustomerPaymentMethod(item: Customer): string {
  if (item.payment_method) return String(item.payment_method).toLowerCase();
  if ((item as any).pending_payment_method) return String((item as any).pending_payment_method).toLowerCase();
  if ((item.invoice as any)?.payment_method) return String((item.invoice as any).payment_method).toLowerCase();
  if ((item.invoice as any)?.pending_payment_method) return String((item.invoice as any).pending_payment_method).toLowerCase();
  
  const histories = (item.invoice as any)?.payment_histories || (item as any).payment_histories;
  if (Array.isArray(histories) && histories.length > 0) {
    for (let i = histories.length - 1; i >= 0; i--) {
      if (histories[i]?.payment_method) {
        return String(histories[i].payment_method).toLowerCase();
      }
    }
  }
  return "";
}

export function isCashPaymentMethod(method: string): boolean {
  const m = (method || "").toLowerCase().trim();
  return (
    m === "cash" ||
    m === "bayar_di_tempat" ||
    m === "bayar_ditempat" ||
    m === "cash_sar" ||
    m.includes("bayar di tempat") ||
    m.includes("bayar ditempat") ||
    m.includes("tunai")
  );
}

export function renderPaymentMethodBadge(method: string) {
  const m = (method || "").toLowerCase().trim();
  if (!m) {
    return (
      <span className="text-[11px] text-gray-400 italic">
        Metode: Belum dipilih
      </span>
    );
  }

  if (m === "bayar_di_tempat" || m === "bayar_ditempat" || m.includes("bayar di tempat") || m.includes("bayar ditempat")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shadow-xs" title="Bayar tunai di lokasi keberangkatan bus">
        <Banknote className="w-3 h-3 text-amber-600 shrink-0" />
        Bayar di Tempat
      </span>
    );
  }

  if (m === "cash" || m === "cash_sar" || m.includes("tunai")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs" title="Pembayaran tunai di kantor / langsung">
        <Banknote className="w-3 h-3 text-emerald-600 shrink-0" />
        Cash (Tunai)
      </span>
    );
  }

  if (m === "bank_transfer" || m === "manual_transfer" || m.includes("transfer")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 shadow-xs" title="Transfer rekening bank">
        <CreditCard className="w-3 h-3 text-blue-600 shrink-0" />
        Transfer Bank
      </span>
    );
  }

  if (m.includes("qris")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 shadow-xs" title="QRIS">
        <QrCode className="w-3 h-3 text-purple-600 shrink-0" />
        QRIS
      </span>
    );
  }

  if (m === "midtrans_va" || m.includes("va") || m.includes("virtual")) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-xs" title="Virtual Account">
        <CreditCard className="w-3 h-3 text-indigo-600 shrink-0" />
        Virtual Account
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-gray-50 text-gray-700 border border-gray-200">
      <CreditCard className="w-3 h-3 text-gray-500 shrink-0" />
      {m.replace(/_/g, " ").toUpperCase()}
    </span>
  );
}

// ─── Filter Dropdown ─────────────────────────────────────────────────────────

interface FilterOption { value: string; label: string }

function FilterDropdown({
  label, value, options, onChange,
}: {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isActive = value !== "";
  const selectedLabel = options.find((o) => o.value === value)?.label ?? label;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-all select-none whitespace-nowrap",
          isActive
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50",
        ].join(" ")}
      >
        <span className="max-w-[130px] truncate">{isActive ? selectedLabel : label}</span>
        {isActive ? (
          <X
            className="w-3.5 h-3.5 shrink-0 opacity-80 hover:opacity-100"
            onClick={(e) => { e.stopPropagation(); onChange(""); setOpen(false); }}
          />
        ) : (
          <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[190px] rounded-xl shadow-xl py-1.5" style={{ background: "#ffffff", border: "1px solid #e2e8f0" }}>
          {options.map((opt) => (
            <div
              key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              role="button"
              tabIndex={0}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                width: "100%",
                textAlign: "left",
                padding: "8px 14px",
                fontSize: "14px",
                transition: "background 150ms",
                background: opt.value === value ? "#fff1f2" : "transparent",
                color: opt.value === value ? "#7a1f1f" : "#374151",
                fontWeight: opt.value === value ? 600 : 400,
                cursor: "pointer"
              }}
              onMouseEnter={(e) => { if (opt.value !== value) (e.currentTarget as HTMLDivElement).style.background = "#f8fafc"; }}
              onMouseLeave={(e) => { if (opt.value !== value) (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Helper to detect if package is a bus package (excludes visa packages)
export const isBusPackage = (p: any): boolean => {
  if (!p) return false;
  if (p.has_visa_only === true) return false;
  if (p.package_type === "visa_only") return false;
  if ((!p.price || Number(p.price) === 0) && p.visa_price && Number(p.visa_price) > 0) return false;
  const name = String(p.name || "").trim();
  if (/(?:^|\b|\d+\.)\s*visa\b/i.test(name)) return false;
  return true;
};

// Helper to extract batch / index number from package name (e.g. "1. Exit...", "13. Exit..." -> 1, 13)
export const extractBatchNumber = (name?: string): number => {
  if (!name) return 999999;
  const match = String(name).trim().match(/^(\d+)\./);
  return match ? parseInt(match[1], 10) : 999999;
};

// Helper to sort bus packages strictly and chronologically from closest departure date
export const sortBusPackages = (
  list: any[],
  sortBy: "departure_asc" | "departure_desc" | "batch_asc" = "departure_asc"
) => {
  return [...list].sort((a, b) => {
    if (sortBy === "batch_asc") {
      const bA = extractBatchNumber(a.name);
      const bB = extractBatchNumber(b.name);
      if (bA !== bB) return bA - bB;
    }
    const tA = a.departure_date ? new Date(a.departure_date).getTime() : 0;
    const tB = b.departure_date ? new Date(b.departure_date).getTime() : 0;
    if (sortBy === "departure_desc") {
      if (tA !== tB) return tB - tA;
      return extractBatchNumber(b.name) - extractBatchNumber(a.name);
    }
    // Default departure_asc:
    if (tA !== tB) return tA - tB;
    return extractBatchNumber(a.name) - extractBatchNumber(b.name);
  });
};

// Helper to format date in Indonesian locale
export const formatPaketDate = (dateStr?: string) => {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

// ─── "Paket" SearchDropdown — fetches live list ─────────────────────────────

function PaketFilterDropdown({
  value, onChange, onNameChange, activeService = 'paket',
}: {
  value: string;
  label?: string;
  onChange: (id: string, name: string, paketObj?: any) => void;
  onNameChange?: (name: string) => void;
  activeService?: CustomerServiceType;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [list, setList] = useState<{ id: number; name: string; group?: string; departure_date?: string; package_stage?: string }[]>([]);
  const [filterTab, setFilterTab] = useState<"all" | "upcoming" | "completed">("all");
  const ref = useRef<HTMLDivElement>(null);
  const [fetching, setFetching] = useState(false);
  const isActive = value !== "";

  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchPaket = useCallback(async (q: string) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setFetching(true);
    try {
      // Use authenticated api.get so backend returns all packages (including completed/past packages)
      const url = q ? `/v1/paket/?search=${encodeURIComponent(q)}&page_size=200` : `/v1/paket/?page_size=200`;
      const res = await api.get(url, {
        signal: controller.signal,
      });
      let data = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);

      // If totalCount > 200, fetch remaining pages to ensure 100% of packages are present
      const totalCount = res.data?.count ?? res.data?.pagination?.count;
      if (totalCount && totalCount > 200) {
        const totalPages = Math.ceil(totalCount / 200);
        const extraFetches = [];
        for (let page = 2; page <= totalPages; page++) {
          const pageUrl = q
            ? `/v1/paket/?search=${encodeURIComponent(q)}&page_size=200&page=${page}`
            : `/v1/paket/?page_size=200&page=${page}`;
          extraFetches.push(api.get(pageUrl));
        }
        const extraResults = await Promise.all(extraFetches);
        extraResults.forEach((r) => {
          const extra = r.data?.results ?? r.data?.data ?? [];
          data = [...data, ...extra];
        });
      }

      // Filter packages matching activeService
      let filtered = (Array.isArray(data) ? data : []);
      if (activeService === 'paket') {
        filtered = filtered.filter(p => p.package_type === 'full_package' || isBusPackage(p));
      } else if (activeService === 'visa-only') {
        filtered = filtered.filter(p => p.package_type === 'visa_only' || p.has_visa_only === true);
      } else if (activeService === 'reactivation') {
        filtered = filtered.filter(p => p.package_type === 'reactivation_visa');
      } else if (activeService === 'paket-la') {
        filtered = filtered.filter(p => p.package_type === 'land_arrangement' || p.package_type === 'paket_la');
      }
      const sorted = sortBusPackages(filtered, "departure_asc");
      setList(sorted);
    } catch (err: any) {
      if (err.name === "CanceledError" || err.name === "AbortError" || axios.isCancel?.(err)) {
        return; // request dibatalkan
      }
      console.error("Failed to fetch paket in PaketFilterDropdown:", err?.response?.status, err?.response?.data, err?.config?.url);
      setList([]);
    } finally {
      if (abortControllerRef.current === controller) {
        setFetching(false);
      }
    }
  }, []);

  const debouncedFetchPaket = useMemo(
    () => debounce((q: string) => fetchPaket(q), 400),
    [fetchPaket]
  );

  useEffect(() => {
    fetchPaket("");
  }, [activeService, fetchPaket]);

  const handleOpen = () => {
    setOpen((v) => !v);
    if (!open) {
      setQuery("");
      fetchPaket("");
    }
  };

  const [displayLabel, setDisplayLabel] = useState("Paket");
  useEffect(() => {
    if (!value) setDisplayLabel("Paket");
  }, [value]);

  // Tab counts
  const tabCounts = useMemo(() => {
    let upcoming = 0;
    let completed = 0;
    list.forEach((p) => {
      const dStr = p.departure_date ? String(p.departure_date).split("T")[0] : "";
      if (dStr >= todayStr && p.package_stage !== "journey_completed") {
        upcoming++;
      } else {
        completed++;
      }
    });
    return { all: list.length, upcoming, completed };
  }, [list, todayStr]);

  // Filtered & chronologically ordered packages
  const displayedList = useMemo(() => {
    let result = [...list];

    if (filterTab === "upcoming") {
      result = result.filter((p) => {
        const dStr = p.departure_date ? String(p.departure_date).split("T")[0] : "";
        return dStr >= todayStr && p.package_stage !== "journey_completed";
      });
    } else if (filterTab === "completed") {
      result = result.filter((p) => {
        const dStr = p.departure_date ? String(p.departure_date).split("T")[0] : "";
        return dStr < todayStr || p.package_stage === "journey_completed";
      });
    }

    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter((p) =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.departure_date && formatPaketDate(p.departure_date).toLowerCase().includes(q))
      );
    }

    return sortBusPackages(result, "departure_asc");
  }, [list, filterTab, query, todayStr]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={handleOpen}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-all select-none whitespace-nowrap",
          isActive
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50",
        ].join(" ")}
      >
        <Luggage className="w-3.5 h-3.5 shrink-0" />
        <span className="max-w-[130px] truncate">{isActive ? displayLabel : "Paket"}</span>
        {isActive ? (
          <X
            className="w-3.5 h-3.5 shrink-0 opacity-80 hover:opacity-100"
            onClick={(e) => { e.stopPropagation(); onChange("", "Paket", null); setDisplayLabel("Paket"); setOpen(false); }}
          />
        ) : (
          <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-50 w-[330px] bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
          {/* Header Search Box */}
          <div className="p-2.5 border-b border-slate-100 bg-slate-50/60">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  const v = e.target.value;
                  setQuery(v);
                  debouncedFetchPaket(v);
                  if (onNameChange) onNameChange(v);
                }}
                placeholder="Cari nama atau tanggal paket..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] bg-white"
              />
            </div>

            {/* Quick Filter Tabs */}
            <div className="flex items-center gap-1 mt-2">
              <button
                type="button"
                onClick={() => setFilterTab("all")}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${
                  filterTab === "all"
                    ? "bg-[#7a1f1f] text-white shadow-xs"
                    : "bg-white text-gray-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <span>Semua</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${filterTab === "all" ? "bg-white/20 text-white" : "bg-slate-100 text-gray-600"}`}>
                  {tabCounts.all}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFilterTab("upcoming")}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${
                  filterTab === "upcoming"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "bg-white text-emerald-800 border border-emerald-200 hover:bg-emerald-50"
                }`}
              >
                <span>Mendatang</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${filterTab === "upcoming" ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-800"}`}>
                  {tabCounts.upcoming}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFilterTab("completed")}
                className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${
                  filterTab === "completed"
                    ? "bg-slate-700 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <span>Selesai</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${filterTab === "completed" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
                  {tabCounts.completed}
                </span>
              </button>
            </div>
          </div>

          {/* List Options */}
          <div className="max-h-72 overflow-y-auto py-1 custom-scrollbar">
            {isActive && (
              <div
                role="button"
                tabIndex={0}
                onClick={() => { onChange("", "Paket", null); setDisplayLabel("Paket"); setOpen(false); }}
                className="px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-2 border-b border-slate-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset (Tampilkan Semua Paket)</span>
              </div>
            )}

            {fetching ? (
              <div className="py-6 text-center text-xs text-gray-400 flex flex-col items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-[#7a1f1f] mb-1.5" />
                <span>Memuat paket terdekat...</span>
              </div>
            ) : displayedList.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-6">Tidak ada paket yang sesuai</p>
            ) : (
              displayedList.map((p) => {
                const isSelected = String(p.id) === value;
                const batchNum = extractBatchNumber(p.name);
                const isFinished = (p.departure_date && String(p.departure_date).split("T")[0] < todayStr) || p.package_stage === "journey_completed";

                return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => { onChange(String(p.id), p.name, p); setDisplayLabel(p.name); setOpen(false); }}
                    className={[
                      "flex items-center justify-between w-full text-left px-3.5 py-2.5 text-xs transition-colors border-b border-slate-50 last:border-0 cursor-pointer",
                      isSelected ? "bg-rose-50/70" : "bg-white hover:bg-slate-50",
                    ].join(" ")}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Batch Pill */}
                      {batchNum < 9999 && (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-black shrink-0 ${
                          isSelected ? "bg-[#7a1f1f] text-white" : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}>
                          #{batchNum}
                        </span>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-gray-900 text-xs truncate leading-snug">{p.name}</span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap mt-0.5">
                          {p.departure_date && (
                            <span className="text-[#8A1538] font-semibold text-[10px] flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-[#8A1538]" />
                              {formatPaketDate(p.departure_date)}
                            </span>
                          )}
                          {isFinished ? (
                            <span className="bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded text-[9px] font-semibold">
                              Selesai
                            </span>
                          ) : (
                            <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded text-[9px] font-semibold border border-emerald-200">
                              Mendatang
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="w-4 h-4 text-[#7a1f1f] shrink-0 stroke-[2.5]" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Update Status Modal ─────────────────────────────────────────────────────

// Status Paket untuk Visa Only: Aktif / Tidak Aktif (maps to jamaah.status)
const VISA_ONLY_PACKAGE_STATUSES = [
  { value: "active", label: "Aktif", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "inactive", label: "Tidak Aktif", color: "bg-gray-100 text-gray-600 border-gray-300" },
];

// Status Jamaah untuk Visa Only: 3 tahap alur visa (maps to jamaah.visa_status)
const VISA_ONLY_JAMAAH_STATUSES = [
  { value: "data_inputted", label: "Input Data ke Sistem", step: 1, color: "bg-blue-50 text-blue-700 border-blue-200", dot: "bg-blue-500" },
  { value: "visa_processing", label: "Pengajuan Visa", step: 2, color: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-500" },
  { value: "visa_issued", label: "Visa Telah Terbit", step: 3, color: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
];

// Status Jamaah untuk Full Package: hanya 3 pilihan (maps to jamaah.status)
const FULL_PACKAGE_JAMAAH_STATUSES = [
  { value: "pending_approval", label: "Menunggu Persetujuan", color: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "registered", label: "Disetujui", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "cancelled", label: "Dibatalkan", color: "bg-red-50 text-red-700 border-red-200" },
];

// UpdateStatusModal — status-only dialog
function UpdateStatusModal({
  item, open, onOpenChange, onDone,
}: {
  item: Customer;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const [newStatus, setNewStatus] = useState<string>(item.status ?? "active");
  const [cancelReason, setCancelReason] = useState("");
  const [loading, setLoading] = useState(false);

  // Sync state when item changes
  useEffect(() => {
    setNewStatus(item.status ?? "active");
  }, [item.id, item.status]);

  const handleSubmit = async () => {
    if (newStatus === item.status) {
      onOpenChange(false);
      return;
    }
    if (item.service_type !== "visa_only" && newStatus === "cancelled" && !cancelReason.trim()) {
      toast.error("Alasan pembatalan wajib diisi.");
      return;
    }
    setLoading(true);
    try {
      if (item.service_type === "visa_only") {
        await api.patch(`/v1/jamaah/${item.id}/`, { status: newStatus });
      } else if (newStatus === "registered") {
        await api.patch(`/v1/jamaah/${item.id}/approve/`);
      } else if (newStatus === "cancelled") {
        const response = await api.patch(`/v1/jamaah/${item.id}/cancel/`, { reason: cancelReason.trim() });
        if (response.data?.cancelled?.refund_required) {
          toast.warn("Ada pembayaran terverifikasi. Proses pengembalian dana melalui menu Refund.");
        }
      } else {
        toast.error("Status ini memerlukan tindakan khusus pada detail jamaah.");
        return;
      }
      toast.success(`Status ${item.full_name} berhasil diperbarui!`);
      onDone();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Gagal memperbarui status.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[420px]"
        onPointerDownOutside={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">
            {item.service_type === "visa_only" ? "Update Status Paket" : "Update Status Jamaah"}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            {item.service_type === "visa_only"
              ? "Perbarui status aktif/tidak aktif paket untuk "
              : "Perbarui status jamaah untuk "}
            <span className="font-semibold text-gray-700">{item.full_name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* ── VISA ONLY: Status Paket ─── */}
          {item.service_type === "visa_only" && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Status Paket</label>
              <div className="flex gap-2">
                {VISA_ONLY_PACKAGE_STATUSES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setNewStatus(s.value)}
                    className={[
                      "flex-1 px-3 py-2.5 rounded-lg text-xs font-semibold border-2 transition-all",
                      newStatus === s.value
                        ? `${s.color} border-transparent ring-2 ring-offset-1 ring-[#7a1f1f] scale-105`
                        : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                    ].join(" ")}
                  >
                    {newStatus === s.value && <Check className="inline w-3 h-3 mr-1" />}
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── FULL PACKAGE ──────────────────────────────── */}
          {item.service_type !== "visa_only" && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Status Jamaah</label>
              <div className="flex flex-col gap-2">
                {item.status && !FULL_PACKAGE_JAMAAH_STATUSES.some((status) => status.value === item.status) && (
                  <div className="w-full rounded-lg border-2 border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600">
                    {item.status.replaceAll("_", " ")} (saat ini)
                  </div>
                )}
                {FULL_PACKAGE_JAMAAH_STATUSES.filter((s) =>
                  s.value === item.status ||
                  (item.status === "pending_approval" && s.value === "registered") ||
                  (!["cancelled", "rejected", "blacklist", "departed", "returned"].includes(item.status ?? "") && s.value === "cancelled")
                ).map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setNewStatus(s.value)}
                    className={[
                      "w-full px-3 py-2 rounded-lg text-xs font-semibold border-2 transition-all text-left",
                      newStatus === s.value
                        ? `${s.color} ring-2 ring-offset-1 ring-[#7a1f1f] scale-[1.02]`
                        : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                    ].join(" ")}
                  >
                    {newStatus === s.value && <Check className="inline w-3 h-3 mr-1" />}
                    {s.label}
                  </button>
                ))}
              </div>
              {newStatus === "cancelled" && newStatus !== item.status && (
                <textarea
                  value={cancelReason}
                  onChange={(event) => setCancelReason(event.target.value)}
                  placeholder="Alasan pembatalan *"
                  aria-label="Alasan pembatalan"
                  className="mt-3 min-h-20 w-full rounded-lg border border-slate-200 p-3 text-sm"
                />
              )}
            </div>
          )}
        </div>

        <DialogFooter className="pt-2 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>Batal</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={loading} className="bg-[#7a1f1f] hover:bg-[#651818] text-white">
            {loading ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// UpdateVisaStatusModal — dialog to update visa status & settings specifically
// UpdateVisaStatusModal — dialog to update visa status, upload documents & complete settings
function UpdateVisaStatusModal({
  item, open, onOpenChange, onDone, initialVisaStatus
}: {
  item: Customer;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
  initialVisaStatus?: string;
}) {
  const [visaStatus, setVisaStatus] = useState<string>(initialVisaStatus || item.visa_status || "data_inputted");
  const [visaNumber, setVisaNumber] = useState<string>(item.visa_number ?? "");
  const [visaDays, setVisaDays] = useState<number>(90);
  const [departureDate, setDepartureDate] = useState<string>(item.departure_date ?? new Date().toISOString().split('T')[0]);
  const [visaFile, setVisaFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  // Sync state when item changes
  useEffect(() => {
    setVisaStatus(initialVisaStatus || item.visa_status || "data_inputted");
    setVisaNumber(item.visa_number ?? "");
    setDepartureDate(item.departure_date ?? new Date().toISOString().split('T')[0]);
    setVisaFile(null);
    if (item.departure_date && item.visa_expiry_date) {
      const start = new Date(item.departure_date);
      const end = new Date(item.visa_expiry_date);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setVisaDays(diffDays || 90);
    } else {
      setVisaDays(90);
    }
  }, [item.id, item.departure_date, item.visa_expiry_date, item.visa_number, item.visa_status, initialVisaStatus, open]);

  const isVisaIssued = visaStatus === "visa_issued";
  const hasDoc = !!visaFile || !!item.visa_document;
  const hasNum = !!visaNumber && !!visaNumber.trim();
  const hasDate = !!departureDate;
  const isValid = !isVisaIssued || (hasDoc && hasNum && hasDate);

  const missingFields = [];
  if (isVisaIssued) {
    if (!hasDoc) missingFields.push("Dokumen Visa (PDF) belum diunggah");
    if (!hasNum) missingFields.push("Nomor Visa belum diisi");
    if (!hasDate) missingFields.push("Tanggal Mulai Berlaku belum diisi");
  }

  const handleSubmit = async () => {
    if (!isValid) return;
    setLoading(true);
    try {
      // ── Langkah 1: Upload dokumen & data visa (tanpa mengubah visa_status) ──
      // Gunakan FormData agar mendukung file upload
      const fd = new FormData();
      if (visaNumber) fd.append("visa_number", visaNumber.trim());

      if (departureDate) {
        fd.append("departure_date", departureDate);
        if (visaDays > 0) {
          const expDate = new Date(departureDate);
          expDate.setDate(expDate.getDate() + Number(visaDays));
          fd.append("visa_expiry_date", expDate.toISOString().split('T')[0]);
        }
      }

      if (visaFile) {
        fd.append("visa_document", visaFile);
      }

      // Hanya kirim PATCH data jika ada perubahan (file baru, nomor visa, atau tanggal)
      const hasDataChange = visaFile || visaNumber.trim() !== (item.visa_number ?? "") || departureDate !== (item.departure_date ?? "");
      if (hasDataChange) {
        await api.patch(`/v1/jamaah/${item.id}/`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      // ── Langkah 2: Update visa_status via dedicated endpoint ──
      // Endpoint ini handle validasi sequential stage dan cek kelengkapan data
      const currentVisaStatus = item.visa_status || "data_inputted";
      if (visaStatus !== currentVisaStatus) {
        await api.patch(`/v1/jamaah/${item.id}/visa-status/`, {
          visa_status: visaStatus,
        });
      }

      toast.success(`Tahapan visa ${item.full_name} berhasil diperbarui!`);
      onDone();
      onOpenChange(false);
    } catch (err: any) {
      const data = err?.response?.data;
      const errMsg =
        data?.detail ||
        data?.visa_status?.[0] ||
        data?.departure_date?.[0] ||
        data?.visa_number?.[0] ||
        data?.visa_document?.[0] ||
        "Gagal memperbarui tahapan visa.";
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[480px] bg-white rounded-2xl p-6"
        onPointerDownOutside={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader className="pb-2 border-b border-slate-100">
          <DialogTitle className="text-xl font-bold tracking-tight text-slate-800">Update Tahapan & Data Visa</DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Perbarui tahapan status, unggah dokumen, dan lengkapi data visa untuk <span className="font-semibold text-gray-700">{item.full_name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4 max-h-[75vh] overflow-y-auto">
          {/* Status Jamaah: 3 Tahap Alur Visa */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Tahapan Status Jamaah</label>
            <div className="flex flex-col gap-1.5">
              {VISA_ONLY_JAMAAH_STATUSES.map((s, idx) => {
                const currentIdx = VISA_ONLY_JAMAAH_STATUSES.findIndex(x => x.value === visaStatus);
                const isPast = idx < currentIdx;
                const isActive = s.value === visaStatus;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setVisaStatus(s.value)}
                    className={[
                      "w-full px-3 py-2.5 rounded-lg text-xs font-semibold border-2 transition-all text-left flex items-center gap-2.5",
                      isActive
                        ? `${s.color} ring-2 ring-offset-1 ring-[#7a1f1f] scale-[1.02]`
                        : isPast
                          ? "bg-gray-50 text-gray-400 border-gray-200 line-through"
                          : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                    ].join(" ")}
                  >
                    <span className={[
                      "flex-none w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold",
                      isActive ? s.dot + " text-white" : isPast ? "bg-gray-300 text-white" : "bg-gray-200 text-gray-500"
                    ].join(" ")}>
                      {isPast ? "✓" : s.step}
                    </span>
                    {s.label}
                    {isActive && <Check className="ml-auto w-3.5 h-3.5 text-current" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upload Dokumen Visa */}
          <div className={`space-y-2 border-t border-slate-100 pt-3 ${isVisaIssued && !hasDoc ? 'bg-red-50/40 -mx-1 px-1 rounded-lg' : ''}`}>
            <label className={`text-xs font-semibold uppercase tracking-wider block ${isVisaIssued && !hasDoc ? 'text-red-600' : 'text-gray-500'}`}>
              Dokumen Visa (PDF){isVisaIssued ? <span className="text-red-500 ml-1">*</span> : <span className="text-gray-400 text-[10px] ml-1 normal-case font-normal">(opsional)</span>}
            </label>
            <div className="flex flex-col gap-2">
              {item.visa_document && !visaFile && (
                <div className="text-xs text-slate-500 font-medium bg-slate-50 border border-slate-200 rounded-lg p-2 flex items-center justify-between">
                  <span className="truncate">✅ Dokumen saat ini sudah ada</span>
                  <a href={getMediaUrl(item.visa_document)} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline font-bold shrink-0 ml-2">Lihat</a>
                </div>
              )}
              {visaFile && (
                <div className="text-xs text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                  📎 {visaFile.name} ({(visaFile.size / 1024).toFixed(1)} KB)
                </div>
              )}
              <label className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border-2 border-dashed cursor-pointer transition-colors text-xs font-semibold ${
                isVisaIssued && !hasDoc
                  ? 'border-red-300 text-red-600 bg-red-50 hover:bg-red-100'
                  : 'border-slate-200 text-gray-500 hover:border-[#7a1f1f]/40 hover:bg-slate-50'
              }`}>
                <span>📂 {visaFile ? 'Ganti File' : 'Pilih File PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => setVisaFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>

          {/* Visa Settings */}
          <div className="space-y-3 border-t border-slate-100 pt-3">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Pengaturan Data Visa</label>
            
            <div>
              <label className={`text-[10px] font-medium block mb-1 font-semibold ${isVisaIssued && !hasNum ? 'text-red-500' : 'text-gray-400'}`}>
                Nomor Visa{isVisaIssued ? <span className="text-red-500 ml-0.5">*</span> : <span className="text-gray-400 font-normal ml-1">(opsional)</span>}
              </label>
              <input
                type="text"
                value={visaNumber}
                onChange={(e) => setVisaNumber(e.target.value)}
                placeholder="Masukkan nomor visa..."
                className={`w-full px-3 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-1 font-medium bg-white transition-colors ${
                  isVisaIssued && !hasNum
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-slate-200 focus:border-[#7a1f1f] focus:ring-[#7a1f1f]/20'
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-medium text-gray-400 block mb-1 font-semibold">Tanggal Mulai Berlaku *</label>
                <input
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-medium text-gray-400 block mb-1 font-semibold">Durasi Visa (Hari) *</label>
                <input
                  type="number"
                  min="1"
                  value={visaDays}
                  onChange={(e) => setVisaDays(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium"
                  required
                />
              </div>
            </div>
            
            {departureDate && visaDays > 0 && (
              <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3 flex justify-between items-center animate-in fade-in duration-200">
                <span className="text-xs font-medium text-gray-500">Tanggal Exp otomatis:</span>
                <span className="text-xs font-bold text-gray-800">
                  {(() => {
                    const start = new Date(departureDate);
                    start.setDate(start.getDate() + Number(visaDays));
                    return start.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric"
                    });
                  })()}
                </span>
              </div>
            )}

            {isVisaIssued && !isValid && (
              <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 text-xs space-y-1">
                <span className="font-bold block mb-1">Persyaratan Visa Terbit belum lengkap:</span>
                <ul className="list-disc list-inside space-y-0.5">
                  {missingFields.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>Batal</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={loading || !isValid} className="bg-[#7a1f1f] hover:bg-[#651818] text-white disabled:bg-gray-300 disabled:text-gray-500 font-bold">
            {loading ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}



// PindahPaketModal — also controlled externally to avoid Radix UI dropdown conflict
function PindahPaketModal({
  item, open, onOpenChange, onDone,
}: {
  item: Customer;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const [packages, setPackages] = useState<{ id: number; name: string; departure_date: string; package_stage?: string; variants: any[]; quota?: number; price?: number }[]>([]);
  const [search, setSearch] = useState("");
  const [filterSchedule, setFilterSchedule] = useState<"all" | "upcoming" | "completed">("all");
  const [filterMonth, setFilterMonth] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"departure_asc" | "batch_asc" | "departure_desc">("departure_asc");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  const fetchPackages = useCallback(async (q: string) => {
    setFetching(true);
    try {
      const url = q ? `/v1/paket/?search=${encodeURIComponent(q)}&page_size=200` : `/v1/paket/?page_size=200`;
      const res = await api.get(url);
      let data = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);

      const totalCount = res.data?.count ?? res.data?.pagination?.count;
      if (totalCount && totalCount > 200) {
        const totalPages = Math.ceil(totalCount / 200);
        const extraFetches = [];
        for (let page = 2; page <= totalPages; page++) {
          const pageUrl = q
            ? `/v1/paket/?search=${encodeURIComponent(q)}&page_size=200&page=${page}`
            : `/v1/paket/?page_size=200&page=${page}`;
          extraFetches.push(api.get(pageUrl));
        }
        const extraResults = await Promise.all(extraFetches);
        extraResults.forEach((r) => {
          const extra = r.data?.results ?? r.data?.data ?? [];
          data = [...data, ...extra];
        });
      }

      // Strictly show ONLY bus packages (exclude visa-only packages) and sort by departure_asc
      const busPackages = (Array.isArray(data) ? data : []).filter(isBusPackage);
      setPackages(sortBusPackages(busPackages, "departure_asc"));
    } catch (err: any) {
      console.error("Failed to fetch packages in PindahPaketModal:", err?.response?.status, err?.response?.data, err?.config?.url);
      setPackages([]);
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchPackages("");
      setSearch("");
      setFilterSchedule("all");
      setFilterMonth("all");
      setSortBy("departure_asc");
      setSelectedId(null);
      setSelectedVariantId(null);
    }
  }, [open, fetchPackages]);

  // When selected package changes, auto-select variant if only 1 exists
  const handleSelectPackage = (pkg: any) => {
    const currentPkgId = item.package?.id ?? item.package_id;
    if (pkg.id === currentPkgId) return;

    setSelectedId(pkg.id);
    if (pkg.variants && pkg.variants.length === 1) {
      setSelectedVariantId(pkg.variants[0].id);
    } else {
      setSelectedVariantId(null);
    }
  };

  const selectedPkg = useMemo(() => {
    return packages.find((p) => p.id === selectedId) || null;
  }, [packages, selectedId]);

  const selectedVariant = useMemo(() => {
    if (!selectedPkg || !selectedPkg.variants) return null;
    return selectedPkg.variants.find((v: any) => v.id === selectedVariantId) || null;
  }, [selectedPkg, selectedVariantId]);

  const currentPkgName = item.package?.name ?? item.package_name ?? "-";
  const currentDepartureDate = item.package?.departure_date ?? item.departure_date;
  const isInvoiceRestricted =
    item.invoice?.status === "fully_paid" ||
    item.invoice?.status === "cancelled" ||
    item.invoice_status === "fully_paid" ||
    item.invoice_status === "cancelled";

  // Counts for tabs
  const scheduleCounts = useMemo(() => {
    let upcoming = 0;
    let completed = 0;
    packages.forEach((p) => {
      const dStr = p.departure_date ? String(p.departure_date).split("T")[0] : "";
      if (dStr >= todayStr && p.package_stage !== "journey_completed") {
        upcoming++;
      } else {
        completed++;
      }
    });
    return { all: packages.length, upcoming, completed };
  }, [packages, todayStr]);

  // Dynamic available months list
  const availableMonths = useMemo(() => {
    const monthsMap = new Map<string, string>();
    packages.forEach((p) => {
      if (p.departure_date) {
        const ym = String(p.departure_date).substring(0, 7);
        if (!monthsMap.has(ym)) {
          const d = new Date(p.departure_date);
          const label = !isNaN(d.getTime())
            ? d.toLocaleDateString("id-ID", { month: "long", year: "numeric" })
            : ym;
          monthsMap.set(ym, label);
        }
      }
    });
    return Array.from(monthsMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [packages]);

  // Derived filtered & sorted packages
  const displayedPackages = useMemo(() => {
    let result = [...packages];

    // Filter by Schedule
    if (filterSchedule === "upcoming") {
      result = result.filter((p) => {
        const dStr = p.departure_date ? String(p.departure_date).split("T")[0] : "";
        return dStr >= todayStr && p.package_stage !== "journey_completed";
      });
    } else if (filterSchedule === "completed") {
      result = result.filter((p) => {
        const dStr = p.departure_date ? String(p.departure_date).split("T")[0] : "";
        return dStr < todayStr || p.package_stage === "journey_completed";
      });
    }

    // Filter by Month
    if (filterMonth !== "all") {
      result = result.filter((p) => {
        if (!p.departure_date) return false;
        return String(p.departure_date).substring(0, 7) === filterMonth;
      });
    }

    // Client-side search (in addition to server-side search)
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((p) =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.departure_date && formatPaketDate(p.departure_date).toLowerCase().includes(q))
      );
    }

    return sortBusPackages(result, sortBy);
  }, [packages, filterSchedule, filterMonth, search, sortBy, todayStr]);

  const handleSubmit = async () => {
    if (!selectedId) {
      toast.warn("Pilih paket bus tujuan terlebih dahulu.");
      return;
    }
    if (!selectedVariantId) {
      toast.warn("Pilih varian paket terlebih dahulu.");
      return;
    }
    if (isInvoiceRestricted) {
      toast.error("Tidak dapat memindahkan jamaah karena status invoice sudah fully paid atau cancelled.");
      return;
    }

    setLoading(true);
    try {
      await api.patch(`/v1/jamaah/${item.id}/pindah-keberangkatan/`, {
        package: selectedId,
        variant: selectedVariantId,
      });
      toast.success(`${item.full_name} berhasil dipindahkan ke paket bus baru!`);
      onDone();
      onOpenChange(false);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? err?.response?.data?.detail ?? "Gagal memindahkan paket.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[720px] max-h-[92vh] flex flex-col p-0 overflow-hidden rounded-3xl border border-slate-100 shadow-2xl"
        onPointerDownOutside={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#7a1f1f] to-[#5a1414] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
              <Bus className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                Pindah Paket Keberangkatan Bus
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white">
                  Khusus Bus
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-white/80 mt-0.5">
                Pindahkan jamaah ke jadwal keberangkatan bus lain. Invoice & alokasi kursi akan diperbarui.
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {/* Warning banner */}
          <div className="flex items-start gap-2.5 text-xs text-amber-800 bg-amber-50/90 border border-amber-200 px-3.5 py-2.5 rounded-xl">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span>Perpindahan hanya diperbolehkan jika invoice belum <strong>fully paid</strong> atau <strong>cancelled</strong>. Alokasi bus dan nomor kursi pada paket lama akan dilepaskan secara otomatis.</span>
            </div>
          </div>

          {/* Current Jamaah & Package Information Card */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
            <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Data Keberangkatan Saat Ini</span>
              <span className="text-[11px] font-semibold text-slate-500">ID #{item.id}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="bg-white rounded-xl p-3 border border-slate-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#7a1f1f]/10 flex items-center justify-center text-[#7a1f1f] font-bold shrink-0">
                  {item.full_name?.charAt(0)?.toUpperCase() || "J"}
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-gray-400 font-medium">Nama Jamaah</div>
                  <div className="font-bold text-gray-800 truncate">{item.full_name}</div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-3 border border-slate-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                  <Luggage className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-gray-400 font-medium">Paket & Tanggal</div>
                  <div className="font-bold text-gray-800 truncate">{currentPkgName}</div>
                  {currentDepartureDate && (
                    <div className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-gray-400" />
                      <span>{formatPaketDate(currentDepartureDate)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Current Bus & Seat & Invoice if available */}
            <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-200/60 text-xs">
              <span className="text-gray-500 font-medium">Alokasi saat ini:</span>
              <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-semibold text-gray-700">
                🚌 {item.bus?.bus_number ? `Bus ${item.bus.bus_number}` : "Belum ada bus"}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-semibold text-gray-700">
                💺 {item.seat_number ? `Kursi ${item.seat_number}` : "Belum ada kursi"}
              </span>
              {item.invoice?.status && (
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-semibold text-gray-700 ml-auto">
                  💳 Invoice: <span className="uppercase text-[#7a1f1f]">{item.invoice.status}</span>
                </span>
              )}
            </div>
          </div>

          {/* Section 1: Select Bus Package */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#7a1f1f] text-white flex items-center justify-center text-[10px]">1</span>
                Pilih Paket Bus Tujuan
              </label>
              <span className="text-[11px] font-semibold text-gray-500 bg-slate-100 px-2 py-0.5 rounded-full">
                {displayedPackages.length} dari {packages.length} paket
              </span>
            </div>

            {/* Comprehensive Filter Controls */}
            <div className="bg-slate-50/80 p-3 rounded-2xl border border-slate-200 space-y-2.5">
              {/* Top Controls: Search + Month Filter + Sort */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                {/* Search Box */}
                <div className="relative sm:col-span-6">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama atau tanggal paket..."
                    className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 bg-white"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filter Month Dropdown */}
                <div className="sm:col-span-3">
                  <select
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] bg-white font-medium text-gray-700 cursor-pointer"
                  >
                    <option value="all">Semua Bulan</option>
                    {availableMonths.map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sort Dropdown */}
                <div className="sm:col-span-3">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] bg-white font-medium text-gray-700 cursor-pointer"
                  >
                    <option value="departure_asc">📅 Tanggal Dekat</option>
                    <option value="departure_desc">📅 Tanggal Jauh</option>
                    <option value="batch_asc">🔢 No. Batch (1-27)</option>
                  </select>
                </div>
              </div>

              {/* Bottom Quick Tabs: Status Keberangkatan */}
              <div className="flex items-center gap-1.5 pt-1 overflow-x-auto text-xs">
                <button
                  type="button"
                  onClick={() => setFilterSchedule("all")}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all text-xs flex items-center gap-1.5 ${
                    filterSchedule === "all"
                      ? "bg-[#7a1f1f] text-white shadow-xs"
                      : "bg-white text-gray-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <span>Semua Paket</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${filterSchedule === "all" ? "bg-white/20 text-white" : "bg-slate-100 text-gray-600"}`}>
                    {scheduleCounts.all}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFilterSchedule("upcoming")}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all text-xs flex items-center gap-1.5 ${
                    filterSchedule === "upcoming"
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "bg-white text-emerald-800 border border-emerald-200 hover:bg-emerald-50"
                  }`}
                >
                  <span>Mendatang / Aktif</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${filterSchedule === "upcoming" ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-800"}`}>
                    {scheduleCounts.upcoming}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFilterSchedule("completed")}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all text-xs flex items-center gap-1.5 ${
                    filterSchedule === "completed"
                      ? "bg-slate-700 text-white shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <span>Perjalanan Selesai</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${filterSchedule === "completed" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
                    {scheduleCounts.completed}
                  </span>
                </button>
              </div>
            </div>

            {/* Package Cards List */}
            <div className="max-h-[260px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {fetching ? (
                <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                  <Loader2 className="w-6 h-6 animate-spin text-[#7a1f1f] mb-2" />
                  <p className="text-xs">Memuat daftar paket bus...</p>
                </div>
              ) : displayedPackages.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                  <Bus className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-gray-600">Tidak ada paket bus yang sesuai filter</p>
                  <p className="text-xs text-gray-400 mt-0.5">Coba atur ulang kata kunci atau pilih tab "Semua Paket".</p>
                </div>
              ) : (
                displayedPackages.map((p) => {
                  const isCurrent = item.package?.id === p.id || item.package_id === p.id;
                  const isSelected = selectedId === p.id;
                  const batchNum = extractBatchNumber(p.name);
                  const isFinished = (p.departure_date && String(p.departure_date).split("T")[0] < todayStr) || p.package_stage === "journey_completed";

                  return (
                    <div
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => !isCurrent && handleSelectPackage(p)}
                      className={[
                        "flex items-center justify-between p-3 rounded-xl border transition-all text-left select-none",
                        isCurrent
                          ? "bg-slate-50 text-gray-400 border-slate-200 cursor-not-allowed opacity-75"
                          : isSelected
                            ? "bg-[#7a1f1f]/5 border-[#7a1f1f] ring-2 ring-[#7a1f1f]/20 shadow-sm cursor-pointer"
                            : "bg-white text-gray-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 cursor-pointer",
                      ].join(" ")}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                            isSelected
                              ? "border-[#7a1f1f] bg-[#7a1f1f] text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>

                        {/* Batch Number Pill */}
                        {batchNum < 9999 && (
                          <div className={`px-2 py-1 rounded-lg text-xs font-black shrink-0 ${
                            isSelected
                              ? "bg-[#7a1f1f] text-white"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}>
                            #{batchNum}
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-gray-900 truncate">
                              {p.name}
                            </span>
                            {isCurrent && (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-slate-200 text-slate-600">
                                Paket Saat Ini
                              </span>
                            )}
                            {isFinished ? (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                                Selesai
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Mendatang
                              </span>
                            )}
                          </div>
                          {p.departure_date && (
                            <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              <span>Keberangkatan: <strong>{formatPaketDate(p.departure_date)}</strong></span>
                            </div>
                          )}
                        </div>
                      </div>

                      {p.variants && p.variants.length > 0 && (
                        <div className="text-right shrink-0 ml-3">
                          <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded-md border border-slate-200">
                            {p.variants.length} Varian
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Section 2: Select Variant (Appears when package is chosen) */}
          {selectedPkg && (
            <div className="space-y-3 pt-3 border-t border-slate-100 animate-in fade-in-50 duration-200">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#7a1f1f] text-white flex items-center justify-center text-[10px]">2</span>
                  Pilih Varian Paket Bus Tujuan
                </label>
                <span className="text-[11px] font-semibold text-[#7a1f1f]">
                  * Wajib dipilih
                </span>
              </div>

              {!selectedPkg.variants || selectedPkg.variants.length === 0 ? (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  ⚠️ Paket ini tidak memiliki varian aktif. Silakan pilih paket bus lainnya.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedPkg.variants.map((v: any) => {
                    const isVarSelected = selectedVariantId === v.id;
                    const priceFormatted = v.price ? `Rp ${parseInt(v.price).toLocaleString("id-ID")}` : "Rp 0";
                    return (
                      <div
                        key={v.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedVariantId(v.id)}
                        className={[
                          "p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between select-none",
                          isVarSelected
                            ? "bg-[#7a1f1f]/5 border-[#7a1f1f] ring-2 ring-[#7a1f1f]/20 shadow-sm"
                            : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50",
                        ].join(" ")}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <span className="font-bold text-sm text-gray-900 leading-snug">
                            {v.name}
                          </span>
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                              isVarSelected ? "border-[#7a1f1f] bg-[#7a1f1f]" : "border-slate-300 bg-white"
                            }`}
                          >
                            {isVarSelected && <Check className="h-3 w-3 text-white" />}
                          </div>
                        </div>
                        <div className="flex items-baseline justify-between mt-auto">
                          <span className="text-xs text-gray-500">Harga Paket</span>
                          <span className="text-sm font-extrabold text-[#7a1f1f]">
                            {priceFormatted}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Section 3: Summary Comparison (If both package and variant are selected) */}
          {selectedPkg && selectedVariant && (
            <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/90 text-emerald-900 space-y-2 animate-in fade-in-50 duration-200">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Ringkasan Perpindahan Paket
              </div>
              <div className="flex items-center gap-3 text-xs pt-1">
                <div className="flex-1 bg-white/80 p-2.5 rounded-xl border border-emerald-100">
                  <div className="text-[10px] text-gray-400 font-semibold uppercase">Paket Asal</div>
                  <div className="font-bold text-gray-700 truncate">{currentPkgName}</div>
                </div>
                <ArrowRightLeft className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="flex-1 bg-white/80 p-2.5 rounded-xl border border-emerald-100">
                  <div className="text-[10px] text-emerald-700 font-semibold uppercase">Paket Baru</div>
                  <div className="font-bold text-gray-900 truncate">{selectedPkg.name}</div>
                  <div className="text-[11px] text-emerald-800 font-medium mt-0.5">
                    {selectedVariant.name} • Rp {parseInt(selectedVariant.price).toLocaleString("id-ID")}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-2 shrink-0">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading} className="rounded-xl">
              Batal
            </Button>
          </DialogClose>
          <Button
            onClick={handleSubmit}
            disabled={loading || !selectedId || !selectedVariantId || isInvoiceRestricted}
            className="bg-[#7a1f1f] hover:bg-[#651818] text-white rounded-xl shadow-md px-5 flex items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memproses Perpindahan...
              </>
            ) : (
              <>
                <ArrowRightLeft className="w-4 h-4" />
                Pindahkan Paket
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const resolveUrl = (src: string) => {
  if (!src) return "";
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") || "";
  return `${baseUrl}${src.startsWith("/") ? "" : "/"}${src}`;
};

// ─── Perbarui Data Visa Modal (Single Customer — Matches Detail Modal) ───────────
interface PerbaruiDataVisaModalProps {
  item: Customer;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}

function PerbaruiDataVisaModal({ item, open, onOpenChange, onDone }: PerbaruiDataVisaModalProps) {
  const [visaStatus, setVisaStatus] = useState<string>("visa_issued");
  const [visaNumber, setVisaNumber] = useState<string>(item.visa_number ?? "");
  const [visaDays, setVisaDays] = useState<number>(90);
  const [departureDate, setDepartureDate] = useState<string>(
    item.departure_date || item.package?.departure_date || new Date().toISOString().split("T")[0]
  );
  const [visaFile, setVisaFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setVisaStatus(
        item.visa_status && (item.visa_status as string) !== "pending" && item.visa_status !== "form_filled"
          ? item.visa_status
          : "visa_issued"
      );
      setVisaNumber(item.visa_number ?? "");
      setDepartureDate(
        item.departure_date || item.package?.departure_date || new Date().toISOString().split("T")[0]
      );
      setVisaFile(null);

      if (item.departure_date && item.visa_expiry_date) {
        const start = new Date(item.departure_date);
        const end = new Date(item.visa_expiry_date);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        setVisaDays(diffDays || 90);
      } else {
        setVisaDays(90);
      }
    }
  }, [open, item]);

  const isVisaIssued = visaStatus === "visa_issued";
  const hasDoc = !!visaFile || !!(item as any).visa_document;
  const hasNum = !!visaNumber && !!visaNumber.trim();
  const hasDate = !!departureDate;
  const isValid = !isVisaIssued || (hasDoc && hasNum && hasDate);

  const missingFields: string[] = [];
  if (isVisaIssued) {
    if (!hasDoc) missingFields.push("Dokumen Visa belum diunggah (PDF)");
    if (!hasNum) missingFields.push("Nomor Visa belum diisi");
    if (!hasDate) missingFields.push("Tanggal Mulai Berlaku belum diisi");
  }

  const calculatedExpiryDate = useMemo(() => {
    if (!departureDate || !visaDays) return "-";
    try {
      const d = new Date(departureDate);
      d.setDate(d.getDate() + Number(visaDays));
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      return "-";
    }
  }, [departureDate, visaDays]);

  const handleSubmit = async () => {
    if (!departureDate) {
      toast.warn("Tanggal mulai berlaku visa wajib diisi.");
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("visa_status", visaStatus);
      if (visaNumber.trim()) fd.append("visa_number", visaNumber.trim());

      fd.append("departure_date", departureDate);
      if (visaDays > 0) {
        const start = new Date(departureDate);
        start.setDate(start.getDate() + Number(visaDays));
        fd.append("visa_expiry_date", start.toISOString().split("T")[0]);
      }

      if (visaFile) {
        fd.append("visa_document", visaFile);
      }

      await api.patch(`/v1/jamaah/${item.id}/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success(`Data visa ${item.full_name} berhasil diperbarui! Countdown visa otomatis disesuaikan.`);
      onDone();
      onOpenChange(false);
    } catch (err: any) {
      const errMsg =
        err.response?.data?.detail ||
        err.response?.data?.visa_status?.[0] ||
        err.response?.data?.message ||
        "Gagal memperbarui data visa.";
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const visaStatuses = [
    { value: "pending", label: "Menunggu", color: "bg-amber-100 text-amber-800 border-amber-300" },
    { value: "visa_issued", label: "Sudah Terbit", color: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px] bg-white rounded-3xl p-6 shadow-2xl border border-slate-100" onClick={(e) => e.stopPropagation()}>
        <DialogHeader className="pb-3 border-b border-slate-100">
          <DialogTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            Perbarui Data Visa
          </DialogTitle>
          <DialogDescription className="text-xs text-gray-500">
            Pembaruan visa & hitung mundur masa aktif untuk <strong>{item.full_name}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Status Visa</label>
            <div className="grid grid-cols-2 gap-2">
              {visaStatuses.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setVisaStatus(s.value)}
                  className={[
                    "px-3 py-2 rounded-xl text-xs font-semibold border-2 transition-all text-left flex items-center justify-between",
                    visaStatus === s.value
                      ? `${s.color} border-transparent ring-2 ring-offset-1 ring-[#7a1f1f]`
                      : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                  ].join(" ")}
                >
                  <span>{s.label}</span>
                  {visaStatus === s.value && <ShieldCheck className="w-3.5 h-3.5 text-[#7a1f1f]" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Dokumen Visa (PDF)</label>
            <div className="flex flex-col gap-2">
              {(item as any).visa_document && !visaFile && (
                <div className="text-xs text-slate-500 font-medium bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="truncate">Dokumen saat ini tersedia</span>
                  <a href={resolveUrl((item as any).visa_document)} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline font-bold ml-2">Lihat</a>
                </div>
              )}
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setVisaFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#7a1f1f]/5 file:text-[#7a1f1f] hover:file:bg-[#7a1f1f]/10 cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Nomor Visa (Opsional)</label>
            <input
              type="text"
              value={visaNumber}
              onChange={(e) => setVisaNumber(e.target.value)}
              placeholder="Masukkan nomor visa..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-gray-500 block mb-1">Tanggal Mulai Berlaku *</label>
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
                required
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-gray-500 block mb-1">Durasi Visa (Hari) *</label>
              <input
                type="number"
                min="1"
                value={visaDays}
                onChange={(e) => setVisaDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
                required
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
            <span className="text-gray-500 font-medium">Tanggal Exp otomatis:</span>
            <span className="font-bold text-gray-800">{calculatedExpiryDate}</span>
          </div>

          {missingFields.length > 0 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              <span className="font-bold block mb-1">Persyaratan Visa Terbit belum lengkap:</span>
              <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                {missingFields.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <DialogFooter className="border-t pt-3 border-slate-100 flex items-center justify-end gap-2">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading} className="rounded-xl">Batal</Button>
          </DialogClose>
          <Button
            onClick={handleSubmit}
            disabled={loading || !isValid}
            className="bg-[#7a1f1f] hover:bg-[#651818] text-white rounded-xl shadow-md"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Menyimpan...
              </>
            ) : (
              "Simpan Perubahan"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── BulkVisaUpdateModal (Set & Recalculate Visa Countdown for Multiple Customers) ───
interface BulkVisaUpdateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: Customer[];
  onDone: () => void;
}

function BulkVisaUpdateModal({ open, onOpenChange, items, onDone }: BulkVisaUpdateModalProps) {
  const [dateMode, setDateMode] = useState<"package_date" | "custom_date">("package_date");
  const [customDate, setCustomDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [visaDays, setVisaDays] = useState<number>(90);
  const [visaStatus, setVisaStatus] = useState<string>("visa_issued");
  const [loading, setLoading] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);

  useEffect(() => {
    if (open) {
      setDateMode("package_date");
      setCustomDate(new Date().toISOString().split("T")[0]);
      setVisaDays(90);
      setVisaStatus("visa_issued");
      setProgress(null);
    }
  }, [open]);

  const customExpiryPreview = useMemo(() => {
    if (!customDate || !visaDays) return "-";
    try {
      const d = new Date(customDate);
      d.setDate(d.getDate() + Number(visaDays));
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      return "-";
    }
  }, [customDate, visaDays]);

  const handleBulkSubmit = async () => {
    if (items.length === 0) return;
    if (dateMode === "custom_date" && !customDate) {
      toast.warn("Silakan pilih tanggal mulai berlaku visa.");
      return;
    }

    setLoading(true);
    setProgress({ current: 0, total: items.length });

    let successCount = 0;
    const errors: { name: string; error: string }[] = [];

    for (let i = 0; i < items.length; i++) {
      const j = items[i];
      setProgress({ current: i + 1, total: items.length });

      let startDateStr = "";
      if (dateMode === "package_date") {
        startDateStr = j.package?.departure_date || j.departure_date || customDate;
      } else {
        startDateStr = customDate;
      }

      const start = new Date(startDateStr);
      const expDate = new Date(start);
      expDate.setDate(expDate.getDate() + Number(visaDays));
      const expDateStr = expDate.toISOString().split("T")[0];

      try {
        await api.patch(`/v1/jamaah/${j.id}/`, {
          departure_date: startDateStr,
          visa_expiry_date: expDateStr,
          visa_status: visaStatus,
        });
        successCount++;
      } catch (err: any) {
        const errorMsg =
          err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "Gagal memperbarui visa.";
        errors.push({ name: j.full_name, error: errorMsg });
      }
    }

    setLoading(false);
    setProgress(null);

    if (successCount > 0) {
      toast.success(`Berhasil memperbarui & menghitung ulang masa aktif visa untuk ${successCount} jamaah!`);
    }
    if (errors.length > 0) {
      errors.slice(0, 3).forEach((e) => {
        toast.error(`Gagal (${e.name}): ${e.error}`);
      });
      if (errors.length > 3) {
        toast.error(`Dan ${errors.length - 3} jamaah lainnya gagal.`);
      }
    }

    onDone();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] bg-white rounded-3xl p-0 overflow-hidden shadow-2xl border border-slate-100" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#7a1f1f] to-[#5a1414] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
              <CalendarDays className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                Set & Hitung Ulang Visa Massal
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white">
                  {items.length} Jamaah
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-white/80 mt-0.5">
                Perbarui tanggal mulai, durasi visa, dan countdown untuk jamaah terpilih.
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Target Summary */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-gray-800">
                🎯 {items.length} Jamaah Terpilih
              </div>
              <div className="text-[11px] text-gray-500 truncate max-w-[340px] mt-0.5">
                {items.slice(0, 3).map((it) => it.full_name).join(", ")}
                {items.length > 3 ? ` +${items.length - 3} lainnya` : ""}
              </div>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
              Siap Diproses
            </span>
          </div>

          {/* Date Source Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
              Sumber Tanggal Mulai Berlaku Visa
            </label>
            <div className="space-y-2">
              <label
                onClick={() => setDateMode("package_date")}
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  dateMode === "package_date"
                    ? "bg-[#7a1f1f]/5 border-[#7a1f1f] ring-1 ring-[#7a1f1f]/20"
                    : "bg-white border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="dateMode"
                  checked={dateMode === "package_date"}
                  onChange={() => setDateMode("package_date")}
                  className="mt-0.5 text-[#7a1f1f] focus:ring-[#7a1f1f]"
                />
                <div>
                  <div className="text-xs font-bold text-gray-900">
                    Sesuai Tanggal Keberangkatan Paket Masing-Masing (Rekomendasi Owner)
                  </div>
                  <div className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                    Sistem otomatis membaca jadwal tanggal keberangkatan paket dari masing-masing jamaah (cocok untuk paket yang sudah selesai).
                  </div>
                </div>
              </label>

              <label
                onClick={() => setDateMode("custom_date")}
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  dateMode === "custom_date"
                    ? "bg-[#7a1f1f]/5 border-[#7a1f1f] ring-1 ring-[#7a1f1f]/20"
                    : "bg-white border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="dateMode"
                  checked={dateMode === "custom_date"}
                  onChange={() => setDateMode("custom_date")}
                  className="mt-0.5 text-[#7a1f1f] focus:ring-[#7a1f1f]"
                />
                <div className="flex-1">
                  <div className="text-xs font-bold text-gray-900">
                    Tentukan Tanggal Seragam / Tanggal Selesai Perjalanan
                  </div>
                  <div className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                    Seluruh {items.length} jamaah akan diset dengan tanggal mulai yang sama persis.
                  </div>

                  {dateMode === "custom_date" && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200/60">
                      <input
                        type="date"
                        value={customDate}
                        onChange={(e) => setCustomDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#7a1f1f] font-medium bg-white"
                        required
                      />
                      <div className="text-[11px] text-gray-500 mt-1">
                        Estimasi Kedaluwarsa: <strong className="text-[#7a1f1f]">{customExpiryPreview}</strong>
                      </div>
                    </div>
                  )}
                </div>
              </label>
            </div>
          </div>

          {/* Visa Duration */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
              Durasi Masa Aktif Visa (Hari)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                value={visaDays}
                onChange={(e) => setVisaDays(Number(e.target.value))}
                className="w-28 px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] font-bold text-gray-900 bg-white"
                required
              />
              <div className="flex items-center gap-1.5">
                {[30, 60, 90, 180].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setVisaDays(days)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                      visaDays === days
                        ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
                        : "bg-white text-gray-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {days} Hari
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Visa Status */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
              Status Visa yang Ditetapkan
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVisaStatus("visa_issued")}
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border-2 transition-all flex items-center justify-between ${
                  visaStatus === "visa_issued"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-500 ring-2 ring-emerald-200"
                    : "bg-white text-gray-600 border-slate-200"
                }`}
              >
                <span>Sudah Terbit (Aktifkan Countdown)</span>
                {visaStatus === "visa_issued" && <Check className="w-4 h-4 text-emerald-600" />}
              </button>
              <button
                type="button"
                onClick={() => setVisaStatus("pending")}
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border-2 transition-all flex items-center justify-between ${
                  visaStatus === "pending"
                    ? "bg-amber-50 text-amber-800 border-amber-500 ring-2 ring-amber-200"
                    : "bg-white text-gray-600 border-slate-200"
                }`}
              >
                <span>Menunggu (Pending)</span>
                {visaStatus === "pending" && <Check className="w-4 h-4 text-amber-600" />}
              </button>
            </div>
          </div>

          {/* Info Banner */}
          <div className="p-3.5 bg-blue-50/80 border border-blue-200/80 rounded-2xl flex items-start gap-2.5 text-xs text-blue-900">
            <Timer className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span>Setelah disimpan, countdown masa aktif visa jamaah pada portal jamaah dan kalkulator akan otomatis aktif dan terhitung mundur dari tanggal keberangkatan hingga kedaluwarsa.</span>
            </div>
          </div>

          {/* Live Progress Bar if Submitting */}
          {progress && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
              <div className="flex justify-between text-xs font-bold text-gray-700">
                <span>Memproses Jamaah...</span>
                <span>{progress.current} / {progress.total}</span>
              </div>
              <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#7a1f1f] h-full transition-all duration-200"
                  style={{ width: `${Math.round((progress.current / progress.total) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading} className="rounded-xl">
              Batal
            </Button>
          </DialogClose>
          <Button
            onClick={handleBulkSubmit}
            disabled={loading || items.length === 0}
            className="bg-[#7a1f1f] hover:bg-[#651818] text-white rounded-xl shadow-md px-5 flex items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <CalendarDays className="w-4 h-4" />
                Terapkan ke {items.length} Jamaah
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Visa Update Modal (Single action from dropdown state change) ──────────────
function VisaUpdateDialog({
  open, onOpenChange, onConfirm, defaultDate
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: (visaDays: number, depDate: string) => void;
  defaultDate?: string;
}) {
  const [visaDays, setVisaDays] = useState(90);
  const [depDate, setDepDate] = useState(defaultDate || new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (open) {
      setVisaDays(90);
      setDepDate(defaultDate || new Date().toISOString().split('T')[0]);
    }
  }, [open, defaultDate]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">Update Masa Aktif Visa</DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Silakan masukkan masa berlaku awal dan durasi masa aktif visa.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Masa Berlaku Awal *</label>
            <input
              type="date"
              value={depDate}
              onChange={(e) => setDepDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
              required
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Durasi Visa (Hari) *</label>
            <input
              type="number"
              min="1"
              value={visaDays}
              onChange={(e) => setVisaDays(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
              required
            />
          </div>
        </div>
        <DialogFooter className="border-t pt-3 border-slate-100">
          <DialogClose asChild>
            <Button variant="outline">Batal</Button>
          </DialogClose>
          <Button
            onClick={() => {
              if (!depDate) { toast.warn("Tanggal keberangkatan wajib diisi."); return; }
              onConfirm(visaDays, depDate);
            }}
            className="bg-[#7a1f1f] hover:bg-[#651818] text-white"
          >
            Lanjutkan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Jamaah Detail Modal ─────────────────────────────────────────────────────
function JamaahDetailModal({ item, open, onOpenChange }: {
  item: Customer;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [previewImg, setPreviewImg] = useState<{ src: string; label: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.get(`/v1/jamaah/${item.id}/`)
      .then(res => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [open, item.id]);

  const d = data ?? item;
  const inv = d.invoice ?? {};
  const pkg = d.package ?? {};
  const bus = d.bus ?? {};

  const statusColor: Record<string, string> = {
    pending_approval: "bg-amber-100 text-amber-800 border-amber-300",
    registered: "bg-sky-100 text-sky-800 border-sky-300",
    active: "bg-emerald-100 text-emerald-800 border-emerald-300",
    departed: "bg-indigo-100 text-indigo-800 border-indigo-300",
    returned: "bg-violet-100 text-violet-800 border-violet-300",
    cancelled: "bg-red-100 text-red-800 border-red-300",
    rejected: "bg-rose-100 text-rose-800 border-rose-300",
    blacklist: "bg-gray-900 text-white border-gray-700",
  };
  const statusLabel: Record<string, string> = {
    pending_approval: "Menunggu Verifikasi", registered: "Terdaftar",
    active: "Aktif", departed: "Berangkat", returned: "Kembali",
    cancelled: "Dibatalkan", rejected: "Ditolak", blacklist: "Blacklist",
  };
  const invColor: Record<string, string> = {
    fully_paid: "bg-emerald-100 text-emerald-800 border-emerald-300",
    dp_paid: "bg-blue-100 text-blue-800 border-blue-300",
    pending: "bg-amber-100 text-amber-800 border-amber-300",
    cancelled: "bg-red-100 text-red-800 border-red-300",
  };
  const invLabel: Record<string, string> = { fully_paid: "Lunas", dp_paid: "DP Terbayar", pending: "Pending", cancelled: "Dibatalkan" };

  const Row = ({ label, value }: { label: string; value?: React.ReactNode }) => (
    <div className="flex justify-between items-start gap-3 py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-xs text-gray-400 shrink-0 w-[120px]">{label}</span>
      <span className="text-xs font-semibold text-gray-800 text-right flex-1">{value || "—"}</span>
    </div>
  );

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-3.5 w-1 rounded-full bg-[#7a1f1f]" />
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{title}</span>
      </div>
      {children}
    </div>
  );

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={() => onOpenChange(false)}
      />
      {/* Slide-over panel */}
      <div className="fixed right-0 top-0 h-full z-[61] w-full max-w-[520px] bg-[#fafafa] shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#7a1f1f] to-[#9b2c2c] px-5 py-4 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Detail Jamaah #{d.id}</span>
            <button
              onClick={() => onOpenChange(false)}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center text-white text-xl font-bold border-2 border-white/30 shrink-0">
              {d.full_name?.charAt(0)?.toUpperCase() ?? "?"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white font-bold text-lg leading-tight truncate">{d.full_name}</div>
              <div className="text-white/60 text-xs mt-0.5">{d.phone || d.email || "—"}</div>
            </div>
          </div>
          {/* Status pills */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {d.status && (
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusColor[d.status] ?? "bg-gray-100 text-gray-700 border-gray-200"}`}>
                {statusLabel[d.status] ?? d.status}
              </span>
            )}
            {inv.status && (
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${invColor[inv.status] ?? "bg-gray-100 text-gray-700 border-gray-200"}`}>
                {invLabel[inv.status] ?? inv.status}
              </span>
            )}
          </div>
        </div>

        {/* Body (scrollable) */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">Memuat data...</div>
          ) : (
            <>
              {/* ── Foto Dokumen ── */}
              <div className="grid grid-cols-2 gap-3">
                {[{ src: d.passport_photo, label: "Foto Paspor" }, { src: d.ktp_photo, label: "Foto KTP" }].map(({ src, label }) => {
                  const url = getMediaUrl(src);
                  return (
                    <div key={label} className="relative group">
                      {url ? (
                        <button
                          type="button"
                          onClick={() => setPreviewImg({ src: url, label })}
                          className="block w-full rounded-xl overflow-hidden border border-slate-200 shadow-sm aspect-[4/3] bg-slate-100 hover:shadow-md transition-shadow"
                        >
                          <img src={url} alt={label} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                            <Eye className="w-6 h-6 text-white drop-shadow-lg" />
                          </div>
                        </button>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1.5 h-[100px] rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 text-gray-300">
                          <FileText className="w-6 h-6 opacity-50" />
                          <span className="text-[10px]">{label} kosong</span>
                        </div>
                      )}
                      <div className="text-[10px] text-center text-gray-400 mt-1.5 font-medium">{label}</div>
                    </div>
                  );
                })}
              </div>

              {/* ── Data Pribadi ── */}
              <Section title="Data Pribadi">
                <Row label="Nama Lengkap" value={d.full_name} />
                <Row label="No. KTP" value={d.ktp_number} />
                <Row label="Jenis Kelamin" value={d.gender === "male" ? "Laki-laki" : d.gender === "female" ? "Perempuan" : d.gender} />
                <Row label="Tempat Lahir" value={d.place_of_birth} />
                <Row label="Tanggal Lahir" value={d.date_of_birth ? new Date(d.date_of_birth).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : undefined} />
                <Row label="No. HP" value={d.phone} />
                <Row label="Email" value={d.email} />
                <Row label="Domisili" value={d.domicile} />
                <Row label="Profesi (Saudi)" value={d.profession_saudi} />
              </Section>

              {/* ── Data Paspor ── */}
              <Section title="Data Paspor">
                <Row label="No. Paspor" value={d.passport_number} />
                <Row label="Tanggal Terbit" value={d.passport_issue_date ? new Date(d.passport_issue_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : undefined} />
                <Row label="Kedaluwarsa" value={d.passport_expiry_date ? new Date(d.passport_expiry_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : undefined} />
                <Row label="Tempat Terbit" value={d.place_of_issue} />
              </Section>

              {/* ── Alamat & Kontak ── */}
              <Section title="Alamat & Kontak Darurat">
                <Row label="Alamat Saudi" value={d.saudi_address} />
                <Row label="Kontak Darurat (ID)" value={d.emergency_contact_indonesia} />
                <Row label="Kontak Darurat (SA)" value={d.emergency_contact_saudi} />
              </Section>

              {/* ── Paket & Bus ── */}
              <Section title="Paket & Bus">
                <Row label="Paket" value={pkg.name ?? d.package_name} />
                <Row label="Tanggal Berangkat" value={pkg.departure_date ? new Date(pkg.departure_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : undefined} />
                <Row label="Bus" value={bus.bus_number ? `Bus ${bus.bus_number}` : undefined} />
                <Row label="Nomor Kursi" value={d.seat_number ? `Kursi ${d.seat_number}` : undefined} />
              </Section>

              {/* ── Invoice ── */}
              <Section title="Tagihan & Pembayaran">
                <Row label="No. Invoice" value={inv.invoice_number ?? d.invoice_number} />
                <Row label="Total" value={inv.total_amount ? `Rp ${Number(inv.total_amount).toLocaleString("id-ID")}` : undefined} />
                <Row label="DP" value={inv.dp_amount ? `Rp ${Number(inv.dp_amount).toLocaleString("id-ID")}` : undefined} />
                <Row label="Sisa" value={inv.remaining_amount ? `Rp ${Number(inv.remaining_amount).toLocaleString("id-ID")}` : undefined} />
              </Section>

              {/* ── Approval info ── */}
              {(d.approved_at || d.rejection_reason) && (
                <Section title="Info Verifikasi">
                  {d.status === "rejected" ? (
                    <div className="flex items-start gap-2 text-red-700 text-xs bg-red-50 rounded-lg p-3">
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div><span className="font-bold">Alasan penolakan: </span>{d.rejection_reason}</div>
                    </div>
                  ) : d.approved_at ? (
                    <div className="flex items-start gap-2 text-emerald-700 text-xs bg-emerald-50 rounded-lg p-3">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <div><span className="font-bold">Approved: </span>{d.approved_by_name || "Admin"} — {new Date(d.approved_at).toLocaleString("id-ID")}</div>
                    </div>
                  ) : null}
                </Section>
              )}
            </>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white shrink-0 flex gap-2">
          <button
            onClick={() => navigate(`/admin/customers/${d.id}`)}
            className="flex-1 py-2 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-gray-700 hover:bg-slate-50 transition-all flex items-center justify-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" /> Halaman Detail
          </button>
          <button
            onClick={() => navigate(`/admin/customers/form?id=${d.id}`)}
            className="flex-1 py-2 rounded-lg text-xs font-semibold bg-[#7a1f1f] text-white hover:bg-[#631818] transition-all flex items-center justify-center gap-1.5"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit Data
          </button>
        </div>
      </div>

      {/* Image fullscreen preview */}
      {previewImg && (
        <div
          className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center"
          onClick={() => setPreviewImg(null)}
        >
          <div className="relative flex flex-col items-center gap-3 max-w-[92vw] max-h-[92vh]" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between w-full">
              <span className="text-white/60 text-xs font-bold uppercase tracking-widest">{previewImg.label}</span>
              <button
                onClick={() => setPreviewImg(null)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-all ml-4"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewImg.src}
              alt={previewImg.label}
              className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}

// ─── BroadcastWAModal ────────────────────────────────────────────────────────
// Reusable WhatsApp broadcast dialog for single and bulk send.
function BroadcastWAModal({
  open,
  onOpenChange,
  targetNames,
  jamaahIds,
  mode,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  targetNames: string[];
  jamaahIds: (number | string)[];
  mode: "single" | "bulk";
}) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) setMessage("");
  }, [open]);

  const charCount = message.length;
  const isTooLong = charCount > 4000;

  const handleSend = async () => {
    if (!message.trim()) { toast.warn("Pesan tidak boleh kosong."); return; }
    if (isTooLong) { toast.warn("Pesan terlalu panjang (maks 4000 karakter)."); return; }
    setLoading(true);
    try {
      if (mode === "single") {
        await api.post("/v1/admin/broadcast/send/", {
          jamaah_id: jamaahIds[0],
          message: message.trim(),
        });
        toast.success(`Pesan WhatsApp berhasil dikirim ke ${targetNames[0] ?? "jamaah"}.`);
      } else {
        await api.post("/v1/admin/broadcast/bulk-send/", {
          ids: jamaahIds,
          message: message.trim(),
        });
        toast.success(`Pesan WhatsApp berhasil dikirim ke ${jamaahIds.length} jamaah.`);
      }
      onOpenChange(false);
    } catch (err: any) {
      const detail = err?.response?.data?.detail ?? err?.response?.data?.message ?? "Gagal mengirim pesan WhatsApp.";
      toast.error(detail);
    } finally {
      setLoading(false);
    }
  };

  const previewTarget =
    mode === "single"
      ? targetNames[0] ?? "jamaah"
      : `${jamaahIds.length} jamaah terpilih`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[500px]"
        onPointerDownOutside={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-green-600" />
            Broadcast WhatsApp
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Kirim pesan WhatsApp ke{" "}
            <span className="font-semibold text-gray-700">{previewTarget}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {/* Recipients preview */}
          {mode === "bulk" && jamaahIds.length > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-xl px-3 py-2.5 flex items-center gap-2">
              <span className="text-green-700 text-xs font-bold">📲</span>
              <span className="text-xs text-green-800 font-semibold">
                {jamaahIds.length} penerima dipilih
              </span>
              {targetNames.length > 0 && (
                <span className="text-xs text-green-600 truncate max-w-[200px]">
                  — {targetNames.slice(0, 3).join(", ")}{targetNames.length > 3 ? ` +${targetNames.length - 3} lainnya` : ""}
                </span>
              )}
            </div>
          )}

          {/* Message composer */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
              Isi Pesan *
            </label>
            <textarea
              rows={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Halo {nama jamaah},\n\nBerikut informasi penting dari kami...\n\nTerima kasih.`}
              className={`w-full px-3 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 resize-none font-mono leading-relaxed transition-colors ${
                isTooLong
                  ? "border-red-300 focus:border-red-400 focus:ring-red-100 bg-red-50/30"
                  : "border-slate-200 focus:border-green-500 focus:ring-green-100"
              }`}
            />
            <div className={`text-right text-xs mt-1 font-medium ${
              isTooLong ? "text-red-600" : charCount > 3500 ? "text-amber-600" : "text-gray-400"
            }`}>
              {charCount.toLocaleString("id-ID")} / 4.000 karakter
            </div>
          </div>

          {/* Tip */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-gray-500 leading-relaxed">
            💡 <span className="font-semibold">Tips:</span> Pesan akan dikirim sesuai teks di atas. Gunakan baris baru untuk paragraf.
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>Batal</Button>
          </DialogClose>
          <Button
            onClick={handleSend}
            disabled={loading || !message.trim() || isTooLong}
            className="bg-green-600 hover:bg-green-700 text-white font-bold disabled:bg-gray-200 disabled:text-gray-400 gap-2"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Mengirim...</>
            ) : (
              <><Send className="w-4 h-4" /> Kirim Pesan WA</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── ActionCell: manages per-row dropdown + dialog state ─────────────────────
// This component keeps dropdown and dialog state isolated per row,
// preventing the Radix UI conflict between DropdownMenu and Dialog.
function ActionCell({
  item, onRefresh, activeService, verificationStatus, handleApproveJamaah, approvingId
}: {
  item: Customer;
  onRefresh: () => void;
  activeService: CustomerServiceType;
  verificationStatus: "pending" | "verified" | "cancelled";
  handleApproveJamaah: (id: number | string) => Promise<void>;
  approvingId: string | number | null;
}) {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [updateStatusOpen, setUpdateStatusOpen] = useState(false);
  const [pindahPaketOpen, setPindahPaketOpen] = useState(false);
  const [pindahKursiOpen, setPindahKursiOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [blacklistOpen, setBlacklistOpen] = useState(false);
  const [blacklistReason, setBlacklistReason] = useState("");
  const [blacklistLoading, setBlacklistLoading] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectLoading, setRejectLoading] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [perbaruiVisaOpen, setPerbaruiVisaOpen] = useState(false);

  const isPending = item.status?.toLowerCase() === "pending_approval";
  const paymentMethod = getCustomerPaymentMethod(item);
  const isCash = isCashPaymentMethod(paymentMethod);
  const isPaymentVerified = ["dp_paid", "fully_paid"].includes(item.invoice?.status ?? "");
  const canApprove = isPaymentVerified || isCash;
  const isThisApproveLoading = approvingId === item.id;

  const handleReject = async () => {
    if (!rejectReason.trim()) { toast.warn("Alasan penolakan wajib diisi."); return; }
    setRejectLoading(true);
    try {
      await api.patch(`/v1/jamaah/${item.id}/reject/`, { reason: rejectReason });
      toast.success(`${item.full_name} ditolak. Notifikasi dikirim.`);
      setRejectOpen(false);
      setRejectReason("");
      onRefresh();
    } catch (err: any) {
      console.error("Failed to reject jamaah:", err?.response?.status, err?.response?.data, err?.config?.url);
      const msg = err?.response?.data?.detail ?? "Gagal reject jamaah.";
      toast.error(msg);
    } finally {
      setRejectLoading(false);
    }
  };

  return (
    <>
      <div className="flex w-full max-w-[260px] flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
        {/* Approve / Reject quick buttons for pending items */}
        {isPending && (
          <>
            <Button
              size="sm"
              variant="outline"
              className={`h-8 ${
                canApprove
                  ? "border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800 font-semibold"
                  : "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed opacity-60"
              }`}
              disabled={isThisApproveLoading || !canApprove}
              title={
                !canApprove
                  ? "Pembayaran belum terverifikasi"
                  : isCash && !isPaymentVerified
                  ? "Approve data jamaah (Metode Bayar di Tempat / Cash)"
                  : "Approve data jamaah"
              }
              onClick={() => handleApproveJamaah(item.id)}
            >
              {isThisApproveLoading ? (
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4 mr-1.5" />
              )}
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 border-red-200 bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800"
              onClick={() => setRejectOpen(true)}
              disabled={isThisApproveLoading || rejectLoading}
            >
              {rejectLoading ? (
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4 mr-1.5" />
              )}
              Reject
            </Button>
          </>
        )}

        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
          title="Lihat Detail Jamaah"
          onClick={() => navigate(`/admin/customers/${item.id}`)}
        >
          <Eye className="w-4 h-4 text-emerald-600" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
          title="Edit Data"
          onClick={() => navigate(`/admin/customers/form?id=${item.id}`)}
        >
          <Pencil className="w-4 h-4 text-blue-600" />
        </Button>

        <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50" onClick={(e) => e.stopPropagation()}>
              <MoreVertical className="w-4 h-4 text-gray-500" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-xl border-slate-200 p-1" onClick={(e) => e.stopPropagation()}>

            <DropdownMenuItem
              className="cursor-pointer rounded-lg"
              onClick={() => navigate(`/admin/payments?invoice=${item.invoice?.id}`)}
            >
              <CreditCard className="mr-2 h-4 w-4 text-slate-500" />
              Lihat Pembayaran
            </DropdownMenuItem>

            <DropdownMenuItem
              className="cursor-pointer rounded-lg text-green-700 hover:bg-green-50"
              onSelect={() => { setDropdownOpen(false); setTimeout(() => setBroadcastOpen(true), 80); }}
            >
              <MessageSquare className="mr-2 h-4 w-4 text-green-600" />
              <span className="font-medium text-green-700">Broadcast WA</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              className={`cursor-pointer rounded-lg ${
                (item as any).can_edit_data 
                  ? "text-rose-600 hover:bg-rose-50" 
                  : "text-emerald-600 hover:bg-emerald-50"
              }`}
              onClick={async () => {
                const currentStatus = (item as any).can_edit_data;
                const newStatus = !currentStatus;
                
                try {
                  await api.patch(`/v1/jamaah/${item.id}/`, {
                    can_edit_data: newStatus
                  });
                  toast.success(newStatus ? "Akses ubah data diaktifkan." : "Akses ubah data dinonaktifkan.");
                  onRefresh();
                } catch (err: any) {
                  toast.error("Gagal mengubah akses data.");
                }
              }}
            >
              {(item as any).can_edit_data ? (
                <>
                  <Ban className="mr-2 h-4 w-4 text-rose-600" />
                  <span className="font-medium text-rose-600">Tutup Akses Edit (Close Edit)</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="mr-2 h-4 w-4 text-emerald-600" />
                  <span className="font-medium text-emerald-600">Buka Akses Edit (Open Edit)</span>
                </>
              )}
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              className="cursor-pointer rounded-lg text-emerald-700 hover:bg-emerald-50 font-medium"
              onSelect={() => { setDropdownOpen(false); setTimeout(() => setPerbaruiVisaOpen(true), 80); }}
            >
              <ShieldCheck className="mr-2 h-4 w-4 text-emerald-600" />
              <span>Perbarui Data Visa</span>
            </DropdownMenuItem>

            {(activeService === 'visa-only' || activeService === 'reactivation') && (
              <DropdownMenuItem
                className="cursor-pointer rounded-lg"
                onSelect={() => { setDropdownOpen(false); setTimeout(() => setUpdateStatusOpen(true), 80); }}
              >
                <ShieldCheck className="mr-2 h-4 w-4 text-indigo-500" />
                Update Status
              </DropdownMenuItem>
            )}

            <DropdownMenuItem
              className="cursor-pointer rounded-lg"
              onSelect={() => { setDropdownOpen(false); setTimeout(() => setPindahPaketOpen(true), 80); }}
            >
              <ArrowRightLeft className="mr-2 h-4 w-4 text-blue-500" />
              Pindah Paket dan Variant Paket
            </DropdownMenuItem>

            {activeService === 'paket' && (
              <DropdownMenuItem
                className="cursor-pointer rounded-lg"
                onSelect={() => { setDropdownOpen(false); setTimeout(() => setPindahKursiOpen(true), 80); }}
              >
                <Bus className="mr-2 h-4 w-4 text-emerald-500" />
                Pindah Bus & Kursi
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator />

            {verificationStatus === "verified" && (
              <>
                <DropdownMenuItem
                  className="text-red-600 hover:bg-red-50 focus:bg-red-50 cursor-pointer rounded-lg"
                  onSelect={() => { setDropdownOpen(false); setTimeout(() => setCancelOpen(true), 80); }}
                >
                  <Ban className="mr-2 h-4 w-4" /> Batalkan Keberangkatan
                </DropdownMenuItem>

                {activeService === 'paket' && (
                  <DropdownMenuItem
                    className="text-red-800 hover:bg-red-50 focus:bg-red-50 cursor-pointer rounded-lg"
                    onSelect={() => { setDropdownOpen(false); setTimeout(() => setBlacklistOpen(true), 80); }}
                  >
                    <AlertTriangle className="mr-2 h-4 w-4 text-red-700" /> Blacklist Jamaah
                  </DropdownMenuItem>
                )}
              </>
            )}

            {verificationStatus !== "verified" && (
              <>
                <DropdownMenuSeparator className="bg-slate-100/50" />
                <DropdownMenuItem
              className="text-rose-600 hover:bg-rose-50 focus:bg-rose-50 cursor-pointer rounded-lg"
              onSelect={(e) => {
                e.preventDefault();
                Swal.fire({
                  title: 'Hapus Data Jamaah?',
                  text: "Data akan dipindahkan ke arsip. Jamaah dengan pembayaran terverifikasi harus melalui pembatalan dan refund.",
                  icon: 'warning',
                  showCancelButton: true,
                  confirmButtonColor: '#EF4444',
                  cancelButtonColor: '#64748b',
                  confirmButtonText: 'Ya, Hapus!',
                  cancelButtonText: 'Batal',
                  reverseButtons: true,
                }).then(async (result) => {
                  if (result.isConfirmed) {
                    setDropdownOpen(false);
                    try {
                      await api.delete(`/v1/jamaah/${item.id}/`);
                      toast.success("Data jamaah berhasil dihapus.");
                      onRefresh();
                    } catch (err: any) {
                      toast.error(err?.response?.data?.detail || "Gagal menghapus data jamaah.");
                    }
                  }
                });
              }}
            >
              <Trash2 className="mr-2 h-4 w-4" /> Hapus Data
            </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Dialogs rendered outside DropdownMenu */}
      <UpdateStatusModal
        item={item}
        open={updateStatusOpen}
        onOpenChange={setUpdateStatusOpen}
        onDone={onRefresh}
      />
      <PindahPaketModal
        item={item}
        open={pindahPaketOpen}
        onOpenChange={setPindahPaketOpen}
        onDone={onRefresh}
      />
      <PerbaruiDataVisaModal
        item={item}
        open={perbaruiVisaOpen}
        onOpenChange={setPerbaruiVisaOpen}
        onDone={onRefresh}
      />
      {pindahKursiOpen && (
        <PindahKursiModal
          isOpen={pindahKursiOpen}
          onClose={() => setPindahKursiOpen(false)}
          jamaahId={Number(item.id)}
          jamaahName={item.full_name}
          packageId={typeof item.package === "object" && item.package ? (item.package as any).id : Number(item.package) || 0}
          currentBusId={item.bus?.id || null}
          currentSeatNumber={item.seat_number ? Number(item.seat_number) : null}
          onSuccess={onRefresh}
        />
      )}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-[440px]" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Batalkan Keberangkatan?</DialogTitle>
            <DialogDescription>
              Data keberangkatan <span className="font-semibold text-gray-700">"{item.full_name}"</span> akan dibatalkan permanen.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Alasan Pembatalan *</label>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-red-500 text-sm h-20 resize-none"
              placeholder="Masukkan alasan pembatalan..."
            />
          </div>
          <DialogFooter className="border-t border-slate-100 pt-3 flex items-center justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline" disabled={cancelLoading} className="px-4 py-2 bg-white text-slate-700 border border-slate-300 font-bold hover:bg-slate-100 shadow-sm">Batal</Button>
            </DialogClose>
            <Button
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold shadow-md transition-all border-none"
              onClick={async () => {
                if (!cancelReason.trim()) { toast.warn("Alasan pembatalan wajib diisi."); return; }
                setCancelLoading(true);
                try {
                  const response = await api.patch(`/v1/jamaah/${item.id}/cancel/`, { reason: cancelReason });
                  toast.success("Keberangkatan berhasil dibatalkan.");
                  if (response.data?.cancelled?.refund_required) {
                    toast.warn("Ada pembayaran terverifikasi. Proses pengembalian dana melalui menu Refund.");
                  }
                  setCancelOpen(false);
                  onRefresh();
                } catch (err: any) {
                  toast.error(err?.response?.data?.detail || "Gagal membatalkan keberangkatan.");
                } finally {
                  setCancelLoading(false);
                }
              }}
              disabled={cancelLoading}
            >
              {cancelLoading ? "Memproses..." : "Ya, Batalkan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
 
      <Dialog open={blacklistOpen} onOpenChange={setBlacklistOpen}>
        <DialogContent className="sm:max-w-[440px]" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Blacklist Jamaah
            </DialogTitle>
            <DialogDescription>
              Masukkan <span className="font-semibold text-gray-700">"{item.full_name}"</span> ke daftar blacklist identitas.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Alasan Blacklist *</label>
            <textarea
              value={blacklistReason}
              onChange={(e) => setBlacklistReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-red-700 text-sm h-20 resize-none"
              placeholder="Masukkan alasan blacklist..."
            />
          </div>
          <DialogFooter className="border-t border-slate-100 pt-3 flex items-center justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline" disabled={blacklistLoading} className="px-4 py-2 bg-white text-slate-700 border border-slate-300 font-bold hover:bg-slate-100 shadow-sm">Batal</Button>
            </DialogClose>
            <Button
              className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white font-bold shadow-md transition-all border-none"
              onClick={async () => {
                if (!blacklistReason.trim()) { toast.warn("Alasan blacklist wajib diisi."); return; }
                setBlacklistLoading(true);
                try {
                  await api.patch(`/v1/jamaah/${item.id}/blacklist/`, { reason: blacklistReason });
                  toast.success("Jamaah berhasil di-blacklist.");
                  setBlacklistOpen(false);
                  onRefresh();
                } catch (err: any) {
                  toast.error(err?.response?.data?.detail || "Gagal melakukan blacklist.");
                } finally {
                  setBlacklistLoading(false);
                }
              }}
              disabled={blacklistLoading}
            >
              {blacklistLoading ? "Memproses..." : "Blacklist"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold tracking-tight">Tolak Pendaftaran</DialogTitle>
            <DialogDescription className="text-sm text-gray-500">
              Tolak pendaftaran <span className="font-semibold text-gray-700">{item.full_name}</span>.
              Jamaah akan menerima notifikasi penolakan beserta alasan.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Alasan Penolakan *</label>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: Data paspor tidak lengkap, foto tidak jelas..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 resize-none"
            />
          </div>
          <DialogFooter className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline" disabled={rejectLoading} className="px-4 py-2 bg-white text-slate-700 border border-slate-300 font-bold hover:bg-slate-100 shadow-sm">Batal</Button>
            </DialogClose>
            <Button
              onClick={handleReject}
              disabled={rejectLoading || !rejectReason.trim()}
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold shadow-md transition-all border-none"
            >
              {rejectLoading ? "Memproses..." : "Tolak & Kirim Notifikasi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Broadcast WA Modal */}
      <BroadcastWAModal
        open={broadcastOpen}
        onOpenChange={setBroadcastOpen}
        targetNames={[item.full_name ?? ""]}
        jamaahIds={[item.id]}
        mode="single"
      />
    </>
  );
}

// ─── Filter Options ──────────────────────────────────────────────────────────

const STATUS_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Status" },
  { value: "pending_approval", label: "⏳ Menunggu Persetujuan" },
  { value: "registered", label: "✅ Disetujui" },
  { value: "cancelled", label: "❌ Dibatalkan" },
  { value: "rejected", label: "🚫 Ditolak" },
];

const CAN_EDIT_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Akses Edit" },
  { value: "true", label: "🔓 Diizinkan Edit" },
  { value: "false", label: "🔒 Tidak Diizinkan" },
];

const GENDER_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Gender" },
  { value: "male", label: "♂️ Laki-laki" },
  { value: "female", label: "♀️ Perempuan" },
];

const PASSPORT_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Passport" },
  { value: "approved", label: "✅ Disetujui" },
  { value: "pending", label: "⏳ Menunggu" },
  { value: "submitted", label: "📤 Submitted" },
  { value: "received", label: "📥 Diterima" },
];

const PAYMENT_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Pembayaran" },
  { value: "fully_paid", label: "💰 Lunas" },
  { value: "dp_paid", label: "💳 DP Dibayar" },
  { value: "pending", label: "⏳ Pending" },
  { value: "cancelled", label: "❌ Dibatalkan" },
];

const CHECKIN_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Check-in" },
  { value: "true", label: "✅ Sudah Check-in" },
  { value: "false", label: "⏳ Belum Check-in" },
];

const VISA_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Status Visa" },
  { value: "form_filled", label: "📄 Pengisian Formulir" },
  { value: "payment_confirmed", label: "💰 Konfirmasi Pembayaran" },
  { value: "doc_verified", label: "🔍 Verifikasi Dokumen" },
  { value: "data_inputted", label: "⌨️ Input Data ke Sistem" },
  { value: "visa_processing", label: "⚡ Proses Pengajuan Visa" },
  { value: "visa_issued", label: "✅ Visa Telah Terbit" },
];

const VISA_PAYMENT_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Pembayaran" },
  { value: "fully_paid", label: "💰 Lunas" },
  { value: "pending", label: "⏳ Pending" },
];

const ORDERING_OPTIONS: FilterOption[] = [
  { value: "", label: "Default" },
  { value: "-created_at", label: "Terbaru" },
  { value: "created_at", label: "Terlama" },
  { value: "full_name", label: "Nama A-Z" },
  { value: "-full_name", label: "Nama Z-A" },
  { value: "invoice__status", label: "Status Bayar A-Z" },
  { value: "-invoice__status", label: "Status Bayar Z-A" },
];



// ─── Action Reason Modal ─────────────────────────────────────────────────────

function ActionReasonModal({
  open, onOpenChange, data, onConfirm, isSubmitting
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  data: { id: number, name: string, action: string } | null;
  onConfirm: (reason: string) => Promise<void>;
  isSubmitting: boolean;
}) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  if (!data) return null;

  const actionLabels: Record<string, string> = {
    cancelled: "Pembatalan",
    blacklist: "Blacklist",
    rejected: "Penolakan",
  };
  const title = actionLabels[data.action] || data.action;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">Konfirmasi {title}</DialogTitle>
          <DialogDescription>
            Masukkan alasan {title.toLowerCase()} untuk jamaah <span className="font-semibold text-slate-800">{data.name}</span>.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Alasan</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-gray-300 p-3 text-sm focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f] outline-none transition-all min-h-[100px] resize-none"
            placeholder={`Ketik alasan ${title.toLowerCase()}...`}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Batal
          </Button>
          <Button 
            className="bg-[#7a1f1f] hover:bg-[#5c1717] text-white" 
            onClick={() => onConfirm(reason)} 
            disabled={!reason.trim() || isSubmitting}
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Memproses...
              </span>
            ) : "Konfirmasi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function AdminCustomerPage() {
  return getDashboardPreview() ? <DemoJamaahPage /> : <ExistingAdminCustomerPage />;
}

function ExistingAdminCustomerPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const { customers } = useCustomerStore(
    useShallow((state) => ({
      customers: state.customers,
      isLoading: state.isLoading,
      isError: state.isError,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    }))
  );

  const queryParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const initialBusId = queryParams.get("bus") || "";
  const initialBusNumber = queryParams.get("busNumber") || "";
  const initialPackageId = queryParams.get("package") || "";
  const initialPackageName = queryParams.get("packageName") || "";
  const initialSearch = queryParams.get("search") || "";
  const initialVerified = (queryParams.get("verified") as "pending" | "verified" | "cancelled") || 
    (queryParams.get("bus") ? "verified" : (queryParams.get("status") === "cancelled" ? "cancelled" : (queryParams.get("status") === "verified" ? "verified" : "pending")));

  const [renderedData, setRenderedData] = useState<Customer[]>(customers);
  const [activeService, setActiveService] = useState<CustomerServiceType>('paket');
  const [verificationStatus, setVerificationStatus] = useState<"pending" | "verified" | "cancelled">(initialVerified);
  const [recentlyApprovedIds, setRecentlyApprovedIds] = useState<(string | number)[]>([]);
  const [lastApprovedJamaah, setLastApprovedJamaah] = useState<{
    id: string | number;
    name: string;
    busNumber?: string;
    seatNumber?: string;
    timestamp: number;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPassport, setFilterPassport] = useState("");
  const [filterVisa, setFilterVisa] = useState("");
  const [filterPayment, setFilterPayment] = useState("");
  const [filterGender, setFilterGender] = useState("");
  const [filterPaketPayment, setFilterPaketPayment] = useState("");
  const [filterPaketCheckIn, setFilterPaketCheckIn] = useState("");
  const [filterPaketId, setFilterPaketId] = useState(initialPackageId);
  const [filterPaketName, setFilterPaketName] = useState(initialPackageName);
  const [filterBusId, setFilterBusId] = useState(initialBusId);
  const [filterBusNumber, setFilterBusNumber] = useState(initialBusNumber);
  const [filterCheckIn, setFilterCheckIn] = useState("");
  const [filterCanEdit, setFilterCanEdit] = useState("");
  const [filterOrdering, setFilterOrdering] = useState("");
  const [approvingId, setApprovingId] = useState<string | number | null>(null);

  const [bulkVisaUpdateOpen, setBulkVisaUpdateOpen] = useState(false);
  const [bulkVisaUpdateItems, setBulkVisaUpdateItems] = useState<Customer[]>([]);

  const [bulkTransferOpen, setBulkTransferOpen] = useState(false);
  const [bulkTransferItems, setBulkTransferItems] = useState<Customer[]>([]);
  const [bulkTransferTargetPackageId, setBulkTransferTargetPackageId] = useState("");
  const [isSubmittingBulkTransfer, setIsSubmittingBulkTransfer] = useState(false);

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportType, setExportType] = useState<"excel" | "pdf">("excel");
  const [exportLimitType, setExportLimitType] = useState<"current_page" | "all" | "custom">("all");
  const [exportCustomLimit, setExportCustomLimit] = useState("");
  const [addJamaahModalOpen, setAddJamaahModalOpen] = useState(false);

  // ── Bulk Broadcast WA state ──
  const [bulkBroadcastOpen, setBulkBroadcastOpen] = useState(false);
  const [bulkBroadcastItems, setBulkBroadcastItems] = useState<Customer[]>([]);

  const [rowVisaUpdateOpen, setRowVisaUpdateOpen] = useState(false);
  const [rowVisaUpdateData, setRowVisaUpdateData] = useState<{ id: number, service_type?: string, defaultDate: string, newStatus: string } | null>(null);
  const [selectedVisaModalItem, setSelectedVisaModalItem] = useState<{ item: Customer; targetStatus?: string } | null>(null);
  const [updatingStatusIds, setUpdatingStatusIds] = useState<Record<number, boolean>>({});
  
  // --- Action Reason Modal State ---
  const [reasonModalOpen, setReasonModalOpen] = useState(false);
  const [reasonModalData, setReasonModalData] = useState<{ id: number, name: string, action: string } | null>(null);
  const [isSubmittingReason, setIsSubmittingReason] = useState(false);

  // --- Admin Manual Jamaah Registration Modal States ---
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<number>(1);
  const [visaEntryType, setVisaEntryType] = useState<"pengajuan_visa" | "visa_terbit">("pengajuan_visa");
  const [isFastTrack, setIsFastTrack] = useState(false);
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [packagesList, setPackagesList] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [modalFormData, setModalFormData] = useState({
    packageId: "",
    serviceType: "" as string,
    nik: "",
    full_name: "",
    gender: "male",
    phone: "",
    email: "",
    domicile: "",
    profession_saudi: "",
    passport_number: "",
    emergency_contact_indonesia: "",
    place_of_birth: "",
    date_of_birth: "",
    bus_number_input: "",
    seat_number_input: "",
    payment_type: "full" as "dp" | "full",
    markAsPaid: false,
    visa_issue_date: "",
    visa_expiry_date: "",
    visa_number: "",
    passport_expiry_date: "",
    visa_flight_departure_at: "",
    flight_number: "GA123",
    flight_origin: "CGK",
    flight_destination: "JED",
    booked_duration_days: 30,
    include_hotel_aziziyyah: false,
  });

  const [ktpPhotoFile, setKtpPhotoFile] = useState<File | null>(null);
  const [passportPhotoFile, setPassportPhotoFile] = useState<File | null>(null);
  const [flightTicketFile, setFlightTicketFile] = useState<File | null>(null);

  const fetchPackagesForModal = useCallback(async () => {
    try {
      const res = await api.get("/v1/paket/?page_size=100");
      const data = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setPackagesList(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("Failed to load packages for modal:", err?.response?.status, err?.response?.data, err?.config?.url);
    }
  }, []);

  useEffect(() => {
    if (isAddModalOpen) {
      fetchPackagesForModal();
      setModalStep(1);
      setVisaEntryType("pengajuan_visa");
      setIsFastTrack(false);
      setShowOptionalDetails(false);
      setModalFormData({
        packageId: "",
        serviceType: activeService === "visa-only" ? "visa_only" : "",
        nik: "",
        full_name: "",
        gender: "male",
        phone: "",
        email: "",
        domicile: "",
        profession_saudi: "",
        passport_number: "",
        emergency_contact_indonesia: "",
        place_of_birth: "",
        date_of_birth: "",
        bus_number_input: "",
        seat_number_input: "",
        payment_type: "full",
        markAsPaid: false,
        visa_issue_date: "",
        visa_expiry_date: "",
        visa_number: "",
        passport_expiry_date: "",
        visa_flight_departure_at: "",
        flight_number: "GA123",
        flight_origin: "CGK",
        flight_destination: "JED",
        booked_duration_days: 30,
        include_hotel_aziziyyah: false,
      });
      setKtpPhotoFile(null);
      setPassportPhotoFile(null);
      setFlightTicketFile(null);
    }
  }, [isAddModalOpen, fetchPackagesForModal]);

  const createDummyFile = (filename: string): File => {
    const blob = new Blob(["dummy content"], { type: "image/jpeg" });
    return new File([blob], filename, { type: "image/jpeg" });
  };

  // Pagination state
  const [pagination, setPagination] = useState<{
    nextUrl: string | null;
    prevUrl: string | null;
    currentPage: number;
    totalPages: number;
    count: number;
  }>({ nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1, count: 0 });

  const activeFilterCount = [filterStatus, filterPassport, filterVisa, filterPayment, filterGender, filterPaketPayment, filterPaketCheckIn, filterPaketId, filterPaketName, filterCheckIn, filterBusId, filterCanEdit].filter(Boolean).length;

  const fetchData = useCallback(
    async (opts: {
      service: CustomerServiceType;
      verified: "pending" | "verified" | "cancelled";
      status?: string; passport?: string; visa?: string; payment?: string;
      gender?: string; paketPayment?: string; paketCheckIn?: string;
      paketId?: string; packageName?: string; checkIn?: string;
      ordering?: string; search?: string; busId?: string; canEdit?: string;
    }) => {
      const { service, verified, status = "", passport = "", visa = "", payment = "",
        gender = "", paketPayment = "", paketCheckIn = "",
        paketId = "", checkIn = "", ordering = "", search = "", busId = "", canEdit = "" } = opts;

      const params = new URLSearchParams();
      // Translate the Tab state to the API's query parameter
      if (verified === "pending") params.append("verified", "false");
      else if (verified === "cancelled") params.append("verified", "cancelled");
      else params.append("verified", "true");
      if (search) params.append("search", search);
      if (status) params.append("status", status);
      if (passport) params.append("passport_status", passport);
      if (visa) params.append("visa_status", visa);
      if (payment) params.append("invoice__status", payment);
      if (gender) params.append("gender", gender);
      if (paketPayment) params.append("invoice__status", paketPayment);
      if (paketCheckIn) params.append("is_checked_in", paketCheckIn);
      if (checkIn) params.append("is_checked_in", checkIn);
      if (ordering) params.append("ordering", ordering);
      if (busId) params.append("bus", busId);
      if (canEdit) params.append("can_edit_data", canEdit);
      params.append("page_size", "25");
      if (opts.packageName) params.append("package_name", opts.packageName);
      else if (paketId) {
        params.append("package_id", paketId);
        params.append("package", paketId);
      }

      const url = `/v1/admin/jamaah/${service}/?${params.toString()}`;

      try {
        const res = await api.get(url);
        const payload = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
        setRenderedData(Array.isArray(payload) ? payload : []);
        const paginationData = res.data?.pagination ?? res.data;
        setPagination({
          nextUrl: paginationData?.next ?? null,
          prevUrl: paginationData?.previous ?? null,
          currentPage: paginationData?.current_page ?? 1,
          totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
          count: paginationData?.count ?? payload?.length ?? 0,
        });
      } catch (err: any) {
        console.error("Failed to fetch jamaah data in fetchData:", err?.response?.status, err?.response?.data, err?.config?.url);
        toast.error("Gagal mengambil data");
      }
    },
    []
  );

  const currentFilters = useCallback(() => ({
    status: filterStatus, passport: filterPassport, visa: filterVisa,
    payment: filterPayment, gender: filterGender,
    paketPayment: filterPaketPayment, paketCheckIn: filterPaketCheckIn,
    paketId: filterPaketId, packageName: filterPaketName, checkIn: filterCheckIn,
    ordering: filterOrdering, search: searchQuery, busId: filterBusId, canEdit: filterCanEdit,
  }), [filterStatus, filterPassport, filterVisa, filterPayment, filterGender, filterPaketPayment, filterPaketCheckIn, filterPaketId, filterPaketName, filterCheckIn, filterOrdering, searchQuery, filterBusId, filterCanEdit]);

  // Keep the mapped request options stable for navigation and primary tab changes.
  const currentFiltersRef = useRef(currentFilters());
  useEffect(() => {
    currentFiltersRef.current = currentFilters();
  }, [currentFilters]);

  // Re-fetch whenever primary tab states change
  useEffect(() => {
    fetchData({
      service: activeService,
      verified: verificationStatus,
      ...currentFiltersRef.current,
    });
  }, [activeService, verificationStatus, fetchData]);

  // Compatibility shim — used by secondary filter controls
  const applyFilters = useCallback(
    (opts: {
      status?: string; passport?: string; visa?: string; payment?: string;
      gender?: string; paketPayment?: string; paketCheckIn?: string;
      paketId?: string; packageName?: string; checkIn?: string;
      ordering?: string; search?: string; busId?: string; canEdit?: string;
    }) => {
      fetchData({ service: activeService, verified: verificationStatus, ...opts });
    },
    [activeService, verificationStatus, fetchData]
  );

  const debouncedApplyFilters = useMemo(
    () => debounce((opts: Parameters<typeof applyFilters>[0]) => applyFilters(opts), 500),
    [applyFilters]
  );

  // The workspace search routes here with a URL query so the result remains shareable.
  useEffect(() => {
    if (!queryParams.has("search")) return;

    setSearchQuery(initialSearch);
    fetchData({
      service: activeService,
      verified: verificationStatus,
      ...currentFiltersRef.current,
      search: initialSearch,
    });
  }, [activeService, fetchData, initialSearch, queryParams, verificationStatus]);

   const handleResetAll = () => {
    setFilterStatus(""); setFilterPassport(""); setFilterVisa(""); setFilterPayment("");
    setFilterGender(""); setFilterPaketPayment(""); setFilterPaketCheckIn("");
    setFilterPaketId(""); setFilterPaketName(""); setFilterCheckIn(""); setFilterOrdering("");
    setFilterBusId(""); setFilterBusNumber(""); setFilterCanEdit("");
    setSearchQuery("");
    fetchData({ service: activeService, verified: verificationStatus });
  };

  const handleTabSwitch = (service: CustomerServiceType) => {
    setFilterStatus("");
    setFilterPassport("");
    setFilterVisa("");
    setFilterPayment("");
    setFilterGender("");
    setFilterPaketPayment("");
    setFilterPaketCheckIn("");
    setFilterPaketId("");
    setFilterPaketName("");
    setFilterBusId("");
    setFilterBusNumber("");
    setFilterCheckIn("");
    setFilterCanEdit("");
    setFilterOrdering("");
    setSearchQuery("");
    setActiveService(service);
  };

  const handleRefresh = useCallback(async () => {
    await fetchData({ service: activeService, verified: verificationStatus, ...currentFilters() });
  }, [activeService, verificationStatus, fetchData, currentFilters]);

  const handleApproveJamaah = useCallback(async (jamaahId: number | string) => {
    setApprovingId(jamaahId);
    try {
      const res = await api.patch(`/v1/jamaah/${jamaahId}/approve/`);
      const allocatedBus = res.data?.data?.bus?.bus_number ?? res.data?.bus?.bus_number ?? res.data?.bus_number;
      const allocatedSeat = res.data?.data?.seat_number ?? res.data?.seat_number;
      const currentCustomer = renderedData.find(c => String(c.id) === String(jamaahId));
      const customerName = res.data?.data?.full_name ?? res.data?.full_name ?? currentCustomer?.full_name ?? "Jamaah";

      setLastApprovedJamaah({
        id: jamaahId,
        name: customerName,
        busNumber: allocatedBus,
        seatNumber: allocatedSeat,
        timestamp: Date.now(),
      });
      setRecentlyApprovedIds(prev => [jamaahId, ...prev.filter(id => String(id) !== String(jamaahId))]);

      if (allocatedBus && allocatedSeat) {
        toast.success(`Jamaah ${customerName} berhasil disetujui — Bus ${allocatedBus}, Kursi ${allocatedSeat}`);
      } else {
        toast.success(`Data jamaah ${customerName} berhasil diverifikasi dan disetujui!`);
      }
      setVerificationStatus("verified");
      await fetchData({ service: activeService, verified: "verified", ...currentFilters() });
    } catch (err: any) {
      console.error("Failed to approve jamaah:", err);
      const detail = err?.response?.data?.detail ?? err?.response?.data?.message;
      if (detail === "Kuota penuh saat approval") {
        toast.error("Kuota penuh saat approval. Silakan pindahkan jamaah ke paket atau bus lain.");
      } else {
        toast.error(detail ?? "Gagal melakukan verifikasi data jamaah.");
      }
    } finally {
      setApprovingId(null);
    }
  }, [renderedData, activeService, currentFilters, fetchData]);

  const handleConfirmReason = async (reason: string) => {
    if (!reasonModalData) return;
    const { id, action } = reasonModalData;
    
    setIsSubmittingReason(true);
    setUpdatingStatusIds(prev => ({ ...prev, [id]: true }));
    try {
      const endpointMap: Record<string, string> = {
        cancelled: "cancel",
        blacklist: "blacklist",
        rejected: "reject",
      };
      const endpoint = endpointMap[action] || action;
      
      const response = await api.patch(`/v1/jamaah/${id}/${endpoint}/`, { reason });
      const successMsg: Record<string, string> = {
        cancelled: "Jamaah berhasil dibatalkan.",
        blacklist: "Jamaah berhasil di-blacklist.",
        rejected: "Jamaah berhasil ditolak.",
      };
      toast.success(successMsg[action] || "Status berhasil diperbarui.");
      if (action === "cancelled" && response.data?.cancelled?.refund_required) {
        toast.warn("Jamaah sudah membayar. Proses pengembalian dana melalui menu Refund.");
      }
      await handleRefresh();
      setReasonModalOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || `Gagal memproses status ${action}.`);
    } finally {
      setIsSubmittingReason(false);
      setUpdatingStatusIds(prev => ({ ...prev, [id]: false }));
    }
  };

  const PAYMENT_STATUS_OPTIONS = [
    { value: "pending", label: "⏳ BELUM LUNAS", dotColor: "bg-amber-500" },
    { value: "dp_paid", label: "💰 DP LUNAS", dotColor: "bg-blue-500" },
    { value: "fully_paid", label: "✅ LUNAS (FULLY PAID)", dotColor: "bg-emerald-500" },
    { value: "cancelled", label: "❌ DIBATALKAN", dotColor: "bg-red-500" },
    { value: "refunded", label: "↩️ DIREFUND", dotColor: "bg-purple-500" },
  ];

  const handleInvoiceStatusChange = async (item: Customer, newStatus: string) => {
    if (!item.invoice?.id) {
      toast.error("Data invoice tidak ditemukan untuk jamaah ini.");
      return;
    }
    const currentStatus = item.invoice.status ?? "pending";
    if (newStatus === currentStatus) return;
    if (["fully_paid", "cancelled", "refunded"].includes(currentStatus)) {
      toast.info("Status invoice ini sudah final. Pembayaran lunas tidak dapat dikembalikan menjadi DP atau belum lunas; gunakan alur refund bila diperlukan.");
      return;
    }
    if (newStatus === "pending" || newStatus === "cancelled" || newStatus === "refunded") {
      toast.info("Perubahan ini memerlukan alur pembatalan atau refund pada detail invoice.");
      return;
    }
    if (newStatus === "dp_paid") {
      toast.info("Setujui bukti pembayaran DP melalui halaman detail jamaah.");
      navigate(`/admin/customers/${item.id}`);
      return;
    }
    if (newStatus === "fully_paid") {
      toast.info("Verifikasi transaksi atau catat pembayaran tunai di halaman detail jamaah. Status lunas akan diperbarui otomatis.");
      navigate(`/admin/customers/${item.id}`);
    }
  };

  const handleJamaahStatusChange = async (item: Customer, newStatus: string) => {
    if (newStatus === item.status) return;
    if (["cancelled", "rejected", "blacklist", "departed", "returned"].includes(item.status ?? "")) {
      toast.info("Status akhir jamaah tidak dapat dipulihkan dari tabel. Periksa detail dan riwayat pembayaran.");
      return;
    }
    if (newStatus === "pending_approval" || newStatus === "switched") {
      toast.info("Status ini tidak dapat dipilih langsung. Gunakan proses pendaftaran atau pindah paket.");
      return;
    }
    // Status yang butuh alasan
    if (newStatus === "cancelled" || newStatus === "blacklist" || newStatus === "rejected") {
      setReasonModalData({ id: Number(item.id), name: item.full_name || "Jamaah", action: newStatus });
      setReasonModalOpen(true);
      return;
    }

    // Status "registered" = Approve → gunakan endpoint /approve/ agar bus & kursi teralokasi
    if (newStatus === "registered") {
      setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: true }));
      try {
        const res = await api.patch(`/v1/jamaah/${item.id}/approve/`);
        const allocatedBus = res.data?.data?.bus?.bus_number ?? res.data?.bus?.bus_number ?? res.data?.bus_number;
        const allocatedSeat = res.data?.data?.seat_number ?? res.data?.seat_number;
        const customerName = res.data?.data?.full_name ?? res.data?.full_name ?? item.full_name ?? "Jamaah";

        setLastApprovedJamaah({
          id: item.id,
          name: customerName,
          busNumber: allocatedBus,
          seatNumber: allocatedSeat,
          timestamp: Date.now(),
        });
        setRecentlyApprovedIds(prev => [item.id, ...prev.filter(id => String(id) !== String(item.id))]);

        toast.success(`Jamaah ${customerName} berhasil disetujui!`);
        setVerificationStatus("verified");
        await fetchData({ service: activeService, verified: "verified", ...currentFilters() });
      } catch (err: any) {
        toast.error(err?.response?.data?.detail || "Gagal menyetujui jamaah. Pastikan pembayaran dan data sudah lengkap.");
      } finally {
        setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: false }));
      }
      return;
    }

    // Status "departed" → buka modal tanggal keberangkatan
    if (newStatus === "departed") {
      setRowVisaUpdateData({
        id: Number(item.id),
        service_type: item.service_type,
        defaultDate: item.package?.departure_date || new Date().toISOString().split('T')[0],
        newStatus: newStatus
      });
      setRowVisaUpdateOpen(true);
      return;
    }

    // Status lainnya (active/inactive untuk visa_only, dll.) → PATCH langsung
    setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: true }));
    try {
      const payload: any = { status: newStatus };
      if (item.service_type === "visa_only") {
        await api.patch(`/v1/jamaah/${item.id}/`, payload);
      } else {
        await api.patch("/v1/jamaah/bulk-update-status/", [{ id: Number(item.id), status: newStatus }]);
      }
      toast.success("Status berhasil diperbarui!");
      await handleRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal memperbarui status.");
    } finally {
      setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: false }));
    }
  };

  const handleJamaahVisaStatusChange = async (item: Customer, newVisaStatus: string) => {
    if (newVisaStatus === "visa_issued") {
      setSelectedVisaModalItem({ item, targetStatus: "visa_issued" });
    } else {
      setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: true }));
      try {
        await api.patch(`/v1/jamaah/${item.id}/`, {
          visa_status: newVisaStatus
        });
        toast.success("Tahapan visa berhasil diperbarui!");
        await handleRefresh();
      } catch {
        toast.error("Gagal memperbarui tahapan visa.");
      } finally {
        setUpdatingStatusIds(prev => ({ ...prev, [Number(item.id)]: false }));
      }
    }
  };

  const handleSubmitModal = async () => {
    // Validation for Visa Terbit (Quick Manual Entry)
    if (modalFormData.serviceType === "visa_only" && visaEntryType === "visa_terbit") {
      if (!modalFormData.passport_number) {
        toast.error("Nomor Paspor wajib diisi.");
        return;
      }
      if (!modalFormData.full_name) {
        toast.error("Nama lengkap wajib diisi.");
        return;
      }
      if (!modalFormData.phone) {
        toast.error("Nomor telepon wajib diisi.");
        return;
      }
      if (!modalFormData.visa_issue_date) {
        toast.error("Tanggal terbit visa wajib diisi.");
        return;
      }
      if (!modalFormData.visa_expiry_date) {
        toast.error("Tanggal expired visa wajib diisi.");
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await api.post("/v1/jamaah/manual-visa-entry/", {
          passport_number: modalFormData.passport_number,
          full_name: modalFormData.full_name,
          phone: modalFormData.phone,
          visa_issue_date: modalFormData.visa_issue_date,
          visa_expiry_date: modalFormData.visa_expiry_date,
          visa_number: modalFormData.visa_number,
          package_id: modalFormData.packageId || null,
        });

        toast.success(res.data?.message || "Visa manual berhasil didaftarkan langsung!");
        if (res.data?.warning) {
          toast.warn(res.data.warning, { autoClose: 7000 });
        }
        setIsAddModalOpen(false);
        handleRefresh();
      } catch (err: any) {
        console.error(err);
        toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Gagal mendaftarkan visa manual.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Normal Registration Flow validations
    if (!modalFormData.packageId) {
      toast.error("Paket harus dipilih.");
      return;
    }
    if (!modalFormData.nik || modalFormData.nik.length !== 16) {
      toast.error("Nomor KTP (NIK) harus 16 digit.");
      return;
    }
    if (!modalFormData.full_name) {
      toast.error("Nama lengkap wajib diisi.");
      return;
    }
    if (!modalFormData.phone) {
      toast.error("Nomor telepon wajib diisi.");
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedPkgObj = packagesList.find(p => p.id.toString() === modalFormData.packageId);
      if (!selectedPkgObj) {
        toast.error("Paket tidak ditemukan.");
        setIsSubmitting(false);
        return;
      }

      const passPhoto = passportPhotoFile || createDummyFile("dummy_passport.jpg");
      const ktpPhoto = ktpPhotoFile || createDummyFile("dummy_ktp.jpg");

      if (modalFormData.serviceType === "full_package") {
        const payload = new FormData();
        payload.append("package", modalFormData.packageId);
        payload.append("service_type", "full_package");
        payload.append("ktp_number", modalFormData.nik);
        payload.append("full_name", modalFormData.full_name);
        payload.append("gender", modalFormData.gender);
        payload.append("phone", modalFormData.phone);
        payload.append("email", modalFormData.email);
        payload.append("domicile", modalFormData.domicile);
        payload.append("profession_saudi", modalFormData.profession_saudi);
        payload.append("passport_number", modalFormData.passport_number);
        payload.append("emergency_contact_indonesia", modalFormData.emergency_contact_indonesia);
        payload.append("place_of_birth", modalFormData.place_of_birth);
        payload.append("date_of_birth", modalFormData.date_of_birth);
        payload.append("payment_type", modalFormData.payment_type);
        payload.append("passport_photo", passPhoto);
        payload.append("ktp_photo", ktpPhoto);
        if (modalFormData.bus_number_input) payload.append("bus_number_input", modalFormData.bus_number_input);
        if (modalFormData.seat_number_input) payload.append("seat_number_input", modalFormData.seat_number_input);

        const res = await api.post("/v1/jamaah/", payload, {
          headers: { "Content-Type": "multipart/form-data" }
        });

        toast.success("Berhasil mendaftarkan jamaah (Full Package).");

        const invoiceNum = res.data?.payment_options?.invoice_number;
        if (modalFormData.markAsPaid && invoiceNum) {
          const invRes = await api.get(`/v1/invoice/by-number/?invoice_number=${invoiceNum}`);
          const invoiceId = invRes.data?.id ?? invRes.data?.data?.id;
          if (invoiceId) {
            const amount = modalFormData.payment_type === "dp" ? selectedPkgObj.dp : selectedPkgObj.price;
            await api.post("/v1/payment/cash/", {
              invoice_id: invoiceId,
              payment_type: modalFormData.payment_type,
              amount: amount,
              cash_payment_address: "Kantor Exit to Qatar",
              note: "Pembayaran cash manual via Admin Dashboard"
            });
            toast.success("Bukti pembayaran cash berhasil dicatat.");
          }
        }
      } else {
        const step1Payload = new FormData();
        step1Payload.append("package_id", modalFormData.packageId);
        step1Payload.append("ktp_number", modalFormData.nik);
        step1Payload.append("payment_type", "full");
        step1Payload.append("passport_photo", passPhoto);
        step1Payload.append("ktp_photo", ktpPhoto);

        const step1Res = await api.post("/v1/jamaah/register-step1/", step1Payload, {
          headers: { "Content-Type": "multipart/form-data" }
        });

        const invoiceNum = step1Res.data?.data?.invoice_number ?? step1Res.data?.invoice_number;
        if (!invoiceNum) {
          throw new Error("Gagal mendapatkan nomor invoice dari Step 1.");
        }

        const step2Payload = new FormData();
        step2Payload.append("invoice_number", invoiceNum);
        step2Payload.append("ktp_number", modalFormData.nik);
        step2Payload.append("full_name", modalFormData.full_name);
        step2Payload.append("gender", modalFormData.gender);
        step2Payload.append("phone", modalFormData.phone);
        step2Payload.append("email", modalFormData.email);
        step2Payload.append("domicile", modalFormData.domicile);
        step2Payload.append("profession_saudi", modalFormData.profession_saudi);
        step2Payload.append("passport_number", modalFormData.passport_number);
        step2Payload.append("emergency_contact_indonesia", modalFormData.emergency_contact_indonesia);
        step2Payload.append("place_of_birth", modalFormData.place_of_birth);
        step2Payload.append("date_of_birth", modalFormData.date_of_birth);
        step2Payload.append("transfer_proof", createDummyFile("dummy_proof.jpg"));

        await api.post("/v1/jamaah/register-step2/", step2Payload, {
          headers: { "Content-Type": "multipart/form-data" }
        });
        toast.success("Berhasil mendaftarkan jamaah (Visa Only).");

        if (modalFormData.markAsPaid) {
          const phRes = await api.get(`/v1/invoice/by-number/?invoice_number=${invoiceNum}`);
          const phId = phRes.data?.payment_histories?.find((h: any) => h.status === "pending")?.id ??
            phRes.data?.data?.payment_histories?.find((h: any) => h.status === "pending")?.id;
          if (phId) {
            await api.post(`/v1/payment/bank-transfer/${phId}/verify/`, {
              action: "approve",
              note: "Pembayaran cash langsung lunas di kantor (Verified by Admin)"
            });
            toast.success("Pembayaran cash berhasil disetujui.");
          }
        }
      }

      const jListRes = await api.get(`/v1/jamaah/?search=${modalFormData.nik || modalFormData.passport_number}`);
      const newJamaahId = jListRes.data?.results?.[0]?.id ?? jListRes.data?.data?.[0]?.id;
      if (newJamaahId) {
        if (modalFormData.serviceType === "visa_only") {
          const patchFd = new FormData();
          if (modalFormData.passport_expiry_date) patchFd.append("passport_expiry_date", modalFormData.passport_expiry_date);
          if (modalFormData.visa_flight_departure_at) patchFd.append("visa_flight_departure_at", modalFormData.visa_flight_departure_at);
          if (modalFormData.flight_number) patchFd.append("flight_number", modalFormData.flight_number);
          if (modalFormData.flight_origin) patchFd.append("flight_origin", modalFormData.flight_origin);
          if (modalFormData.flight_destination) patchFd.append("flight_destination", modalFormData.flight_destination);
          patchFd.append("booked_duration_days", String(modalFormData.booked_duration_days || 30));
          patchFd.append("include_hotel_aziziyyah", modalFormData.include_hotel_aziziyyah ? "true" : "false");
          if (flightTicketFile) {
            patchFd.append("ticket_document", flightTicketFile);
          }
          try {
            await api.patch(`/v1/jamaah/${newJamaahId}/`, patchFd);
          } catch (patchErr) {
            console.warn("Patch flight details warning:", patchErr);
          }
        }
        await api.patch(`/v1/jamaah/${newJamaahId}/approve/`);
        toast.success("Jamaah otomatis disetujui (Approved).");
      }

      setIsAddModalOpen(false);
      handleRefresh();
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.message || err?.response?.data?.detail || "Gagal melakukan registrasi manual.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedData = useMemo(() => {
    if (verificationStatus === "verified" && recentlyApprovedIds.length > 0) {
      const approvedItems: Customer[] = [];
      const otherItems: Customer[] = [];

      renderedData.forEach((item) => {
        if (recentlyApprovedIds.some(id => String(id) === String(item.id))) {
          approvedItems.push(item);
        } else {
          otherItems.push(item);
        }
      });

      // Sort approved items by recency (most recently approved first)
      approvedItems.sort((a, b) => {
        const idxA = recentlyApprovedIds.findIndex(id => String(id) === String(a.id));
        const idxB = recentlyApprovedIds.findIndex(id => String(id) === String(b.id));
        return idxA - idxB;
      });

      return [...approvedItems, ...otherItems];
    }
    return renderedData;
  }, [renderedData, verificationStatus, recentlyApprovedIds]);

  const getRowClassName = (item: Customer) => {
    if (recentlyApprovedIds.some(id => String(id) === String(item.id))) {
      return "bg-emerald-50/90 border-l-4 border-l-emerald-500 hover:bg-emerald-100/80 transition-all shadow-sm";
    }
    if (verificationStatus === "pending") {
      const isMissingPassport = !item.passport_number || item.passport_number.trim() === "";
      const isMissingKtp = !item.ktp_photo;
      if (isMissingPassport || isMissingKtp) {
        return "bg-amber-50/70 border-amber-200 hover:bg-amber-100/70";
      }
    }
    return "hover:bg-slate-50/80";
  };

  // ── Pagination navigation ──
  const handlePagination = async (direction: "prev" | "next" | number) => {
    let url = "";
    if (direction === "next") url = pagination.nextUrl || "";
    else if (direction === "prev") url = pagination.prevUrl || "";
    else {
      const base = pagination.nextUrl || pagination.prevUrl;
      if (!base) return;
      if (base.match(/[?&]page=\d+/)) {
        url = base.replace(/([?&])page=\d+/, `$1page=${direction}`);
      } else {
        const sep = base.includes("?") ? "&" : "?";
        url = `${base}${sep}page=${direction}`;
      }
    }
    if (!url) return;
    let relativeUrl = url;
    try {
      const urlObj = new URL(url, window.location.origin);
      relativeUrl = urlObj.pathname + urlObj.search;
      if (relativeUrl.startsWith("/api/v1/")) {
        relativeUrl = relativeUrl.replace("/api/v1/", "/v1/");
      } else if (relativeUrl.startsWith("/api/")) {
        relativeUrl = relativeUrl.replace("/api/", "/");
      }
    } catch (e) {
      // already relative
    }
    try {
      const res = await api.get(relativeUrl);
      const payload = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setRenderedData(Array.isArray(payload) ? payload : []);
      const paginationData = res.data?.pagination ?? res.data;
      setPagination({
        nextUrl: paginationData?.next ?? null,
        prevUrl: paginationData?.previous ?? null,
        currentPage: paginationData?.current_page ?? (direction === "next" ? pagination.currentPage + 1 : pagination.currentPage - 1),
        totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
        count: paginationData?.count ?? payload?.length ?? 0,
      });
    } catch { toast.error("Gagal memuat data halaman"); }
  };

  // ── export helpers ──
  const downloadFile = async (url: string, filename: string) => {
    try {
      const res = await api.get(url, { responseType: "blob" });
      const href = window.URL.createObjectURL(new Blob([res.data]));
      const a = Object.assign(document.createElement("a"), { href, download: filename });
      document.body.appendChild(a); a.click(); a.remove();
      toast.success(`${filename} berhasil didownload!`);
    } catch { toast.error("Gagal mengekspor file"); }
  };

  const handlePerformExport = () => {
    const params = new URLSearchParams();

    // Sertakan filter `verified` agar export mengikuti tab yang aktif
    // sehingga jamaah dibatalkan tidak ikut ter-export saat tab "Terverifikasi"
    if (verificationStatus === "pending") params.append("verified", "false");
    else if (verificationStatus === "cancelled") params.append("verified", "cancelled");
    else params.append("verified", "true");

    if (searchQuery) params.append("search", searchQuery);
    if (filterStatus) params.append("status", filterStatus);
    if (filterPassport) params.append("passport_status", filterPassport);
    if (filterVisa) params.append("visa_status", filterVisa);
    if (filterPayment) params.append("invoice__status", filterPayment);
    if (filterCheckIn) params.append("is_checked_in", filterCheckIn);
    if (filterOrdering) params.append("ordering", filterOrdering);
    const effectivePackage = filterPaketId;
    if (effectivePackage) params.append("package", effectivePackage);

    if (exportLimitType === "current_page") {
      params.append("limit", renderedData.length.toString());
    } else if (exportLimitType === "custom") {
      if (exportCustomLimit) {
        params.append("limit", exportCustomLimit);
      }
    }

    const qs = params.toString() ? `?${params.toString()}` : "";
    const endpoint = exportType === "excel" ? "export-excel" : "export-pdf";
    const extension = exportType === "excel" ? "xlsx" : "pdf";

    downloadFile(`/v1/jamaah/${endpoint}/${qs}`, `jamaah_export.${extension}`);
    setExportModalOpen(false);
  };

  // ── bulk actions ──
  const handleBulkAction = async (items: Customer[], action: string) => {
    if (action === "tandai_lunas") { toast.info("Fitur ini membutuhkan update API khusus."); return; }
    toast.success(`${items.length} jamaah diproses: ${action}`);
  };

  const myBulkActions = useMemo<BulkAction<Customer>[]>(() => {
    // Unverified queue: only spam cleanup
    if (verificationStatus === "pending") {
      return [
        {
          label: "🗑️ Bersihkan Spam Massal",
          onAction: async (items: Customer[]) => {
            try {
              const ids = items.map(item => item.id);
              await api.post("/v1/admin/jamaah/bulk-clear-spam/", { ids });
              toast.success(`Berhasil membersihkan ${items.length} pendaftaran spam.`);
              handleRefresh();
            } catch (err: any) {
              console.error("Failed to bulk clear spam:", err?.response?.status, err?.response?.data, err?.config?.url);
              toast.error("Gagal membersihkan spam.");
            }
          }
        }
      ];
    }
    // Verified real customers
    const baseActions: BulkAction<Customer>[] = [
      {
        label: "✅ Approve Semua",
        onAction: async (items: Customer[]) => {
          const pendingIds = items.filter(i => i.status === "pending_approval").map(i => i.id);
          if (pendingIds.length === 0) { toast.warn("Tidak ada jamaah dengan status Pending Approval."); return; }
          try {
            await api.patch("/v1/jamaah/bulk-approve/", { ids: pendingIds });
            toast.success(`${pendingIds.length} jamaah berhasil di-approve!`);
            setRecentlyApprovedIds(prev => [...pendingIds, ...prev.filter(id => !pendingIds.some(pid => String(pid) === String(id)))]);
            setVerificationStatus("verified");
            await fetchData({ service: activeService, verified: "verified", ...currentFilters() });
          } catch (err: any) {
            console.error("Failed to bulk approve:", err?.response?.status, err?.response?.data, err?.config?.url);
            toast.error("Gagal bulk approve.");
          }
        }
      },
      {
        label: "🚌 Assign Bus Otomatis",
        onAction: async (items: Customer[]) => {
          const fullPackageItems = items.filter(i => i.service_type === 'full_package' || i.service_type === 'plane_bus');
          if (fullPackageItems.length === 0) {
            toast.warn("Tidak ada jamaah Full Paket yang dipilih.");
            return;
          }
          try {
            const ids = fullPackageItems.map(i => i.id);
            const res = await api.patch("/v1/jamaah/bulk-auto-assign-bus/", { ids });
            toast.success(res.data.message || "Berhasil mengalokasikan bus secara otomatis.");
            handleRefresh();
          } catch (err: any) {
            toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Gagal mengalokasikan bus secara otomatis.");
          }
        }
      },
      {
        label: "🔄 Pindah Paket Massal",
        onAction: async (items: Customer[]) => {
          setBulkTransferItems(items);
          setBulkTransferTargetPackageId("");
          fetchPackagesForModal();
          setBulkTransferOpen(true);
        }
      },
      {
        label: "📅 Set / Hitung Ulang Visa Massal",
        onAction: async (items: Customer[]) => {
          setBulkVisaUpdateItems(items);
          setBulkVisaUpdateOpen(true);
        }
      },
      {
        label: "🔓 Buka Akses Edit Massal",
        onAction: async (items: Customer[]) => {
          try {
            const ids = items.map(i => i.id);
            const res = await api.patch("/v1/jamaah/bulk-set-can-edit/", { ids, can_edit: true });
            toast.success(res.data.message || "Berhasil membuka akses edit.");
            handleRefresh();
          } catch (err: any) {
            toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Gagal membuka akses edit.");
          }
        }
      },
      {
        label: "🔒 Tutup Akses Edit Massal",
        onAction: async (items: Customer[]) => {
          try {
            const ids = items.map(i => i.id);
            const res = await api.patch("/v1/jamaah/bulk-set-can-edit/", { ids, can_edit: false });
            toast.success(res.data.message || "Berhasil menutup akses edit.");
            handleRefresh();
          } catch (err: any) {
            toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Gagal menutup akses edit.");
          }
        }
      },
      {
        label: "📢 Broadcast WA Massal",
        onAction: async (items: Customer[]) => {
          setBulkBroadcastItems(items);
          setBulkBroadcastOpen(true);
        }
      },
    ];
    return baseActions;
  }, [verificationStatus, activeService, handleRefresh]);

  // ── columns ──
  const rawColumns: ColumnConfig<any>[] = [
    {
      key: "full_name", label: "Nama Jamaah",
      render: (item) => {
        const isRecentlyApproved = recentlyApprovedIds.some(id => String(id) === String(item.id));
        return (
          <div className="flex min-w-[190px] items-center gap-3">
            <div className={`h-9 w-9 min-w-[36px] rounded-full flex items-center justify-center text-white text-sm font-bold uppercase shadow-sm ${
              isRecentlyApproved
                ? "bg-gradient-to-br from-emerald-600 to-teal-700 ring-2 ring-emerald-400"
                : "bg-gradient-to-br from-[#7a1f1f]/70 to-[#7a1f1f]"
            }`}>
              {item.full_name?.charAt(0) ?? "?"}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-gray-900 text-sm leading-tight max-w-[220px] break-words whitespace-normal">{item.full_name}</span>
                {isRecentlyApproved && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-sm">
                    ✨ Baru Disetujui
                  </span>
                )}
              </div>
              <div className="mt-1 flex min-w-0 flex-wrap items-center gap-2">
                <span className="break-all text-xs text-gray-500">{item.phone || "-"}</span>
                {item.can_edit_data && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-black tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                    🔓 OPEN
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "package", label: "Paket",
      render: (item) => {
        const getStageLabel = (s: string) => {
          if (s === 'preparation') return "Persiapan";
          if (s === 'data_verification') return "Verifikasi Data";
          if (s === 'departure_preparation') return "Persiapan Keberangkatan";
          if (s === 'in_journey') return "Sedang Dalam Perjalanan";
          if (s === 'journey_completed') return "Perjalanan Telah Selesai";
          return s || "-";
        };
        const stage = item.package?.package_stage || item.package_stage;
        
        return (
          <div className="min-w-[190px] max-w-[250px] break-words whitespace-normal">
            <div className="text-sm font-semibold leading-snug text-gray-800">{item.package?.name ?? item.package_name ?? "-"}</div>
            <div className="mt-1 text-xs leading-snug text-gray-500">
              {activeService === 'paket'
                ? `Tahapan: ${getStageLabel(stage || 'preparation')}`
                : (item.package_group ?? item.package?.group ?? "Reguler")}
            </div>
            {item.variant_name && (
              <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200 truncate max-w-full" title={item.variant_name}>
                📦 {item.variant_name}
              </span>
            )}
          </div>
        );
      },
    },

    {
      key: "pembayaran", label: "Pembayaran",
      render: (item) => {
        const currentStatus = item.invoice?.status ?? "pending";
        const isLoading = !!updatingStatusIds[Number(item.id)];
        
        const getPaymentBadgeClass = (val: string) => {
          if (val === "fully_paid") return "bg-emerald-50 text-emerald-700 border-emerald-200";
          if (val === "dp_paid") return "bg-blue-50 text-blue-700 border-blue-200";
          if (val === "pending") return "bg-amber-50 text-amber-700 border-amber-200";
          if (val === "cancelled") return "bg-red-50 text-red-700 border-red-200";
          return "bg-slate-50 text-slate-700 border-slate-200";
        };

        const isFinalStatus = ["fully_paid", "cancelled", "refunded"].includes(currentStatus);
        const options = PAYMENT_STATUS_OPTIONS.filter(o =>
          o.value === currentStatus || (!isFinalStatus && o.value === "fully_paid") ||
          (currentStatus === "pending" && activeService !== "visa-only" && o.value === "dp_paid")
        );

        const method = getCustomerPaymentMethod(item);

        return (
          <div className="flex min-w-[190px] flex-col items-start gap-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-1.5">
              {isLoading ? (
                <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
              ) : (
                <span className="text-xs shrink-0">💳</span>
              )}
              {isFinalStatus ? (
                <span className={`inline-flex min-h-9 items-center rounded-2xl border px-4 py-2 text-xs font-bold ${getPaymentBadgeClass(currentStatus)}`}>
                  {PAYMENT_STATUS_OPTIONS.find(option => option.value === currentStatus)?.label ?? currentStatus}
                </span>
              ) : (
                <CustomSelect
                  value={currentStatus}
                  options={options}
                  disabled={isLoading || !item.invoice?.id}
                  onChange={(val) => handleInvoiceStatusChange(item, val)}
                  getBadgeClass={getPaymentBadgeClass}
                />
              )}
            </div>
            <div className="flex items-center">
              {renderPaymentMethodBadge(method)}
            </div>
          </div>
        );
      },
    },
    {
      key: "bus_kursi", label: "Bus & Kursi",
      render: (item) => {
        const hasBus = item.bus?.id || item.bus?.bus_number || item.bus_number;
        const hasSeat = item.seat_number;
        const isFullPackage = item.service_type === "full_package" || item.service_type === "plane_bus";

        if (!isFullPackage) {
          return null;
        }

        return (
          <div className="flex min-w-[150px] items-center gap-1.5 text-xs">
            <Bus className="w-3.5 h-3.5 text-slate-400" />
            {!hasBus ? (
              <span className={`font-semibold ${item.status === "pending_approval" ? "text-amber-700" : "text-rose-600"}`}>
                {item.status === "pending_approval" ? "Menunggu penempatan bus" : "Belum masuk bus"}
              </span>
            ) : !hasSeat ? (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                ⚠️ Belum ada Kursi
              </span>
            ) : (
              <span className="text-slate-700 font-semibold">
                Bus {item.bus?.bus_number ?? item.bus_number ?? "-"}
                {hasSeat && <span className="text-gray-300 mx-1.5">·</span>}
                {hasSeat && <span>Kursi {hasSeat}</span>}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "visa_progress", label: "Tahapan Visa",
      render: (item) => {
        const currentVisaStatus = item.visa_status || "form_filled";
        const isLoading = !!updatingStatusIds[Number(item.id)];
        
        const getBadgeClass = (val: string) => {
          if (val === "form_filled" || val === "payment_confirmed" || val === "doc_verified" || val === "data_inputted") return "bg-blue-50 text-blue-700 border-blue-200";
          if (val === "visa_processing") return "bg-amber-50 text-amber-700 border-amber-200";
          if (val === "visa_issued") return "bg-emerald-50 text-emerald-700 border-emerald-200";
          return "bg-slate-50 text-slate-700 border-slate-200";
        };

        const visaOptions = [
          { value: "form_filled", label: "📄 Pengisian Formulir", dotColor: "bg-blue-400" },
          { value: "payment_confirmed", label: "💰 Konfirmasi Pembayaran", dotColor: "bg-blue-500" },
          { value: "doc_verified", label: "🔍 Verifikasi Dokumen", dotColor: "bg-blue-600" },
          { value: "data_inputted", label: "⌨️ Input Data ke Sistem", dotColor: "bg-indigo-500" },
          { value: "visa_processing", label: "⚡ Proses Pengajuan Visa", dotColor: "bg-amber-500" },
          { value: "visa_issued", label: "✅ Visa Telah Terbit", dotColor: "bg-emerald-500" },
        ];

        return (
          <div className="flex items-center gap-1.5 min-w-[160px]" onClick={(e) => e.stopPropagation()}>
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
            ) : (
              <span className="text-xs shrink-0">📄</span>
            )}
            <CustomSelect
              value={currentVisaStatus}
              options={visaOptions}
              disabled={isLoading}
              onChange={(val) => handleJamaahVisaStatusChange(item, val)}
              getBadgeClass={getBadgeClass}
            />
          </div>
        );
      }
    },
    {
      key: "dokumen", label: "Dokumen",
      render: (item) => {
        const hasVisa = !!item.visa_document;
        const hasTicket = !!item.ticket_document;
        
        return (
          <div className="flex flex-col gap-1.5 min-w-[85px] py-0.5">
            {/* Visa Status */}
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">Visa</span>
              {hasVisa ? (
                <span className="h-5 w-5 rounded-full bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600 shrink-0" title="Sudah diunggah">
                  <svg className="w-3 h-3 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
              ) : (
                <span className="h-5 w-5 rounded-full bg-rose-50 border border-rose-200/60 flex items-center justify-center text-rose-500 shrink-0" title="Belum diunggah">
                  <svg className="w-3 h-3 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </span>
              )}
            </div>

            {/* Ticket Status */}
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">Tiket</span>
              {hasTicket ? (
                <span className="h-5 w-5 rounded-full bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600 shrink-0" title="Sudah diunggah">
                  <svg className="w-3 h-3 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
              ) : (
                <span className="h-5 w-5 rounded-full bg-rose-50 border border-rose-200/60 flex items-center justify-center text-rose-500 shrink-0" title="Belum diunggah">
                  <svg className="w-3 h-3 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </span>
              )}
            </div>
          </div>
        );
      }
    },
    {
      key: "status", label: "Status",
      render: (item) => {
        const currentStatus = item.status || "registered";
        const isLoading = !!updatingStatusIds[Number(item.id)];
        
        const getBadgeClass = (val: string) => {
          if (val === "pending_approval") return "bg-amber-50 text-amber-700 border-amber-200 focus:ring-amber-100";
          if (val === "rejected") return "bg-rose-50 text-rose-700 border-rose-200 focus:ring-rose-100";
          if (val === "cancelled") return "bg-red-50 text-red-700 border-red-200 focus:ring-red-100";
          if (val === "registered") return "bg-blue-50 text-blue-700 border-blue-200 focus:ring-blue-100";
          if (val === "active") return "bg-emerald-50 text-emerald-700 border-emerald-200 focus:ring-emerald-100";
          if (val === "inactive") return "bg-slate-100 text-slate-600 border-slate-300 focus:ring-slate-100";
          return "bg-slate-50 text-slate-700 border-slate-200 focus:ring-slate-100";
        };

        // Opsi dropdown status
        let statusOptions: { value: string; label: string; dotColor: string; disabled?: boolean }[] = [];

        if (item.service_type === "visa_only") {
          // Visa Only: hanya aktif ↔ tidak aktif
          // Status terminal (pending/rejected/cancelled) tampil sebagai info saja
          if (currentStatus === "pending_approval") {
            statusOptions = [
              { value: "pending_approval", label: "⏳ Menunggu Persetujuan", dotColor: "bg-amber-500", disabled: true },
            ];
          } else if (currentStatus === "rejected") {
            statusOptions = [
              { value: "rejected", label: "🚫 Tidak Disetujui", dotColor: "bg-rose-500", disabled: true },
            ];
          } else if (currentStatus === "cancelled") {
            statusOptions = [
              { value: "cancelled", label: "❌ Dibatalkan", dotColor: "bg-red-500", disabled: true },
            ];
          } else {
            statusOptions = [
              { value: "active", label: "Aktif", dotColor: "bg-emerald-500" },
              { value: "inactive", label: "Tidak Aktif", dotColor: "bg-slate-400" },
            ];
          }
        } else {
          const isTerminal = ["cancelled", "rejected", "blacklist", "departed", "returned"].includes(currentStatus);
          statusOptions = [
            { value: currentStatus, label: item.status_display || currentStatus, dotColor: "bg-slate-400", disabled: isTerminal },
            ...(currentStatus === "pending_approval" ? [
              { value: "registered", label: "✅ Disetujui", dotColor: "bg-blue-500" },
              { value: "rejected", label: "🚫 Tidak Disetujui", dotColor: "bg-rose-500" },
            ] : []),
            ...(!isTerminal ? [{ value: "cancelled", label: "❌ Dibatalkan", dotColor: "bg-red-500" }] : []),
          ];
        }

        const flatStatusOptions = statusOptions.map(o => ({
          value: o.value,
          label: o.label,
          dotColor: o.dotColor,
          disabled: o.disabled,
        }));

        return (
          <div className="flex items-center gap-1.5 min-w-[160px]" onClick={(e) => e.stopPropagation()}>
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
            ) : (
              <span className="text-xs shrink-0">🟢</span>
            )}
            <CustomSelect
              value={currentStatus}
              options={flatStatusOptions}
              disabled={isLoading || flatStatusOptions.length === 1}
              onChange={(val) => handleJamaahStatusChange(item, val)}
              getBadgeClass={getBadgeClass}
            />
          </div>
        );
      },
    },
    {
      key: "actions", label: "Aksi",
      render: (item) => (
        <ActionCell
          item={item}
          onRefresh={handleRefresh}
          activeService={activeService}
          verificationStatus={verificationStatus}
          handleApproveJamaah={handleApproveJamaah}
          approvingId={approvingId}
        />
      ),
    },
  ];

  // ── Visa Only Dedicated Table Columns ──
  const visaOnlyColumns: ColumnConfig<any>[] = [
    {
      key: "no",
      label: "NO.",
      render: (_item, index) => {
        const page = pagination.currentPage || 1;
        const size = 25;
        const rowNo = (page - 1) * size + ((index ?? 0) + 1);
        return <span className="font-bold text-xs text-slate-500">{rowNo}</span>;
      },
    },
    {
      key: "full_name",
      label: "NAMA LENGKAP",
      render: (item) => {
        const isRecentlyApproved = recentlyApprovedIds.some(id => String(id) === String(item.id));
        return (
          <div className="flex items-center gap-2.5 min-w-[170px]">
            <div className={`h-8 w-8 min-w-[32px] rounded-full flex items-center justify-center text-white text-xs font-bold uppercase shadow-xs ${
              isRecentlyApproved
                ? "bg-gradient-to-br from-emerald-600 to-teal-700 ring-2 ring-emerald-400"
                : "bg-gradient-to-br from-[#7a1f1f]/80 to-[#7a1f1f]"
            }`}>
              {item.full_name?.charAt(0) ?? "?"}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-slate-900 text-xs sm:text-sm leading-tight truncate max-w-[180px]" title={item.full_name}>
                  {item.full_name}
                </span>
                {isRecentlyApproved && (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    Disetujui
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                <span>{item.passport_number || item.phone || "-"}</span>
                {item.booked_duration_days && (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    {item.booked_duration_days} Hari
                  </span>
                )}
                {item.include_hotel_aziziyyah && (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200" title="Termasuk Hotel Aziziyyah">
                    +Aziziyyah
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "flight_schedule",
      label: "TGL TERBANG & JAM",
      render: (item) => {
        const rawDate = item.visa_flight_departure_at || item.departure_date || item.package_departure_date;
        if (!rawDate) return <span className="text-xs text-slate-400">-</span>;
        try {
          const d = new Date(rawDate);
          if (isNaN(d.getTime())) return <span className="text-xs text-slate-500">{rawDate}</span>;
          const day = d.getDate();
          const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
          const monthStr = monthNames[d.getMonth()] || "";
          const hours = String(d.getHours()).padStart(2, "0");
          const mins = String(d.getMinutes()).padStart(2, "0");
          const hasTime = !!item.visa_flight_departure_at && String(rawDate).includes("T");
          const timeStr = hasTime ? ` · ${hours}.${mins}` : "";
          const flightNo = item.flight_number ? ` (${item.flight_number})` : "";
          return (
            <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
              {day} {monthStr}{timeStr}{flightNo}
            </span>
          );
        } catch {
          return <span className="text-xs text-slate-600">{rawDate}</span>;
        }
      },
    },
    {
      key: "flight_route",
      label: "RUTE",
      render: (item) => {
        const origin = item.flight_origin || "CGK";
        const dest = item.flight_destination || "JED";
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200/80 tracking-wide whitespace-nowrap">
            {origin}–{dest}
          </span>
        );
      },
    },
    {
      key: "flight_remaining",
      label: "TERSISA",
      render: (item) => {
        let days: number | null = item.flight_days_remaining ?? null;
        if (days === null && (item.visa_flight_departure_at || item.departure_date)) {
          const target = new Date(item.visa_flight_departure_at || item.departure_date).getTime();
          const now = new Date().getTime();
          days = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
        }
        if (days === null) return <span className="text-xs text-slate-400">-</span>;
        if (days > 3) {
          return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
              {days} Hari
            </span>
          );
        } else if (days >= 0) {
          return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
              {days === 0 ? "Hari Ini" : `${days} Hari`}
            </span>
          );
        } else {
          return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200 whitespace-nowrap">
              Lewat
            </span>
          );
        }
      },
    },
    {
      key: "is_issued",
      label: "TERBIT",
      render: (item) => {
        const isIssued = item.is_visa_issued || item.visa_status === "visa_issued";
        return isIssued ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
            Terbit
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
            Belum
          </span>
        );
      },
    },
    {
      key: "visa_stage",
      label: "TAHAPAN STATUS",
      render: (item) => {
        const currentVisaStatus = item.visa_status || "doc_verified";
        const mapVal = (s: string) => {
          if (s === "form_filled" || s === "payment_confirmed") return "doc_verified";
          return s;
        };
        const activeVal = mapVal(currentVisaStatus);
        const isLoading = !!updatingStatusIds[Number(item.id)];

        const getBadgeClass = (val: string) => {
          if (val === "doc_verified" || val === "form_filled" || val === "payment_confirmed") return "bg-blue-50 text-blue-700 border-blue-200";
          if (val === "data_inputted") return "bg-indigo-50 text-indigo-700 border-indigo-200";
          if (val === "visa_processing") return "bg-amber-50 text-amber-700 border-amber-200";
          if (val === "visa_issued") return "bg-emerald-50 text-emerald-700 border-emerald-200";
          return "bg-slate-50 text-slate-700 border-slate-200";
        };

        const visa4Stages = [
          { value: "doc_verified", label: "Pendaftaran & Verifikasi", dotColor: "bg-blue-500" },
          { value: "data_inputted", label: "Input Data ke Sistem", dotColor: "bg-indigo-500" },
          { value: "visa_processing", label: "Visa Diproses", dotColor: "bg-amber-500" },
          { value: "visa_issued", label: "Visa Terbit", dotColor: "bg-emerald-500" },
        ];

        return (
          <div className="flex items-center gap-1.5 min-w-[190px]" onClick={(e) => e.stopPropagation()}>
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin shrink-0" />
            ) : (
              <span className="text-xs shrink-0">📋</span>
            )}
            <CustomSelect
              value={activeVal}
              options={visa4Stages}
              disabled={isLoading}
              onChange={(val) => handleJamaahVisaStatusChange(item, val)}
              getBadgeClass={getBadgeClass}
            />
          </div>
        );
      },
    },
    {
      key: "actions",
      label: "AKSI",
      render: (item) => (
        <ActionCell
          item={item}
          onRefresh={handleRefresh}
          activeService={activeService}
          verificationStatus={verificationStatus}
          handleApproveJamaah={handleApproveJamaah}
          approvingId={approvingId}
        />
      ),
    },
  ];

  const CustomerColumn = activeService === 'visa-only'
    ? visaOnlyColumns
    : rawColumns.filter(col => {
        if (activeService === 'reactivation') {
          return col.key !== 'bus_kursi' && col.key !== 'status';
        } else if (activeService === 'paket-la') {
          return col.key !== 'bus_kursi' && col.key !== 'visa_progress' && col.key !== 'status';
        } else {
          return col.key !== 'visa_progress' && col.key !== 'status' && col.key !== 'dokumen';
        }
      });


  const [selectedPackageDetails, setSelectedPackageDetails] = useState<any>(null);

  useEffect(() => {
    if (filterPaketId) {
      api.get(`/v1/paket/${filterPaketId}/`)
        .then(res => {
          setSelectedPackageDetails(res.data);
        })
        .catch(err => {
          console.error("Failed to load selected package details:", err);
        });
    } else {
      setSelectedPackageDetails(null);
    }
  }, [filterPaketId]);

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-1">
          <header className="mb-5">
            <p className="mb-1 text-xs font-medium text-muted-foreground">Operasional / Jamaah</p>
            <h1 className="font-bold text-foreground">Data Jamaah</h1>
            <p className="mt-2 text-sm text-muted-foreground">Kelola pendaftaran, dokumen, dan kesiapan perjalanan jamaah.</p>
          </header>

          {/* ── Active Package Banner ── */}
          {selectedPackageDetails && (
            <div className="mt-4 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#7a1f1f]/5 flex items-center justify-center text-[#7a1f1f] shrink-0">
                  <Bus className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#7a1f1f] uppercase tracking-wider block">Paket Terpilih</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedPackageDetails.name}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 font-medium">Tahapan Saat Ini:</span>
                {(() => {
                  const stage = selectedPackageDetails.package_stage;
                  const getStageLabel = (s: string) => {
                    if (s === 'preparation') return "Persiapan";
                    if (s === 'data_verification') return "Verifikasi Data";
                    if (s === 'departure_preparation') return "Persiapan Keberangkatan";
                    if (s === 'in_journey') return "Sedang Dalam Perjalanan";
                    if (s === 'journey_completed') return "Perjalanan Telah Selesai";
                    return s || "Persiapan";
                  };
                  const getStageStyle = (s: string) => {
                    if (s === 'preparation') return "bg-slate-50 text-slate-700 border-slate-200";
                    if (s === 'data_verification') return "bg-amber-50 text-amber-700 border-amber-200";
                    if (s === 'departure_preparation') return "bg-indigo-50 text-indigo-700 border-indigo-200";
                    if (s === 'in_journey') return "bg-sky-50 text-sky-700 border-sky-200";
                    if (s === 'journey_completed') return "bg-emerald-50 text-emerald-700 border-emerald-200";
                    return "bg-slate-50 text-slate-700 border-slate-200";
                  };
                  return (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStageStyle(stage)}`}>
                      {getStageLabel(stage)}
                    </span>
                  );
                })()}
              </div>
            </div>
          )}

          {/* ── High-Level Service Tabs ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 mt-4">
            {/* Tab 1: Full Paket */}
            <button
              type="button"
              onClick={() => handleTabSwitch('paket')}
              className={`relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition-all shadow-xs cursor-pointer ${
                activeService === 'paket'
                  ? "border-[#8A1538] bg-rose-50/70 ring-2 ring-[#8A1538]/15"
                  : "border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300"
              }`}
            >
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-colors ${
                  activeService === 'paket'
                    ? "bg-[#8A1538] text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <Bus className="size-5" />
              </div>
              <div className="min-w-0 flex-1 pr-4">
                <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">
                  Full Paket
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500 leading-tight truncate">
                  Manajemen jamaah full travel package
                </span>
              </div>
            </button>

            {/* Tab 2: Visa Only */}
            <button
              type="button"
              onClick={() => handleTabSwitch('visa-only')}
              className={`relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition-all shadow-xs cursor-pointer ${
                activeService === 'visa-only'
                  ? "border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20"
                  : "border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300"
              }`}
            >
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-colors ${
                  activeService === 'visa-only'
                    ? "bg-amber-500 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <ShieldCheck className="size-5" />
              </div>
              <div className="min-w-0 flex-1 pr-4">
                <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">
                  Visa Only
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500 leading-tight truncate">
                  Tracking progres pengajuan visa
                </span>
              </div>
            </button>

            {/* Tab 3: Reactivation Visa */}
            <button
              type="button"
              onClick={() => handleTabSwitch('reactivation')}
              className={`relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition-all shadow-xs cursor-pointer ${
                activeService === 'reactivation'
                  ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20"
                  : "border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300"
              }`}
            >
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-colors ${
                  activeService === 'reactivation'
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <RotateCw className="size-5" />
              </div>
              <div className="min-w-0 flex-1 pr-4">
                <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">
                  Reactivation Visa
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500 leading-tight truncate">
                  Layanan reaktivasi visa
                </span>
              </div>
            </button>

            {/* Tab 4: Paket LA */}
            <button
              type="button"
              onClick={() => handleTabSwitch('paket-la')}
              className={`relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition-all shadow-xs cursor-pointer ${
                activeService === 'paket-la'
                  ? "border-rose-400 bg-rose-50/70 ring-2 ring-rose-400/20"
                  : "border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300"
              }`}
            >
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-colors ${
                  activeService === 'paket-la'
                    ? "bg-rose-600 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <Layers className="size-5" />
              </div>
              <div className="min-w-0 flex-1 pr-14">
                <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">
                  Paket LA
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500 leading-tight truncate">
                  Ditunda s/d akhir tahun
                </span>
              </div>
              <span className="absolute top-2.5 right-2.5 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 shrink-0">
                Ditunda
              </span>
            </button>
          </div>

          {/* ─── Paket LA Postponed Alert ─── */}
          {activeService === 'paket-la' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 flex items-center justify-between gap-3 mb-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700 font-bold shrink-0">ℹ</span>
                <div>
                  <p className="font-bold text-sm text-amber-900">Layanan Paket LA Ditunda</p>
                  <p className="text-amber-800 mt-0.5">
                    Layanan Paket LA ditunda hingga akhir tahun sesuai revisi client 17 Oktober 2026. Riwayat jamaah lama tetap dapat ditinjau, namun pembuatan/pendaftaran jamaah baru dinonaktifkan.
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-amber-200/70 rounded-md font-bold uppercase text-[10px] tracking-wider shrink-0 text-amber-800">
                Ditunda s/d Akhir Tahun
              </span>
            </div>
          )}

          {/* ── Verification Sub-Tabs ── */}
          <div className="flex flex-col gap-1.5 mb-6">
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              <div className="flex gap-2">
                <button
                  onClick={() => setVerificationStatus("pending")}
                  className={`px-5 py-2 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${verificationStatus === "pending"
                      ? "bg-[#7a1f1f] text-white border-[#7a1f1f] shadow-md shadow-rose-950/10"
                      : "bg-white text-gray-500 border-slate-200 hover:bg-slate-50"
                    }`}
                >
                  Menunggu Antrean
                </button>
                <button
                  onClick={() => setVerificationStatus("verified")}
                  className={`px-5 py-2 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${verificationStatus === "verified"
                      ? "bg-[#7a1f1f] text-white border-[#7a1f1f] shadow-md shadow-rose-950/10"
                      : "bg-white text-gray-500 border-slate-200 hover:bg-slate-50"
                    }`}
                >
                  Jamaah Terverifikasi
                </button>
                <button
                  onClick={() => setVerificationStatus("cancelled")}
                  className={`px-5 py-2 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${verificationStatus === "cancelled"
                      ? "bg-[#7a1f1f] text-white border-[#7a1f1f] shadow-md shadow-rose-950/10"
                      : "bg-white text-gray-500 border-slate-200 hover:bg-slate-50"
                    }`}
                >
                  Jamaah Dibatalkan
                </button>
              </div>
            </div>
            <span className="text-[10px] text-gray-400 ml-1">
              {verificationStatus === "pending"
                ? "* Antrean pendaftaran unverified (spam filter aktif)"
                : verificationStatus === "verified"
                  ? "* Data jemaah resmi yang telah terverifikasi sistem"
                  : "* Data jemaah yang keberangkatannya dibatalkan"}
            </span>
          </div>

          {/* ─── Last Approved Jamaah Notification Banner ─── */}
          {lastApprovedJamaah && verificationStatus === "verified" && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 mb-3 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-emerald-900">
                    Data Berhasil Di-approve: <span className="font-extrabold text-emerald-950 underline decoration-emerald-400">{lastApprovedJamaah.name}</span>
                  </div>
                  <div className="text-xs text-emerald-700 mt-0.5">
                    {lastApprovedJamaah.busNumber && lastApprovedJamaah.seatNumber 
                      ? `Teralokasi ke Bus ${lastApprovedJamaah.busNumber}, Kursi ${lastApprovedJamaah.seatNumber}. Posisi data telah dipindahkan ke paling atas.`
                      : "Data telah dipindahkan ke tab Terverifikasi dan diposisikan paling atas."}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setVerificationStatus("pending")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 transition-colors shadow-xs"
                >
                  Lihat Antrean Lainnya
                </button>
                <button
                  onClick={() => setLastApprovedJamaah(null)}
                  className="p-1 rounded-lg hover:bg-emerald-200/60 text-emerald-700 transition-colors"
                  title="Tutup notifikasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ─── Pending Approval Banner ─── */}
          {(() => {
            const pendingCount = renderedData.filter(c => c.status === "pending_approval").length;
            if (pendingCount <= 0) return null;
            return (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 mb-2">
                <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-amber-100 shrink-0">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-amber-800">
                    {pendingCount} Jamaah Menunggu Approval
                  </div>
                  <div className="text-xs text-amber-600">
                    Review dan approve data jamaah sebelum notifikasi dikirim.
                  </div>
                </div>
                <button
                  onClick={() => {
                    setFilterStatus("pending_approval");
                    applyFilters({ ...currentFilters(), status: "pending_approval" });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Lihat Pending
                </button>
              </div>
            );
          })()}

          {/* ─── Toolbar row ─── */}
          <div className="flex flex-col md:flex-row justify-between gap-3 rounded-xl border border-border bg-white p-3">
            {/* Search */}
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors"
                value={searchQuery}
                onChange={(e) => {
                  const v = e.target.value;
                  setSearchQuery(v);
                  debouncedApplyFilters({ ...currentFilters(), search: v });
                }}
                placeholder="Cari nama, no. telp, invoice..."
              />
            </div>

            {/* Export + Add */}
            <div className="flex gap-2 items-center shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 bg-white text-gray-700 hover:bg-slate-50 hover:border-slate-400 transition-all cursor-pointer">
                    <Download className="w-4 h-4 text-gray-500" />
                    Export Data
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44 rounded-xl shadow-xl border-slate-200 p-1 bg-white z-50">
                  <DropdownMenuItem
                    className="cursor-pointer rounded-lg flex items-center gap-2 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                    onClick={() => {
                      setExportType("excel");
                      setExportLimitType("all");
                      setExportCustomLimit("");
                      setExportModalOpen(true);
                    }}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    <span className="text-gray-700">Export Excel</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="cursor-pointer rounded-lg flex items-center gap-2 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                    onClick={() => {
                      setExportType("pdf");
                      setExportLimitType("all");
                      setExportCustomLimit("");
                      setExportModalOpen(true);
                    }}
                  >
                    <FileText className="w-4 h-4 text-red-600" />
                    <span className="text-gray-700">Export PDF</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {activeService !== 'paket-la' ? (
                <button
                  type="button"
                  onClick={() => setAddJamaahModalOpen(true)}
                  className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-bold bg-[#7a1f1f] text-white hover:bg-[#631818] transition-all shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Data
                </button>
              ) : (
                <div
                  title="Pendaftaran jamaah Paket LA ditunda hingga akhir tahun"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 text-xs font-semibold text-amber-700 cursor-not-allowed select-none"
                >
                  <span>Ditunda s/d Akhir Tahun</span>
                </div>
              )}
            </div>
          </div>

          {/* ─── Filter bar ─── */}
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100 mb-3">
            {activeService === 'paket' ? (
              <>
                <FilterDropdown
                  label="Status"
                  value={filterStatus}
                  options={STATUS_OPTIONS}
                  onChange={(v) => { setFilterStatus(v); applyFilters({ ...currentFilters(), status: v }); }}
                />
                <FilterDropdown
                  label="Paspor"
                  value={filterPassport}
                  options={PASSPORT_OPTIONS}
                  onChange={(v) => { setFilterPassport(v); applyFilters({ ...currentFilters(), passport: v }); }}
                />
                <FilterDropdown
                  label="Pembayaran"
                  value={filterPaketPayment}
                  options={PAYMENT_OPTIONS}
                  onChange={(v) => { setFilterPaketPayment(v); applyFilters({ ...currentFilters(), paketPayment: v }); }}
                />
                <FilterDropdown
                  label="Gender"
                  value={filterGender}
                  options={GENDER_OPTIONS}
                  onChange={(v) => { setFilterGender(v); applyFilters({ ...currentFilters(), gender: v }); }}
                />
                <FilterDropdown
                  label="Check-in"
                  value={filterPaketCheckIn}
                  options={CHECKIN_OPTIONS}
                  onChange={(v) => { setFilterPaketCheckIn(v); applyFilters({ ...currentFilters(), paketCheckIn: v }); }}
                />
                <FilterDropdown
                  label="Akses Edit"
                  value={filterCanEdit}
                  options={CAN_EDIT_OPTIONS}
                  onChange={(v) => { setFilterCanEdit(v); applyFilters({ ...currentFilters(), canEdit: v }); }}
                />
              </>
            ) : activeService === 'paket-la' ? (
              <>
                <FilterDropdown
                  label="Status"
                  value={filterStatus}
                  options={STATUS_OPTIONS}
                  onChange={(v) => { setFilterStatus(v); applyFilters({ ...currentFilters(), status: v }); }}
                />
                <FilterDropdown
                  label="Pembayaran"
                  value={filterPayment}
                  options={PAYMENT_OPTIONS}
                  onChange={(v) => { setFilterPayment(v); applyFilters({ ...currentFilters(), payment: v }); }}
                />
                <FilterDropdown
                  label="Gender"
                  value={filterGender}
                  options={GENDER_OPTIONS}
                  onChange={(v) => { setFilterGender(v); applyFilters({ ...currentFilters(), gender: v }); }}
                />
              </>
            ) : (
              <>
                <FilterDropdown
                  label="Status Visa"
                  value={filterVisa}
                  options={VISA_OPTIONS}
                  onChange={(v) => { setFilterVisa(v); applyFilters({ ...currentFilters(), visa: v }); }}
                />
                <FilterDropdown
                  label="Status Pembayaran"
                  value={filterPayment}
                  options={VISA_PAYMENT_OPTIONS}
                  onChange={(v) => { setFilterPayment(v); applyFilters({ ...currentFilters(), payment: v }); }}
                />
                <FilterDropdown
                  label="Gender"
                  value={filterGender}
                  options={GENDER_OPTIONS}
                  onChange={(v) => { setFilterGender(v); applyFilters({ ...currentFilters(), gender: v }); }}
                />
                <FilterDropdown
                  label="Akses Edit"
                  value={filterCanEdit}
                  options={CAN_EDIT_OPTIONS}
                  onChange={(v) => { setFilterCanEdit(v); applyFilters({ ...currentFilters(), canEdit: v }); }}
                />
              </>
            )}

             <PaketFilterDropdown
              value={filterPaketId}
              activeService={activeService}
              onChange={(id, name, paketObj) => {
                setFilterPaketId(id);
                setSelectedPackageDetails(paketObj);
                setFilterPaketName(""); // clear free-text name when selecting from dropdown
                applyFilters({ ...currentFilters(), paketId: id, packageName: "" });
              }}
              onNameChange={(name) => {
                setFilterPaketName(name);
                setFilterPaketId(""); // clear ID when typing free-text
                debouncedApplyFilters({ ...currentFilters(), paketId: "", packageName: name });
              }}
            />

            {/* Divider */}
            {activeFilterCount > 0 && <div className="w-px h-6 bg-slate-200 mx-1" />}

            <FilterDropdown
              label="Urutkan"
              value={filterOrdering}
              options={ORDERING_OPTIONS}
              onChange={(v) => { setFilterOrdering(v); applyFilters({ ...currentFilters(), ordering: v }); }}
            />

            {filterBusId && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold">
                <span>Bus: {filterBusNumber ? `Bus ${filterBusNumber}` : `ID ${filterBusId}`}</span>
                <button
                  onClick={() => {
                    setFilterBusId("");
                    setFilterBusNumber("");
                    applyFilters({ ...currentFilters(), busId: "" });
                  }}
                  className="hover:bg-indigo-100 p-0.5 rounded text-indigo-500 hover:text-[#7a1f1f] transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Reset indicator */}
            {activeFilterCount > 0 && (
              <div className="flex items-center gap-2 ml-1">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#7a1f1f] text-white text-[10px] font-bold shrink-0">
                  {activeFilterCount}
                </span>
                <button
                  onClick={handleResetAll}
                  className="flex items-center gap-1 text-sm text-[#7a1f1f] font-medium hover:underline"
                >
                  <X className="w-3.5 h-3.5" /> Reset semua
                </button>
              </div>
            )}
          </div>

          {/* ── Table ── */}
          <div className="min-w-0 [&_table]:min-w-[1120px] [&_thead_th]:px-4 [&_tbody_td]:px-4 [&_tbody_td]:py-4 [&_tbody_td]:align-top [&_tbody_td:last-child]:min-w-[300px] [&_thead_th:last-child]:min-w-[300px]">
            <MyTable
              columns={CustomerColumn}
              data={displayedData}
              bulkActions={myBulkActions}
              showAddButton={false}
              detailURL="/admin/customers"
              rowClassName={getRowClassName}
              onRowClick={(item) => navigate(`/admin/customers/${item.id}`)}
            />
          </div>
        </div>
        <MyPagination
          prevUrl={pagination.prevUrl}
          nextUrl={pagination.nextUrl}
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          onNavigate={handlePagination}
        />
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 overflow-y-auto p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-gray-100 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
              {/* Header */}
              <div className="px-6 py-5 bg-gradient-to-r from-[#7a1f1f] to-[#591414] text-white flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-lg font-bold">Registrasi Jamaah Manual</h3>
                  <p className="text-xs opacity-85">Lengkapi data pendaftaran jemaah (Layanan Offline/Lansia)</p>
                </div>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>

              {/* Content Area */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {modalFormData.serviceType === "visa_only" ? (
                  /* ─── DIRECT VISA ONLY FORM ─── */
                  <div className="space-y-6">
                    {/* Header Banner */}
                    <div className="flex items-center justify-between p-4 bg-amber-50/70 rounded-2xl border border-amber-200/80">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-lg shrink-0">
                          📄
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-amber-900">Formulir Pendaftaran Visa Only</h4>
                          <p className="text-xs text-amber-700/90">Input langsung pengurusan dokumen visa perjalanan tanpa alokasi bus/hotel</p>
                        </div>
                      </div>
                      {activeService !== "visa-only" && (
                        <button
                          type="button"
                          onClick={() => setModalFormData(p => ({ ...p, serviceType: "full_package" }))}
                          className="text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                        >
                          Ganti Layanan
                        </button>
                      )}
                    </div>

                    {/* 1. Upload Dokumen Asli */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-3.5 bg-[#7a1f1f] rounded-full inline-block" />
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Upload Dokumen Asli <span className="text-red-500">*</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Passport Upload */}
                        <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors text-center">
                          <label className="cursor-pointer block">
                            <span className="text-2xl mb-1 block">🛂</span>
                            <span className="text-xs font-bold text-slate-700 block mb-0.5">Upload Paspor Asli *</span>
                            <span className="text-[10px] text-slate-400 block mb-2">Format JPG / PNG, maksimal 5MB</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) setPassportPhotoFile(file);
                              }}
                            />
                            <span className="inline-block px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-100 truncate max-w-[200px]">
                              {passportPhotoFile ? passportPhotoFile.name : "Pilih File Paspor"}
                            </span>
                          </label>
                        </div>

                        {/* Flight Ticket Upload */}
                        <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors text-center">
                          <label className="cursor-pointer block">
                            <span className="text-2xl mb-1 block">✈️</span>
                            <span className="text-xs font-bold text-slate-700 block mb-0.5">Upload Tiket Pesawat Asli *</span>
                            <span className="text-[10px] text-slate-400 block mb-2">Format PDF / Gambar, maksimal 10MB</span>
                            <input
                              type="file"
                              accept=".pdf,image/jpeg,image/png"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) setFlightTicketFile(file);
                              }}
                            />
                            <span className="inline-block px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-100 truncate max-w-[200px]">
                              {flightTicketFile ? flightTicketFile.name : "Pilih File Tiket"}
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* 2. Data Pribadi Jamaah */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-3.5 bg-[#7a1f1f] rounded-full inline-block" />
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Data Pribadi Jamaah
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap (sesuai Paspor) *</label>
                          <input
                            type="text"
                            required
                            value={modalFormData.full_name}
                            onChange={(e) => setModalFormData(p => ({ ...p, full_name: e.target.value }))}
                            placeholder="Masukkan nama lengkap jamaah..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Paspor *</label>
                          <input
                            type="text"
                            required
                            value={modalFormData.passport_number}
                            onChange={(e) => setModalFormData(p => ({ ...p, passport_number: e.target.value.toUpperCase() }))}
                            placeholder="Contoh: A1234567"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Kadaluwarsa Paspor *</label>
                          <input
                            type="date"
                            required
                            value={modalFormData.passport_expiry_date}
                            onChange={(e) => setModalFormData(p => ({ ...p, passport_expiry_date: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Tempat Lahir *</label>
                          <input
                            type="text"
                            required
                            value={modalFormData.place_of_birth}
                            onChange={(e) => setModalFormData(p => ({ ...p, place_of_birth: e.target.value }))}
                            placeholder="Kota lahir..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Lahir (TTL) *</label>
                          <input
                            type="date"
                            required
                            value={modalFormData.date_of_birth}
                            onChange={(e) => setModalFormData(p => ({ ...p, date_of_birth: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor WhatsApp / HP *</label>
                          <input
                            type="tel"
                            required
                            value={modalFormData.phone}
                            onChange={(e) => setModalFormData(p => ({ ...p, phone: e.target.value }))}
                            placeholder="Contoh: 08123456789"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                          <select
                            value={modalFormData.gender}
                            onChange={(e) => setModalFormData(p => ({ ...p, gender: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#7a1f1f]"
                          >
                            <option value="male">Laki-laki</option>
                            <option value="female">Perempuan</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor NIK KTP (16 Digit)</label>
                          <input
                            type="text"
                            maxLength={16}
                            value={modalFormData.nik}
                            onChange={(e) => setModalFormData(p => ({ ...p, nik: e.target.value.replace(/\D/g, "") }))}
                            placeholder="16 digit NIK..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Email (Opsional)</label>
                          <input
                            type="email"
                            value={modalFormData.email}
                            onChange={(e) => setModalFormData(p => ({ ...p, email: e.target.value }))}
                            placeholder="email@example.com"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 3. Jadwal & Rute Penerbangan */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-3.5 bg-[#7a1f1f] rounded-full inline-block" />
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Jadwal & Rute Penerbangan
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal & Jam Terbang *</label>
                          <input
                            type="datetime-local"
                            value={modalFormData.visa_flight_departure_at}
                            onChange={(e) => setModalFormData(p => ({ ...p, visa_flight_departure_at: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Penerbangan</label>
                          <input
                            type="text"
                            value={modalFormData.flight_number}
                            onChange={(e) => setModalFormData(p => ({ ...p, flight_number: e.target.value.toUpperCase() }))}
                            placeholder="e.g. GA123 / SV819"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase focus:outline-none focus:border-[#7a1f1f]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Rute Pesawat</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={modalFormData.flight_origin}
                              onChange={(e) => setModalFormData(p => ({ ...p, flight_origin: e.target.value.toUpperCase() }))}
                              placeholder="CGK"
                              className="w-1/2 px-2.5 py-2 rounded-xl border border-slate-200 text-sm uppercase text-center font-bold focus:outline-none focus:border-[#7a1f1f]"
                            />
                            <span className="text-slate-400 font-bold">→</span>
                            <input
                              type="text"
                              value={modalFormData.flight_destination}
                              onChange={(e) => setModalFormData(p => ({ ...p, flight_destination: e.target.value.toUpperCase() }))}
                              placeholder="JED"
                              className="w-1/2 px-2.5 py-2 rounded-xl border border-slate-200 text-sm uppercase text-center font-bold focus:outline-none focus:border-[#7a1f1f]"
                            />
                          </div>
                          <span className="text-[10px] text-slate-400 mt-1 block">Default: Jakarta (CGK) - Saudi (JED)</span>
                        </div>
                      </div>
                    </div>

                    {/* 4. Pilihan Paket Varian Durasi (9, 12, 16, 30, 60, 90) */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-3.5 bg-[#7a1f1f] rounded-full inline-block" />
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Pilihan Paket Varian (Durasi Hari) *
                        </label>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {[9, 12, 16, 30, 60, 90].map((days) => (
                          <button
                            key={days}
                            type="button"
                            onClick={() => setModalFormData(p => ({ ...p, booked_duration_days: days }))}
                            className={`py-2.5 px-3 rounded-xl border-2 font-bold text-xs sm:text-sm text-center transition-all cursor-pointer ${
                              modalFormData.booked_duration_days === days
                                ? "border-[#7a1f1f] bg-rose-50 text-[#7a1f1f] shadow-xs ring-1 ring-[#7a1f1f]/20"
                                : "border-slate-200 hover:border-slate-300 bg-white text-slate-700"
                            }`}
                          >
                            {days} Hari
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 5. Fitur Include Hotel Aziziyyah */}
                    <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200/80 space-y-2">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={modalFormData.include_hotel_aziziyyah}
                          onChange={(e) => setModalFormData(p => ({ ...p, include_hotel_aziziyyah: e.target.checked }))}
                          className="mt-0.5 w-4.5 h-4.5 text-[#7a1f1f] rounded border-slate-300 focus:ring-[#7a1f1f] accent-[#7a1f1f] cursor-pointer"
                        />
                        <div>
                          <span className="text-sm font-bold text-slate-800 block">
                            Include Hotel Aziziyyah
                          </span>
                          <span className="text-xs text-slate-500 block mt-0.5">
                            Tambahkan akomodasi hotel Aziziyyah untuk kebutuhan transit/manasik.
                          </span>
                        </div>
                      </label>
                      {modalFormData.include_hotel_aziziyyah && (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/70 text-xs text-amber-800">
                          ℹ️ <strong>Catatan Tarif:</strong> Biaya Hotel Aziziyyah belum ada harga pasti dan bersifat dinamis mengikuti musim / event besar di Saudi Arabia (akan dikonfirmasi terpisah).
                        </div>
                      )}
                    </div>

                    {/* 6. Paket Terhubung & Pembayaran Cash */}
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                          Hubungkan ke Gelombang / Paket Visa (Opsional)
                        </label>
                        <PackageSearchCombobox
                          value={modalFormData.packageId}
                          onChange={(id) => setModalFormData(p => ({ ...p, packageId: id }))}
                          serviceType="visa_only"
                          placeholder="Pilih paket gelombang visa yang sedang aktif..."
                        />
                      </div>

                      <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/70">
                        <input
                          type="checkbox"
                          id="markAsPaidDirect"
                          checked={modalFormData.markAsPaid}
                          onChange={(e) => setModalFormData(p => ({ ...p, markAsPaid: e.target.checked }))}
                          className="w-4.5 h-4.5 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                        />
                        <label htmlFor="markAsPaidDirect" className="text-xs text-emerald-900 font-bold select-none cursor-pointer">
                          Tandai Pembayaran Lunas Cash di Kantor (Verified by Admin)
                        </label>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                {/* Step Indicator Breadcrumb */}
                {(() => {
                  const isQuickVisa = modalFormData.serviceType === "visa_only" && visaEntryType === "visa_terbit";
                  const totalSteps = isQuickVisa ? 2 : 3;
                  const displayStep = modalStep === 4 ? 2 : modalStep;
                  return (
                    <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs text-gray-400 font-bold shrink-0 select-none -mx-6 -mt-6 mb-6">
                      <div className="flex items-center gap-2">
                        <span className={displayStep === 1 ? "text-[#7a1f1f]" : ""}>1. Tipe Layanan</span>
                        <span>&gt;</span>
                        {!isQuickVisa && (
                          <>
                            <span className={displayStep === 2 ? "text-[#7a1f1f]" : ""}>2. Detail Paket</span>
                            <span>&gt;</span>
                          </>
                        )}
                        <span className={displayStep === 3 || displayStep === 2 && isQuickVisa ? "text-[#7a1f1f]" : ""}>
                          {isQuickVisa ? "2. Formulir Cepat" : "3. Formulir Data"}
                        </span>
                      </div>
                      <div>Langkah {displayStep} dari {totalSteps}</div>
                    </div>
                  );
                })()}

                {modalStep === 1 ? (
                  /* Step 1: Select Service Type & Fast-Track option */
                  <div className="space-y-6">
                    <div>
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-3">
                        Pilih Tipe Layanan
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Full Travel Package Card */}
                        <button
                          type="button"
                          onClick={() => {
                            setModalFormData(p => ({ ...p, serviceType: "full_package" }));
                          }}
                          className={`p-5 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-start min-h-[160px] w-full ${modalFormData.serviceType === "full_package"
                              ? "border-[#7a1f1f] bg-[#7a1f1f] text-white shadow-lg"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800"
                            }`}
                        >
                          {/* Checkmark icon in corner if selected */}
                          {modalFormData.serviceType === "full_package" && (
                            <div className="absolute top-4 right-4 bg-white/20 text-white rounded-full p-0.5">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          )}
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${modalFormData.serviceType === "full_package" ? "bg-white text-[#7a1f1f]" : "bg-slate-100 text-slate-600"
                              }`}>
                              <Bus className="w-4.5 h-4.5" />
                            </div>
                            <span className={`font-bold text-sm ${modalFormData.serviceType === "full_package" ? "text-white" : "text-gray-900"}`}>Paket Keberangkatan</span>
                          </div>
                          <p className={`text-xs mt-3 leading-relaxed whitespace-normal break-words ${modalFormData.serviceType === "full_package" ? "text-white/90" : "text-gray-500"}`}>
                            Layanan all-inclusive: alokasi Bus, Kursi, Akomodasi, & Dokumen Visa.
                          </p>
                        </button>

                        {/* Visa Only Card */}
                        <button
                          type="button"
                          onClick={() => {
                            setModalFormData(p => ({ ...p, serviceType: "visa_only" }));
                          }}
                          className={`p-5 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-start min-h-[160px] w-full ${modalFormData.serviceType === "visa_only"
                              ? "border-[#7a1f1f] bg-[#7a1f1f] text-white shadow-lg animate-in fade-in duration-100"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800"
                            }`}
                        >
                          {/* Checkmark icon in corner if selected */}
                          {modalFormData.serviceType === "visa_only" && (
                            <div className="absolute top-4 right-4 bg-white/20 text-white rounded-full p-0.5">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          )}
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${modalFormData.serviceType === "visa_only" ? "bg-white text-amber-600" : "bg-slate-100 text-slate-600"
                              }`}>
                              <ShieldCheck className="w-4.5 h-4.5" />
                            </div>
                            <span className={`font-bold text-sm ${modalFormData.serviceType === "visa_only" ? "text-white" : "text-gray-900"}`}>Visa Qatar Only</span>
                          </div>
                          <p className={`text-xs mt-3 leading-relaxed whitespace-normal break-words ${modalFormData.serviceType === "visa_only" ? "text-white/90" : "text-gray-500"}`}>
                            Hanya dokumen pengurusan visa untuk Qatar. Tanpa alokasi Bus/Kursi.
                          </p>
                        </button>
                      </div>
                    </div>

                    {/* Fast-Track switch directly in Step 1 */}
                    <label
                      onClick={() => setIsFastTrack(!isFastTrack)}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer hover:bg-slate-100/50 transition-colors select-none"
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className="w-5 h-5 text-gray-400" />
                        <div>
                          <span className="text-xs font-bold text-gray-700 block">⚡ Mode Pendaftaran Cepat (Fast-Track / VIP)</span>
                          <span className="text-[10px] text-gray-400">Gunakan formulir ringkas dengan menyembunyikan data tambahan.</span>
                        </div>
                      </div>
                      <div
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isFastTrack ? "bg-[#7a1f1f]" : "bg-gray-200"
                          }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isFastTrack ? "translate-x-5" : "translate-x-0"
                            }`}
                        />
                      </div>
                    </label>

                    {/* Additional Options for Visa Only */}
                    {modalFormData.serviceType === "visa_only" && (
                      <div className="space-y-3 pt-2 border-t border-slate-100 animate-in slide-in-from-bottom-2 duration-200">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                          Opsi Dokumen Visa
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <button
                            type="button"
                            onClick={() => setVisaEntryType("pengajuan_visa")}
                            className={`p-5 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-start min-h-[140px] w-full ${visaEntryType === "pengajuan_visa"
                                ? "border-[#7a1f1f] bg-[#7a1f1f] text-white shadow-md"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800"
                              }`}
                          >
                            {visaEntryType === "pengajuan_visa" && (
                              <div className="absolute top-4 right-4 bg-white/20 text-white rounded-full p-0.5">
                                <Check className="w-3.5 h-3.5" />
                              </div>
                            )}
                            <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 mb-1.5">
                              📄 Visa Baru
                            </div>
                            <p className={`text-xs leading-relaxed whitespace-normal break-words ${visaEntryType === "pengajuan_visa" ? "text-white/90" : "text-gray-500"
                              }`}>
                              Visa diproses & dipantau dari tahap awal melalui 6 tahapan pendaftaran terverifikasi sistem.
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setVisaEntryType("visa_terbit")}
                            className={`p-5 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-start min-h-[140px] w-full ${visaEntryType === "visa_terbit"
                                ? "border-[#7a1f1f] bg-[#7a1f1f] text-white shadow-md"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800"
                              }`}
                          >
                            {visaEntryType === "visa_terbit" && (
                              <div className="absolute top-4 right-4 bg-white/20 text-white rounded-full p-0.5">
                                <Check className="w-3.5 h-3.5" />
                              </div>
                            )}
                            <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 mb-1.5">
                              🛂 Visa Sudah Terbit
                            </div>
                            <p className={`text-xs leading-relaxed whitespace-normal break-words ${visaEntryType === "visa_terbit" ? "text-white/90" : "text-gray-500"
                              }`}>
                              Paspor & masa aktif visa yang sudah terbit diinput langsung secara instan tanpa proses pengajuan awal.
                            </p>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : modalStep === 2 ? (
                  /* Step 2: Choose Package & Payment Type (normal path) */
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                        Pilih Paket Keberangkatan / Gelombang Dokumen
                      </label>
                      <PackageSearchCombobox
                        value={modalFormData.packageId}
                        onChange={(id) => {
                          setModalFormData(prev => ({
                            ...prev,
                            packageId: id,
                            payment_type: "full",
                          }));
                        }}
                        serviceType={modalFormData.serviceType as any}
                        placeholder="Cari paket atau gelombang keberangkatan..."
                      />
                    </div>

                    {(() => {
                      const selectedPkg = packagesList.find(p => p.id.toString() === modalFormData.packageId);
                      if (!selectedPkg) return null;

                      return (
                        <div className="space-y-4 pt-2">
                          {/* Price summary details */}
                          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                            <div className="text-xs font-semibold text-gray-500">Estimasi Tagihan:</div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Total Harga:</span>
                              <span className="font-bold text-gray-900">
                                {modalFormData.serviceType === "full_package"
                                  ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(selectedPkg.price)
                                  : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(selectedPkg.visa_price)
                                }
                              </span>
                            </div>
                            {modalFormData.serviceType === "full_package" && selectedPkg.dp && (
                              <div className="flex justify-between text-sm border-t border-slate-200/60 pt-1.5">
                                <span className="text-gray-600">Minimum DP:</span>
                                <span className="font-bold text-[#7a1f1f]">
                                  {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(selectedPkg.dp)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  /* Step 3 & Step 4 rendering */
                  <>
                    {modalStep === 3 && (
                      /* Step 3: Detailed Form (with Fast-Track accordion collapsing optional fields) */
                      <div className="space-y-5 animate-in fade-in duration-200">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Mandatory Fields */}
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor KTP (NIK) *</label>
                            <input
                              maxLength={16}
                              value={modalFormData.nik}
                              onChange={(e) => setModalFormData(p => ({ ...p, nik: e.target.value.replace(/\D/g, "") }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                              placeholder="320xxxxxxxxxxxxx"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nama Lengkap *</label>
                            <input
                              value={modalFormData.full_name}
                              onChange={(e) => setModalFormData(p => ({ ...p, full_name: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                              placeholder="Nama Sesuai KTP"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Jenis Kelamin</label>
                            <select
                              value={modalFormData.gender}
                              onChange={(e) => setModalFormData(p => ({ ...p, gender: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] bg-white text-sm"
                            >
                              <option value="male">Laki-laki</option>
                              <option value="female">Perempuan</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">No WhatsApp *</label>
                            <input
                              value={modalFormData.phone}
                              onChange={(e) => setModalFormData(p => ({ ...p, phone: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                              placeholder="Contoh: 628xxxxxxxx"
                            />
                          </div>
                        </div>

                        {/* Fast-Track Accordion Collapsible */}
                        {isFastTrack ? (
                          <div className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/50">
                            <button
                              type="button"
                              onClick={() => setShowOptionalDetails(!showOptionalDetails)}
                              className="w-full px-4 py-3 flex items-center justify-between text-left font-semibold text-xs text-gray-500 uppercase tracking-wider border-b border-slate-100 bg-slate-50 hover:bg-slate-100/70 transition-all select-none"
                            >
                              <span className="flex items-center gap-2">
                                <Eye className="w-3.5 h-3.5 text-gray-400" />
                                Detail Tambahan (Optional)
                              </span>
                              <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${showOptionalDetails ? "rotate-180" : ""}`} />
                            </button>

                            {showOptionalDetails && (
                              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-200 bg-white">
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Email</label>
                                  <input
                                    value={modalFormData.email}
                                    onChange={(e) => setModalFormData(p => ({ ...p, email: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="email@domain.com"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Kota Domisili</label>
                                  <input
                                    value={modalFormData.domicile}
                                    onChange={(e) => setModalFormData(p => ({ ...p, domicile: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="Contoh: Bandung"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tempat Lahir</label>
                                  <input
                                    value={modalFormData.place_of_birth}
                                    onChange={(e) => setModalFormData(p => ({ ...p, place_of_birth: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="Tempat Lahir"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tanggal Lahir</label>
                                  <input
                                    type="date"
                                    value={modalFormData.date_of_birth}
                                    onChange={(e) => setModalFormData(p => ({ ...p, date_of_birth: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Paspor</label>
                                  <input
                                    value={modalFormData.passport_number}
                                    onChange={(e) => setModalFormData(p => ({ ...p, passport_number: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="No. Paspor"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Pekerjaan di Saudi</label>
                                  <input
                                    value={modalFormData.profession_saudi}
                                    onChange={(e) => setModalFormData(p => ({ ...p, profession_saudi: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="Pekerjaan"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Kontak Darurat Indonesia</label>
                                  <input
                                    value={modalFormData.emergency_contact_indonesia}
                                    onChange={(e) => setModalFormData(p => ({ ...p, emergency_contact_indonesia: e.target.value }))}
                                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm bg-white"
                                    placeholder="No. HP Keluarga Terdekat"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Email</label>
                              <input
                                value={modalFormData.email}
                                onChange={(e) => setModalFormData(p => ({ ...p, email: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="email@domain.com"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Kota Domisili</label>
                              <input
                                value={modalFormData.domicile}
                                onChange={(e) => setModalFormData(p => ({ ...p, domicile: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="Contoh: Bandung"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tempat Lahir</label>
                              <input
                                value={modalFormData.place_of_birth}
                                onChange={(e) => setModalFormData(p => ({ ...p, place_of_birth: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="Tempat Lahir"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tanggal Lahir</label>
                              <input
                                type="date"
                                value={modalFormData.date_of_birth}
                                onChange={(e) => setModalFormData(p => ({ ...p, date_of_birth: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Paspor</label>
                              <input
                                value={modalFormData.passport_number}
                                onChange={(e) => setModalFormData(p => ({ ...p, passport_number: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="No. Paspor"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Pekerjaan di Saudi</label>
                              <input
                                value={modalFormData.profession_saudi}
                                onChange={(e) => setModalFormData(p => ({ ...p, profession_saudi: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="Pekerjaan"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Kontak Darurat Indonesia</label>
                              <input
                                value={modalFormData.emergency_contact_indonesia}
                                onChange={(e) => setModalFormData(p => ({ ...p, emergency_contact_indonesia: e.target.value }))}
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                placeholder="No. HP Keluarga Terdekat"
                              />
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                          {modalFormData.serviceType === "full_package" ? (
                            <>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Bus (Optional)</label>
                                <input
                                  value={modalFormData.bus_number_input}
                                  onChange={(e) => setModalFormData(p => ({ ...p, bus_number_input: e.target.value }))}
                                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                  placeholder="Nomor Bus"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Kursi (Optional)</label>
                                <input
                                  value={modalFormData.seat_number_input}
                                  onChange={(e) => setModalFormData(p => ({ ...p, seat_number_input: e.target.value }))}
                                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
                                  placeholder="Nomor Kursi"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Skema Pembayaran</label>
                                <select
                                  value={modalFormData.payment_type}
                                  onChange={(e) => setModalFormData(p => ({ ...p, payment_type: e.target.value as any }))}
                                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] bg-white text-sm"
                                >
                                  <option value="full">Lunas Langsung</option>
                                  <option value="dp">Bayar DP</option>
                                </select>
                              </div>
                            </>
                          ) : (
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Skema Pembayaran</label>
                              <select
                                disabled
                                value="full"
                                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-100 text-gray-500 text-sm focus:outline-none cursor-not-allowed"
                              >
                                <option value="full">Lunas Langsung (No-DP)</option>
                              </select>
                            </div>
                          )}

                          {!isFastTrack && (
                            <>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Foto Paspor (Optional)</label>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => setPassportPhotoFile(e.target.files?.[0] ?? null)}
                                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200 cursor-pointer"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Foto KTP (Optional)</label>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => setKtpPhotoFile(e.target.files?.[0] ?? null)}
                                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200 cursor-pointer"
                                />
                              </div>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-50/50 border border-emerald-100 mt-2">
                          <input
                            type="checkbox"
                            id="markAsPaid"
                            checked={modalFormData.markAsPaid}
                            onChange={(e) => setModalFormData(p => ({ ...p, markAsPaid: e.target.checked }))}
                            className="w-4.5 h-4.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <label htmlFor="markAsPaid" className="text-xs text-emerald-800 font-bold select-none cursor-pointer">
                            Mark as Cash Paid at Office (Tandai Pembayaran Lunas Cash di Kantor)
                          </label>
                        </div>
                      </div>
                    )}

                    {modalStep === 4 && (
                      /* Step 4: Visa Issued Quick Entry Form */
                      <div className="space-y-5 animate-in fade-in duration-200">
                        <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl flex gap-3 text-amber-800 text-xs">
                          <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                          <div>
                            <span className="font-bold block mb-0.5">Layanan Registrasi Instan (Visa Sudah Terbit)</span>
                            Metode ini langsung mendaftarkan jamaah dengan status visa <strong>Visa Issued</strong> dan menandai invoice lunas.
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Paspor *</label>
                            <input
                              value={modalFormData.passport_number}
                              onChange={(e) => setModalFormData(p => ({ ...p, passport_number: e.target.value.toUpperCase() }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm"
                              placeholder="Contoh: A1234567"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nama Lengkap *</label>
                            <input
                              value={modalFormData.full_name}
                              onChange={(e) => setModalFormData(p => ({ ...p, full_name: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm"
                              placeholder="Nama Sesuai Paspor"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">No WhatsApp *</label>
                            <input
                              value={modalFormData.phone}
                              onChange={(e) => setModalFormData(p => ({ ...p, phone: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm"
                              placeholder="Contoh: 628xxxxxxxx"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nomor Visa (Optional)</label>
                            <input
                              value={modalFormData.visa_number}
                              onChange={(e) => setModalFormData(p => ({ ...p, visa_number: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm"
                              placeholder="No. Visa"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tanggal Terbit Visa *</label>
                            <input
                              type="date"
                              value={modalFormData.visa_issue_date}
                              onChange={(e) => {
                                const issueDate = e.target.value;
                                setModalFormData(p => {
                                  const updated = { ...p, visa_issue_date: issueDate };
                                  if (issueDate) {
                                    try {
                                      const d = new Date(issueDate);
                                      d.setDate(d.getDate() + 90);
                                      updated.visa_expiry_date = d.toISOString().split('T')[0];
                                    } catch (err) { }
                                  }
                                  return updated;
                                });
                              }}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tanggal Expired Visa (Auto +90 Hari) *</label>
                            <input
                              type="date"
                              value={modalFormData.visa_expiry_date}
                              onChange={(e) => setModalFormData(p => ({ ...p, visa_expiry_date: e.target.value }))}
                              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-amber-500 text-sm font-semibold text-amber-700 bg-amber-50/30"
                            />
                          </div>

                          <div className="space-y-1 md:col-span-2">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Hubungkan ke Paket / Gelombang Dokumen (Optional)</label>
                            <PackageSearchCombobox
                              value={modalFormData.packageId}
                              onChange={(id) => {
                                setModalFormData(prev => ({
                                  ...prev,
                                  packageId: id,
                                }));
                              }}
                              serviceType="visa_only"
                              placeholder="Cari paket atau gelombang dokumen visa..."
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-50/50 border border-emerald-100 mt-2">
                          <input
                            type="checkbox"
                            id="markAsPaidVisa"
                            checked={modalFormData.markAsPaid}
                            onChange={(e) => setModalFormData(p => ({ ...p, markAsPaid: e.target.checked }))}
                            className="w-4.5 h-4.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <label htmlFor="markAsPaidVisa" className="text-xs text-emerald-800 font-bold select-none cursor-pointer">
                            Mark as Cash Paid at Office (Tandai Pembayaran Lunas Cash di Kantor)
                          </label>
                        </div>
                      </div>
                    )}
                  </>
                )}
                </>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between shrink-0">
                {modalFormData.serviceType === "visa_only" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(false)}
                      className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 uppercase"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting || !modalFormData.full_name || !modalFormData.passport_number || !modalFormData.phone}
                      onClick={handleSubmitModal}
                      className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-[#7a1f1f] text-white hover:bg-[#631818] rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Memproses...
                        </>
                      ) : (
                        "Simpan & Daftarkan Visa"
                      )}
                    </button>
                  </>
                ) : modalStep === 1 ? (
                  <>
                    <button
                      onClick={() => setIsAddModalOpen(false)}
                      className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 uppercase"
                    >
                      Batal
                    </button>
                    <button
                      disabled={!modalFormData.serviceType}
                      onClick={() => {
                        if (modalFormData.serviceType === "visa_only" && visaEntryType === "visa_terbit") {
                          setModalStep(4); // Langsung masuk quick form
                        } else {
                          setModalStep(2); // Pilih paket & detail
                        }
                      }}
                      className="px-6 py-2.5 text-xs font-black uppercase bg-[#7a1f1f] text-white hover:bg-[#631818] rounded-xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Selanjutnya
                    </button>
                  </>
                ) : modalStep === 2 ? (
                  <>
                    <button
                      onClick={() => setModalStep(1)}
                      className="px-4 py-2 text-xs font-bold text-[#7a1f1f] hover:underline uppercase"
                    >
                      Kembali
                    </button>
                    <button
                      disabled={!modalFormData.packageId}
                      onClick={() => setModalStep(3)}
                      className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-[#7a1f1f] text-white hover:bg-[#631818] rounded-xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Selanjutnya
                    </button>
                  </>
                ) : modalStep === 3 ? (
                  <>
                    <button
                      onClick={() => setModalStep(2)}
                      className="px-4 py-2 text-xs font-bold text-[#7a1f1f] hover:underline uppercase"
                    >
                      Kembali
                    </button>
                    <button
                      disabled={isSubmitting}
                      onClick={handleSubmitModal}
                      className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Memproses...
                        </>
                      ) : (
                        "Simpan & Daftarkan"
                      )}
                    </button>
                  </>
                ) : (
                  /* Footer for Step 4 (Visa Terbit Quick Entry) */
                  <>
                    <button
                      onClick={() => setModalStep(1)}
                      className="px-4 py-2 text-xs font-bold text-[#7a1f1f] hover:underline uppercase"
                    >
                      Kembali
                    </button>
                    <button
                      disabled={isSubmitting}
                      onClick={handleSubmitModal}
                      className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Memproses...
                        </>
                      ) : (
                        "Simpan & Input Manual"
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <BulkVisaUpdateModal
          open={bulkVisaUpdateOpen}
          onOpenChange={setBulkVisaUpdateOpen}
          items={bulkVisaUpdateItems}
          onDone={handleRefresh}
        />

        <VisaUpdateDialog
          open={rowVisaUpdateOpen}
          onOpenChange={setRowVisaUpdateOpen}
          defaultDate={rowVisaUpdateData?.defaultDate}
          onConfirm={async (visaDays, depDate) => {
            if (!rowVisaUpdateData) return;
            const { id, newStatus } = rowVisaUpdateData;
            try {
              if (newStatus === "visa_issued") {
                await api.patch(`/v1/jamaah/${id}/visa-issued/`, {
                  departure_date: depDate,
                  visa_days: visaDays,
                });
                toast.success("Status visa berhasil diperbarui ke Visa Terbit.");
              } else if (newStatus === "departed") {
                await api.patch(`/v1/jamaah/${id}/depart/`, {
                  departure_date: depDate,
                  visa_days: visaDays,
                });
                toast.success("Status keberangkatan berhasil diperbarui ke Departed.");
              }
              handleRefresh();
            } catch (err: any) {
              const errMsg = err.response?.data?.detail || err.response?.data?.visa_status?.[0] || `Gagal memperbarui status ke ${newStatus}.`;
              toast.error(errMsg);
            }
          }}
        />

        {selectedVisaModalItem && (
          <UpdateVisaStatusModal
            item={selectedVisaModalItem.item}
            initialVisaStatus={selectedVisaModalItem.targetStatus}
            open={!!selectedVisaModalItem}
            onOpenChange={(v) => { if (!v) setSelectedVisaModalItem(null); }}
            onDone={handleRefresh}
          />
        )}

        {/* Modal Pindah Paket Massal */}
        {bulkTransferOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-all duration-300">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md border border-slate-100 overflow-hidden scale-in-center">
              <div className="p-6 pb-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-black text-gray-900 flex items-center gap-2">
                    <span className="w-2.5 h-6 bg-[#7a1f1f] rounded-full inline-block"></span>
                    Pindah Paket Massal
                  </h3>
                  <button 
                    onClick={() => setBulkTransferOpen(false)}
                    className="p-1 rounded-full text-gray-400 hover:bg-slate-100 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <p className="text-xs text-gray-500 font-medium leading-relaxed mb-5">
                  Anda akan memindahkan <strong>{bulkTransferItems.length}</strong> jamaah yang dipilih ke paket lain secara massal. Sistem akan mengalokasikan bus dan kursi baru secara otomatis pada paket tujuan.
                </p>

                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Pilih Paket Tujuan</label>
                  <select
                    value={bulkTransferTargetPackageId}
                    onChange={(e) => setBulkTransferTargetPackageId(e.target.value)}
                    className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f] text-sm font-semibold text-gray-800 bg-white"
                  >
                    <option value="">-- Pilih Paket Bus --</option>
                    {sortBusPackages(packagesList.filter(isBusPackage), "departure_asc").map((pkg) => {
                      const bNum = extractBatchNumber(pkg.name);
                      const bPrefix = bNum < 9999 ? `[#${bNum}] ` : "";
                      const dFormatted = pkg.departure_date ? new Date(pkg.departure_date).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'}) : '-';
                      return (
                        <option key={pkg.id} value={pkg.id}>
                          {bPrefix}{pkg.name} ({dFormatted})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  onClick={() => setBulkTransferOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold text-gray-500 hover:text-gray-700 uppercase transition-colors"
                >
                  Batal
                </button>
                <button
                  disabled={isSubmittingBulkTransfer || !bulkTransferTargetPackageId}
                  onClick={async () => {
                    setIsSubmittingBulkTransfer(true);
                    try {
                      const ids = bulkTransferItems.map(i => i.id);
                      const res = await api.patch("/v1/jamaah/bulk-pindah-paket/", {
                        ids,
                        package_id: bulkTransferTargetPackageId
                      });
                      toast.success(res.data.message || "Berhasil memindahkan jamaah.");
                      setBulkTransferOpen(false);
                      handleRefresh();
                    } catch (err: any) {
                      toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Gagal memindahkan paket.");
                    } finally {
                      setIsSubmittingBulkTransfer(false);
                    }
                  }}
                  className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-[#7a1f1f] hover:bg-[#631818] text-white rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingBulkTransfer ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Memproses...
                    </>
                  ) : (
                    "Pindahkan Paket"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Ekspor Data */}
        {exportModalOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-all duration-300">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md border border-slate-100 overflow-hidden scale-in-center">
              <div className="p-6 pb-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-black text-gray-900 flex items-center gap-2">
                    <span className="w-2.5 h-6 bg-[#7a1f1f] rounded-full inline-block"></span>
                    Ekspor Data ({exportType === "excel" ? "Excel" : "PDF"})
                  </h3>
                  <button 
                    onClick={() => setExportModalOpen(false)}
                    className="p-1 rounded-full text-gray-400 hover:bg-slate-100 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <p className="text-xs text-gray-500 font-medium leading-relaxed mb-5">
                  Tentukan jumlah data yang ingin Anda ekspor dari sistem. Data akan disaring berdasarkan filter pencarian yang saat ini aktif.
                </p>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Opsi Jumlah Data</label>
                    <div className="grid grid-cols-1 gap-2.5">
                      <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-all">
                        <input 
                          type="radio" 
                          name="exportLimitType" 
                          checked={exportLimitType === "all"}
                          onChange={() => setExportLimitType("all")}
                          className="text-[#7a1f1f] focus:ring-[#7a1f1f]" 
                        />
                        <div>
                          <div className="text-xs font-bold text-gray-800">Ekspor Semua Data</div>
                          <div className="text-[10px] text-gray-400">Unduh seluruh {pagination.count} data jamaah yang terfilter</div>
                        </div>
                      </label>

                      <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-all">
                        <input 
                          type="radio" 
                          name="exportLimitType" 
                          checked={exportLimitType === "current_page"}
                          onChange={() => setExportLimitType("current_page")}
                          className="text-[#7a1f1f] focus:ring-[#7a1f1f]" 
                        />
                        <div>
                          <div className="text-xs font-bold text-gray-800">Ekspor Halaman Ini Saja</div>
                          <div className="text-[10px] text-gray-400">Unduh {renderedData.length} data yang tampil saat ini</div>
                        </div>
                      </label>

                      <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-all">
                        <input 
                          type="radio" 
                          name="exportLimitType" 
                          checked={exportLimitType === "custom"}
                          onChange={() => setExportLimitType("custom")}
                          className="text-[#7a1f1f] focus:ring-[#7a1f1f]" 
                        />
                        <div>
                          <div className="text-xs font-bold text-gray-800">Custom Jumlah Baris</div>
                          <div className="text-[10px] text-gray-400">Tentukan sendiri jumlah baris data yang ingin diekspor</div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {exportLimitType === "custom" && (
                    <div className="space-y-1.5 animate-in fade-in duration-200">
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">Jumlah Baris</label>
                      <input 
                        type="number" 
                        min="1"
                        placeholder="Contoh: 100"
                        value={exportCustomLimit}
                        onChange={(e) => setExportCustomLimit(e.target.value.replace(/\D/g, ""))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f]"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  onClick={() => setExportModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold text-gray-500 hover:text-gray-700 uppercase transition-colors"
                >
                  Batal
                </button>
                <button
                  disabled={exportLimitType === "custom" && !exportCustomLimit}
                  onClick={handlePerformExport}
                  className="px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-[#7a1f1f] hover:bg-[#631818] text-white rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Unduh File
                </button>
              </div>
            </div>
          </div>
        )}

        <ActionReasonModal 
          open={reasonModalOpen}
          onOpenChange={setReasonModalOpen}
          data={reasonModalData}
          onConfirm={handleConfirmReason}
          isSubmitting={isSubmittingReason}
        />

        {/* Add Jamaah Selection Modal */}
        {addJamaahModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-300 whitespace-normal">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-[500px] w-full overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-800">Tambah Data Jamaah</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Pilih jalur penginputan data jamaah</p>
                </div>
                <button 
                  onClick={() => setAddJamaahModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {/* Jalur Jamaah Baru */}
                <button
                  onClick={() => {
                    setAddJamaahModalOpen(false);
                    navigate("/admin/customers/add?type=new");
                  }}
                  className="w-full flex items-start gap-4 p-4 rounded-2xl border border-slate-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/10 text-left transition-all group whitespace-normal"
                >
                  <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 shrink-0 group-hover:bg-emerald-100 transition-colors">
                    <Plus className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-800">Jamaah Baru</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed break-words">
                      Pendaftaran normal. Data berstatus <strong>Menunggu Persetujuan</strong>, invoice dibuat otomatis, dan memerlukan proses verifikasi/approval.
                    </p>
                  </div>
                </button>

                {/* Jalur Jamaah Lama */}
                <button
                  onClick={() => {
                    setAddJamaahModalOpen(false);
                    navigate("/admin/customers/add?type=historical");
                  }}
                  className="w-full flex items-start gap-4 p-4 rounded-2xl border border-slate-200 bg-white hover:border-amber-500 hover:bg-amber-50/10 text-left transition-all group whitespace-normal"
                >
                  <div className="p-3 rounded-xl bg-amber-50 text-amber-600 shrink-0 group-hover:bg-amber-100 transition-colors">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-800">Jamaah Lama (Data Historis)</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed break-words">
                      Input data lama/migrasi. Bebas isi semua field secara manual (Status, Visa, Kursi, Invoice). Data langsung bersifat final.
                    </p>
                  </div>
                </button>
              </div>

              <div className="px-6 py-4 bg-slate-50 flex items-center justify-end border-t border-slate-100">
                <button
                  onClick={() => setAddJamaahModalOpen(false)}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-gray-500 hover:text-gray-700 bg-white border border-slate-200 hover:bg-slate-50 transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Bulk Broadcast WA Modal ── */}
        <BroadcastWAModal
          open={bulkBroadcastOpen}
          onOpenChange={setBulkBroadcastOpen}
          targetNames={bulkBroadcastItems.map(i => i.full_name ?? "")}
          jamaahIds={bulkBroadcastItems.map(i => i.id)}
          mode="bulk"
        />

      </AdminLayout>
    </>
  );
}

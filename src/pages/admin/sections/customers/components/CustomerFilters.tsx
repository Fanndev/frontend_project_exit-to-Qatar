import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { X, ChevronDown, Luggage, Search, Loader2, Calendar, Check } from "lucide-react";
import axios from "axios";
import api from "../../../../../services/axios";
import debounce from "../../../../../utils/debounce";
import { isBusPackage, extractBatchNumber, sortBusPackages, formatPaketDate } from "../utils/packageHelpers";
import type { CustomerServiceType } from "../../../../../types/customer";

export interface FilterOption {
  value: string;
  label: string;
}

export function FilterDropdown({
  label,
  value,
  options,
  onChange,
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

export function PaketFilterDropdown({
  value,
  onChange,
  onNameChange,
  activeService = "paket",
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
      const url = q ? `/v1/paket/?search=${encodeURIComponent(q)}&page_size=200` : `/v1/paket/?page_size=200`;
      const res = await api.get(url, {
        signal: controller.signal,
      });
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

      let filtered = (Array.isArray(data) ? data : []);
      if (activeService === "paket") {
        filtered = filtered.filter(p => p.package_type === "full_package" || isBusPackage(p));
      } else if (activeService === "visa-only") {
        filtered = filtered.filter(p => p.package_type === "visa_only" || p.has_visa_only === true);
      } else if (activeService === "reactivation") {
        filtered = filtered.filter(p => p.package_type === "reactivation_visa");
      } else if (activeService === "paket-la") {
        filtered = filtered.filter(p => p.package_type === "land_arrangement" || p.package_type === "paket_la");
      }
      const sorted = sortBusPackages(filtered, "departure_asc");
      setList(sorted);
    } catch (err: any) {
      if (err.name === "CanceledError" || err.name === "AbortError" || axios.isCancel?.(err)) {
        return;
      }
      console.error("Failed to fetch paket in PaketFilterDropdown:", err?.response?.status, err?.response?.data, err?.config?.url);
      setList([]);
    } finally {
      if (abortControllerRef.current === controller) {
        setFetching(false);
      }
    }
  }, [activeService]);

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

export const STATUS_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Status" },
  { value: "pending_approval", label: "⏳ Menunggu Persetujuan" },
  { value: "registered", label: "✅ Disetujui" },
  { value: "cancelled", label: "❌ Dibatalkan" },
  { value: "rejected", label: "🚫 Ditolak" },
];

export const CAN_EDIT_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Akses Edit" },
  { value: "true", label: "🔓 Diizinkan Edit" },
  { value: "false", label: "🔒 Tidak Diizinkan" },
];

export const GENDER_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Gender" },
  { value: "male", label: "♂️ Laki-laki" },
  { value: "female", label: "♀️ Perempuan" },
];

export const PASSPORT_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Passport" },
  { value: "approved", label: "✅ Disetujui" },
  { value: "pending", label: "⏳ Menunggu" },
  { value: "submitted", label: "📤 Submitted" },
  { value: "received", label: "📥 Diterima" },
];

export const PAYMENT_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Pembayaran" },
  { value: "fully_paid", label: "💰 Lunas" },
  { value: "dp_paid", label: "💳 DP Dibayar" },
  { value: "pending", label: "⏳ Pending" },
  { value: "cancelled", label: "❌ Dibatalkan" },
];

export const CHECKIN_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Check-in" },
  { value: "true", label: "✅ Sudah Check-in" },
  { value: "false", label: "⏳ Belum Check-in" },
];

export const VISA_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Status Visa" },
  { value: "form_filled", label: "📄 Pengisian Formulir" },
  { value: "payment_confirmed", label: "💰 Konfirmasi Pembayaran" },
  { value: "doc_verified", label: "🔍 Verifikasi Dokumen" },
  { value: "data_inputted", label: "⌨️ Input Data ke Sistem" },
  { value: "visa_processing", label: "⚡ Proses Pengajuan Visa" },
  { value: "visa_issued", label: "✅ Visa Telah Terbit" },
];

export const VISA_PAYMENT_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Pembayaran" },
  { value: "fully_paid", label: "💰 Lunas" },
  { value: "pending", label: "⏳ Pending" },
];

export const ORDERING_OPTIONS: FilterOption[] = [
  { value: "", label: "Default" },
  { value: "-created_at", label: "Terbaru" },
  { value: "created_at", label: "Terlama" },
  { value: "full_name", label: "Nama A-Z" },
  { value: "-full_name", label: "Nama Z-A" },
  { value: "invoice__status", label: "Status Bayar A-Z" },
  { value: "-invoice__status", label: "Status Bayar Z-A" },
];


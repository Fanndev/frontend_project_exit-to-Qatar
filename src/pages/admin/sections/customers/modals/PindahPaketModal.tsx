import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Bus,
  AlertTriangle,
  Luggage,
  Calendar,
  Search,
  X,
  Check,
  CheckCircle2,
  ArrowRightLeft,
  Loader2,
} from "lucide-react";
import { toast } from "react-toastify";
import api from "../../../../../services/axios";
import type { Customer } from "../../../../../types/customer";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "../../../../../components/ui/dialog";
import { Button } from "../../../../../components/ui/button";
import { isBusPackage, extractBatchNumber, sortBusPackages, formatPaketDate } from "../utils/packageHelpers";

export interface PindahPaketModalProps {
  item: Customer;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}

export function PindahPaketModal({
  item,
  open,
  onOpenChange,
  onDone,
}: PindahPaketModalProps) {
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

  const currentPkgName = item.package?.name ?? (item as any).package_name ?? "-";
  const currentDepartureDate = item.package?.departure_date ?? item.departure_date;
  const isInvoiceRestricted =
    item.invoice?.status === "fully_paid" ||
    item.invoice?.status === "cancelled" ||
    (item as any).invoice_status === "fully_paid" ||
    (item as any).invoice_status === "cancelled";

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

  const displayedPackages = useMemo(() => {
    let result = [...packages];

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

    if (filterMonth !== "all") {
      result = result.filter((p) => {
        if (!p.departure_date) return false;
        return String(p.departure_date).substring(0, 7) === filterMonth;
      });
    }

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

        <div className="p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          <div className="flex items-start gap-2.5 text-xs text-amber-800 bg-amber-50/90 border border-amber-200 px-3.5 py-2.5 rounded-xl">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span>Perpindahan hanya diperbolehkan jika invoice belum <strong>fully paid</strong> atau <strong>cancelled</strong>. Alokasi bus dan nomor kursi pada paket lama akan dilepaskan secara otomatis.</span>
            </div>
          </div>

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

            <div className="bg-slate-50/80 p-3 rounded-2xl border border-slate-200 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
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

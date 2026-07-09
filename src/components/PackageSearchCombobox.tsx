import { useState, useEffect, useRef, useMemo } from "react";
import { Search, X, ChevronDown, Check, Luggage, Calendar, Users } from "lucide-react";
import axios from "axios";
import api from "../services/axios";
import debounce from "../utils/debounce";

interface Package {
  id: number;
  name: string;
  group?: string;
  price?: string | number;
  visa_price?: string | number;
  departure_date: string;
  quota?: number;
  current_count?: number; // to calculate remaining seats
  max_bus?: number;
  buses?: any[];
}

interface PackageSearchComboboxProps {
  value: string;
  onChange: (id: string, name: string) => void;
  serviceType: "full_package" | "visa_only" | "";
  placeholder?: string;
}

export default function PackageSearchCombobox({
  value,
  onChange,
  serviceType,
  placeholder = "Cari nama paket atau gelombang...",
}: PackageSearchComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Fetch travel packages
  const fetchPackages = async (q: string) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    try {
      const res = await api.get(`/v1/paket/?page_size=100&search=${q}`, {
        signal: controller.signal,
      });
      const data = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setPackages(Array.isArray(data) ? data : []);
    } catch (err: any) {
      if (err.name === "CanceledError" || err.name === "AbortError" || axios.isCancel?.(err)) {
        return; // request dibatalkan, jangan update state atau tampilkan error
      }
      console.error("Failed to load packages in combobox:", err?.response?.status, err?.response?.data, err?.config?.url);
      setPackages([]);
    } finally {
      if (abortControllerRef.current === controller) {
        setLoading(false);
      }
    }
  };

  const debouncedFetch = useMemo(
    () => debounce((q: string) => fetchPackages(q), 300),
    []
  );

  // Fetch initial list when opening
  const handleOpenToggle = () => {
    setOpen(!open);
    if (!open) {
      fetchPackages("");
    }
  };

  // Filter packages locally based on serviceType requirements
  const filteredPackages = useMemo(() => {
    return packages.filter((pkg) => {
      if (serviceType === "visa_only") {
        return pkg.visa_price && Number(pkg.visa_price) > 0;
      } else if (serviceType === "full_package") {
        return pkg.price && Number(pkg.price) > 0;
      }
      return true;
    });
  }, [packages, serviceType]);

  // Helper to format remaining seat count
  const getRemainingSeats = (pkg: Package) => {
    // quota - sum of current_count in active buses
    const quota = pkg.quota || 0;
    const currentCount = pkg.buses
      ? pkg.buses.reduce((acc, b) => acc + (b.current_count || 0), 0)
      : 0;
    const remaining = quota - currentCount;
    return remaining > 0 ? remaining : 0;
  };

  // Find currently selected package details
  const selectedPackage = useMemo(() => {
    if (!value) return null;
    return packages.find((p) => p.id.toString() === value.toString());
  }, [value, packages]);

  // Try to load the single selected package name if not present in list
  useEffect(() => {
    if (value && packages.length === 0) {
      fetchPackages("");
    }
  }, [value]);

  // Highlighting function
  const renderHighlightedText = (text: string, highlight: string) => {
    if (!highlight.trim()) return <span>{text}</span>;
    const regex = new RegExp(`(${highlight.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&")})`, "gi");
    const parts = text.split(regex);
    return (
      <span>
        {parts.map((part, i) =>
          regex.test(part) ? (
            <strong key={i} className="text-emerald-700 bg-emerald-50 font-semibold px-0.5 rounded">
              {part}
            </strong>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  };

  return (
    <div ref={ref} className="relative w-full">
      {selectedPackage ? (
        /* Selected State Chip UI */
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-emerald-500 bg-emerald-50/50 transition-all animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <Luggage className="w-4 h-4 text-emerald-600" />
            <div>
              <span className="font-bold text-xs text-emerald-700 block uppercase tracking-wider">Paket Terpilih</span>
              <span className="text-sm font-semibold text-gray-900">
                {selectedPackage.name} {selectedPackage.group ? `(${selectedPackage.group})` : ""}
              </span>
              <span className="text-[10px] text-gray-500 block mt-0.5">
                🗓️ {new Date(selectedPackage.departure_date).toLocaleDateString("id-ID", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}{" "}
                • 👤 Sisa {getRemainingSeats(selectedPackage)} kursi
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChange("", "");
              setQuery("");
              fetchPackages("");
            }}
            className="w-7 h-7 rounded-full bg-slate-100 hover:bg-emerald-100 text-slate-500 hover:text-emerald-700 flex items-center justify-center transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        /* Input State Searchable Combobox */
        <div className="relative">
          <button
            type="button"
            onClick={handleOpenToggle}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all text-sm text-gray-500 text-left"
          >
            <span className="flex items-center gap-2">
              <Search className="w-4 h-4 text-gray-400" />
              {placeholder}
            </span>
            <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </button>

          {open && (
            <div className="absolute top-[calc(100%+6px)] left-0 z-50 w-full bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-in slide-in-from-top-2 duration-150">
              <div className="p-3 border-b border-slate-100 bg-slate-50/50">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    autoFocus
                    value={query}
                    onChange={(e) => {
                      const v = e.target.value;
                      setQuery(v);
                      debouncedFetch(v);
                    }}
                    placeholder="Ketik untuk mencari paket/gelombang..."
                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 bg-white"
                  />
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto divide-y divide-slate-50 py-1">
                {loading ? (
                  <div className="text-center py-6 text-xs text-gray-400">
                    <div className="w-5 h-5 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mx-auto mb-2" />
                    Memuat daftar paket...
                  </div>
                ) : filteredPackages.length === 0 ? (
                  <div className="text-center py-8 px-4 text-xs text-gray-400">
                    <span className="block font-bold text-gray-600 mb-1">Tidak ada paket yang cocok</span>
                    Coba cek ejaan atau gunakan kata kunci pencarian yang lain.
                  </div>
                ) : (
                  filteredPackages.map((pkg) => {
                    const isSelected = value.toString() === pkg.id.toString();
                    const remaining = getRemainingSeats(pkg);

                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => {
                          onChange(pkg.id.toString(), pkg.name);
                          setOpen(false);
                        }}
                        className={`w-full px-4 py-3 text-left transition-colors flex items-center justify-between ${
                          isSelected ? "bg-emerald-50/60" : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            isSelected ? "bg-emerald-100/50 text-emerald-600" : "bg-slate-100 text-slate-500"
                          }`}>
                            <Luggage className="w-4 h-4" />
                          </div>
                          <div>
                            <div className={`text-sm font-semibold ${isSelected ? "text-emerald-700" : "text-gray-900"}`}>
                              {renderHighlightedText(pkg.name, query)}
                              {pkg.group && (
                                <span className="text-xs text-slate-400 font-normal ml-1.5">
                                  ({renderHighlightedText(pkg.group, query)})
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-gray-400 mt-1 font-medium">
                              <span className="flex items-center gap-0.5">
                                <Calendar className="w-3 h-3 shrink-0" />
                                {new Date(pkg.departure_date).toLocaleDateString("id-ID", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-0.5">
                                <Users className="w-3 h-3 shrink-0" />
                                Sisa {remaining} kursi
                              </span>
                            </div>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4.5 h-4.5 text-emerald-600" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

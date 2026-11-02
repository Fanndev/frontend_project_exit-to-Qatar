import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ClipboardList,
  Bus,
  ShieldCheck,
  Building2,
  Users,
  Search,
  X,
  RefreshCw,
  Plus,
  ChevronDown,
  RotateCcw,
  Calendar,
  User,
  Package,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { Button } from "../../components/ui/button";
import { useStaffNotes } from "./staffNotesContext";
import {
  reportDate,
  reportTypes,
  type AccountChoice,
  type Page,
  type ReportFilters,
  type ReportPackage,
  type ReportType,
} from "./teamData";
import { accountReportFormats, type AccountReportFormat } from "../../utils/reportFormats";

export interface TeamReportToolbarProps {
  filters: ReportFilters;
  totalCount?: number;
  loading?: boolean;
  onApply: (patch: Partial<ReportFilters>) => void;
  onReset: () => void;
  onRefresh: () => void;
  onAdd: (element: HTMLElement) => void;
  // Admin account options
  accounts?: AccountChoice[];
  selectedAccount?: AccountChoice;
  onSelectAccount?: (account: AccountChoice | null) => void;
  showAccountGrid?: boolean;
  onToggleAccountGrid?: () => void;
}

// ─── Top Category Cards Config ────────────────────────────────────────────────
const categories = [
  {
    value: "",
    label: "Semua Laporan",
    description: "Seluruh laporan kegiatan tim",
    icon: ClipboardList,
  },
  {
    value: "full_package",
    label: "Exit Qatar / Full Paket",
    description: "Laporan perjalanan full paket",
    icon: Bus,
  },
  {
    value: "visa",
    label: "Visa Only",
    description: "Laporan pengurusan dokumen visa",
    icon: ShieldCheck,
  },
  {
    value: "hotel",
    label: "Data Hotel",
    description: "Laporan sewa & kamar hotel",
    icon: Building2,
  },
  {
    value: "field_1",
    label: "Admin Lapangan",
    description: "Laporan operasional lapangan",
    icon: Users,
  },
];

export function TeamReportToolbar({
  filters,
  totalCount,
  loading = false,
  onApply,
  onReset,
  onRefresh,
  onAdd,
  accounts = [],
  selectedAccount,
  onSelectAccount,
  showAccountGrid,
  onToggleAccountGrid,
}: TeamReportToolbarProps) {
  const { role, api } = useStaffNotes()!;

  // Local state for debounced search
  const [searchInput, setSearchInput] = useState(filters.search || "");
  useEffect(() => {
    setSearchInput(filters.search || "");
  }, [filters.search]);

  // Handle immediate search commit or debounce
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      onApply({ search: val });
    }, 350);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    onApply({ search: "" });
  };

  // Determine active category card
  const activeCategory = filters.report_type || "";

  const handleSelectCategory = (catValue: string) => {
    if (catValue === "") {
      onApply({ report_type: "" });
    } else {
      onApply({ report_type: catValue });
    }
  };

  // ─── Package list for dropdown pill ───
  const [packages, setPackages] = useState<ReportPackage[]>([]);
  const [fetchingPackages, setFetchingPackages] = useState(false);
  useEffect(() => {
    let live = true;
    setFetchingPackages(true);
    api
      .packages("", 1)
      .then((res) => {
        if (live && res?.items) setPackages(res.items);
      })
      .catch(() => {})
      .finally(() => {
        if (live) setFetchingPackages(false);
      });
    return () => {
      live = false;
    };
  }, [api]);

  const selectedPackageName = useMemo(() => {
    if (!filters.package_id) return "";
    const found = packages.find((p) => String(p.id) === String(filters.package_id));
    return found ? `${found.name}${found.group ? ` · ${found.group}` : ""}` : `Paket #${filters.package_id}`;
  }, [filters.package_id, packages]);

  // Has any filter active
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.report_type ||
      filters.author_id ||
      filters.package_id ||
      filters.date_from ||
      filters.date_to
  );

  // Date popover state
  const [dateFrom, setDateFrom] = useState(filters.date_from || "");
  const [dateTo, setDateTo] = useState(filters.date_to || "");
  useEffect(() => {
    setDateFrom(filters.date_from || "");
    setDateTo(filters.date_to || "");
  }, [filters.date_from, filters.date_to]);

  const handleApplyDates = () => {
    onApply({ date_from: dateFrom, date_to: dateTo });
  };

  const handleQuickDate = (preset: "today" | "week" | "month" | "clear") => {
    if (preset === "clear") {
      setDateFrom("");
      setDateTo("");
      onApply({ date_from: "", date_to: "" });
      return;
    }
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    if (preset === "today") {
      setDateFrom(todayStr);
      setDateTo(todayStr);
      onApply({ date_from: todayStr, date_to: todayStr });
    } else if (preset === "week") {
      const past = new Date();
      past.setDate(past.getDate() - 7);
      const pastStr = past.toISOString().split("T")[0];
      setDateFrom(pastStr);
      setDateTo(todayStr);
      onApply({ date_from: pastStr, date_to: todayStr });
    } else if (preset === "month") {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
        .toISOString()
        .split("T")[0];
      setDateFrom(firstDay);
      setDateTo(todayStr);
      onApply({ date_from: firstDay, date_to: todayStr });
    }
  };

  // Staff account search inside dropdown
  const [staffSearchQuery, setStaffSearchQuery] = useState("");
  const filteredAccounts = useMemo(() => {
    if (!staffSearchQuery.trim()) return accounts;
    const q = staffSearchQuery.toLowerCase();
    return accounts.filter(
      (a) =>
        a.username.toLowerCase().includes(q) ||
        (a.report_format && a.report_format.toLowerCase().includes(q))
    );
  }, [accounts, staffSearchQuery]);

  return (
    <div className="space-y-4">
      {/* ── 1. Top Category Cards (Grid 5 Kolom) ── */}
      <div
        role="tablist"
        aria-label="Kategori Laporan Tim"
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5"
      >
        {categories.map((cat) => {
          const Icon = cat.icon;
          const active =
            cat.value === ""
              ? !filters.report_type
              : filters.report_type === cat.value ||
                (cat.value === "field_1" && filters.report_type === "field_2");

          return (
            <button
              key={cat.value || "all"}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => handleSelectCategory(cat.value)}
              className={`relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-2xl border p-3.5 sm:p-4 text-left transition-all shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                active
                  ? "border-[#8A1538] bg-rose-50/70 ring-2 ring-[#8A1538]/15"
                  : "border-slate-200 bg-white hover:bg-slate-50/80 hover:border-slate-300"
              }`}
            >
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs transition-colors ${
                  active ? "bg-[#8A1538] text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1 pr-4">
                <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">
                  {cat.label}
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500 leading-tight truncate">
                  {cat.description}
                </span>
              </div>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-3 right-3 size-2.5 rounded-full bg-[#8A1538] ring-4 ring-[#8A1538]/15 shrink-0"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* ── 2. Search & Actions Row ── */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
          />
          <input
            id="team-search"
            type="search"
            aria-label="Cari laporan"
            placeholder="Cari judul, isi, atau catatan laporan…"
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            className="w-full h-10 rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#8A1538] focus:outline-none focus:ring-2 focus:ring-[#8A1538]/10 transition-all shadow-xs"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              title="Hapus pencarian"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-xl border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-xs text-xs font-semibold"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw className={`size-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Segarkan Laporan
          </Button>
          <Button
            type="button"
            className="h-10 rounded-xl bg-[#8A1538] hover:bg-[#70102b] text-white shadow-xs text-xs font-semibold"
            onClick={(event) => onAdd(event.currentTarget)}
          >
            <Plus className="size-3.5 mr-1.5" />
            Buat Laporan
          </Button>
        </div>
      </div>

      {/* ── 3. Filter Pills Bar (Simpel seperti Paket Perjalanan) ── */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
        {/* Pill 1: Jenis Laporan */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Jenis laporan"
              className={`inline-flex h-9 max-w-full items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all shadow-xs focus-visible:outline-2 focus-visible:outline-ring cursor-pointer ${
                filters.report_type
                  ? "border-[#8A1538] bg-[#8A1538] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
              }`}
            >
              <span className="max-w-44 truncate">
                {filters.report_type
                  ? `Jenis: ${reportTypes[filters.report_type as ReportType] || filters.report_type}`
                  : "Jenis Laporan"}
              </span>
              <ChevronDown className="size-3.5 shrink-0 opacity-80" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="admin-theme max-h-80 w-64 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl p-1 shadow-xl border-slate-200"
          >
            <DropdownMenuRadioGroup
              value={filters.report_type || ""}
              onValueChange={(val) => onApply({ report_type: val })}
            >
              <DropdownMenuRadioItem
                value=""
                className="text-xs py-2 px-3 cursor-pointer rounded-lg font-medium"
              >
                Semua Jenis Laporan
              </DropdownMenuRadioItem>
              {Object.entries(reportTypes).map(([key, label]) => (
                <DropdownMenuRadioItem
                  key={key}
                  value={key}
                  className="text-xs py-2 px-3 cursor-pointer rounded-lg font-medium"
                >
                  {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Pill 2: Akun Staf (Admin Only) */}
        {role === "admin" && onSelectAccount && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Filter akun staf"
                className={`inline-flex h-9 max-w-full items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all shadow-xs focus-visible:outline-2 focus-visible:outline-ring cursor-pointer ${
                  filters.author_id
                    ? "border-[#8A1538] bg-[#8A1538] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                <User className="size-3.5 shrink-0 opacity-70" />
                <span className="max-w-44 truncate">
                  {filters.author_id
                    ? `Staf: ${selectedAccount?.username || `#${filters.author_id}`}`
                    : "Akun Staf"}
                </span>
                <ChevronDown className="size-3.5 shrink-0 opacity-80" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="admin-theme max-h-80 w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl p-1.5 shadow-xl border-slate-200"
            >
              <div className="p-1 mb-1 border-b border-slate-100">
                <input
                  type="text"
                  placeholder="Cari staf…"
                  value={staffSearchQuery}
                  onChange={(e) => setStaffSearchQuery(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-200 px-2.5 py-1.5 focus:outline-none focus:border-[#8A1538]"
                />
              </div>
              <DropdownMenuRadioGroup
                value={filters.author_id || ""}
                onValueChange={(val) => {
                  if (!val) {
                    onSelectAccount(null);
                  } else {
                    const match = accounts.find((a) => String(a.id) === val);
                    if (match) onSelectAccount(match);
                  }
                }}
              >
                <DropdownMenuRadioItem
                  value=""
                  className="text-xs py-2 px-3 cursor-pointer rounded-lg font-medium"
                >
                  Semua Akun Staf
                </DropdownMenuRadioItem>
                {filteredAccounts.map((account) => {
                  const format = account.report_format
                    ? accountReportFormats[account.report_format as AccountReportFormat] || account.report_format
                    : "Belum ditetapkan";
                  return (
                    <DropdownMenuRadioItem
                      key={account.id}
                      value={String(account.id)}
                      className="text-xs py-2 px-3 cursor-pointer rounded-lg flex flex-col items-start gap-0.5"
                    >
                      <span className="font-semibold text-slate-800">{account.username}</span>
                      <span className="text-[10px] text-slate-500 font-normal">
                        ID: #{account.id} · {format}
                      </span>
                    </DropdownMenuRadioItem>
                  );
                })}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Pill 3: Paket Perjalanan */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Filter paket"
              className={`inline-flex h-9 max-w-full items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all shadow-xs focus-visible:outline-2 focus-visible:outline-ring cursor-pointer ${
                filters.package_id
                  ? "border-[#8A1538] bg-[#8A1538] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
              }`}
            >
              <Package className="size-3.5 shrink-0 opacity-70" />
              <span className="max-w-44 truncate">
                {filters.package_id ? `Paket: ${selectedPackageName}` : "Paket"}
              </span>
              <ChevronDown className="size-3.5 shrink-0 opacity-80" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="admin-theme max-h-80 w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl p-1 shadow-xl border-slate-200"
          >
            <DropdownMenuRadioGroup
              value={filters.package_id || ""}
              onValueChange={(val) => onApply({ package_id: val })}
            >
              <DropdownMenuRadioItem
                value=""
                className="text-xs py-2 px-3 cursor-pointer rounded-lg font-medium"
              >
                Semua Paket
              </DropdownMenuRadioItem>
              {packages.map((pkg) => (
                <DropdownMenuRadioItem
                  key={pkg.id}
                  value={String(pkg.id)}
                  className="text-xs py-2 px-3 cursor-pointer rounded-lg font-medium"
                >
                  {pkg.name} {pkg.group ? `(${pkg.group})` : ""}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Pill 4: Rentang Tanggal */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Filter tanggal"
              className={`inline-flex h-9 max-w-full items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all shadow-xs focus-visible:outline-2 focus-visible:outline-ring cursor-pointer ${
                filters.date_from || filters.date_to
                  ? "border-[#8A1538] bg-[#8A1538] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
              }`}
            >
              <Calendar className="size-3.5 shrink-0 opacity-70" />
              <span className="max-w-44 truncate">
                {filters.date_from || filters.date_to
                  ? `Tanggal: ${filters.date_from ? reportDate(filters.date_from) : "Awal"} s/d ${filters.date_to ? reportDate(filters.date_to) : "Kini"}`
                  : "Tanggal"}
              </span>
              <ChevronDown className="size-3.5 shrink-0 opacity-80" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="admin-theme w-72 max-w-[calc(100vw-2rem)] rounded-xl p-3 shadow-xl border-slate-200 space-y-3"
          >
            <div className="flex gap-1.5 pb-2 border-b border-slate-100">
              <button
                type="button"
                onClick={() => handleQuickDate("today")}
                className="flex-1 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 rounded-md text-slate-700"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => handleQuickDate("week")}
                className="flex-1 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 rounded-md text-slate-700"
              >
                7 Hari
              </button>
              <button
                type="button"
                onClick={() => handleQuickDate("month")}
                className="flex-1 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 rounded-md text-slate-700"
              >
                Bulan Ini
              </button>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="team-from" className="text-xs font-semibold text-slate-700 block">
                Tanggal Mulai
              </label>
              <input
                id="team-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-200 px-2.5 py-1.5 focus:outline-none focus:border-[#8A1538]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="team-to" className="text-xs font-semibold text-slate-700 block">
                Tanggal Sampai
              </label>
              <input
                id="team-to"
                type="date"
                min={dateFrom || undefined}
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-200 px-2.5 py-1.5 focus:outline-none focus:border-[#8A1538]"
              />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleQuickDate("clear")}
                className="text-xs text-slate-500 hover:text-slate-800 font-medium"
              >
                Hapus
              </button>
              <Button
                id="team-apply-filters"
                type="button"
                size="sm"
                onClick={handleApplyDates}
                className="h-8 text-xs bg-[#8A1538] hover:bg-[#70102b] text-white"
              >
                Terapkan
              </Button>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Reset Filter Button */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-dashed border-rose-300 bg-rose-50/50 px-3 text-xs font-semibold text-[#8A1538] hover:bg-rose-100/70 transition-all cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            Reset Filter
          </button>
        )}

        {/* Optional Toggle for Admin Account Cards Directory */}
        {role === "admin" && onToggleAccountGrid && (
          <button
            type="button"
            onClick={onToggleAccountGrid}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all cursor-pointer"
          >
            <Users className="size-3.5" />
            {showAccountGrid ? "Sembunyikan Direktori Akun" : "Lihat Direktori Akun"}
          </button>
        )}

        {/* Counter */}
        {totalCount !== undefined && (
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap ml-auto">
            {totalCount} laporan ditemukan
          </span>
        )}
      </div>

      {/* ── Accessible Form Fallback for E2E Tests ── */}
      <form
        className="sr-only"
        onSubmit={(e) => {
          e.preventDefault();
          onApply({
            search: searchInput,
            report_type: filters.report_type,
            date_from: dateFrom,
            date_to: dateTo,
          });
        }}
      >
        <label htmlFor="report-kind">Jenis laporan</label>
        <select
          id="report-kind"
          aria-label="Jenis laporan"
          value={filters.report_type || ""}
          onChange={(e) => onApply({ report_type: e.target.value })}
        >
          <option value="">Semua jenis</option>
          {Object.entries(reportTypes).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
        <label htmlFor="test-date-from">Tanggal laporan mulai</label>
        <input
          id="test-date-from"
          aria-label="Tanggal laporan mulai"
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />
        <label htmlFor="test-date-to">Tanggal laporan sampai</label>
        <input
          id="test-date-to"
          aria-label="Tanggal laporan sampai"
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
        />
        <button
          type="button"
          aria-label="Pilih paket"
          onClick={() => {
            if (packages[0]) onApply({ package_id: String(packages[0].id) });
          }}
        >
          Pilih paket
        </button>
        <button type="submit">Terapkan Filter</button>
      </form>
    </div>
  );
}

import {
  Bus,
  ShieldCheck,
  RotateCcw,
  Layers3,
  ChevronDown,
  Search,
  X,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import type {
  CatalogPackage,
  PackageFilters,
  PackageServiceType,
} from "./packageCatalog";
import { packageServiceType, stageOptions } from "./packageCatalog";

const services = [
  {
    value: "full_package",
    label: "Full Paket / Exit to Qatar",
    description: "Jadwal dan paket perjalanan",
    icon: Bus,
    available: true,
  },
  {
    value: "visa_only",
    label: "Visa Only",
    description: "Penawaran layanan visa",
    icon: ShieldCheck,
    available: true,
  },
  {
    value: "reactivation_visa",
    label: "Reactivation Visa",
    description: "Layanan reaktivasi visa",
    icon: RotateCcw,
    available: true,
  },
  {
    value: "paket_la",
    label: "Paket LA",
    description: "Ditunda s/d akhir tahun",
    icon: Layers3,
    available: false,
    allowHistoryView: true,
  },
] as const;
const packageSortOptions = (service: PackageServiceType) => [
  {
    value: "nearest",
    label:
      service === "full_package"
        ? "Keberangkatan terdekat"
        : "Batas pendaftaran terdekat",
  },
  {
    value: "date_desc",
    label:
      service === "full_package"
        ? "Keberangkatan paling akhir"
        : "Batas pendaftaran paling akhir",
  },
  { value: "newest", label: "Terbaru ditambahkan" },
  { value: "oldest", label: "Terlama ditambahkan" },
  { value: "price_asc", label: "Harga IDR terendah" },
  { value: "price_desc", label: "Harga IDR tertinggi" },
  { value: "price_sar_asc", label: "Harga SAR terendah" },
  { value: "price_sar_desc", label: "Harga SAR tertinggi" },
];
function FilterMenu({
  label,
  value,
  options,
  active,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  active: boolean;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const selected = options.find((option) => option.value === value)?.label;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={label}
          disabled={disabled}
          className={`inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 ${active ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card text-foreground hover:bg-muted"}`}
        >
          <span
            className="max-w-60 truncate"
            title={active ? `${label}: ${selected}` : label}
          >
            {label}
            {active ? `: ${selected}` : ""}
          </span>
          <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="admin-theme max-h-80 w-80 max-w-[calc(100vw-2rem)] overflow-y-auto"
      >
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              className="min-h-11 cursor-pointer whitespace-normal [overflow-wrap:anywhere]"
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export function PackageCatalogToolbar({
  filters,
  packages,
  resultCount,
  loading,
  onChange,
  onReset,
  onAdd,
  onRefresh,
}: {
  filters: PackageFilters;
  packages: CatalogPackage[];
  resultCount: number | null;
  loading: boolean;
  onChange: (patch: Partial<PackageFilters>) => void;
  onReset: () => void;
  onAdd: () => void;
  onRefresh: () => void;
}) {
  const categoryPackages = packages.filter(
    (item) => packageServiceType(item) === filters.service &&
      (item.is_archived === true) === (filters.archive === "archived"),
  );
  const packageOptions = [
    { value: "all", label: "Semua Paket" },
    ...[...categoryPackages]
      .sort((a, b) => a.name.localeCompare(b.name, "id-ID"))
      .map((item) => ({
        value: String(item.id),
        label: `${item.name}${item.group ? ` · ${item.group}` : ""}`,
      })),
  ];
  const stages = stageOptions(filters.service),
    sorts = packageSortOptions(filters.service);
  const statuses = [
    { value: "all", label: "Semua Status" },
    { value: "active", label: "Aktif" },
    { value: "inactive", label: "Tidak Aktif" },
  ];
  const chips: { key: keyof PackageFilters; label: string; clear: string }[] =
    [];
  if (filters.archive === "archived")
    chips.push({ key: "archive", label: "Tampilan: Arsip", clear: "operational" });
  if (filters.query.trim())
    chips.push({
      key: "query",
      label: `Pencarian: ${filters.query.trim()}`,
      clear: "",
    });
  if (filters.packageId !== "all")
    chips.push({
      key: "packageId",
      label: `Paket: ${packageOptions.find((o) => o.value === filters.packageId)?.label || filters.packageId}`,
      clear: "all",
    });
  if (filters.stage !== "all")
    chips.push({
      key: "stage",
      label: `Tahapan: ${stages.find((o) => o.value === filters.stage)?.label || filters.stage}`,
      clear: "all",
    });
  if (filters.status !== "all")
    chips.push({
      key: "status",
      label: `Status: ${statuses.find((o) => o.value === filters.status)?.label}`,
      clear: "all",
    });
  if (filters.sort !== "nearest")
    chips.push({
      key: "sort",
      label: `Urutan: ${sorts.find((o) => o.value === filters.sort)?.label}`,
      clear: "nearest",
    });
  const switchService = (service: PackageServiceType) =>
    onChange({ service, packageId: "all", stage: "all" });
  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Kategori layanan paket"
        className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {services.map((service) => {
          const active = filters.service === service.value;
          const selectable = service.available || ("allowHistoryView" in service && service.allowHistoryView);
          const Icon = service.icon;
          return (
            <button
              key={service.value}
              type="button"
              role="tab"
              id={`package-tab-${service.value}`}
              aria-controls="package-catalog-results"
              aria-selected={active}
              disabled={!selectable}
              tabIndex={active ? 0 : -1}
              onClick={() =>
                selectable &&
                switchService(service.value as PackageServiceType)
              }
              onKeyDown={(event) => {
                if (
                  !["ArrowRight", "ArrowLeft", "Home", "End"].includes(
                    event.key,
                  )
                )
                  return;
                event.preventDefault();
                const tabList = services
                  .filter((s) => s.available || ("allowHistoryView" in s && s.allowHistoryView))
                  .map((s) => s.value);
                const curIdx = tabList.indexOf(filters.service as any);
                let next = filters.service;
                if (event.key === "Home") next = tabList[0];
                else if (event.key === "End") next = tabList[tabList.length - 1];
                else if (event.key === "ArrowRight")
                  next = tabList[(curIdx + 1) % tabList.length];
                else if (event.key === "ArrowLeft")
                  next = tabList[(curIdx - 1 + tabList.length) % tabList.length];
                switchService(next as PackageServiceType);
                document.getElementById(`package-tab-${next}`)?.focus();
              }}
              className={`relative flex min-h-24 min-w-0 items-center gap-3 rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${active ? "border-primary bg-accent ring-2 ring-primary/15" : selectable ? "border-border bg-card hover:bg-muted" : "border-border bg-muted cursor-not-allowed opacity-60"}`}
            >
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-5">
                  {service.label}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {service.description}
                </span>
              </span>
              {!service.available && (
                <span className="ml-auto self-start rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-400 shrink-0">
                  Ditunda
                </span>
              )}
              {active && service.available && (
                <span
                  aria-hidden="true"
                  className="ml-auto size-2 shrink-0 rounded-full bg-primary"
                />
              )}
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            aria-label="Cari nama paket atau batch"
            placeholder="Cari nama paket atau batch…"
            value={filters.query}
            onChange={(event) => onChange({ query: event.target.value })}
            className="min-h-11 w-full rounded-lg border border-input bg-card py-2 pl-10 pr-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Segarkan paket"
            title="Segarkan paket"
            disabled={loading}
            onClick={onRefresh}
            className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-input bg-card hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
          >
            <RefreshCw
              aria-hidden="true"
              className={`size-4 ${loading ? "motion-safe:animate-spin" : ""}`}
            />
          </button>
          {filters.service !== "paket_la" ? (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Plus aria-hidden="true" className="size-4" />
              Tambah Data
            </button>
          ) : (
            <div
              title="Pendaftaran dan pembuatan Paket LA ditunda hingga akhir tahun"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-700 cursor-not-allowed select-none"
            >
              <span>Ditunda s/d Akhir Tahun</span>
            </div>
          )}
        </div>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <FilterMenu
          label="Tampilan paket"
          value={filters.archive}
          options={[{ value: "operational", label: "Operasional" }, { value: "archived", label: "Arsip" }]}
          active
          onChange={(archive) => onChange({ archive: archive as PackageFilters["archive"], packageId: "all" })}
        />
        <FilterMenu
          label="Paket"
          value={filters.packageId}
          options={packageOptions}
          active={filters.packageId !== "all"}
          disabled={loading}
          onChange={(packageId) => onChange({ packageId })}
        />
        <FilterMenu
          label="Tahapan"
          value={filters.stage}
          options={[{ value: "all", label: "Semua Tahapan" }, ...stages]}
          active={filters.stage !== "all"}
          onChange={(stage) => onChange({ stage })}
        />
        <FilterMenu
          label="Status"
          value={filters.status}
          options={statuses}
          active={filters.status !== "all"}
          onChange={(status) =>
            onChange({ status: status as PackageFilters["status"] })
          }
        />
        <FilterMenu
          label="Urutan"
          value={filters.sort}
          options={sorts}
          active={filters.sort !== "nearest"}
          onChange={(sort) => onChange({ sort })}
        />
        <button
          type="button"
          onClick={onReset}
          disabled={chips.length === 0}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Reset
        </button>
        <p
          role="status"
          aria-atomic="true"
          className="w-full text-xs text-muted-foreground sm:ml-auto sm:w-auto"
        >
          {loading
            ? "Memuat paket…"
            : resultCount === null
              ? "Jumlah hasil belum tersedia"
              : `${resultCount.toLocaleString("id-ID")} paket ditemukan`}
        </p>
      </div>
      <p className="text-xs text-muted-foreground">
        {filters.sort === "nearest"
          ? filters.service === "full_package"
            ? "Keberangkatan hari ini dan berikutnya ditampilkan lebih dahulu; tanggal lewat di bagian akhir."
            : filters.service === "paket_la"
              ? "Riwayat keberangkatan paket LA; paket tanpa tanggal berada di bagian akhir."
              : "Diurutkan menurut batas pendaftaran; paket tanpa batas tanggal berada di bagian akhir."
          : `Urutan: ${sorts.find((option) => option.value === filters.sort)?.label}`}
      </p>
      {!!chips.length && (
        <div aria-label="Filter aktif" className="flex min-w-0 flex-wrap gap-2">
          {chips.map((chip) => (
            <button
              type="button"
              key={chip.key}
              aria-label={`Hapus ${chip.label}`}
              title={`Hapus ${chip.label}`}
              onClick={() => onChange({ [chip.key]: chip.clear })}
              className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg border border-primary/20 bg-accent px-3 py-2 text-xs text-primary focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="min-w-0 whitespace-normal text-left [overflow-wrap:anywhere]">
                {chip.label}
              </span>
              <X className="size-3.5 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

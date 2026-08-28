import AdminLayout from "../../../../layouts/AdminLayout";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../../components/ui/dialog";
import { useShallow } from "zustand/shallow";
import { useEffect, useState, useCallback } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { toast } from "react-toastify";
import { MyTable } from "../../../../components/MyTable";
import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import {
  Bus,
  CircleX,
  Eye,
  Pencil,
  Search,
  ArrowLeft,
  Users,
  ChevronDown,
  X,
  Trash2,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import useBusStore from "../../../../stores/busStore";
import useServiceStore from "../../../../stores/serviceStore";
import type { Bus as BusType } from "../../../../types/bus";
import api from "../../../../services/axios";

// ─── Status Badge ─────────────────────────────────────────────────────────────

function BusStatusBadge({ status }: { status: string }) {
  const isActive = status === "active";
  return (
    <span
      className={[
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap",
        isActive
          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
          : "bg-red-100 text-red-700 border border-red-300",
      ].join(" ")}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-red-500"}`}
      />
      {isActive ? "Aktif" : "Dibatalkan"}
    </span>
  );
}

// ─── Capacity Bar ─────────────────────────────────────────────────────────────

function CapacityBar({
  current,
  capacity,
}: {
  current: number;
  capacity: number;
}) {
  const pct = Math.min((current / capacity) * 100, 100);
  const color =
    pct >= 100 ? "bg-red-500" : pct >= 80 ? "bg-amber-400" : "bg-emerald-500";
  return (
    <div>
      <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
        <span className="flex items-center gap-1">
          <Users className="w-3 h-3" />
          {current}/{capacity}
        </span>
        <span className={pct >= 100 ? "text-red-500 font-semibold" : ""}>
          {pct >= 100 ? "Penuh" : "Tersedia"}
        </span>
      </div>
      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Filter Status Dropdown ───────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: "", label: "Semua Status" },
  { value: "active", label: "✅ Bus Aktif" },
  { value: "cancelled", label: "❌ Dibatalkan" },
];

function StatusFilterDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isActive = value !== "";
  const label =
    STATUS_OPTIONS.find((o) => o.value === value)?.label ?? "Status";
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium border transition-all whitespace-nowrap",
          isActive
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300",
        ].join(" ")}
      >
        <span>{isActive ? label : "Status Bus"}</span>
        {isActive ? (
          <X
            className="w-3.5 h-3.5"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
              setOpen(false);
            }}
          />
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[180px] rounded-xl shadow-xl py-1.5"
            style={{ background: "#fff", border: "1px solid #e2e8f0" }}
          >
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  textAlign: "left",
                  padding: "8px 14px",
                  fontSize: 14,
                  background: opt.value === value ? "#fff1f2" : "transparent",
                  color: opt.value === value ? "#7a1f1f" : "#374151",
                  fontWeight: opt.value === value ? 600 : 400,
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Filter Package Dropdown ───────────────────────────────────────────────────

function PackageFilterDropdown({
  services,
  value,
  onChange,
}: {
  services: any[];
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isActive = value !== "";
  const label =
    services.find((s) => String(s.id) === value)?.name ?? "Paket Perjalanan";
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium border transition-all whitespace-nowrap max-w-[240px] truncate",
          isActive
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300",
        ].join(" ")}
      >
        <span className="truncate">{isActive ? label : "Semua Paket"}</span>
        {isActive ? (
          <X
            className="w-3.5 h-3.5 shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
              setOpen(false);
            }}
          />
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          />
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[240px] max-h-[300px] overflow-y-auto rounded-xl shadow-xl py-1.5"
            style={{ background: "#fff", border: "1px solid #e2e8f0" }}
          >
            <button
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              style={{
                display: "flex",
                width: "100%",
                padding: "8px 14px",
                fontSize: 14,
                color: value === "" ? "#7a1f1f" : "#374151",
                fontWeight: value === "" ? 600 : 400,
              }}
            >
              Semua Paket
            </button>
            {services.map((svc) => (
              <button
                key={svc.id}
                onClick={() => {
                  onChange(String(svc.id));
                  setOpen(false);
                }}
                style={{
                  display: "flex",
                  width: "100%",
                  textAlign: "left",
                  padding: "8px 14px",
                  fontSize: 14,
                  background: String(svc.id) === value ? "#fff1f2" : "transparent",
                  color: String(svc.id) === value ? "#7a1f1f" : "#374151",
                  fontWeight: String(svc.id) === value ? 600 : 400,
                }}
                className="truncate"
              >
                {svc.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function AdminBusPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Read ?package=<id>&packageName=<name> from URL (set by services page bus button)
  const urlParams = new URLSearchParams(location.search);
  const packageFilterId = urlParams.get("package") ?? "";
  const packageFilterName = urlParams.get("packageName")
    ? decodeURIComponent(urlParams.get("packageName")!)
    : "";

  const { buses, getAllData, deactivateBus, reactivateBus, deleteData } = useBusStore(
    useShallow((state) => ({
      buses: state.buses,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
      deactivateBus: state.deactivateBus,
      reactivateBus: state.reactivateBus,
    })),
  );

  const { services, getAllServices } = useServiceStore(
    useShallow((state) => ({
      services: state.services,
      getAllServices: state.getAllData,
    }))
  );

  const [renderedData, setRenderedData] = useState<BusType[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [selectedPackageId, setSelectedPackageId] = useState(packageFilterId);

  useEffect(() => {
    setSelectedPackageId(packageFilterId);
  }, [packageFilterId]);

  const handlePackageChange = (id: string) => {
    setSelectedPackageId(id);
    const params = new URLSearchParams(location.search);
    if (id) {
      params.set("package", id);
      const svc = services.find((s) => String(s.id) === id);
      if (svc) {
        params.set("packageName", encodeURIComponent(svc.name));
      }
    } else {
      params.delete("package");
      params.delete("packageName");
    }
    navigate(`${location.pathname}?${params.toString()}`, { replace: true });
  };

  // Bulk Create Modal State
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkPackageId, setBulkPackageId] = useState("");
  const [bulkCount, setBulkCount] = useState(1);
  const [bulkCapacity, setBulkCapacity] = useState(48);

  const [isBulkSaving, setIsBulkSaving] = useState(false);

  useEffect(() => {
    getAllServices();
  }, [getAllServices]);

  useEffect(() => {
    const isBulkAdd = urlParams.get("bulkAdd") === "true";
    if (isBulkAdd) {
      if (packageFilterId) {
        setBulkPackageId(packageFilterId);
      }
      setIsBulkModalOpen(true);
      // clean url parameter without reload
      const newUrl = window.location.pathname + (packageFilterId ? `?package=${packageFilterId}&packageName=${encodeURIComponent(packageFilterName)}` : "");
      window.history.replaceState({ path: newUrl }, "", newUrl);
    }
  }, [packageFilterId]);

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBulkSaving) return;
    setIsBulkSaving(true);

    try {
      const res = await api.post("/v1/bus/bulk-create/", {
        package: Number(bulkPackageId),
        count: Number(bulkCount),
        capacity: Number(bulkCapacity),
      });

      toast.success(res.data?.message || "Banyak Bus sukses ditambahkan!");
      setIsBulkModalOpen(false);
      // Reset form
      setBulkCount(1);
      setBulkCapacity(48);
      // Refresh
      getAllData();
      fetchBuses(selectedPackageId, filterStatus, searchQuery);
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.count?.[0] || err?.response?.data?.package?.[0] || err?.response?.data?.capacity?.[0] || "Gagal menambahkan banyak bus.");
    } finally {
      setIsBulkSaving(false);
    }
  };

  // Pagination state
  const [pagination, setPagination] = useState<{
    nextUrl: string | null;
    prevUrl: string | null;
    currentPage: number;
    totalPages: number;
    count: number;
  }>({ nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1, count: 0 });

  // ── Fetch with filters ──
  const fetchBuses = useCallback(
    async (packageId: string, status: string, search: string) => {
      try {
        const params = new URLSearchParams();
        if (packageId) params.append("package", packageId);
        if (status) params.append("status", status);
        if (search) params.append("search", search);
        params.append("page_size", "25");

        if (params.toString()) {
          const res = await api.get(`/v1/bus/?${params.toString()}`);
          const data = res.data?.results ?? res.data?.data ?? [];
          setRenderedData(Array.isArray(data) ? data : []);
          // Capture pagination info
          const paginationData = res.data?.pagination ?? res.data;
          setPagination({
            nextUrl: paginationData?.next ?? null,
            prevUrl: paginationData?.previous ?? null,
            currentPage: paginationData?.current_page ?? 1,
            totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
            count: paginationData?.count ?? data?.length ?? 0,
          });
        } else {
          setRenderedData(buses);
        }
      } catch {
        toast.error("Gagal mengambil data bus");
      }
    },
    [buses],
  );

  // Initial load: if package filter in URL, fetch immediately
  useEffect(() => {
    getAllData();
  }, []);

  useEffect(() => {
    fetchBuses(selectedPackageId, filterStatus, searchQuery);
  }, [buses, selectedPackageId, filterStatus, searchQuery]);

  const handleClearPackageFilter = () => {
    handlePackageChange("");
  };

  // Pagination navigation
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
      const data = res.data?.results ?? res.data?.data ?? [];
      setRenderedData(Array.isArray(data) ? data : []);
      const paginationData = res.data?.pagination ?? res.data;
      setPagination({
        nextUrl: paginationData?.next ?? null,
        prevUrl: paginationData?.previous ?? null,
        currentPage: paginationData?.current_page ?? (direction === "next" ? pagination.currentPage + 1 : pagination.currentPage - 1),
        totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
        count: paginationData?.count ?? data?.length ?? 0,
      });
    } catch { toast.error("Gagal memuat data halaman"); }
  };

  const myBulkActions: BulkAction<BusType>[] = [
    {
      label: "Set Aktif",
      onAction: (_items: any) => { toast.info("Bulk aktif — coming soon"); },
    },
    {
      label: "Set Non-Aktif",
      onAction: (_items: any) => { toast.info("Bulk non-aktif — coming soon"); },
    },
  ];

  const BusColumn: ColumnConfig<any>[] = [
    {
      key: "package_name",
      label: "Paket",
      render: (item) => (
        <div className="text-sm font-semibold text-gray-800">
          {item.package_name ?? "-"}
        </div>
      ),
    },
    {
      key: "bus_number",
      label: "Bus #",
      render: (item) => (
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0">
            <Bus className="w-4 h-4 text-indigo-600" />
          </div>
          <span className="font-semibold text-gray-800">
            Bus {item.bus_number}
          </span>
        </div>
      ),
    },
    {
      key: "capacity",
      label: "Kapasitas",
      render: (item) => (
        <div className="min-w-[120px]">
          <CapacityBar
            current={item.current_count ?? 0}
            capacity={item.capacity ?? 34}
          />
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (item) => <BusStatusBadge status={item.status} />,
    },
    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <div className="flex gap-1.5">
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
            title="Lihat Detail"
            onClick={() => navigate(`/admin/buses/${item.id}`)}
          >
            <Eye className="w-4 h-4 text-emerald-600" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
            title="Edit Bus"
            onClick={() => navigate(`/admin/buses/form?id=${item.id}`)}
          >
            <Pencil className="w-4 h-4 text-blue-600" />
          </Button>

          {/* Toggle status (deactivate/reactivate) */}
          {item.is_active ? (
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 border border-red-200 bg-red-50 hover:bg-red-100"
                  title="Matikan Bus"
                >
                  <CircleX className="w-4 h-4 text-red-500" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold">
                    Matikan Bus?
                  </DialogTitle>
                  <DialogDescription>
                    Bus nomor{" "}
                    <span className="font-semibold text-gray-700">
                      {item.bus_number}
                    </span>{" "}
                    pada paket{" "}
                    <span className="font-semibold text-gray-700">
                      "{item.package_name}"
                    </span>{" "}
                    akan dinonaktifkan.
                    <span className="text-amber-600 text-xs block mt-1">
                      ⚠️ Jamaah yang terdaftar di bus ini tidak dibatalkan, namun akan ditandai perlu perhatian (Needs Attention) untuk dipindahkan ke bus lain.
                    </span>
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="border-t pt-3">
                  <DialogClose asChild>
                    <Button>Batal</Button>
                  </DialogClose>
                  <Button
                    variant="destructive"
                    onClick={async () => {
                      await deactivateBus(item.id, "");
                    }}
                  >
                    Ya, Matikan Bus
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          ) : (
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
              title="Aktifkan Bus"
              onClick={async () => {
                await reactivateBus(item.id);
              }}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </Button>
          )}

          {/* Delete Bus Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 border border-slate-200 bg-white hover:bg-red-50"
                title="Hapus Bus"
              >
                <Trash2 className="w-4 h-4 text-red-500" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">
                  Hapus Bus?
                </DialogTitle>
                <DialogDescription>
                  Apakah Anda yakin ingin menghapus Bus nomor{" "}
                  <span className="font-semibold text-gray-700">
                    {item.bus_number}
                  </span>{" "}
                  secara permanen?
                  {item.current_count > 0 && (
                    <span className="text-red-600 text-xs block mt-2 font-bold">
                      ⚠️ Tidak dapat menghapus karena ada {item.current_count} jamaah di dalam bus ini. Pindahkan jamaah terlebih dahulu.
                    </span>
                  )}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="border-t pt-3">
                <DialogClose asChild>
                  <Button>Batal</Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  disabled={item.current_count > 0}
                  onClick={async () => {
                    await deleteData(item.id);
                  }}
                >
                  Hapus Permanen
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-10">
          <h1>
            Data{" "}
            {location.pathname.split("/")[2].charAt(0).toUpperCase() +
              location.pathname.split("/")[2].slice(1)}
          </h1>

          {/* ── Package filter banner (from services page deeplink) ── */}
          {packageFilterId && (
            <div className="flex items-center gap-3 mb-4 px-4 py-3 bg-indigo-50 border border-indigo-200 rounded-xl">
              <Bus className="w-5 h-5 text-indigo-600 shrink-0" />
              <div className="flex-1">
                <span className="text-sm text-indigo-700">
                  Menampilkan bus untuk paket:{" "}
                  <span className="font-semibold">
                    {packageFilterName || `ID ${packageFilterId}`}
                  </span>
                </span>
              </div>
              <button
                onClick={handleClearPackageFilter}
                className="flex items-center gap-1 text-sm text-white font-medium hover:underline shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Tampilkan semua bus
              </button>
            </div>
          )}

          {/* ─── Toolbar ─── */}
          <div className="flex flex-col md:flex-row justify-between gap-3 py-3">
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                }}
                placeholder="Cari nama paket atau nomor bus..."
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto shrink-0 justify-end">
              <Button
                onClick={() => navigate(packageFilterId ? `/admin/buses/form?package=${packageFilterId}&packageName=${encodeURIComponent(packageFilterName)}` : "/admin/buses/form")}
                className="bg-[#7a1f1f] hover:bg-[#631818] text-white font-bold"
              >
                <Plus className="w-4 h-4 mr-1.5" /> Tambah Bus
              </Button>
              <Button
                onClick={() => setIsBulkModalOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                <Plus className="w-4 h-4 mr-1.5" /> Tambah Banyak Bus
              </Button>
            </div>
          </div>

          {/* ─── Filter bar ─── */}
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100 mb-3">
            <StatusFilterDropdown
              value={filterStatus}
              onChange={(v) => {
                setFilterStatus(v);
              }}
            />
            <PackageFilterDropdown
              services={services}
              value={selectedPackageId}
              onChange={handlePackageChange}
            />
            {(filterStatus || selectedPackageId) && (
              <span
                role="button"
                onClick={() => {
                  setFilterStatus("");
                  handlePackageChange("");
                }}
                className="flex items-center gap-1 text-sm text-[#8B1E3F] hover:text-rose-900 font-bold hover:underline cursor-pointer bg-transparent border-none outline-none"
              >
                <X className="w-3.5 h-3.5" /> Reset Semua Filter
              </span>
            )}
            <span className="ml-auto text-xs text-gray-400">
              {renderedData.length} bus displayed
            </span>
          </div>

          <MyTable
            columns={BusColumn}
            data={renderedData}
            bulkActions={myBulkActions}
            showAddButton={false}
            detailURL="/admin/buses"
          />
        </div>
        <MyPagination
          prevUrl={pagination.prevUrl}
          nextUrl={pagination.nextUrl}
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          onNavigate={handlePagination}
        />

        {/* ─── BULK CREATE BUS MODAL ─── */}
        <Dialog open={isBulkModalOpen} onOpenChange={setIsBulkModalOpen}>
          <DialogContent className="max-w-md bg-white">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Tambah Banyak Bus</DialogTitle>
              <DialogDescription>
                Buat beberapa unit bus sekaligus untuk paket perjalanan tertentu.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleBulkSubmit} className="space-y-4 pt-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Paket Perjalanan *</label>
                <select
                  value={bulkPackageId}
                  onChange={(e) => setBulkPackageId(e.target.value)}
                  required
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#7a1f1f] bg-white text-gray-700"
                >
                  <option value="">-- Pilih Paket --</option>
                  {services
                    .filter((p) => !p.has_visa_only) // Hanya untuk full package
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.bus_count} Bus)
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Jumlah Bus *</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    required
                    value={bulkCount}
                    onChange={(e) => setBulkCount(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#7a1f1f]"
                    placeholder="e.g. 2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Kapasitas Kursi (per Bus)</label>
                  <input
                    type="number"
                    min="20"
                    max="60"
                    required
                    value={bulkCapacity}
                    onChange={(e) => setBulkCapacity(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#7a1f1f]"
                    placeholder="e.g. 48"
                  />
                </div>
              </div>



              <DialogFooter className="border-t pt-4 mt-6">
                <Button type="button" onClick={() => setIsBulkModalOpen(false)}>
                  Batal
                </Button>
                <Button type="submit" disabled={isBulkSaving} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  {isBulkSaving ? "Menyimpan..." : "Simpan Massal"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </AdminLayout>
    </>
  );
}
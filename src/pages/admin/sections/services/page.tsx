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
} from "./../../../../components/ui/dialog";
import { useShallow } from "zustand/shallow";
import { useEffect, useState } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { MyTable } from "../../../../components/MyTable";
import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import {
  Eye,
  Pencil,
  Trash,
  Search,
  ChevronDown,
  X,
  Bus,
  CalendarDays,
  Users,
  BadgeCheck,
  BadgeX,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import useServiceStore from "../../../../stores/serviceStore";
import { toast } from "react-toastify";
import { formatRupiah } from "../../../../utils/formatRupiah";
import { formatDate } from "../../../../utils/formatDate";
import type { Service } from "../../../../types/service";

// ─── Badge helper ────────────────────────────────────────────────────────────

function ActiveBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
      Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-300 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
      Tidak Aktif
    </span>
  );
}

// ─── Filter Dropdown ─────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: "all",      label: "Semua Status" },
  { value: "active",   label: "✅ Aktif" },
  { value: "inactive", label: "❌ Tidak Aktif" },
];

function FilterDropdown({
  value, onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isActive = value !== "all";
  const selectedLabel = STATUS_OPTIONS.find((o) => o.value === value)?.label ?? "Status";

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium border transition-all select-none whitespace-nowrap",
          isActive
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50",
        ].join(" ")}
      >
        <span>{isActive ? selectedLabel : "Status Paket"}</span>
        {isActive ? (
          <X
            className="w-3.5 h-3.5 shrink-0"
            onClick={(e) => { e.stopPropagation(); onChange("all"); setOpen(false); }}
          />
        ) : (
          <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[180px] rounded-xl shadow-xl py-1.5" style={{ background: "#fff", border: "1px solid #e2e8f0" }}>
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); }}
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
                  transition: "background 150ms",
                }}
                onMouseEnter={(e) => { if (opt.value !== value) (e.currentTarget as HTMLButtonElement).style.background = "#f8fafc"; }}
                onMouseLeave={(e) => { if (opt.value !== value) (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
              >
                {opt.value === value && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#7a1f1f", display: "inline-block", flexShrink: 0 }} />}
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Bulk status update ───────────────────────────────────────────────────────

const handleBulkStatusUpdate = async (items: Service[], newStatus: string) => {
  const payload = items.map((i) => ({ id: i.id, is_active: newStatus === "Active" }));
  await useServiceStore.getState().bulkUpdateData(payload);
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminServicePage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { services, getAllData, deleteData } = useServiceStore(
    useShallow((state) => ({
      services: state.services,
      isLoading: state.isLoading,
      isError:   state.isError,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    })),
  );

  const [searchQuery,  setSearchQuery]  = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [renderedData, setRenderedData] = useState<any[]>([]);

  // Pagination state
  const [pagination, setPagination] = useState<{
    nextUrl: string | null;
    prevUrl: string | null;
    currentPage: number;
    totalPages: number;
    count: number;
  }>({ nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1, count: 0 });

  // Bulk confirm dialog state
  const [bulkConfirm, setBulkConfirm] = useState<{
    open: boolean;
    type: "Active" | "Inactive" | "Delete" | null;
    items: Service[];
  }>({ open: false, type: null, items: [] });

  // ── Derived filtered data ──
  useEffect(() => {
    let data = [...services];
    if (searchQuery) {
      data = data.filter((s) =>
        s.name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    if (filterStatus === "active")   data = data.filter((s) => s.is_active);
    if (filterStatus === "inactive") data = data.filter((s) => !s.is_active);
    setRenderedData(data);
  }, [services, searchQuery, filterStatus]);

  useEffect(() => {
    if (services.length <= 0) getAllData();
  }, []);

  // Update pagination count when data changes
  useEffect(() => {
    setPagination((prev) => ({ ...prev, count: renderedData.length }));
  }, [renderedData]);

  // Pagination navigation (placeholder - store needs pagination support)
  const handlePagination = async (direction: "prev" | "next") => {
    const url = direction === "next" ? pagination.nextUrl : pagination.prevUrl;
    if (!url) return;
    toast.info("Pagination memerlukan dukungan server. Data saat ini diambil dari halaman pertama.");
  };

  const handleExecuteBulk = async () => {
    if (!bulkConfirm.type) return;
    if (bulkConfirm.type === "Delete") {
      await useServiceStore.getState().bulkDeleteData(bulkConfirm.items.map((i) => i.id));
    } else {
      await handleBulkStatusUpdate(bulkConfirm.items, bulkConfirm.type);
    }
    setBulkConfirm({ open: false, type: null, items: [] });
  };

  const myBulkActions: BulkAction<Service>[] = [
    { label: "Set Aktif",      onAction: (items: any) => setBulkConfirm({ open: true, type: "Active",   items }) },
    { label: "Set Non-Aktif",  onAction: (items: any) => setBulkConfirm({ open: true, type: "Inactive", items }) },
    { label: "Hapus Permanen", onAction: (items: any) => setBulkConfirm({ open: true, type: "Delete",   items }) },
  ];

  // ── Columns ──
  const serviceColumn: ColumnConfig<any>[] = [
    {
      key: "name", label: "Nama Paket",
      render: (item) => (
        <div>
          <div className="font-semibold text-gray-900 text-sm">{item.name}</div>
          <div className="text-xs text-gray-400 mt-0.5">{item.group || "Reguler"}</div>
        </div>
      ),
    },
    {
      key: "price", label: "Harga",
      render: (item) => (
        <div>
          <div className="text-sm font-semibold text-gray-800">{formatRupiah(item.price)}</div>
          {item.dp ? (
            <div className="text-xs text-gray-400">DP: {formatRupiah(item.dp)}</div>
          ) : null}
        </div>
      ),
    },
    {
      key: "departure_date", label: "Keberangkatan",
      render: (item) => {
        const dd = new Date(item.departure_date);
        const isPast = dd < new Date();
        return (
          <div className={`flex items-center gap-1.5 text-sm font-medium ${isPast ? "text-red-500" : "text-gray-700"}`}>
            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
            {formatDate(item.departure_date)}
          </div>
        );
      },
    },
    {
      key: "quota", label: "Kuota / Bus",
      render: (item) => (
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1 text-sm text-gray-700">
            <Users className="w-3.5 h-3.5 text-gray-400" />
            {item.quota} orang
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Bus className="w-3 h-3" />
            Max {item.max_bus} bus
          </div>
        </div>
      ),
    },
    {
      key: "is_active", label: "Status",
      render: (item) => <ActiveBadge active={!!item.is_active} />,
    },
    {
      key: "actions", label: "Aksi",
      render: (item) => (
        <div className="flex gap-1.5 flex-wrap">
          {/* Lihat Detail */}
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
            title="Lihat Detail Paket"
            onClick={() => navigate(`/admin/services/${item.id}`)}
          >
            <Eye className="w-4 h-4 text-emerald-600" />
          </Button>

          {/* Edit */}
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
            title="Edit Paket"
            onClick={() => navigate(`/admin/services/form?id=${item.id}`)}
          >
            <Pencil className="w-4 h-4 text-blue-600" />
          </Button>

          {/* ✅ Tombol Bus — navigasi ke halaman bus dengan filter package otomatis */}
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-600"
            title={`Lihat Bus Paket "${item.name}"`}
            onClick={() =>
              navigate(`/admin/buses?package=${item.id}&packageName=${encodeURIComponent(item.name)}`)
            }
          >
            <Bus className="w-4 h-4" />
          </Button>

          {/* Toggle Aktif/Nonaktif */}
          <Dialog>
            <DialogTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
                title={item.is_active ? "Nonaktifkan Paket" : "Aktifkan Paket"}
              >
                {item.is_active
                  ? <BadgeX className="w-4 h-4 text-orange-500" />
                  : <BadgeCheck className="w-4 h-4 text-emerald-500" />}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">
                  {item.is_active ? "Nonaktifkan Paket?" : "Aktifkan Paket?"}
                </DialogTitle>
                <DialogDescription>
                  Apakah Anda yakin ingin{" "}
                  {item.is_active ? "menonaktifkan" : "mengaktifkan"} paket{" "}
                  <span className="font-semibold text-gray-700">"{item.name}"</span>?
                  {item.is_active && (
                    <span className="block mt-1 text-orange-600 text-xs">
                      ⚠️ Jamaah tidak bisa mendaftar ke paket yang tidak aktif.
                    </span>
                  )}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="border-t pt-3">
                <DialogClose asChild>
                  <Button variant="outline">Batal</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button
                    className={item.is_active ? "bg-orange-500 hover:bg-orange-600 text-white" : "bg-emerald-600 hover:bg-emerald-700 text-white"}
                    onClick={async () => {
                      await useServiceStore.getState().updateData({ ...item, is_active: !item.is_active });
                    }}
                  >
                    Ya, {item.is_active ? "Nonaktifkan" : "Aktifkan"}
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Hapus */}
          <Dialog>
            <DialogTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 border border-red-200 bg-red-50 hover:bg-red-100"
                title="Hapus Paket"
              >
                <Trash className="w-4 h-4 text-red-500" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">Hapus Paket?</DialogTitle>
                <DialogDescription>
                  Data paket{" "}
                  <span className="font-semibold text-gray-700">"{item.name}"</span>{" "}
                  akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="border-t pt-3">
                <DialogClose asChild>
                  <Button variant="outline">Batal</Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={async () => await deleteData(item.id)}
                >
                  Ya, Hapus
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      ),
    },
  ];

  const activeFilterCount = [filterStatus !== "all" ? filterStatus : ""].filter(Boolean).length;

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-10">
          <h1>
            Data{" "}
            {location.pathname.split("/")[2].charAt(0).toUpperCase() +
              location.pathname.split("/")[2].slice(1)}
          </h1>

          {/* ─── Toolbar ─── */}
          <div className="flex flex-col md:flex-row justify-between gap-3 py-3">
            {/* Search */}
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama paket..."
              />
            </div>
            {/* Add data button on right — handled internally by MyTable via formURL */}
          </div>

          {/* ─── Filter bar ─── */}
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100 mb-3">
            <FilterDropdown value={filterStatus} onChange={(v) => setFilterStatus(v as any)} />

            {activeFilterCount > 0 && (
              <button
                onClick={() => setFilterStatus("all")}
                className="flex items-center gap-1 text-sm text-[#7a1f1f] font-medium hover:underline"
              >
                <X className="w-3.5 h-3.5" /> Reset
              </button>
            )}

            {/* Info chip */}
            <span className="ml-auto text-xs text-gray-400">
              {renderedData.length} paket ditampilkan
            </span>
          </div>

          {/* ─── hint untuk tombol bus ─── */}
          <div className="flex items-center gap-2 mb-3 text-xs text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 w-fit">
            <Bus className="w-3.5 h-3.5 shrink-0" />
            Klik tombol <span className="font-semibold mx-1">Bus</span> pada setiap paket untuk melihat daftar bus yang terdaftar di paket tersebut.
          </div>

          <MyTable
            columns={serviceColumn}
            data={renderedData}
            bulkActions={myBulkActions}
            formURL="/admin/services/form"
            detailURL="/admin/services"
          />
        </div>

        {/* ─── Bulk Confirmation Dialog ─── */}
        <Dialog
          open={bulkConfirm.open}
          onOpenChange={(open) => !open && setBulkConfirm((p) => ({ ...p, open: false }))}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">
                {bulkConfirm.type === "Delete"
                  ? "Hapus Permanen?"
                  : bulkConfirm.type === "Active"
                    ? "Aktifkan Paket?"
                    : "Nonaktifkan Paket?"}
              </DialogTitle>
              <DialogDescription>
                Apakah Anda yakin ingin{" "}
                {bulkConfirm.type === "Delete"
                  ? "menghapus permanen"
                  : bulkConfirm.type === "Active"
                    ? "mengaktifkan"
                    : "menonaktifkan"}{" "}
                <span className="font-semibold text-gray-700">
                  {bulkConfirm.items.length} paket
                </span>{" "}terpilih?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="border-t pt-3">
              <DialogClose
                onClick={() => setBulkConfirm({ open: false, type: null, items: [] })}
                asChild
              >
                <Button variant="outline">Batal</Button>
              </DialogClose>
              <Button
                className={bulkConfirm.type === "Delete" ? "bg-red-500 hover:bg-red-600 text-white" : ""}
                onClick={handleExecuteBulk}
              >
                Ya, Lanjutkan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <MyPagination
          prevUrl={pagination.prevUrl}
          nextUrl={pagination.nextUrl}
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          onNavigate={handlePagination}
        />
      </AdminLayout>
    </>
  );
}

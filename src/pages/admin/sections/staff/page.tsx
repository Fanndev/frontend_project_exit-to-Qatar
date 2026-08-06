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
import useStaffStore from "../../../../stores/staffStore";
import { useShallow } from "zustand/shallow";
import { useEffect, useState } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import type { Staff } from "../../../../types/staff";
import { toast } from "react-toastify";
import { MyTable } from "../../../../components/MyTable";
import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import { useNavigate } from "react-router-dom";
import {
  MoreVertical,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash,
  UserCog,
  RefreshCw,
  User,
  X,
  ChevronDown,
  Eye,
  Pencil,
  Users,
  UserCheck,
  UserX
} from "lucide-react";
import Swal from "sweetalert2";

// ─── Active badge ─────────────────────────────────────────────────────────────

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

// ─── Role badge ───────────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: string }) {
  const isAdmin = role?.toLowerCase() === "admin";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
        isAdmin
          ? "bg-[#7a1f1f]/10 text-[#7a1f1f] border border-[#7a1f1f]/20"
          : "bg-indigo-50 text-indigo-700 border border-indigo-200"
      }`}
    >
      {isAdmin ? <ShieldCheck className="w-3 h-3" /> : <User className="w-3 h-3" />}
      {role ? role.charAt(0).toUpperCase() + role.slice(1) : "Staff"}
    </span>
  );
}

// ─── Status Filter Select ─────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: "all",      label: "Semua Status" },
  { value: "active",   label: "Aktif" },
  { value: "inactive", label: "Tidak Aktif" },
];

function StatusFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isFiltered = value !== "all";
  const label = STATUS_OPTIONS.find((o) => o.value === value)?.label ?? "Semua Status";

  return (
    <div className="relative">
      <button
        id="staff-status-filter"
        onClick={() => setOpen((v) => !v)}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-all whitespace-nowrap h-[38px]",
          isFiltered
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300",
        ].join(" ")}
      >
        <span>{label}</span>
        {isFiltered ? (
          <X
            className="w-3.5 h-3.5"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              onChange("all");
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
                className="flex w-full items-center gap-2 px-3.5 py-2 text-sm text-left transition-colors"
                style={{
                  background: opt.value === value ? "#fff1f2" : "transparent",
                  color: opt.value === value ? "#7a1f1f" : "#374151",
                  fontWeight: opt.value === value ? 600 : 400,
                }}
              >
                {opt.value === "active" && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                )}
                {opt.value === "inactive" && (
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                )}
                {opt.value === "all" && (
                  <span className="w-2 h-2 rounded-full bg-slate-300" />
                )}
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Bulk helpers ─────────────────────────────────────────────────────────────

const handleBulkStatusUpdate = async (items: Staff[], newStatus: string) => {
  const payload = items.map((i) => ({ id: i.id, is_active: newStatus === "Active" }));
  try {
    await useStaffStore.getState().bulkUpdateData(payload);
    toast.success(`${items.length} staff berhasil diupdate ke ${newStatus}`);
  } catch {
    toast.error("Gagal update massal");
  }
};

const myBulkActions: BulkAction<Staff>[] = [
  { label: "Set Aktif",      onAction: (items: any) => handleBulkStatusUpdate(items, "Active") },
  { label: "Set Non-Aktif",  onAction: (items: any) => handleBulkStatusUpdate(items, "Inactive") },
  {
    label: "Hapus Permanen",
    onAction: async (items: any) => {
      const result = await Swal.fire({
        title: 'Hapus Staff?',
        text: `Anda yakin ingin menghapus ${items.length} staff secara permanen?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Ya, hapus!',
        cancelButtonText: 'Batal'
      });
      if (result.isConfirmed) {
        items.forEach((i: any) => useStaffStore.getState().deleteData(i.id));
      }
    },
  },
];

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className={`flex items-center gap-3 px-5 py-4 rounded-2xl border ${color} bg-white shadow-sm`}>
      <div className="shrink-0 opacity-80">{icon}</div>
      <div>
        <div className="text-2xl font-bold text-gray-900 leading-none">{value}</div>
        <div className="text-xs text-gray-500 mt-1 font-medium">{label}</div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminStaffPage() {
  const navigate = useNavigate();

  const { staffs, getAllData, deleteData } = useStaffStore(
    useShallow((state) => ({
      staffs:    state.staffs,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    })),
  );

  const [searchQuery,  setSearchQuery]  = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [renderedData, setRenderedData] = useState<Staff[]>([]);
  const [refreshing,   setRefreshing]   = useState(false);

  // Pagination state
  const [pagination, setPagination] = useState<{
    nextUrl: string | null;
    prevUrl: string | null;
    currentPage: number;
    totalPages: number;
    count: number;
  }>({ nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1, count: 0 });

  useEffect(() => {
    let data = [...staffs];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      data = data.filter(
        (s) =>
          s.username?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q),
      );
    }
    if (filterStatus === "active")   data = data.filter((s) => s.is_active);
    if (filterStatus === "inactive") data = data.filter((s) => !s.is_active);
    setRenderedData(data);
  }, [staffs, searchQuery, filterStatus]);

  useEffect(() => {
    getAllData();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await getAllData();
    setRefreshing(false);
  };

  // Pagination navigation (placeholder - store needs pagination support)
  const handlePagination = async (_direction: "prev" | "next" | number) => {
    toast.info("Pagination memerlukan dukungan server. Data saat ini diambil dari halaman pertama.");
  };

  // Update pagination count when data changes
  useEffect(() => {
    setPagination((prev) => ({ ...prev, count: renderedData.length }));
  }, [renderedData]);

  const activeCount   = staffs.filter((s) => s.is_active).length;
  const inactiveCount = staffs.filter((s) => !s.is_active).length;

  const staffColumns: ColumnConfig<any>[] = [
    {
      key: "username",
      label: "Staff",
      render: (item) => (
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7a1f1f]/70 to-[#7a1f1f] flex items-center justify-center text-white text-sm font-bold uppercase shrink-0">
            {item.username?.charAt(0) ?? "?"}
          </div>
          <div>
            <div className="font-semibold text-gray-900 text-sm">{item.username}</div>
            <div className="text-xs text-gray-400">{item.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (item) => <RoleBadge role={item.role} />,
    },
    {
      key: "is_active",
      label: "Status",
      render: (item) => <ActiveBadge active={!!item.is_active} />,
    },
    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <div className="flex gap-1.5">
          <Button
            id={`staff-view-${item.id}`}
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
            title="Lihat Detail"
            onClick={() => navigate(`/admin/staffs/${item.id}`)}
          >
            <Eye className="w-4 h-4 text-emerald-600" />
          </Button>
          <Button
            id={`staff-edit-${item.id}`}
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
            title="Edit Staff"
            onClick={() => navigate(`/admin/staffs/form?id=${item.id}`)}
          >
            <Pencil className="w-4 h-4 text-blue-600" />
          </Button>

          <Dialog>
            <DialogTrigger asChild>
              <Button
                id={`staff-delete-${item.id}`}
                size="icon"
                variant="ghost"
                className="h-8 w-8 border border-red-200 bg-red-50 hover:bg-red-100"
                title="Hapus Staff"
              >
                <Trash className="w-4 h-4 text-red-500" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">Hapus Staff?</DialogTitle>
                <DialogDescription>
                  Akun staff{" "}
                  <span className="font-semibold text-gray-700">
                    "{item.username}"
                  </span>{" "}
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

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-10">

          {/* ── Page header ── */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Manajemen Staff</h1>
              <p className="text-sm text-gray-500 mt-1">
                Kelola akun staff dan hak akses sistem.
              </p>
            </div>
            <button
              id="staff-refresh-btn"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#7a1f1f] transition-colors disabled:opacity-50 mt-1 text-white"
              title="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {/* ── Stat cards ── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <StatCard
              icon={<Users className="w-6 h-6 text-slate-600" />}
              label="Total Staff"
              value={staffs.length}
              color="border-slate-200"
            />
            <StatCard
              icon={<UserCheck className="w-6 h-6 text-emerald-600" />}
              label="Staff Aktif"
              value={activeCount}
              color="border-emerald-200"
            />
            <StatCard
              icon={<UserX className="w-6 h-6 text-red-500" />}
              label="Tidak Aktif"
              value={inactiveCount}
              color="border-red-200"
            />
          </div>

          {/* ── Unified toolbar: search + filter + count ── */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                id="staff-search-input"
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors h-[38px]"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari username atau email..."
              />
              {searchQuery && (
                <button
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  onClick={() => setSearchQuery("")}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Status filter */}
            <StatusFilter
              value={filterStatus}
              onChange={(v) => setFilterStatus(v as any)}
            />

            {/* Result count */}
            <span className="text-xs text-gray-400 whitespace-nowrap self-center px-1">
              {renderedData.length} ditampilkan
            </span>
          </div>

          {/* ── Table ── */}
          <MyTable
            columns={staffColumns}
            data={renderedData}
            bulkActions={myBulkActions}
            formURL="/admin/staffs/form"
            detailURL="/admin/staffs"
          />
        </div>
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

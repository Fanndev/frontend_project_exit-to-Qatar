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
import { useEffect, useState, useCallback, useMemo } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { MyTable } from "../../../../components/MyTable";
import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import {
  Eye,
  Trash,
  CircleX,
  Search,
  ChevronDown,
  X,
  RefreshCw,
  ReceiptText,
  Clock,
  CheckCircle2,
  Banknote,
} from "lucide-react";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { formatRupiah } from "../../../../utils/formatRupiah";
import type { Invoice } from "../../../../types/invoice";
import useInvoiceStore from "../../../../stores/invoiceStore";
import api from "../../../../services/axios";
import { toast } from "react-toastify";
import debounce from "../../../../utils/debounce";
import AdminInvoiceDetailModal from "./AdminInvoiceDetailModal";

// ─── Status config ────────────────────────────────────────────────────────────

type StatusKey = "all" | "pending" | "dp_paid" | "fully_paid" | "cancelled" | "refunded";

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bg: string; border: string; dot: string }
> = {
  pending: {
    label: "Pending",
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    dot: "bg-amber-400",
  },
  dp_paid: {
    label: "DP Terbayar",
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-500",
  },
  fully_paid: {
    label: "Lunas",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  cancelled: {
    label: "Dibatalkan",
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    dot: "bg-red-500",
  },
  refunded: {
    label: "Refunded",
    color: "text-purple-700",
    bg: "bg-purple-50",
    border: "border-purple-200",
    dot: "bg-purple-500",
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status,
    color: "text-gray-600",
    bg: "bg-gray-50",
    border: "border-gray-200",
    dot: "bg-gray-400",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap border ${cfg.bg} ${cfg.color} ${cfg.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ─── Status Filter Dropdown ───────────────────────────────────────────────────

const FILTER_OPTIONS: { value: StatusKey; label: string }[] = [
  { value: "all",        label: "Semua Status" },
  { value: "pending",    label: "Pending" },
  { value: "dp_paid",    label: "DP Terbayar" },
  { value: "fully_paid", label: "Lunas" },
  { value: "cancelled",  label: "Dibatalkan" },
  { value: "refunded",   label: "Refunded" },
];

function StatusFilter({
  value,
  onChange,
}: {
  value: StatusKey;
  onChange: (v: StatusKey) => void;
}) {
  const [open, setOpen] = useState(false);
  const isFiltered = value !== "all";
  const label = FILTER_OPTIONS.find((o) => o.value === value)?.label ?? "Semua Status";

  return (
    <div className="relative">
      <button
        id="invoice-status-filter"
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
            onClick={(e) => {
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
            className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[190px] rounded-xl shadow-xl py-1.5"
            style={{ background: "#fff", border: "1px solid #e2e8f0" }}
          >
            {FILTER_OPTIONS.map((opt) => {
              const cfg = STATUS_CONFIG[opt.value];
              return (
                <button
                  key={opt.value}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-sm text-left transition-colors"
                  style={{
                    background: opt.value === value ? "#fff1f2" : "transparent",
                    color: opt.value === value ? "#7a1f1f" : "#374151",
                    fontWeight: opt.value === value ? 600 : 400,
                  }}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      cfg?.dot ?? "bg-slate-300"
                    }`}
                  />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  sub?: string;
  color: string;
}) {
  return (
    <div
      className={`flex items-center gap-3 px-5 py-4 rounded-2xl border bg-white shadow-sm ${color}`}
    >
      <div className="shrink-0 opacity-80">{icon}</div>
      <div>
        <div className="text-xl font-bold text-gray-900 leading-none">{value}</div>
        <div className="text-xs text-gray-500 mt-1 font-medium">{label}</div>
        {sub && <div className="text-[10px] text-gray-400 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

// ─── Bulk helpers ─────────────────────────────────────────────────────────────

const myBulkActions: BulkAction<Invoice>[] = [
  {
    label: "Hapus Permanen",
    onAction: async (items: any) => {
      const result = await Swal.fire({
        title: 'Hapus Tagihan?',
        text: `Anda yakin ingin menghapus ${items.length} tagihan secara permanen?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Ya, hapus!',
        cancelButtonText: 'Batal'
      });
      if (result.isConfirmed) {
        items.forEach((i: any) =>
          useInvoiceStore.getState().deleteData(i.id),
        );
      }
    },
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminInvoicePage() {
  const navigate = useNavigate();

  const { invoices, getAllData, deleteData, cancelInvoice } = useInvoiceStore(
    useShallow((state) => ({
      invoices:      state.invoices,
      getAllData:     state.getAllData,
      deleteData:    state.deleteData,
      cancelInvoice: state.cancelInvoice,
    })),
  );

  const [searchQuery,  setSearchQuery]  = useState("");
  const [filterStatus, setFilterStatus] = useState<StatusKey>("all");
  const [renderedData, setRenderedData] = useState<Invoice[]>([]);
  const [refreshing,   setRefreshing]   = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Pagination state
  const [pagination, setPagination] = useState<{
    nextUrl: string | null;
    prevUrl: string | null;
    currentPage: number;
    totalPages: number;
    count: number;
  }>({ nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1, count: 0 });

  // Server-side filtering — send status & search to backend
  const fetchFiltered = useCallback(
    async (status: StatusKey, search: string) => {
      try {
        const params = new URLSearchParams();
        if (status !== "all") params.append("status", status);
        if (search.trim()) params.append("search", search);
        params.append("page_size", "100");

        const qs = params.toString();
        const url = `/v1/invoice/${qs ? `?${qs}` : ""}`;
        const response = await api.get(url);
        const data = response.data?.data ?? response.data?.results ?? [];
        setRenderedData(Array.isArray(data) ? data : []);
        // Capture pagination info
        const paginationData = response.data?.pagination ?? response.data;
        setPagination({
          nextUrl: paginationData?.next ?? null,
          prevUrl: paginationData?.previous ?? null,
          currentPage: paginationData?.current_page ?? 1,
          totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
          count: paginationData?.count ?? data?.length ?? 0,
        });
      } catch {
        // Fallback to store data
        setRenderedData(invoices);
      }
    },
    [invoices]
  );

  const debouncedFetch = useMemo(
    () => debounce((status: StatusKey, search: string) => fetchFiltered(status, search), 500),
    [fetchFiltered]
  );

  // Sync store data when no filters active
  useEffect(() => {
    if (filterStatus === "all" && !searchQuery.trim()) {
      setRenderedData(invoices);
    }
  }, [invoices]);

  useEffect(() => {
    getAllData();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    setSearchQuery("");
    setFilterStatus("all");
    await getAllData();
    setRefreshing(false);
  };

  const handleSearch = (val: string) => {
    setSearchQuery(val);
    debouncedFetch(filterStatus, val);
  };

  const handleStatusChange = (v: StatusKey) => {
    setFilterStatus(v);
    fetchFiltered(v, searchQuery);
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
    try {
      const response = await api.get(url);
      const data = response.data?.data ?? response.data?.results ?? [];
      setRenderedData(Array.isArray(data) ? data : []);
      const paginationData = response.data?.pagination ?? response.data;
      setPagination({
        nextUrl: paginationData?.next ?? null,
        prevUrl: paginationData?.previous ?? null,
        currentPage: paginationData?.current_page ?? (direction === "next" ? pagination.currentPage + 1 : pagination.currentPage - 1),
        totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
        count: paginationData?.count ?? data?.length ?? 0,
      });
    } catch { toast.error("Gagal memuat data halaman"); }
  };

  // Stats
  const totalRevenue = invoices
    .filter((i) => ["dp_paid", "fully_paid"].includes(i.status))
    .reduce((sum, i) => sum + (Number(i.total_amount) - Number(i.remaining_amount)), 0);

  const countByStatus = (s: string) => invoices.filter((i) => i.status === s).length;

  // Columns
  const invoiceColumns: ColumnConfig<any>[] = [
    {
      key: "invoice_number",
      label: "No. Tagihan",
      render: (item) => (
        <span className="font-mono text-xs font-semibold text-gray-700 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
          {item.invoice_number}
        </span>
      ),
    },
    {
      key: "jamaah_name",
      label: "Jamaah",
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#7a1f1f]/70 to-[#7a1f1f] flex items-center justify-center text-white text-xs font-bold uppercase shrink-0">
            {item.jamaah_name?.charAt(0) ?? "?"}
          </div>
          <div>
            <div className="font-semibold text-gray-900 text-sm">{item.jamaah_name}</div>
            <div className="text-xs text-gray-400">{item.package_name}</div>
          </div>
        </div>
      ),
    },
    {
      key: "total_amount",
      label: "Total Tagihan",
      render: (item) => (
        <div>
          <div className="font-semibold text-gray-900 text-sm">{formatRupiah(item.total_amount)}</div>
          {item.dp_amount ? (
            <div className="text-xs text-gray-400">DP: {formatRupiah(item.dp_amount)}</div>
          ) : null}
        </div>
      ),
    },
    {
      key: "remaining_amount",
      label: "Sisa Tagihan",
      render: (item) => (
        <span
          className={`font-semibold text-sm ${
            Number(item.remaining_amount) === 0
              ? "text-emerald-600"
              : "text-red-600"
          }`}
        >
          {formatRupiah(item.remaining_amount ?? 0)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: "due_date",
      label: "Tenggat",
      render: (item) =>
        item.due_date ? (
          <span className="text-sm text-gray-600">
            {new Date(item.due_date).toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>
        ) : (
          <span className="text-gray-400 text-sm">—</span>
        ),
    },
    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <div className="flex gap-1.5">
          {/* View */}
          <Button
            id={`invoice-view-${item.id}`}
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
            title="Lihat Detail"
            onClick={() => navigate(`/admin/invoices/${item.id}`)}
          >
            <Eye className="w-4 h-4 text-emerald-600" />
          </Button>

          {/* Cancel (only for pending) */}
          {item.status === "pending" && (
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  id={`invoice-cancel-${item.id}`}
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 border border-amber-200 bg-amber-50 hover:bg-amber-100"
                  title="Batalkan Tagihan"
                >
                  <CircleX className="w-4 h-4 text-amber-600" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold">
                    Batalkan Tagihan?
                  </DialogTitle>
                  <DialogDescription>
                    Tagihan{" "}
                    <span className="font-semibold text-gray-700">
                      "{item.invoice_number}"
                    </span>{" "}
                    akan dibatalkan. Status akan berubah menjadi{" "}
                    <span className="font-semibold text-red-600">Cancelled</span> dan tidak
                    bisa dikembalikan.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="border-t pt-3">
                  <DialogClose asChild>
                    <Button variant="outline">Batal</Button>
                  </DialogClose>
                  <Button
                    variant="destructive"
                    onClick={async () => await cancelInvoice(item.id)}
                  >
                    Ya, Batalkan
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {/* Delete */}
          <Dialog>
            <DialogTrigger asChild>
              <Button
                id={`invoice-delete-${item.id}`}
                size="icon"
                variant="ghost"
                className="h-8 w-8 border border-red-200 bg-red-50 hover:bg-red-100"
                title="Hapus Tagihan"
              >
                <Trash className="w-4 h-4 text-red-500" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">
                  Hapus Tagihan?
                </DialogTitle>
                <DialogDescription>
                  Tagihan{" "}
                  <span className="font-semibold text-gray-700">
                    "{item.invoice_number}"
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

          {/* ── Page Header ── */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Manajemen Tagihan</h1>
              <p className="text-sm text-gray-500 mt-1">
                Pantau dan kelola semua invoice jamaah.
              </p>
            </div>
            <button
              id="invoice-refresh-btn"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 text-sm text-white hover:text-[#7a1f1f] transition-colors disabled:opacity-50 mt-1"
              title="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {/* ── Stat Cards ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
              icon={<ReceiptText className="w-6 h-6 text-slate-600" />}
              label="Total Tagihan"
              value={invoices.length}
              color="border-slate-200"
            />
            <StatCard
              icon={<Clock className="w-6 h-6 text-amber-500" />}
              label="Menunggu"
              value={countByStatus("pending")}
              color="border-amber-200"
            />
            <StatCard
              icon={<CheckCircle2 className="w-6 h-6 text-emerald-600" />}
              label="Lunas"
              value={countByStatus("fully_paid")}
              color="border-emerald-200"
            />
            <StatCard
              icon={<Banknote className="w-6 h-6 text-blue-600" />}
              label="Pendapatan Terkumpul"
              value={formatRupiah(totalRevenue)}
              color="border-blue-200"
            />
          </div>

          {/* ── Toolbar: Search + Filter + Count ── */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                id="invoice-search-input"
                className="w-full pl-9 pr-9 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors h-[38px]"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Cari nomor tagihan atau nama jamaah..."
              />
              {searchQuery && (
                <button
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  onClick={() => { setSearchQuery(""); setRenderedData(invoices); }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Status filter */}
            <StatusFilter
              value={filterStatus}
              onChange={handleStatusChange}
            />

            {/* Count */}
            <span className="text-xs text-gray-400 whitespace-nowrap self-center px-1">
              {renderedData.length} ditampilkan
            </span>
          </div>

          {/* ── Table ── */}
          <MyTable
            columns={invoiceColumns}
            data={renderedData}
            bulkActions={myBulkActions}
            formURL="/admin/invoices/form"
            detailURL="/admin/invoices"
            showAddButton={false}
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

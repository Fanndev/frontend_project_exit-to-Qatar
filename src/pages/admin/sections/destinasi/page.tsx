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
  Pencil,
  Trash,
  Search,
  ChevronDown,
  X,
  MapPin,
  ImageIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import useDestinationStore from "../../../../stores/destinationStore";
import { toast } from "react-toastify";
import type { Destination } from "../../../../types/destination";
import api from "../../../../services/axios";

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
        <span>{isActive ? selectedLabel : "Status Destinasi"}</span>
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminDestinasiPage() {
  const navigate = useNavigate();

  const { deleteData, updateData } = useDestinationStore(
    useShallow((state) => ({
      destinations: state.destinations,
      isLoading: state.isLoading,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
      updateData: state.updateData,
    })),
  );

  const [searchQuery,  setSearchQuery]  = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [renderedData, setRenderedData] = useState<Destination[]>([]);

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
    items: Destination[];
  }>({ open: false, type: null, items: [] });

  const fetchDestinations = async (page = 1, status = filterStatus, search = searchQuery) => {
    try {
      const params = new URLSearchParams();
      if (status === "active") params.append("is_active", "true");
      if (status === "inactive") params.append("is_active", "false");
      if (search) params.append("search", search);
      params.append("page", String(page));
      params.append("page_size", "25");

      const res = await api.get(`/v1/informasi-terkini/?${params.toString()}`);
      const data = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setRenderedData(Array.isArray(data) ? data : []);
      setPagination({
        nextUrl: res.data?.next ?? null,
        prevUrl: res.data?.previous ?? null,
        currentPage: page,
        totalPages: Math.ceil((res.data?.count || 0) / 25) || 1,
        count: res.data?.count ?? data?.length ?? 0,
      });
    } catch (e) {
      toast.error("Gagal mengambil data destinasi.");
    }
  };

  useEffect(() => {
    fetchDestinations(1, "all", "");
  }, []);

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
        nextUrl: res.data?.next ?? null,
        prevUrl: res.data?.previous ?? null,
        currentPage: paginationData?.current_page ?? (direction === "next" ? pagination.currentPage + 1 : pagination.currentPage - 1),
        totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
        count: paginationData?.count ?? data?.length ?? 0,
      });
    } catch (e) {
      toast.error("Gagal mengambil data halaman.");
    }
  };

  const handleExecuteBulk = async () => {
    if (!bulkConfirm.type) return;
    if (bulkConfirm.type === "Delete") {
      for (const item of bulkConfirm.items) {
        await deleteData(item.id);
      }
    } else {
      const isActive = bulkConfirm.type === "Active";
      for (const item of bulkConfirm.items) {
        await updateData(item.id, { is_active: isActive } as any);
      }
    }
    setBulkConfirm({ open: false, type: null, items: [] });
    fetchDestinations(pagination.currentPage);
  };

  const myBulkActions: BulkAction<Destination>[] = [
    { label: "Set Aktif",      onAction: (items: any) => setBulkConfirm({ open: true, type: "Active",   items }) },
    { label: "Set Non-Aktif",  onAction: (items: any) => setBulkConfirm({ open: true, type: "Inactive", items }) },
    { label: "Hapus Permanen", onAction: (items: any) => setBulkConfirm({ open: true, type: "Delete",   items }) },
  ];

  // ── Columns ──
  const destinationColumn: ColumnConfig<Destination>[] = [
    {
      key: "image", label: "Preview",
      render: (item) => (
        <div className="w-16 h-12 rounded-lg bg-gray-100 overflow-hidden border border-gray-100 shrink-0">
          {item.image ? (
            <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-300">
              <ImageIcon size={16} />
            </div>
          )}
        </div>
      ),
    },
    {
      key: "title", label: "Judul Informasi",
      render: (item) => (
        <div>
          <div className="font-bold text-gray-900 text-sm leading-tight">{item.title}</div>
          <div className="text-[11px] text-[#7a1f1f] font-semibold mt-1 mb-0.5">{item.category_display}</div>
          <p className="text-[11px] text-gray-400 mt-0.5 line-clamp-1 max-w-[200px]">{item.content}</p>
        </div>
      ),
    },
    {
      key: "map_link", label: "Lokasi",
      render: (item) => (
        item.map_link ? (
          <a 
            href={item.map_link} 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-blue-600 hover:underline text-xs font-medium"
          >
            <MapPin size={12} /> Google Maps
          </a>
        ) : (
          <span className="text-gray-300 text-xs italic">Tidak ada link</span>
        )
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
          {/* Edit */}
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
            title="Edit Informasi"
            onClick={() => navigate(`/admin/infoterkini/form?id=${item.id}`)}
          >
            <Pencil className="w-4 h-4 text-blue-600" />
          </Button>
 
          {/* Hapus */}
          <Dialog>
            <DialogTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 border border-red-200 bg-red-50 hover:bg-red-100"
                title="Hapus Informasi"
              >
                <Trash className="w-4 h-4 text-red-500" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">Hapus Informasi?</DialogTitle>
                <DialogDescription>
                  Data informasi{" "}
                  <span className="font-semibold text-gray-700">"{item.title}"</span>{" "}
                  akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="border-t pt-3">
                <DialogClose asChild>
                  <Button variant="outline">Batal</Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={async () => {
                    await deleteData(item.id);
                    fetchDestinations(pagination.currentPage);
                  }}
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
          <div className="flex items-center gap-3 mb-6">
             <div className="w-12 h-12 rounded-2xl bg-[#7a1f1f]/10 flex items-center justify-center text-[#7a1f1f]">
                <MapPin size={24} />
             </div>
             <div>
                <h1 className="text-2xl font-black text-gray-900 leading-none">Manajemen Informasi Terkini</h1>
                <p className="text-sm text-gray-400 mt-1">Kelola artikel, berita, dan informasi wisata yang akan ditampilkan ke jamaah.</p>
             </div>
          </div>

          {/* ─── Toolbar ─── */}
          <div className="flex flex-col md:flex-row justify-between gap-3 py-3">
            {/* Search */}
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  fetchDestinations(1, filterStatus, e.target.value);
                }}
                placeholder="Cari judul informasi..."
              />
            </div>
          </div>

          {/* ─── Filter bar ─── */}
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100 mb-3">
            <FilterDropdown
              value={filterStatus}
              onChange={(v) => {
                setFilterStatus(v as any);
                fetchDestinations(1, v as any, searchQuery);
              }}
            />

            {activeFilterCount > 0 && (
              <button
                onClick={() => {
                  setFilterStatus("all");
                  fetchDestinations(1, "all", searchQuery);
                }}
                className="flex items-center gap-1 text-sm text-[#7a1f1f] font-medium hover:underline"
              >
                <X className="w-3.5 h-3.5" /> Reset
              </button>
            )}

            <span className="ml-auto text-xs text-gray-400">
              {renderedData.length} informasi ditemukan
            </span>
          </div>

          <MyTable
            columns={destinationColumn}
            data={renderedData}
            bulkActions={myBulkActions}
            formURL="/admin/infoterkini/form"
            detailURL="/admin/infoterkini"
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
                    ? "Aktifkan Informasi?"
                    : "Nonaktifkan Informasi?"}
              </DialogTitle>
              <DialogDescription>
                Apakah Anda yakin ingin{" "}
                {bulkConfirm.type === "Delete"
                  ? "menghapus permanen"
                  : bulkConfirm.type === "Active"
                    ? "mengaktifkan"
                    : "menonaktifkan"}{" "}
                <span className="font-semibold text-gray-700">
                  {bulkConfirm.items.length} informasi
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
                className={bulkConfirm.type === "Delete" ? "bg-red-500 hover:bg-red-600 text-white" : "bg-[#7a1f1f] hover:bg-[#631919] text-white"}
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

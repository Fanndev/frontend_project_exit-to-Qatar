import AdminLayout from "../../../../layouts/AdminLayout";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../../components/ui/dropdown-menu";
import { useEffect, useState, useCallback } from "react";
import type { ColumnConfig } from "../../../../types/table";
import { toast } from "react-toastify";
import MyPagination from "../../../../components/MyPagination";
import { MyTable } from "../../../../components/MyTable";
import { Button } from "../../../../components/ui/button";
import {
  Eye,
  MoreVertical,
  Search,
  Check,
  ShieldCheck,
  Ban,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { VisaPackage } from "../../../../types/visa";
import api from "../../../../services/axios";

const VISA_STATUS_OPTIONS = [
  { value: "", label: "Semua Status" },
  { value: "pending", label: "Pending" },
  { value: "submitted", label: "Submitted" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function StatusBadge({ value }: { value: string }) {
  const normalized = value?.toLowerCase() || "pending";
  const colors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800 border-amber-300",
    submitted: "bg-blue-100 text-blue-800 border-blue-300",
    approved: "bg-emerald-100 text-emerald-800 border-emerald-300",
    rejected: "bg-red-100 text-red-800 border-red-300",
  };
  const cls = colors[normalized] || colors.pending;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {value?.toUpperCase() || "PENDING"}
    </span>
  );
}

function PaymentBadge({ value }: { value: string }) {
  const normalized = value?.toLowerCase() || "unpaid";
  const colors: Record<string, string> = {
    paid: "bg-emerald-100 text-emerald-800 border-emerald-300",
    partial: "bg-blue-100 text-blue-800 border-blue-300",
    unpaid: "bg-amber-100 text-amber-800 border-amber-300",
  };
  const cls = colors[normalized] || colors.unpaid;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {value?.toUpperCase() || "UNPAID"}
    </span>
  );
}

function UpdateStatusModal({
  item, open, onOpenChange, onDone,
}: {
  item: VisaPackage; open: boolean; onOpenChange: (v: boolean) => void; onDone: () => void;
}) {
  const [newStatus, setNewStatus] = useState<string>(item.status ?? "pending");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setNewStatus(item.status ?? "pending");
  }, [item.id, item.status]);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await api.patch(`/v1/visa/${item.id}/`, { status: newStatus });
      toast.success(`Status visa ${item.full_name} berhasil diperbarui!`);
      onDone();
      onOpenChange(false);
    } catch {
      toast.error("Gagal memperbarui status.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Update Status Visa</DialogTitle>
          <DialogDescription>
            Perbarui status visa untuk <span className="font-semibold">{item.full_name}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="grid grid-cols-2 gap-2">
            {VISA_STATUS_OPTIONS.filter((o) => o.value !== "").map((s) => (
              <button
                key={s.value}
                onClick={() => setNewStatus(s.value)}
                className={[
                  "px-3 py-2 rounded-lg text-sm font-medium border-2 transition-all",
                  newStatus === s.value
                    ? "border-[#7a1f1f] bg-[#7a1f1f]/5 text-[#7a1f1f]"
                    : "border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                ].join(" ")}
              >
                {newStatus === s.value && <Check className="inline w-3.5 h-3.5 mr-1" />}
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>Batal</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={loading} className="bg-[#7a1f1f] hover:bg-[#651818] text-white">
            {loading ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RejectModal({
  item, open, onOpenChange, onDone,
}: {
  item: VisaPackage; open: boolean; onOpenChange: (v: boolean) => void; onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!reason.trim()) { toast.warn("Alasan wajib diisi."); return; }
    setLoading(true);
    try {
      await api.patch(`/v1/visa/${item.id}/`, { status: "rejected", rejection_reason: reason });
      toast.success(`Aplikasi ${item.full_name} ditolak.`);
      onDone();
      onOpenChange(false);
      setReason("");
    } catch {
      toast.error("Gagal menolak aplikasi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Tolak Aplikasi Visa</DialogTitle>
          <DialogDescription>
            Berikan alasan penolakan untuk <span className="font-semibold">{item.full_name}</span>.
          </DialogDescription>
        </DialogHeader>
        <div className="py-2">
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Alasan penolakan..."
            className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#7a1f1f]"
          />
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>Batal</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={loading || !reason.trim()} className="bg-red-600 hover:bg-red-700 text-white">
            Tolak Aplikasi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ActionCell({ item, onRefresh }: { item: VisaPackage; onRefresh: () => void }) {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [updateStatusOpen, setUpdateStatusOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  return (
    <div className="flex gap-1.5 items-center">
      <Button
        size="icon" variant="ghost"
        className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
        title="Lihat Detail"
        onClick={() => navigate(`/admin/visas/${item.id}`)}
      >
        <Eye className="w-4 h-4 text-emerald-600" />
      </Button>
      <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="ghost" className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50">
            <MoreVertical className="w-4 h-4 text-gray-500" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 rounded-xl p-1">
          <DropdownMenuItem
            className="cursor-pointer rounded-lg"
            onSelect={() => { setDropdownOpen(false); setTimeout(() => setUpdateStatusOpen(true), 80); }}
          >
            <ShieldCheck className="mr-2 h-4 w-4 text-indigo-500" /> Update Status
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-red-600 hover:bg-red-50 cursor-pointer rounded-lg"
            onSelect={() => { setDropdownOpen(false); setTimeout(() => setRejectOpen(true), 80); }}
          >
            <Ban className="mr-2 h-4 w-4" /> Tolak Aplikasi
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <UpdateStatusModal item={item} open={updateStatusOpen} onOpenChange={setUpdateStatusOpen} onDone={onRefresh} />
      <RejectModal item={item} open={rejectOpen} onOpenChange={setRejectOpen} onDone={onRefresh} />
    </div>
  );
}

export default function AdminVisaPage() {
  const [data, setData] = useState<VisaPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [pagination, setPagination] = useState({
    nextUrl: null as string | null,
    prevUrl: null as string | null,
    currentPage: 1,
    totalPages: 1,
    count: 0,
  });

  const fetchData = useCallback(async (url?: string) => {
    setLoading(true);
    try {
      let fetchUrl = url || `/v1/visa/`;
      if (!url) {
        const params = new URLSearchParams();
        if (searchQuery) params.append("search", searchQuery);
        if (filterStatus) params.append("status", filterStatus);
        fetchUrl = `/v1/visa/?${params.toString()}`;
      }
      const res = await api.get(fetchUrl);
      const payload = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setData(Array.isArray(payload) ? payload : []);
      const paginationData = res.data?.pagination ?? res.data;
      setPagination({
        nextUrl: paginationData?.next ?? null,
        prevUrl: paginationData?.previous ?? null,
        currentPage: paginationData?.current_page ?? 1,
        totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
        count: paginationData?.count ?? payload?.length ?? 0,
      });
    } catch {
      toast.error("Gagal mengambil data visa.");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, filterStatus]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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
    fetchData(url);
  };

  const columns: ColumnConfig<VisaPackage>[] = [
    {
      key: "full_name", label: "Nama & Kontak",
      render: (item) => (
        <div>
          <div className="font-semibold text-gray-900 text-sm">{item.full_name}</div>
          <div className="text-xs text-gray-500 mt-0.5">{item.contact_phone || "-"}</div>
        </div>
      ),
    },
    {
      key: "passport", label: "No. Paspor",
      render: (item) => <div className="text-sm text-gray-700">{item.passport_number || "-"}</div>,
    },
    {
      key: "status", label: "Status Visa",
      render: (item) => <StatusBadge value={item.status} />,
    },
    {
      key: "payment", label: "Pembayaran",
      render: (item) => <PaymentBadge value={item.payment_status} />,
    },
    {
      key: "actions", label: "Aksi",
      render: (item) => <ActionCell item={item} onRefresh={() => fetchData()} />,
    },
  ];

  const handleExportCsv = async () => {
    try {
      const res = await api.get("/v1/jamaah/visa-export-csv/", { responseType: "blob" });
      const href = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = href;
      a.download = "Data_Visa.csv";
      document.body.appendChild(a); a.click(); a.remove();
      toast.success("Data CSV Visa berhasil didownload!");
    } catch { toast.error("Gagal mengekspor data CSV."); }
  };

  const handleExportExcel = async () => {
    try {
      const res = await api.get("/v1/jamaah/visa-export-excel/", { responseType: "blob" });
      const href = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = href;
      a.download = "Data_Visa.xlsx";
      document.body.appendChild(a); a.click(); a.remove();
      toast.success("Data Excel Visa berhasil didownload!");
    } catch { toast.error("Gagal mengekspor data Excel."); }
  };

  return (
    <AdminLayout>
      <div className="container mx-auto py-10">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-8">Manajemen Visa</h1>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama / paspor..."
                className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f]"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f]"
            >
              {VISA_STATUS_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExportCsv} className="bg-white hover:bg-slate-50 text-slate-700">
              <FileText className="w-4 h-4 mr-2" /> Export CSV
            </Button>
            <Button variant="outline" onClick={handleExportExcel} className="bg-white hover:bg-slate-50 text-slate-700">
              <FileSpreadsheet className="w-4 h-4 mr-2" /> Export Excel
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <MyTable
            columns={columns}
            data={data}
            loading={loading}
            emptyMessage="Tidak ada data visa ditemukan."
          />
        </div>

        {!loading && pagination.totalPages > 1 && (
          <div className="mt-6 flex justify-center">
            <MyPagination
              prevUrl={pagination.prevUrl}
              nextUrl={pagination.nextUrl}
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              onNavigate={handlePagination}
            />
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

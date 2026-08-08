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
  ShieldCheck,
  Ban,
  Send,
  CreditCard,
  PlaneTakeoff,
  Download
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

const VISA_PAYMENT_OPTIONS = [
  { value: "", label: "Semua Pembayaran" },
  { value: "unpaid", label: "Unpaid" },
  { value: "partial", label: "Partial" },
  { value: "paid", label: "Paid" },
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

// UpdateStatusModal removed as we now use specific action endpoints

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
      await api.post(`/v1/visa/packages/${item.id}/reject/`, { rejection_reason: reason });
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

function PaymentDetailModal({ item, open, onOpenChange }: any) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<any>(null);

  useEffect(() => {
    if (open && item?.id) {
      setLoading(true);
      api.get(`/v1/visa/packages/${item.id}/`)
        .then(res => setDetail(res.data?.data || res.data))
        .catch(() => toast.error("Gagal memuat detail pembayaran"))
        .finally(() => setLoading(false));
    } else {
      setDetail(null);
    }
  }, [open, item]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detail Pembayaran Visa</DialogTitle>
          <DialogDescription>Informasi pembayaran untuk <span className="font-semibold">{item?.full_name}</span></DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="py-8 text-center text-sm text-gray-500">Memuat detail...</div>
        ) : detail ? (
          <div className="py-2 space-y-3 text-sm">
            <div className="flex justify-between border-b pb-2">
              <span className="text-gray-500">Status Pembayaran</span>
              <PaymentBadge value={detail.payment_status} />
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-gray-500">Metode</span>
              <span className="font-semibold capitalize">{(detail.payment_method || "-").replace("_", " ")}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-gray-500">Total Harga</span>
              <span className="font-semibold">Rp {Number(detail.total_price || 0).toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-gray-500">Dibayar</span>
              <span className="font-semibold text-emerald-600">Rp {Number(detail.amount_paid || 0).toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-gray-500">Sisa Tagihan</span>
              <span className="font-semibold text-red-600">Rp {Number(detail.remaining_amount || 0).toLocaleString('id-ID')}</span>
            </div>
            {detail.payment_proof && (
              <div className="pt-2">
                <span className="text-gray-500 block mb-2 font-medium">Bukti Pembayaran Terakhir</span>
                <a href={detail.payment_proof} target="_blank" rel="noreferrer" className="block relative group overflow-hidden rounded-lg border border-gray-200">
                  <img src={detail.payment_proof} alt="Bukti Pembayaran" className="w-full object-cover max-h-48 group-hover:scale-105 transition-transform duration-300" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Eye className="w-6 h-6 text-white" />
                  </div>
                </a>
              </div>
            )}
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-gray-500">Detail tidak ditemukan.</div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Tutup</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Modals for Actions
function ConfirmPaymentModal({ item, open, onOpenChange, onDone }: any) {
  const [loading, setLoading] = useState(false);
  const [fetchingDetail, setFetchingDetail] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [data, setData] = useState({ action: "approve", amount: "", note: "" });

  useEffect(() => {
    if (open && item?.id) {
      setFetchingDetail(true);
      api.get(`/v1/visa/packages/${item.id}/`)
        .then(res => {
          const d = res.data?.data || res.data;
          setDetail(d);
          if (d.remaining_amount) {
            setData(prev => ({ ...prev, amount: Number(d.remaining_amount).toString() }));
          }
        })
        .catch(() => toast.error("Gagal memuat detail visa"))
        .finally(() => setFetchingDetail(false));
    } else {
      setDetail(null);
      setData({ action: "approve", amount: "", note: "" });
    }
  }, [open, item]);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await api.post(`/v1/visa/packages/${item.id}/confirm-payment/`, {
        ...data,
        amount: Number(data.amount)
      });
      toast.success("Pembayaran dikonfirmasi!");
      onDone();
      onOpenChange(false);
    } catch { toast.error("Gagal konfirmasi pembayaran"); }
    finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Confirm Payment</DialogTitle>
          <DialogDescription>Konfirmasi pembayaran untuk {item.full_name}</DialogDescription>
        </DialogHeader>
        <div className="py-2 space-y-3">
          {fetchingDetail ? (
            <div className="text-sm text-gray-500 py-2 text-center">Memuat detail pembayaran...</div>
          ) : detail?.payment_proof ? (
            <div className="mb-4">
              <span className="text-sm block mb-1 font-medium">Bukti Pembayaran Terakhir</span>
              <a href={detail.payment_proof} target="_blank" rel="noreferrer" className="block relative group overflow-hidden rounded-lg border border-gray-200">
                <img src={detail.payment_proof} alt="Bukti Pembayaran" className="w-full object-cover max-h-40 group-hover:scale-105 transition-transform duration-300" />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Eye className="w-6 h-6 text-white" />
                </div>
              </a>
            </div>
          ) : (
            <div className="text-sm text-orange-500 py-2">Belum ada bukti pembayaran diunggah.</div>
          )}
          <div>
            <label className="text-sm block mb-1">Aksi</label>
            <select value={data.action} onChange={e => setData({...data, action: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
              <option value="approve">Approve</option>
              <option value="reject">Reject</option>
            </select>
          </div>
          <div>
            <label className="text-sm block mb-1">Jumlah (Amount)</label>
            <input type="number" value={data.amount} onChange={e => setData({...data, amount: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="text-sm block mb-1">Catatan</label>
            <input type="text" value={data.note} onChange={e => setData({...data, note: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>Batal</Button>
          <Button onClick={handleSubmit} disabled={loading} className="bg-amber-600 hover:bg-amber-700 text-white">Konfirmasi</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PayVisaModal({ item, open, onOpenChange, onDone }: any) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({ payment_type: "full", payment_method: "cash" });
  const [file, setFile] = useState<File | null>(null);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("payment_type", data.payment_type);
      fd.append("payment_method", data.payment_method);
      if (file) fd.append("payment_proof", file);
      
      await api.post(`/v1/visa/packages/${item.id}/pay/`, fd, { headers: { "Content-Type": "multipart/form-data" }});
      toast.success("Pembayaran berhasil disubmit!");
      onDone();
      onOpenChange(false);
    } catch { toast.error("Gagal submit pembayaran"); }
    finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Pay Visa</DialogTitle>
          <DialogDescription>Submit pembayaran untuk {item.full_name}</DialogDescription>
        </DialogHeader>
        <div className="py-2 space-y-3">
          <div>
            <label className="text-sm block mb-1">Tipe Pembayaran</label>
            <select value={data.payment_type} onChange={e => setData({...data, payment_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
              <option value="full">Full</option>
              <option value="dp">DP</option>
            </select>
          </div>
          <div>
            <label className="text-sm block mb-1">Metode Pembayaran</label>
            <select value={data.payment_method} onChange={e => setData({...data, payment_method: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
              <option value="cash">Cash</option>
              <option value="qris">QRIS</option>
              <option value="manual_transfer">Manual Transfer</option>
            </select>
          </div>
          <div>
            <label className="text-sm block mb-1">Bukti Pembayaran</label>
            <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>Batal</Button>
          <Button onClick={handleSubmit} disabled={loading} className="bg-green-600 hover:bg-green-700 text-white">Bayar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CreateVisaModal({ open, onOpenChange, onDone }: any) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({
    departure_wave_id: "",
    leader_name: "",
    leader_phone: "",
    leader_emergency_phone: "",
    accommodation_type: "",
    saudi_address: "",
    departure_from: "",
  });
  const [file, setFile] = useState<File | null>(null);

  const handleSubmit = async () => {
    if (!data.departure_wave_id || !file) {
      toast.warn("Wave ID dan Passport Photo wajib diisi!");
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(data).forEach(([k, v]) => fd.append(k, v));
      fd.append("disclaimer", "true");
      fd.append("leader_passport_photo", file);
      
      await api.post(`/v1/visa/packages/apply/`, fd, { headers: { "Content-Type": "multipart/form-data" }});
      toast.success("Visa berhasil didaftarkan!");
      onDone();
      onOpenChange(false);
    } catch { toast.error("Gagal mendaftarkan visa"); }
    finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tambah Visa</DialogTitle>
          <DialogDescription>Daftarkan paket visa baru.</DialogDescription>
        </DialogHeader>
        <div className="py-2 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm block mb-1">Wave ID *</label>
              <input type="number" value={data.departure_wave_id} onChange={e => setData({...data, departure_wave_id: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-sm block mb-1">Passport Photo *</label>
              <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} className="w-full px-3 py-1.5 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-sm block mb-1">Nama Pendaftar</label>
              <input type="text" value={data.leader_name} onChange={e => setData({...data, leader_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-sm block mb-1">No. HP</label>
              <input type="text" value={data.leader_phone} onChange={e => setData({...data, leader_phone: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-sm block mb-1">Darurat HP</label>
              <input type="text" value={data.leader_emergency_phone} onChange={e => setData({...data, leader_emergency_phone: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-sm block mb-1">Akomodasi</label>
              <input type="text" value={data.accommodation_type} onChange={e => setData({...data, accommodation_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-sm block mb-1">Alamat Kedua (Opsional)</label>
              <input type="text" value={data.saudi_address} onChange={e => setData({...data, saudi_address: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="text-sm block mb-1">Keberangkatan Dari</label>
              <input type="text" value={data.departure_from} onChange={e => setData({...data, departure_from: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>Batal</Button>
          <Button onClick={handleSubmit} disabled={loading} className="bg-[#7a1f1f] hover:bg-[#651818] text-white">Simpan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ActionCell({ item, onRefresh }: { item: VisaPackage; onRefresh: () => void }) {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [confirmPaymentOpen, setConfirmPaymentOpen] = useState(false);
  const [payVisaOpen, setPayVisaOpen] = useState(false);
  const [paymentDetailOpen, setPaymentDetailOpen] = useState(false);

  const handleAction = async (actionPath: string, successMsg: string) => {
    try {
      await api.post(`/v1/visa/packages/${item.id}/${actionPath}/`);
      toast.success(successMsg);
      onRefresh();
    } catch {
      toast.error(`Gagal melakukan aksi.`);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get(`/v1/visa/packages/${item.id}/export/csv/`, { responseType: "blob" });
      const href = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = href;
      a.download = `Visa_${item.id}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
      toast.success("Data CSV Visa berhasil didownload!");
    } catch { toast.error("Gagal mengekspor data CSV."); }
  };

  const handleExportExcel = async () => {
    try {
      const res = await api.get(`/v1/visa/packages/${item.id}/export/excel/`, { responseType: "blob" });
      const href = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = href;
      a.download = `Visa_${item.id}.xlsx`;
      document.body.appendChild(a); a.click(); a.remove();
      toast.success("Data Excel Visa berhasil didownload!");
    } catch { toast.error("Gagal mengekspor data Excel."); }
  };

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
        <DropdownMenuContent align="end" className="w-56 rounded-xl p-1">
          <DropdownMenuItem className="cursor-pointer rounded-lg" onSelect={(e) => { e.preventDefault(); handleAction("submit", "Visa disubmit!"); setDropdownOpen(false); }}>
            <Send className="mr-2 h-4 w-4 text-blue-500" /> Submit to Imigrasi
          </DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer rounded-lg" onSelect={(e) => { e.preventDefault(); handleAction("approve", "Visa disetujui!"); setDropdownOpen(false); }}>
            <ShieldCheck className="mr-2 h-4 w-4 text-emerald-500" /> Approve Visa
          </DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer rounded-lg" onSelect={(e) => { e.preventDefault(); setConfirmPaymentOpen(true); setDropdownOpen(false); }}>
            <CreditCard className="mr-2 h-4 w-4 text-amber-500" /> Confirm Payment
          </DropdownMenuItem>
          {item.payment_status?.toLowerCase() !== "paid" && (
            <DropdownMenuItem className="cursor-pointer rounded-lg" onSelect={(e) => { e.preventDefault(); setPayVisaOpen(true); setDropdownOpen(false); }}>
              <CreditCard className="mr-2 h-4 w-4 text-green-600" /> Pay Visa
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="cursor-pointer rounded-lg" onSelect={(e) => { e.preventDefault(); setPaymentDetailOpen(true); setDropdownOpen(false); }}>
            <Eye className="mr-2 h-4 w-4 text-emerald-600" /> Detail Pembayaran
          </DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer rounded-lg" onSelect={(e) => { e.preventDefault(); handleAction("depart", "Ditandai sudah berangkat!"); setDropdownOpen(false); }}>
            <PlaneTakeoff className="mr-2 h-4 w-4 text-indigo-500" /> Mark Departed
          </DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer rounded-lg" onSelect={(e) => { e.preventDefault(); handleExportCsv(); setDropdownOpen(false); }}>
            <Download className="mr-2 h-4 w-4 text-slate-500" /> Export CSV
          </DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer rounded-lg" onSelect={(e) => { e.preventDefault(); handleExportExcel(); setDropdownOpen(false); }}>
            <Download className="mr-2 h-4 w-4 text-slate-500" /> Export Excel
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-red-600 hover:bg-red-50 cursor-pointer rounded-lg"
            onSelect={() => { setDropdownOpen(false); setTimeout(() => setRejectOpen(true), 80); }}
          >
            <Ban className="mr-2 h-4 w-4" /> Tolak Aplikasi
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RejectModal item={item} open={rejectOpen} onOpenChange={setRejectOpen} onDone={onRefresh} />
      <ConfirmPaymentModal item={item} open={confirmPaymentOpen} onOpenChange={setConfirmPaymentOpen} onDone={onRefresh} />
      <PayVisaModal item={item} open={payVisaOpen} onOpenChange={setPayVisaOpen} onDone={onRefresh} />
      <PaymentDetailModal item={item} open={paymentDetailOpen} onOpenChange={setPaymentDetailOpen} />
    </div>
  );
}

export default function AdminVisaPage() {
  const [data, setData] = useState<VisaPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPayment, setFilterPayment] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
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
      let fetchUrl = url || `/v1/visa/packages/`;
      if (!url) {
        const params = new URLSearchParams();
        if (searchQuery) params.append("search", searchQuery);
        if (filterStatus) params.append("status", filterStatus);
        if (filterPayment) params.append("payment_status", filterPayment);
        params.append("page_size", "25");
        fetchUrl = `/v1/visa/packages/?${params.toString()}`;
      }
      let relativeUrl = fetchUrl;
      try {
        const urlObj = new URL(fetchUrl, window.location.origin);
        relativeUrl = urlObj.pathname + urlObj.search;
        if (relativeUrl.startsWith("/api/v1/")) {
          relativeUrl = relativeUrl.replace("/api/v1/", "/v1/");
        } else if (relativeUrl.startsWith("/api/")) {
          relativeUrl = relativeUrl.replace("/api/", "/");
        }
      } catch (e) {
        // already relative
      }
      const res = await api.get(relativeUrl);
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
  }, [searchQuery, filterStatus, filterPayment]);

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

  const columns: ColumnConfig<any>[] = [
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

  // Global Export CSV/Excel handlers removed as they are now row-level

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
            <select
              value={filterPayment}
              onChange={(e) => setFilterPayment(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f]"
            >
              {VISA_PAYMENT_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </div>

          <div className="flex gap-2">
            <Button onClick={() => setCreateOpen(true)} className="bg-[#7a1f1f] hover:bg-[#651818] text-white">
              + Tambah Visa
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <MyTable
            columns={columns}
            data={data}
            isLoading={loading}
            detailURL="/admin/visas"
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

      <CreateVisaModal open={createOpen} onOpenChange={setCreateOpen} onDone={() => fetchData()} />
    </AdminLayout>
  );
}

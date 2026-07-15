import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import AdminLayout from "../../../../layouts/AdminLayout";
import { Button } from "../../../../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../components/ui/dialog";
import { ArrowLeft, User, CheckCircle2, PlaneTakeoff, CreditCard, Send, ShieldCheck, Ban, Clock, Edit, Download } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../../../services/axios";
import type { VisaPackage } from "../../../../types/visa";

export default function AdminVisaDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<VisaPackage | null>(null);
  const [loading, setLoading] = useState(true);

  const [timeline, setTimeline] = useState<any[]>([]);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editData, setEditData] = useState({ leader_name: "", leader_phone: "", accommodation_type: "", admin_notes: "" });
  const [confirmPaymentOpen, setConfirmPaymentOpen] = useState(false);
  const [payVisaOpen, setPayVisaOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmPaymentData, setConfirmPaymentData] = useState({ action: "approve", amount: "", note: "" });
  const [payVisaData, setPayVisaData] = useState({ payment_type: "full", payment_method: "cash" });
  const [payFile, setPayFile] = useState<File | null>(null);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/v1/visa/packages/${id}/`);
      setData(res.data?.data ?? res.data);
      try {
        const tRes = await api.get(`/v1/visa/packages/${id}/timeline/`);
        setTimeline(tRes.data?.data ?? tRes.data ?? []);
      } catch {
        // ignore timeline error
      }
    } catch {
      toast.error("Gagal memuat detail visa.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const handleAction = async (actionPath: string, successMsg: string, body = {}) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/visa/packages/${id}/${actionPath}/`, body);
      toast.success(successMsg);
      fetchDetail();
    } catch {
      toast.error("Gagal memproses aksi.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = () => {
    if (!rejectReason.trim()) { toast.warn("Alasan wajib diisi."); return; }
    handleAction("reject", "Aplikasi ditolak.", { rejection_reason: rejectReason });
    setRejectOpen(false);
    setRejectReason("");
  };

  const handleEditSubmit = async () => {
    setActionLoading(true);
    try {
      await api.patch(`/v1/visa/packages/${id}/`, editData);
      toast.success("Detail visa berhasil diperbarui!");
      setEditOpen(false);
      fetchDetail();
    } catch {
      toast.error("Gagal memperbarui visa.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleExport = async (type: "csv" | "excel") => {
    try {
      const res = await api.get(`/v1/visa/packages/${id}/export/${type}/`, { responseType: "blob" });
      const href = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = href;
      a.download = `Visa_${id}.${type === "csv" ? "csv" : "xlsx"}`;
      document.body.appendChild(a); a.click(); a.remove();
      toast.success(`Data ${type.toUpperCase()} berhasil didownload!`);
    } catch { toast.error(`Gagal mengekspor data ${type.toUpperCase()}.`); }
  };

  const handleConfirmPayment = async () => {
    setActionLoading(true);
    try {
      await api.post(`/v1/visa/packages/${id}/confirm-payment/`, {
        ...confirmPaymentData,
        amount: Number(confirmPaymentData.amount)
      });
      toast.success("Pembayaran dikonfirmasi!");
      setConfirmPaymentOpen(false);
      fetchDetail();
    } catch { toast.error("Gagal konfirmasi pembayaran"); }
    finally { setActionLoading(false); }
  };

  const handlePayVisa = async () => {
    setActionLoading(true);
    try {
      const fd = new FormData();
      fd.append("payment_type", payVisaData.payment_type);
      fd.append("payment_method", payVisaData.payment_method);
      if (payFile) fd.append("payment_proof", payFile);
      
      await api.post(`/v1/visa/packages/${id}/pay/`, fd, { headers: { "Content-Type": "multipart/form-data" }});
      toast.success("Pembayaran berhasil disubmit!");
      setPayVisaOpen(false);
      fetchDetail();
    } catch { toast.error("Gagal submit pembayaran"); }
    finally { setActionLoading(false); }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[500px]">
          <div className="w-8 h-8 border-4 border-[#7a1f1f] border-t-transparent rounded-full animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  if (!data) {
    return (
      <AdminLayout>
        <div className="container mx-auto py-10 text-center">
          <p className="text-gray-500 mb-4">Data visa tidak ditemukan.</p>
          <Button onClick={() => navigate("/admin/visas")} variant="outline">
            Kembali ke Daftar Visa
          </Button>
        </div>
      </AdminLayout>
    );
  }

  const formatCurrency = (val: string | number) => {
    if (!val) return "Rp 0";
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(val));
  };

  return (
    <AdminLayout>
      <div className="container mx-auto py-10 max-w-5xl">
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/admin/visas")}
            className="hover:bg-slate-100"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Detail Visa: {data.full_name}
            </h1>
            <p className="text-sm text-slate-500">ID Aplikasi: #{data.id}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mb-6 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <Button variant="outline" onClick={() => handleAction("submit", "Visa disubmit!")} disabled={actionLoading} className="text-blue-600 hover:bg-blue-50 border-blue-200">
            <Send className="w-4 h-4 mr-2" /> Submit ke Imigrasi
          </Button>
          <Button variant="outline" onClick={() => handleAction("approve", "Visa disetujui!")} disabled={actionLoading} className="text-emerald-600 hover:bg-emerald-50 border-emerald-200">
            <ShieldCheck className="w-4 h-4 mr-2" /> Approve Visa
          </Button>
          <Button variant="outline" onClick={() => setConfirmPaymentOpen(true)} disabled={actionLoading} className="text-amber-600 hover:bg-amber-50 border-amber-200">
            <CreditCard className="w-4 h-4 mr-2" /> Confirm Payment
          </Button>
          <Button variant="outline" onClick={() => setPayVisaOpen(true)} disabled={actionLoading} className="text-green-600 hover:bg-green-50 border-green-200">
            <CreditCard className="w-4 h-4 mr-2" /> Pay Visa
          </Button>
          <Button variant="outline" onClick={() => handleAction("depart", "Tandai sudah berangkat!")} disabled={actionLoading} className="text-indigo-600 hover:bg-indigo-50 border-indigo-200">
            <PlaneTakeoff className="w-4 h-4 mr-2" /> Mark Departed
          </Button>
          <Button variant="outline" onClick={() => setRejectOpen(true)} disabled={actionLoading} className="text-red-600 hover:bg-red-50 border-red-200">
            <Ban className="w-4 h-4 mr-2" /> Tolak Aplikasi
          </Button>
          <div className="w-px h-6 bg-slate-200 mx-2 self-center hidden sm:block" />
          <Button variant="outline" onClick={() => {
            setEditData({
              leader_name: data?.leader_name || data?.full_name || "",
              leader_phone: data?.leader_phone || data?.contact_phone || "",
              accommodation_type: data?.accommodation_type || "",
              admin_notes: data?.admin_notes || "",
            });
            setEditOpen(true);
          }} disabled={actionLoading} className="text-slate-600 hover:bg-slate-50 border-slate-200">
            <Edit className="w-4 h-4 mr-2" /> Edit Visa
          </Button>
          <Button variant="outline" onClick={() => handleExport("csv")} disabled={actionLoading} className="text-slate-600 hover:bg-slate-50 border-slate-200">
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport("excel")} disabled={actionLoading} className="text-slate-600 hover:bg-slate-50 border-slate-200">
            <Download className="w-4 h-4 mr-2" /> Export Excel
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            {/* Personal Info */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h2 className="font-semibold flex items-center gap-2 text-slate-800">
                  <User className="w-4 h-4 text-[#7a1f1f]" /> Informasi Personal
                </h2>
              </div>
              <div className="p-6 grid grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Nama Lengkap</label>
                  <p className="font-medium text-slate-900">{data.full_name}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">No. Paspor</label>
                  <p className="font-medium text-slate-900">{data.passport_number}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">No. WhatsApp</label>
                  <p className="font-medium flex items-center gap-2">
                    {data.contact_phone}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Kontak Darurat</label>
                  <p className="font-medium flex items-center gap-2">
                    {data.emergency_phone}
                  </p>
                </div>
              </div>
            </div>

            {/* Wave & Package Info */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h2 className="font-semibold flex items-center gap-2 text-slate-800">
                  <PlaneTakeoff className="w-4 h-4 text-[#7a1f1f]" /> Informasi Gelombang & Paket
                </h2>
              </div>
              <div className="p-6 grid grid-cols-2 gap-6">
                <div className="col-span-2 md:col-span-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Nama Paket</label>
                  <p className="font-medium text-slate-900">{data.package_name || "-"}</p>
                </div>
                <div className="col-span-2 md:col-span-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Gelombang</label>
                  <p className="font-medium text-slate-900">{data.wave_info?.wave_name || "-"}</p>
                </div>
                {data.wave_info?.departure_date && (
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Rencana Keberangkatan</label>
                    <p className="font-medium text-slate-900">{new Date(data.wave_info.departure_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Travel Info */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h2 className="font-semibold flex items-center gap-2 text-slate-800">
                  <PlaneTakeoff className="w-4 h-4 text-[#7a1f1f]" /> Informasi Perjalanan & Akomodasi
                </h2>
              </div>
              <div className="p-6 grid grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Keberangkatan Dari</label>
                  <p className="font-medium text-slate-900">{data.departure_from || "-"}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Tipe Akomodasi</label>
                  <p className="font-medium uppercase inline-block px-2.5 py-0.5 rounded text-xs bg-slate-100 border border-slate-200">
                    {data.accommodation_type || "-"}
                  </p>
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Alamat Kedua</label>
                  <p className="font-medium text-slate-900">{data.saudi_address || "-"}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Status Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-[#7a1f1f]"></div>
              <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#7a1f1f]" /> Status Aplikasi
              </h3>
              
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Status Visa</p>
                  <div className="inline-block px-3 py-1 rounded-md text-sm font-semibold uppercase border bg-slate-50 text-slate-700">
                    {data.status || "PENDING"}
                  </div>
                </div>

                {data.visa_number && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Nomor Visa</p>
                    <p className="font-medium">{data.visa_number}</p>
                  </div>
                )}
                
                {data.visa_issue_date && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Tanggal Terbit</p>
                    <p className="font-medium">{new Date(data.visa_issue_date).toLocaleDateString('id-ID')}</p>
                  </div>
                )}
                
                {data.visa_expiry_date && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Berlaku Sampai</p>
                    <p className="font-medium">{new Date(data.visa_expiry_date).toLocaleDateString('id-ID')}</p>
                  </div>
                )}

                {/* Status Timestamps */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {data.submitted_at && (
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500">Disubmit:</span>
                      <span className="font-medium">{new Date(data.submitted_at).toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  {data.approved_at && (
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500">Disetujui:</span>
                      <span className="font-medium text-emerald-600">{new Date(data.approved_at).toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  {data.rejected_at && (
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500">Ditolak:</span>
                      <span className="font-medium text-red-600">{new Date(data.rejected_at).toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  {data.rejection_reason && (
                    <div className="mt-2 p-2 bg-red-50 text-red-700 text-xs rounded border border-red-100">
                      <strong>Alasan Penolakan:</strong> {data.rejection_reason}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Departure Status */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-semibold flex items-center gap-2 text-slate-800">
                  <PlaneTakeoff className="w-4 h-4 text-[#7a1f1f]" /> Status Keberangkatan
                </h3>
              </div>
              <div className="p-6">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${data.is_departed ? "bg-emerald-500" : "bg-amber-500"}`} />
                  <span className="font-semibold">{data.is_departed ? "Sudah Berangkat" : "Belum Berangkat"}</span>
                </div>
                {data.departed_at && (
                  <p className="text-sm text-slate-500 mt-2">
                    Waktu Keberangkatan: {new Date(data.departed_at).toLocaleString('id-ID')}
                  </p>
                )}
              </div>
            </div>

            {/* Payment Info */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-semibold flex items-center gap-2 text-slate-800">
                  <CreditCard className="w-4 h-4 text-[#7a1f1f]" /> Pembayaran
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-500">Status</span>
                  <span className="font-semibold uppercase text-sm">
                    {data.payment_status}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-500">Metode</span>
                  <span className="font-medium text-sm">{data.payment_method?.replace("_", " ").toUpperCase() || "-"}</span>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-slate-500">Total Biaya Visa</span>
                    <span className="font-semibold">{formatCurrency(data.visa_price || data.total_price)}</span>
                  </div>
                  {data.dp_amount && (
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm text-slate-500">Minimal DP</span>
                      <span className="font-semibold text-slate-700">{formatCurrency(data.dp_amount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-slate-500">Sudah Dibayar</span>
                    <span className="font-semibold text-emerald-600">{formatCurrency(data.amount_paid)}</span>
                  </div>
                  {(data.remaining_amount > 0 || (Number(data.visa_price || data.total_price) - Number(data.amount_paid)) > 0) && (
                    <div className="flex justify-between items-center pt-1 border-t border-slate-100 border-dashed mt-1">
                      <span className="text-sm text-slate-500">Sisa Tagihan</span>
                      <span className="font-bold text-red-600">{formatCurrency(data.remaining_amount || (Number(data.visa_price || data.total_price) - Number(data.amount_paid)))}</span>
                    </div>
                  )}
                  {data.paid_at && (
                    <div className="flex justify-between items-center pt-2 mt-2">
                      <span className="text-xs text-slate-400">Terakhir Bayar</span>
                      <span className="text-xs text-slate-500">{new Date(data.paid_at).toLocaleString('id-ID')}</span>
                    </div>
                  )}
                </div>

                {data.payment_proof && (
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 mb-2">BUKTI PEMBAYARAN</p>
                    <a href={data.payment_proof} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-slate-200 group">
                      <img src={data.payment_proof} alt="Payment Proof" className="w-full h-32 object-cover group-hover:opacity-90 transition-opacity" />
                    </a>
                  </div>
                )}
              </div>
            </div>
            
            {/* Passport Photo */}
            {data.passport_photo && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                  <h3 className="font-semibold text-slate-800">Foto Paspor</h3>
                </div>
                <div className="p-4">
                  <a href={data.passport_photo} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-slate-200">
                    <img src={data.passport_photo} alt="Paspor" className="w-full h-auto object-cover" />
                  </a>
                </div>
              </div>
            )}
            
            {/* Admin Notes */}
            {data.admin_notes && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-6">
                <div className="px-6 py-4 border-b border-slate-100 bg-amber-50">
                  <h3 className="font-semibold text-amber-800">Catatan Admin</h3>
                </div>
                <div className="p-6">
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{data.admin_notes}</p>
                </div>
              </div>
            )}
            
            {/* Timeline */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-6">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-semibold flex items-center gap-2 text-slate-800">
                  <Clock className="w-4 h-4 text-[#7a1f1f]" /> Timeline Status
                </h3>
              </div>
              <div className="p-6">
                {timeline.length > 0 ? (
                  <div className="space-y-4">
                    {timeline.map((t, idx) => (
                      <div key={idx} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-2.5 h-2.5 rounded-full bg-[#7a1f1f] mt-1.5" />
                          {idx !== timeline.length - 1 && <div className="w-px h-full bg-slate-200 my-1" />}
                        </div>
                        <div className="pb-4">
                          <p className="font-semibold text-sm text-slate-800 capitalize">{t.status}</p>
                          {t.notes && <p className="text-sm text-slate-500 mt-0.5">{t.notes}</p>}
                          <p className="text-xs text-slate-400 mt-1">{new Date(t.created_at).toLocaleString('id-ID')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">Tidak ada data timeline.</p>
                )}
              </div>
            </div>

          </div>
        </div>

        <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Tolak Aplikasi Visa</DialogTitle>
              <DialogDescription>Berikan alasan penolakan.</DialogDescription>
            </DialogHeader>
            <div className="py-2">
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Alasan penolakan..."
                className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#7a1f1f]"
              />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" disabled={actionLoading}>Batal</Button>
              </DialogClose>
              <Button onClick={handleReject} disabled={actionLoading || !rejectReason.trim()} className="bg-red-600 hover:bg-red-700 text-white">
                Tolak Aplikasi
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className="sm:max-w-[450px]">
            <DialogHeader>
              <DialogTitle>Edit Data Visa</DialogTitle>
              <DialogDescription>Perbarui informasi detail visa.</DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Nama Pemimpin / Pendaftar</label>
                <input
                  type="text"
                  value={editData.leader_name}
                  onChange={(e) => setEditData({ ...editData, leader_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#7a1f1f]"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Nomor Telepon</label>
                <input
                  type="text"
                  value={editData.leader_phone}
                  onChange={(e) => setEditData({ ...editData, leader_phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#7a1f1f]"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Tipe Akomodasi</label>
                <input
                  type="text"
                  value={editData.accommodation_type}
                  onChange={(e) => setEditData({ ...editData, accommodation_type: e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#7a1f1f]"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Catatan Admin</label>
                <textarea
                  rows={3}
                  value={editData.admin_notes}
                  onChange={(e) => setEditData({ ...editData, admin_notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#7a1f1f]"
                />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" disabled={actionLoading}>Batal</Button>
              </DialogClose>
              <Button onClick={handleEditSubmit} disabled={actionLoading} className="bg-[#7a1f1f] hover:bg-[#651818] text-white">
                Simpan Perubahan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={confirmPaymentOpen} onOpenChange={setConfirmPaymentOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Confirm Payment</DialogTitle>
              <DialogDescription>Konfirmasi pembayaran untuk {data.full_name}</DialogDescription>
            </DialogHeader>
            <div className="py-2 space-y-3">
              <div>
                <label className="text-sm block mb-1">Aksi</label>
                <select value={confirmPaymentData.action} onChange={e => setConfirmPaymentData({...confirmPaymentData, action: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                  <option value="approve">Approve</option>
                  <option value="reject">Reject</option>
                </select>
              </div>
              <div>
                <label className="text-sm block mb-1">Jumlah (Amount)</label>
                <input type="number" value={confirmPaymentData.amount} onChange={e => setConfirmPaymentData({...confirmPaymentData, amount: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="text-sm block mb-1">Catatan</label>
                <input type="text" value={confirmPaymentData.note} onChange={e => setConfirmPaymentData({...confirmPaymentData, note: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmPaymentOpen(false)} disabled={actionLoading}>Batal</Button>
              <Button onClick={handleConfirmPayment} disabled={actionLoading} className="bg-amber-600 hover:bg-amber-700 text-white">Konfirmasi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={payVisaOpen} onOpenChange={setPayVisaOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Pay Visa</DialogTitle>
              <DialogDescription>Submit pembayaran untuk {data.full_name}</DialogDescription>
            </DialogHeader>
            <div className="py-2 space-y-3">
              <div>
                <label className="text-sm block mb-1">Tipe Pembayaran</label>
                <select value={payVisaData.payment_type} onChange={e => setPayVisaData({...payVisaData, payment_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                  <option value="full">Full</option>
                  <option value="dp">DP</option>
                </select>
              </div>
              <div>
                <label className="text-sm block mb-1">Metode Pembayaran</label>
                <select value={payVisaData.payment_method} onChange={e => setPayVisaData({...payVisaData, payment_method: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                  <option value="cash">Cash</option>
                  <option value="qris">QRIS</option>
                  <option value="manual_transfer">Manual Transfer</option>
                </select>
              </div>
              <div>
                <label className="text-sm block mb-1">Bukti Pembayaran</label>
                <input type="file" onChange={e => setPayFile(e.target.files?.[0] || null)} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPayVisaOpen(false)} disabled={actionLoading}>Batal</Button>
              <Button onClick={handlePayVisa} disabled={actionLoading} className="bg-green-600 hover:bg-green-700 text-white">Bayar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}

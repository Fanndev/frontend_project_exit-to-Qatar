import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import api from "../../../../../services/axios";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../../components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../../../components/ui/dropdown-menu";
import { Button } from "../../../../../components/ui/button";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Eye,
  Pencil,
  MoreVertical,
  CreditCard,
  MessageSquare,
  Ban,
  ShieldCheck,
  ArrowRightLeft,
  Bus,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import type { Customer, CustomerServiceType } from "../../../../../types/customer";
import { getCustomerPaymentMethod, isCashPaymentMethod } from "./CustomerBadges";
import { UpdateStatusModal } from "../modals/UpdateStatusModal";
import { PindahPaketModal } from "../modals/PindahPaketModal";
import { PerbaruiDataVisaModal } from "../modals/PerbaruiDataVisaModal";
import { BroadcastWAModal } from "../modals/BroadcastWAModal";
import PindahKursiModal from "../PindahKursiModal";

export function ActionCell({
  item,
  onRefresh,
  activeService,
  verificationStatus,
  handleApproveJamaah,
  approvingId,
}: {
  item: Customer;
  onRefresh: () => void;
  activeService: CustomerServiceType;
  verificationStatus: "pending" | "verified" | "cancelled";
  handleApproveJamaah: (id: number | string) => Promise<void>;
  approvingId: string | number | null;
}) {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [updateStatusOpen, setUpdateStatusOpen] = useState(false);
  const [pindahPaketOpen, setPindahPaketOpen] = useState(false);
  const [pindahKursiOpen, setPindahKursiOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [blacklistOpen, setBlacklistOpen] = useState(false);
  const [blacklistReason, setBlacklistReason] = useState("");
  const [blacklistLoading, setBlacklistLoading] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectLoading, setRejectLoading] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [perbaruiVisaOpen, setPerbaruiVisaOpen] = useState(false);

  const isPending = item.status?.toLowerCase() === "pending_approval";
  const paymentMethod = getCustomerPaymentMethod(item);
  const isCash = isCashPaymentMethod(paymentMethod);
  const isPaymentVerified = ["dp_paid", "fully_paid"].includes(item.invoice?.status ?? "");
  const canApprove = isPaymentVerified || isCash;
  const isThisApproveLoading = approvingId === item.id;

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.warn("Alasan penolakan wajib diisi.");
      return;
    }
    setRejectLoading(true);
    try {
      await api.patch(`/v1/jamaah/${item.id}/reject/`, { reason: rejectReason });
      toast.success(`${item.full_name} ditolak. Notifikasi dikirim.`);
      setRejectOpen(false);
      setRejectReason("");
      onRefresh();
    } catch (err: any) {
      console.error("Failed to reject jamaah:", err?.response?.status, err?.response?.data, err?.config?.url);
      const msg = err?.response?.data?.detail ?? "Gagal reject jamaah.";
      toast.error(msg);
    } finally {
      setRejectLoading(false);
    }
  };

  return (
    <>
      <div className="flex w-full max-w-[260px] flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
        {/* Approve / Reject quick buttons for pending items */}
        {isPending && (
          <>
            <Button
              size="sm"
              variant="outline"
              className={`h-8 ${
                canApprove
                  ? "border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800 font-semibold"
                  : "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed opacity-60"
              }`}
              disabled={isThisApproveLoading || !canApprove}
              title={
                !canApprove
                  ? "Pembayaran belum terverifikasi"
                  : isCash && !isPaymentVerified
                  ? "Approve data jamaah (Metode Bayar di Tempat / Cash)"
                  : "Approve data jamaah"
              }
              onClick={() => handleApproveJamaah(item.id)}
            >
              {isThisApproveLoading ? (
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4 mr-1.5" />
              )}
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 border-red-200 bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800"
              onClick={() => setRejectOpen(true)}
              disabled={isThisApproveLoading || rejectLoading}
            >
              {rejectLoading ? (
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4 mr-1.5" />
              )}
              Reject
            </Button>
          </>
        )}

        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
          title="Lihat Detail Jamaah"
          onClick={() => navigate(`/admin/customers/${item.id}`)}
        >
          <Eye className="w-4 h-4 text-emerald-600" />
        </Button>

        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
          title="Edit Data"
          onClick={() => navigate(`/admin/customers/form?id=${item.id}`)}
        >
          <Pencil className="w-4 h-4 text-blue-600" />
        </Button>

        <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50" onClick={(e) => e.stopPropagation()}>
              <MoreVertical className="w-4 h-4 text-gray-500" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-xl border-slate-200 p-1" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem
              className="cursor-pointer rounded-lg"
              onClick={() => navigate(`/admin/payments?invoice=${item.invoice?.id}`)}
            >
              <CreditCard className="mr-2 h-4 w-4 text-slate-500" />
              Lihat Pembayaran
            </DropdownMenuItem>

            <DropdownMenuItem
              className="cursor-pointer rounded-lg text-green-700 hover:bg-green-50"
              onSelect={() => { setDropdownOpen(false); setTimeout(() => setBroadcastOpen(true), 80); }}
            >
              <MessageSquare className="mr-2 h-4 w-4 text-green-600" />
              <span className="font-medium text-green-700">Broadcast WA</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              className={`cursor-pointer rounded-lg ${
                (item as any).can_edit_data 
                  ? "text-rose-600 hover:bg-rose-50" 
                  : "text-emerald-600 hover:bg-emerald-50"
              }`}
              onClick={async () => {
                const currentStatus = (item as any).can_edit_data;
                const newStatus = !currentStatus;
                
                try {
                  await api.patch(`/v1/jamaah/${item.id}/`, {
                    can_edit_data: newStatus
                  });
                  toast.success(newStatus ? "Akses ubah data diaktifkan." : "Akses ubah data dinonaktifkan.");
                  onRefresh();
                } catch (err: any) {
                  toast.error("Gagal mengubah akses data.");
                }
              }}
            >
              {(item as any).can_edit_data ? (
                <>
                  <Ban className="mr-2 h-4 w-4 text-rose-600" />
                  <span className="font-medium text-rose-600">Tutup Akses Edit (Close Edit)</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="mr-2 h-4 w-4 text-emerald-600" />
                  <span className="font-medium text-emerald-600">Buka Akses Edit (Open Edit)</span>
                </>
              )}
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              className="cursor-pointer rounded-lg text-emerald-700 hover:bg-emerald-50 font-medium"
              onSelect={() => { setDropdownOpen(false); setTimeout(() => setPerbaruiVisaOpen(true), 80); }}
            >
              <ShieldCheck className="mr-2 h-4 w-4 text-emerald-600" />
              <span>Perbarui Data Visa</span>
            </DropdownMenuItem>

            {(activeService === 'visa-only' || activeService === 'reactivation') && (
              <DropdownMenuItem
                className="cursor-pointer rounded-lg"
                onSelect={() => { setDropdownOpen(false); setTimeout(() => setUpdateStatusOpen(true), 80); }}
              >
                <ShieldCheck className="mr-2 h-4 w-4 text-indigo-500" />
                Update Status
              </DropdownMenuItem>
            )}

            <DropdownMenuItem
              className="cursor-pointer rounded-lg"
              onSelect={() => { setDropdownOpen(false); setTimeout(() => setPindahPaketOpen(true), 80); }}
            >
              <ArrowRightLeft className="mr-2 h-4 w-4 text-blue-500" />
              Pindah Paket dan Variant Paket
            </DropdownMenuItem>

            {activeService === 'paket' && (
              <DropdownMenuItem
                className="cursor-pointer rounded-lg"
                onSelect={() => { setDropdownOpen(false); setTimeout(() => setPindahKursiOpen(true), 80); }}
              >
                <Bus className="mr-2 h-4 w-4 text-emerald-500" />
                Pindah Bus & Kursi
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator />

            {verificationStatus === "verified" && (
              <>
                <DropdownMenuItem
                  className="text-red-600 hover:bg-red-50 focus:bg-red-50 cursor-pointer rounded-lg"
                  onSelect={() => { setDropdownOpen(false); setTimeout(() => setCancelOpen(true), 80); }}
                >
                  <Ban className="mr-2 h-4 w-4" /> Batalkan Keberangkatan
                </DropdownMenuItem>

                {activeService === 'paket' && (
                  <DropdownMenuItem
                    className="text-red-800 hover:bg-red-50 focus:bg-red-50 cursor-pointer rounded-lg"
                    onSelect={() => { setDropdownOpen(false); setTimeout(() => setBlacklistOpen(true), 80); }}
                  >
                    <AlertTriangle className="mr-2 h-4 w-4 text-red-700" /> Blacklist Jamaah
                  </DropdownMenuItem>
                )}
              </>
            )}

            {verificationStatus !== "verified" && (
              <>
                <DropdownMenuSeparator className="bg-slate-100/50" />
                <DropdownMenuItem
                  className="text-rose-600 hover:bg-rose-50 focus:bg-rose-50 cursor-pointer rounded-lg"
                  onSelect={(e) => {
                    e.preventDefault();
                    Swal.fire({
                      title: 'Hapus Data Jamaah?',
                      text: "Data akan dipindahkan ke arsip. Jamaah dengan pembayaran terverifikasi harus melalui pembatalan dan refund.",
                      icon: 'warning',
                      showCancelButton: true,
                      confirmButtonColor: '#EF4444',
                      cancelButtonColor: '#64748b',
                      confirmButtonText: 'Ya, Hapus!',
                      cancelButtonText: 'Batal',
                      reverseButtons: true,
                    }).then(async (result) => {
                      if (result.isConfirmed) {
                        setDropdownOpen(false);
                        try {
                          await api.delete(`/v1/jamaah/${item.id}/`);
                          toast.success("Data jamaah berhasil dihapus.");
                          onRefresh();
                        } catch (err: any) {
                          toast.error(err?.response?.data?.detail || "Gagal menghapus data jamaah.");
                        }
                      }
                    });
                  }}
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Hapus Data
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Dialogs rendered outside DropdownMenu */}
      <UpdateStatusModal
        item={item}
        open={updateStatusOpen}
        onOpenChange={setUpdateStatusOpen}
        onDone={onRefresh}
      />
      <PindahPaketModal
        item={item}
        open={pindahPaketOpen}
        onOpenChange={setPindahPaketOpen}
        onDone={onRefresh}
      />
      <PerbaruiDataVisaModal
        item={item}
        open={perbaruiVisaOpen}
        onOpenChange={setPerbaruiVisaOpen}
        onDone={onRefresh}
      />
      {pindahKursiOpen && (
        <PindahKursiModal
          isOpen={pindahKursiOpen}
          onClose={() => setPindahKursiOpen(false)}
          jamaahId={Number(item.id)}
          jamaahName={item.full_name}
          packageId={typeof item.package === "object" && item.package ? (item.package as any).id : Number(item.package) || 0}
          currentBusId={item.bus?.id || null}
          currentSeatNumber={item.seat_number ? Number(item.seat_number) : null}
          onSuccess={onRefresh}
        />
      )}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-[440px]" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Batalkan Keberangkatan?</DialogTitle>
            <DialogDescription>
              Data keberangkatan <span className="font-semibold text-gray-700">"{item.full_name}"</span> akan dibatalkan permanen.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Alasan Pembatalan *</label>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-red-500 text-sm h-20 resize-none"
              placeholder="Masukkan alasan pembatalan..."
            />
          </div>
          <DialogFooter className="border-t border-slate-100 pt-3 flex items-center justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline" disabled={cancelLoading} className="px-4 py-2 bg-white text-slate-700 border border-slate-300 font-bold hover:bg-slate-100 shadow-sm">Batal</Button>
            </DialogClose>
            <Button
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold shadow-md transition-all border-none"
              onClick={async () => {
                if (!cancelReason.trim()) { toast.warn("Alasan pembatalan wajib diisi."); return; }
                setCancelLoading(true);
                try {
                  const response = await api.patch(`/v1/jamaah/${item.id}/cancel/`, { reason: cancelReason });
                  toast.success("Keberangkatan berhasil dibatalkan.");
                  if (response.data?.cancelled?.refund_required) {
                    toast.warn("Ada pembayaran terverifikasi. Proses pengembalian dana melalui menu Refund.");
                  }
                  setCancelOpen(false);
                  onRefresh();
                } catch (err: any) {
                  toast.error(err?.response?.data?.detail || "Gagal membatalkan keberangkatan.");
                } finally {
                  setCancelLoading(false);
                }
              }}
              disabled={cancelLoading}
            >
              {cancelLoading ? "Memproses..." : "Ya, Batalkan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={blacklistOpen} onOpenChange={setBlacklistOpen}>
        <DialogContent className="sm:max-w-[440px]" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Blacklist Jamaah
            </DialogTitle>
            <DialogDescription>
              Masukkan <span className="font-semibold text-gray-700">"{item.full_name}"</span> ke daftar blacklist identitas.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Alasan Blacklist *</label>
            <textarea
              value={blacklistReason}
              onChange={(e) => setBlacklistReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-red-700 text-sm h-20 resize-none"
              placeholder="Masukkan alasan blacklist..."
            />
          </div>
          <DialogFooter className="border-t border-slate-100 pt-3 flex items-center justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline" disabled={blacklistLoading} className="px-4 py-2 bg-white text-slate-700 border border-slate-300 font-bold hover:bg-slate-100 shadow-sm">Batal</Button>
            </DialogClose>
            <Button
              className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white font-bold shadow-md transition-all border-none"
              onClick={async () => {
                if (!blacklistReason.trim()) { toast.warn("Alasan blacklist wajib diisi."); return; }
                setBlacklistLoading(true);
                try {
                  await api.patch(`/v1/jamaah/${item.id}/blacklist/`, { reason: blacklistReason });
                  toast.success("Jamaah berhasil di-blacklist.");
                  setBlacklistOpen(false);
                  onRefresh();
                } catch (err: any) {
                  toast.error(err?.response?.data?.detail || "Gagal blacklist jamaah.");
                } finally {
                  setBlacklistLoading(false);
                }
              }}
              disabled={blacklistLoading}
            >
              {blacklistLoading ? "Memproses..." : "Ya, Blacklist"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="sm:max-w-[440px]" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-red-600 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-500" />
              Tolak Pendaftaran Jamaah
            </DialogTitle>
            <DialogDescription>
              Pendaftaran <span className="font-semibold text-gray-700">"{item.full_name}"</span> akan ditolak dan WhatsApp notifikasi otomatis dikirimkan ke jamaah.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Alasan Penolakan *</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-red-500 text-sm h-20 resize-none"
              placeholder="Contoh: Foto paspor buram / masa berlaku kurang dari 6 bulan..."
            />
          </div>
          <DialogFooter className="border-t border-slate-100 pt-3 flex items-center justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline" disabled={rejectLoading} className="px-4 py-2 bg-white text-slate-700 border border-slate-300 font-bold hover:bg-slate-100 shadow-sm">Batal</Button>
            </DialogClose>
            <Button
              onClick={handleReject}
              disabled={rejectLoading || !rejectReason.trim()}
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold shadow-md transition-all border-none"
            >
              {rejectLoading ? "Memproses..." : "Tolak & Kirim Notifikasi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Broadcast WA Modal */}
      <BroadcastWAModal
        open={broadcastOpen}
        onOpenChange={setBroadcastOpen}
        targetNames={[item.full_name ?? ""]}
        jamaahIds={[item.id]}
        mode="single"
      />
    </>
  );
}
import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Search, Send, Users, CalendarDays, CheckCircle2, MessageSquare, X } from "lucide-react";
import api from "../../services/axios";
import { toast } from "react-toastify";
import { formatDate } from "../../utils/formatDate";

interface SendPreparationBroadcastModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateMessage: string;
}

export const SendPreparationBroadcastModal: React.FC<SendPreparationBroadcastModalProps> = ({
  open,
  onOpenChange,
  templateMessage,
}) => {
  const [packages, setPackages] = useState<any[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPackage, setSelectedPackage] = useState<any | null>(null);

  const [loadingJamaah, setLoadingJamaah] = useState(false);
  const [jamaahList, setJamaahList] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sentSuccessPackageId, setSentSuccessPackageId] = useState<number | null>(null);

  // Fetch all packages when modal opens
  useEffect(() => {
    if (open) {
      fetchPackages();
      setSearchQuery("");
      setSelectedPackage(null);
      setJamaahList([]);
      setMessage("");
      setSentSuccessPackageId(null);
    }
  }, [open]);

  const fetchPackages = async () => {
    setLoadingPackages(true);
    try {
      const res = await api.get("/v1/paket/?page_size=200");
      const list = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setPackages(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Gagal memuat daftar paket:", err);
      toast.error("Gagal memuat daftar paket keberangkatan.");
    } finally {
      setLoadingPackages(false);
    }
  };

  // When a package is selected, fetch its jamaah and populate template
  const handleSelectPackage = async (pkg: any) => {
    setSelectedPackage(pkg);
    setSentSuccessPackageId(null);

    // Format template message with package name
    const formatted = templateMessage.replace(/\{\{package_name\}\}/g, pkg.name || "Paket");
    setMessage(formatted);

    // Fetch jamaah in this package
    setLoadingJamaah(true);
    try {
      const res = await api.get(`/v1/jamaah/by-paket/?package_id=${pkg.id}&verified=true&page_size=1000`);
      const list = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setJamaahList(Array.isArray(list) ? list : []);
    } catch (e) {
      try {
        const res2 = await api.get(`/v1/jamaah/?package=${pkg.id}&verified=true&page_size=1000`);
        const list2 = res2.data?.results ?? res2.data?.data ?? (Array.isArray(res2.data) ? res2.data : []);
        setJamaahList(Array.isArray(list2) ? list2 : []);
      } catch (err) {
        console.error("Gagal memuat data jamaah paket:", err);
        setJamaahList([]);
      }
    } finally {
      setLoadingJamaah(false);
    }
  };

  const handleSendBroadcast = async () => {
    if (!selectedPackage) {
      toast.warn("Silakan pilih paket terlebih dahulu.");
      return;
    }
    if (!message.trim()) {
      toast.warn("Pesan WhatsApp tidak boleh kosong.");
      return;
    }
    if (jamaahList.length === 0) {
      toast.warn("Tidak ada jamaah terdaftar di paket ini.");
      return;
    }

    setSending(true);
    const jamaahIds = jamaahList.map((j) => j.id);
    try {
      try {
        await api.post("/v1/admin/broadcast/bulk-send/", {
          ids: jamaahIds,
          message: message.trim(),
        });
      } catch (bulkErr) {
        await api.post("/v1/jamaah/broadcast-whatsapp/", {
          jamaah_ids: jamaahIds,
          message: message.trim(),
        });
      }

      toast.success(
        `✅ Berhasil mengirim notifikasi persiapan ke ${jamaahList.length} jamaah paket "${selectedPackage.name}".`
      );
      setSentSuccessPackageId(selectedPackage.id);
    } catch (error: any) {
      const errMsg =
        error.response?.data?.message ||
        error.response?.data?.detail ||
        "Gagal mengirim pesan WhatsApp broadcast.";
      toast.error(errMsg);
    } finally {
      setSending(false);
    }
  };

  // Filter packages based on search query
  const filteredPackages = packages.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.departure_date && p.departure_date.toLowerCase().includes(q)) ||
      (p.group && p.group.toLowerCase().includes(q))
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[620px] p-6 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader className="shrink-0 pb-2 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-black text-gray-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#8B1E3F]" />
              Kirim Notifikasi Tahap Persiapan per Paket (Manual)
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-gray-500 font-medium mt-1">
            Cari dan pilih paket keberangkatan satu per satu untuk mengirimkan pesan WhatsApp tahap persiapan ke seluruh jamaah yang terdaftar.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-3 pr-1">
          {/* Step 1: Search and Select Package */}
          <div>
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block mb-1.5">
              1. Cari &amp; Pilih Paket Keberangkatan
            </label>
            <div className="relative mb-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik nama paket atau tanggal (misal: Agustus, Ramadhan, dll)..."
                className="w-full pl-9 pr-8 py-2.5 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-[#8B1E3F] focus:ring-1 focus:ring-[#8B1E3F]/20 font-medium transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* List of matched packages */}
            <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white">
              {loadingPackages ? (
                <div className="py-6 text-center text-xs text-gray-400">Memuat daftar paket...</div>
              ) : filteredPackages.length === 0 ? (
                <div className="py-6 text-center text-xs text-gray-400">Tidak ada paket yang cocok</div>
              ) : (
                filteredPackages.map((pkg) => {
                  const isSelected = selectedPackage?.id === pkg.id;
                  const isJustSent = sentSuccessPackageId === pkg.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => handleSelectPackage(pkg)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between text-xs transition-colors ${
                        isSelected
                          ? "bg-[#8B1E3F]/10 text-[#8B1E3F] font-bold"
                          : "hover:bg-slate-50 text-gray-700"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-bold truncate flex items-center gap-1.5">
                          <span>{pkg.name}</span>
                          {pkg.has_visa_only && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">
                              Visa Only
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-400 font-normal flex items-center gap-2 mt-0.5">
                          <span className="flex items-center gap-1">
                            <CalendarDays className="w-3 h-3" />
                            {pkg.departure_date ? formatDate(pkg.departure_date) : "Tanpa Tanggal"}
                          </span>
                        </div>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        {isJustSent && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-bold border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Terkirim
                          </span>
                        )}
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                            isSelected
                              ? "bg-[#8B1E3F] text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {isSelected ? "Terpilih" : "Pilih"}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Step 2: Selected Package Summary & Jamaah List */}
          {selectedPackage && (
            <div className="bg-rose-50/60 border border-rose-200/80 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8B1E3F]">
                    Paket Terpilih
                  </div>
                  <div className="text-sm font-bold text-gray-900">{selectedPackage.name}</div>
                  <div className="text-xs text-gray-500 font-medium flex items-center gap-2 mt-0.5">
                    <span>📅 {selectedPackage.departure_date ? formatDate(selectedPackage.departure_date) : "-"}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-xs font-bold text-gray-800 shadow-sm">
                    <Users className="w-3.5 h-3.5 text-[#8B1E3F]" />
                    <span>
                      {loadingJamaah ? "Memuat jamaah..." : `${jamaahList.length} Jamaah Terdaftar`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Jamaah Names Preview */}
              {jamaahList.length > 0 ? (
                <div className="bg-white/80 rounded-xl p-2 border border-rose-100 text-[11px] text-gray-600 font-medium leading-relaxed">
                  <span className="font-bold text-gray-800">Daftar Penerima: </span>
                  {jamaahList.slice(0, 5).map((j) => j.full_name).join(", ")}
                  {jamaahList.length > 5 && ` (+${jamaahList.length - 5} jamaah lainnya)`}
                </div>
              ) : !loadingJamaah ? (
                <div className="text-xs text-amber-700 bg-amber-50 p-2 rounded-xl border border-amber-200 font-medium">
                  ⚠️ Belum ada jamaah yang terdaftar atau terverifikasi pada paket ini.
                </div>
              ) : null}
            </div>
          )}

          {/* Step 3: Message Composer */}
          {selectedPackage && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                  2. Isi Pesan WhatsApp Tahap Persiapan
                </label>
                <span className="text-[11px] text-gray-400 font-medium">
                  {message.length} karakter
                </span>
              </div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={7}
                placeholder="Tulis pesan persiapan..."
                className="w-full p-3.5 text-xs font-mono border border-slate-200 rounded-2xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-[#8B1E3F] focus:ring-1 focus:ring-[#8B1E3F]/20 resize-none transition-all leading-relaxed text-gray-800"
              />
              <p className="text-[10px] text-gray-400 mt-1 font-medium">
                💡 Placeholder <code className="bg-slate-100 px-1 py-0.5 rounded text-[#8B1E3F] font-bold">{"{{name}}"}</code> otomatis digantikan nama jamaah masing-masing saat pengiriman.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="shrink-0 border-t pt-3 flex sm:justify-between items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-xs text-gray-600 rounded-xl"
          >
            Tutup
          </Button>
          {selectedPackage && (
            <Button
              type="button"
              disabled={sending || loadingJamaah || jamaahList.length === 0}
              onClick={handleSendBroadcast}
              className="bg-[#8B1E3F] hover:bg-rose-900 text-white text-xs font-bold rounded-xl px-5 py-2.5 flex items-center gap-2 shadow-sm"
            >
              {sending ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Mengirim Notifikasi...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim ke {jamaahList.length} Jamaah Paket Ini</span>
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

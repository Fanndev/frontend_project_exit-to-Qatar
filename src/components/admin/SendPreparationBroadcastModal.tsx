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
          template_name: "departure_preparation_v1",
        });
      } catch (bulkErr) {
        await api.post("/v1/jamaah/broadcast-whatsapp/", {
          ids: jamaahIds,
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
        showCloseButton={false}
        className="!bg-white !text-slate-900 border border-slate-200 shadow-2xl rounded-2xl sm:max-w-[640px] p-0 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#8B1E3F] shrink-0">
              <MessageSquare className="w-4 h-4 text-[#8B1E3F]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 leading-snug">
                Kirim Notifikasi Tahap Persiapan per Paket
              </h3>
              <p className="text-xs text-slate-500 font-normal">
                Cari &amp; pilih paket untuk mengirim pesan WhatsApp tahap persiapan ke jamaah.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer bg-transparent border-0"
            title="Tutup"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-white">
          {/* Step 1: Search and Select Package */}
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
              1. Cari &amp; Pilih Paket Keberangkatan
            </label>
            <div className="relative mb-2">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik nama paket atau tanggal keberangkatan..."
                className="w-full pl-10 pr-9 py-2.5 border border-slate-300 rounded-xl text-xs bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/20 font-medium transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 bg-transparent border-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* List of matched packages */}
            <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white shadow-inner">
              {loadingPackages ? (
                <div className="py-6 text-center text-xs text-slate-400 font-medium">
                  Memuat daftar paket keberangkatan...
                </div>
              ) : filteredPackages.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400 font-medium">
                  Tidak ada paket yang sesuai dengan pencarian
                </div>
              ) : (
                filteredPackages.map((pkg) => {
                  const isSelected = selectedPackage?.id === pkg.id;
                  const isJustSent = sentSuccessPackageId === pkg.id;
                  return (
                    <div
                      key={pkg.id}
                      onClick={() => handleSelectPackage(pkg)}
                      className={`w-full text-left px-4 py-3 flex items-center justify-between text-xs transition-colors cursor-pointer select-none ${
                        isSelected
                          ? "!bg-rose-50/80 border-l-4 !border-l-[#8B1E3F]"
                          : "bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0 pr-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`font-bold text-sm ${isSelected ? "text-[#8B1E3F]" : "text-slate-900"}`}>
                            {pkg.name}
                          </span>
                          {pkg.has_visa_only && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold border border-amber-200">
                              Visa Only
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-1">
                          <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{pkg.departure_date ? formatDate(pkg.departure_date) : "Tanggal Belum Ditentukan"}</span>
                        </div>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        {isJustSent && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-bold border border-emerald-200 shadow-xs">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Terkirim
                          </span>
                        )}
                        <span
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs ${
                            isSelected
                              ? "bg-[#8B1E3F] text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-[#8B1E3F] hover:text-white border border-slate-200"
                          }`}
                        >
                          {isSelected ? "Terpilih ✓" : "Pilih"}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Step 2: Selected Package Summary & Jamaah List */}
          {selectedPackage && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8B1E3F]">
                    Paket yang Dipilih
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{selectedPackage.name}</div>
                  <div className="text-xs text-slate-600 font-medium flex items-center gap-1.5 mt-1">
                    <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                    <span>{selectedPackage.departure_date ? formatDate(selectedPackage.departure_date) : "-"}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 shadow-xs">
                    <Users className="w-3.5 h-3.5 text-[#8B1E3F]" />
                    <span>
                      {loadingJamaah ? "Memuat jamaah..." : `${jamaahList.length} Jamaah Terdaftar`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Jamaah Names Preview */}
              {jamaahList.length > 0 ? (
                <div className="bg-white rounded-xl p-3 border border-slate-200 text-xs text-slate-700 font-medium leading-relaxed shadow-xs">
                  <span className="font-bold text-slate-900">Penerima Pesan: </span>
                  {jamaahList.slice(0, 5).map((j) => j.full_name).join(", ")}
                  {jamaahList.length > 5 && (
                    <span className="text-slate-500 font-normal">
                      {` (+${jamaahList.length - 5} jamaah lainnya)`}
                    </span>
                  )}
                </div>
              ) : !loadingJamaah ? (
                <div className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200 font-medium flex items-center gap-2">
                  <span>⚠️</span>
                  <span>Belum ada jamaah yang terdaftar atau terverifikasi pada paket ini.</span>
                </div>
              ) : null}
            </div>
          )}

          {/* Step 3: Message Composer */}
          {selectedPackage && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  2. Isi Pesan WhatsApp Tahap Persiapan
                </label>
                <span className="text-xs text-slate-400 font-medium">
                  {message.length} karakter
                </span>
              </div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={7}
                placeholder="Tulis pesan persiapan..."
                className="w-full p-3.5 text-xs font-mono border border-slate-300 rounded-2xl bg-white text-slate-900 focus:outline-none focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/20 resize-none transition-all leading-relaxed shadow-inner"
              />
              <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
                💡 Placeholder <code className="bg-slate-100 text-[#8B1E3F] px-1.5 py-0.5 rounded border border-slate-200 font-bold">{"{{name}}"}</code> otomatis digantikan nama masing-masing jamaah saat terkirim.
              </p>
              <div className="mt-2 bg-emerald-50/60 border border-emerald-200 rounded-xl px-3 py-2 text-[11px] text-emerald-800 leading-relaxed">
                🛡️ <span className="font-semibold">Meta Cloud API:</span> Broadcast menggunakan template <code className="font-mono font-bold">departure_preparation_v1</code> dengan jeda anti-burst & otomatis melewati jamaah yang telah membalas <strong>STOP</strong>.
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition-all cursor-pointer shadow-xs"
          >
            Tutup
          </button>
          {selectedPackage && (
            <button
              type="button"
              disabled={sending || loadingJamaah || jamaahList.length === 0}
              onClick={handleSendBroadcast}
              className="bg-[#8B1E3F] hover:bg-[#6e1531] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl px-5 py-2.5 flex items-center gap-2 shadow-md transition-all cursor-pointer border border-[#6e1531]"
            >
              {sending ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Mengirim Notifikasi...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5 text-white" />
                  <span>Kirim ke {jamaahList.length} Jamaah Paket Ini</span>
                </>
              )}
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

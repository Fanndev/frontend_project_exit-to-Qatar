import React, { useState, useEffect } from "react";
import { MessageSquare, Send, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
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
import { Button } from "../../../../../components/ui/button";

export interface BroadcastWAModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  targetNames: string[];
  jamaahIds: (number | string)[];
  mode: "single" | "bulk";
}

export function BroadcastWAModal({
  open,
  onOpenChange,
  targetNames,
  jamaahIds,
  mode,
}: BroadcastWAModalProps) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) setMessage("");
  }, [open]);

  const charCount = message.length;
  const isTooLong = charCount > 4000;

  const handleSend = async () => {
    if (!message.trim()) { toast.warn("Pesan tidak boleh kosong."); return; }
    if (isTooLong) { toast.warn("Pesan terlalu panjang (maks 4000 karakter)."); return; }
    setLoading(true);
    try {
      if (mode === "single") {
        await api.post("/v1/admin/broadcast/send/", {
          jamaah_id: jamaahIds[0],
          message: message.trim(),
        });
        toast.success(`Pesan WhatsApp berhasil dikirim ke ${targetNames[0] ?? "jamaah"}.`);
      } else {
        await api.post("/v1/admin/broadcast/bulk-send/", {
          ids: jamaahIds,
          message: message.trim(),
        });
        toast.success(`Pesan WhatsApp berhasil dikirim ke ${jamaahIds.length} jamaah.`);
      }
      onOpenChange(false);
    } catch (err: any) {
      const detail = err?.response?.data?.detail ?? err?.response?.data?.message ?? "Gagal mengirim pesan WhatsApp.";
      toast.error(detail);
    } finally {
      setLoading(false);
    }
  };

  const previewTarget =
    mode === "single"
      ? targetNames[0] ?? "jamaah"
      : `${jamaahIds.length} jamaah terpilih`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[500px]"
        onPointerDownOutside={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-green-600" />
            Broadcast WhatsApp
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Kirim pesan WhatsApp ke{" "}
            <span className="font-semibold text-gray-700">{previewTarget}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {mode === "bulk" && jamaahIds.length > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-xl px-3 py-2.5 flex items-center gap-2">
              <span className="text-green-700 text-xs font-bold">📲</span>
              <span className="text-xs text-green-800 font-semibold">
                {jamaahIds.length} penerima dipilih
              </span>
              {targetNames.length > 0 && (
                <span className="text-xs text-green-600 truncate max-w-[200px]">
                  — {targetNames.slice(0, 3).join(", ")}{targetNames.length > 3 ? ` +${targetNames.length - 3} lainnya` : ""}
                </span>
              )}
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
              Isi Pesan *
            </label>
            <textarea
              rows={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Halo {nama jamaah},\n\nBerikut informasi penting dari kami...\n\nTerima kasih.`}
              className={`w-full px-3 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 resize-none font-mono leading-relaxed transition-colors ${
                isTooLong
                  ? "border-red-300 focus:border-red-400 focus:ring-red-100 bg-red-50/30"
                  : "border-slate-200 focus:border-green-500 focus:ring-green-100"
              }`}
            />
            <div className={`text-right text-xs mt-1 font-medium ${
              isTooLong ? "text-red-600" : charCount > 3500 ? "text-amber-600" : "text-gray-400"
            }`}>
              {charCount.toLocaleString("id-ID")} / 4.000 karakter
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-gray-500 leading-relaxed">
            💡 <span className="font-semibold">Tips:</span> Pesan akan dikirim sesuai teks di atas. Gunakan baris baru untuk paragraf.
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>Batal</Button>
          </DialogClose>
          <Button
            onClick={handleSend}
            disabled={loading || !message.trim() || isTooLong}
            className="bg-green-600 hover:bg-green-700 text-white font-bold disabled:bg-gray-200 disabled:text-gray-400 gap-2"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Mengirim...</>
            ) : (
              <><Send className="w-4 h-4" /> Kirim Pesan WA</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

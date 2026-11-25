import React, { useState, useEffect } from "react";
import { MessageSquare, Send, Loader2, ShieldCheck } from "lucide-react";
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

export interface MetaTemplateOption {
  name: string;
  label: string;
  category: string;
  language: string;
  param_keys: string[];
  body: string;
  footer?: string;
}

export interface BroadcastWAModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  targetNames: string[];
  jamaahIds: (number | string)[];
  mode: "single" | "bulk";
}

const FALLBACK_TEMPLATES: MetaTemplateOption[] = [
  {
    name: "general_broadcast_v1",
    label: "Broadcast Informasi Umum Jamaah",
    category: "MARKETING",
    language: "id",
    param_keys: ["name", "package_name", "announcement"],
    body:
      "Assalamu'alaikum {{1}}, kami menyampaikan informasi terbaru terkait paket {{2}}:\n\n{{3}}\n\nJika ada pertanyaan lebih lanjut, silakan hubungi tim admin kami melalui WhatsApp resmi.",
    footer: "Balas STOP untuk berhenti menerima info WhatsApp.",
  },
];

export function BroadcastWAModal({
  open,
  onOpenChange,
  targetNames,
  jamaahIds,
  mode,
}: BroadcastWAModalProps) {
  const [templates, setTemplates] = useState<MetaTemplateOption[]>(FALLBACK_TEMPLATES);
  const [selectedTemplateName, setSelectedTemplateName] = useState<string>("general_broadcast_v1");
  const [message, setMessage] = useState("");
  const [meetingTime, setMeetingTime] = useState("16.00 SLT");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setMessage("");
      setMeetingTime("16.00 SLT");
      fetchTemplates();
    }
  }, [open]);

  const fetchTemplates = async () => {
    try {
      const res = await api.get("/v1/whatsapp/templates/");
      const list = res.data?.broadcast_templates;
      if (Array.isArray(list) && list.length > 0) {
        setTemplates(list);
        const hasGeneral = list.some((t: MetaTemplateOption) => t.name === "general_broadcast_v1");
        setSelectedTemplateName(hasGeneral ? "general_broadcast_v1" : list[0].name);
      }
    } catch {
      // Gunakan fallback template jika endpoint belum tersedia
    }
  };

  const selectedTemplate =
    templates.find((t) => t.name === selectedTemplateName) || templates[0] || FALLBACK_TEMPLATES[0];

  const needsFreeText =
    selectedTemplate.name === "general_broadcast_v1" ||
    selectedTemplate.param_keys.includes("announcement");
  const needsMeetingTime = selectedTemplate.param_keys.includes("meeting_time");

  const charCount = message.length;
  const isTooLong = charCount > 1000;
  const isMissingRequired = needsFreeText && !message.trim();

  const handleSend = async () => {
    if (isMissingRequired) {
      toast.warn("Isi pengumuman tidak boleh kosong.");
      return;
    }
    if (isTooLong) {
      toast.warn("Pesan terlalu panjang (maks 1.000 karakter untuk parameter Meta).");
      return;
    }

    const effectiveMessage = needsFreeText ? message.trim() : selectedTemplate.body;
    const templateParams: Record<string, string> = {};
    if (needsMeetingTime) {
      templateParams.meeting_time = meetingTime.trim() || "16.00 SLT";
    }

    setLoading(true);
    try {
      if (mode === "single") {
        await api.post("/v1/admin/broadcast/send/", {
          jamaah_id: jamaahIds[0],
          message: effectiveMessage,
          template_name: selectedTemplate.name,
          template_params: templateParams,
        });
        toast.success(`Pesan WhatsApp dijadwalkan untuk ${targetNames[0] ?? "jamaah"}.`);
      } else {
        await api.post("/v1/admin/broadcast/bulk-send/", {
          ids: jamaahIds,
          message: effectiveMessage,
          template_name: selectedTemplate.name,
          template_params: templateParams,
        });
        toast.success(`Broadcast WhatsApp dijadwalkan untuk ${jamaahIds.length} jamaah.`);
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
        className="sm:max-w-[540px]"
        onPointerDownOutside={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-green-600" />
            Broadcast WhatsApp (Meta Official)
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Kirim pesan terstandar Meta ke{" "}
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
                  — {targetNames.slice(0, 3).join(", ")}
                  {targetNames.length > 3 ? ` +${targetNames.length - 3} lainnya` : ""}
                </span>
              )}
            </div>
          )}

          {/* Template Selector */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1.5">
              Pilih Template Resmi Meta *
            </label>
            <select
              value={selectedTemplateName}
              onChange={(e) => setSelectedTemplateName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            >
              {templates.map((tpl) => (
                <option key={tpl.name} value={tpl.name}>
                  {tpl.label} ({tpl.name})
                </option>
              ))}
            </select>
          </div>

          {/* Preview Template Meta */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3" />
                Kategori: {selectedTemplate.category}
              </span>
              <span className="text-[11px] text-slate-400 font-mono">{selectedTemplate.language}</span>
            </div>
            <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed font-sans">
              {selectedTemplate.body}
            </p>
            {selectedTemplate.footer && (
              <p className="text-[11px] text-slate-500 border-t border-slate-200 pt-1.5 italic">
                Footer Opt-Out: {selectedTemplate.footer}
              </p>
            )}
          </div>

          {/* Dynamic Parameter Inputs */}
          {needsMeetingTime && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1.5">
                Waktu Titik Kumpul ({"{{4}}"}) *
              </label>
              <input
                type="text"
                value={meetingTime}
                onChange={(e) => setMeetingTime(e.target.value)}
                placeholder="Contoh: 16.00 SLT"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>
          )}

          {needsFreeText && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1.5">
                Isi Pengumuman ({"{{3}}"}) *
              </label>
              <textarea
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Contoh: Jadwal manasik akan dilaksanakan hari Sabtu pukul 09.00 waktu setempat."
                className={`w-full px-3 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 resize-none leading-relaxed transition-colors ${
                  isTooLong
                    ? "border-red-300 focus:border-red-400 focus:ring-red-100 bg-red-50/30"
                    : "border-slate-200 focus:border-green-500 focus:ring-green-100"
                }`}
              />
              <div
                className={`text-right text-xs mt-1 font-medium ${
                  isTooLong ? "text-red-600" : charCount > 850 ? "text-amber-600" : "text-gray-400"
                }`}
              >
                {charCount.toLocaleString("id-ID")} / 1.000 karakter
              </div>
            </div>
          )}

          <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl px-3 py-2 text-xs text-emerald-800 leading-relaxed">
            🛡️ <span className="font-semibold">Proteksi Anti-Banned:</span> Pengiriman memiliki jeda otomatis antar-nomor dan akan otomatis melewati jamaah yang telah membalas <strong>STOP</strong>.
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>
              Batal
            </Button>
          </DialogClose>
          <Button
            onClick={handleSend}
            disabled={loading || isMissingRequired || isTooLong}
            className="bg-green-600 hover:bg-green-700 text-white font-bold disabled:bg-gray-200 disabled:text-gray-400 gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Mengirim...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" /> Kirim Pesan WA
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

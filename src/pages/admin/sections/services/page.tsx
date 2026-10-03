import AdminLayout from "../../../../layouts/AdminLayout";
import { CustomSelect } from "../../../../components/ui/custom-select";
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
import { RichTextEditor } from "../../../../components/RichText";
import { MyTable } from "../../../../components/MyTable";
import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import {
  Eye,
  Pencil,
  Trash,
  Search,
  ChevronDown,
  X,
  Bus,
  CalendarDays,
  Users,
  BadgeCheck,
  BadgeX,
  Plus,
  MessageSquare,
  Send,
  Timer,
  Loader2,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import useServiceStore from "../../../../stores/serviceStore";
import { useSettingsStore } from "../../../../stores/settingsStore";
import { toast } from "react-toastify";
import { formatRupiah } from "../../../../utils/formatRupiah";
import { formatDate } from "../../../../utils/formatDate";
import type { Service } from "../../../../types/service";
import api from "../../../../services/axios";
import GregorianDatePicker from "../../../../components/GregorianDatePicker";
import Swal from "sweetalert2";

// ─── Filter Dropdown ─────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: "all", label: "Semua Status" },
  { value: "active", label: "✅ Aktif" },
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
        <span>{isActive ? selectedLabel : "Status Paket"}</span>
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

const TYPE_OPTIONS = [
  { value: "all", label: "Semua Layanan" },
  { value: "full_package", label: "✈️ Full Paket" },
  { value: "visa_only", label: "📄 Visa Only" },
];

function TypeFilterDropdown({
  value, onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isActive = value !== "all";
  const selectedLabel = TYPE_OPTIONS.find((o) => o.value === value)?.label ?? "Layanan";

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
        <span>{isActive ? selectedLabel : "Tipe Layanan"}</span>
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
          <div className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[190px] rounded-xl shadow-xl py-1.5" style={{ background: "#fff", border: "1px solid #e2e8f0" }}>
            {TYPE_OPTIONS.map((opt) => (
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

function StageFilterDropdown({
  value,
  onChange,
  filterType,
}: {
  value: string;
  onChange: (v: string) => void;
  filterType: string;
}) {
  const [open, setOpen] = useState(false);
  const isActive = value !== "all";

  const getStageOptions = (type: string) => {
    if (type === "visa_only") {
      return [
        { value: "all", label: "Semua Tahapan" },
        { value: "visa_form", label: "📝 Pendaftaran" },
        { value: "visa_input", label: "⌨️ Input Data ke Sistem" },
        { value: "visa_processing", label: "⚡ Proses Pengajuan Visa" },
        { value: "visa_issued", label: "✅ Visa Telah Terbit" },
      ];
    } else if (type === "full_package") {
      return [
        { value: "all", label: "Semua Tahapan" },
        { value: "preparation", label: "📝 Persiapan" },
        { value: "data_verification", label: "🛡️ Verifikasi Data" },
        { value: "departure_preparation", label: "🕌 Persiapan Keberangkatan" },
        { value: "in_journey", label: "✈️ Sedang Dalam Perjalanan" },
        { value: "journey_completed", label: "✅ Perjalanan Telah Selesai" },
      ];
    } else {
      return [
        { value: "all", label: "Semua Tahapan" },
        { value: "pendaftaran", label: "📝 Pendaftaran" },
        { value: "visa_input", label: "⌨️ Input Data ke Sistem" },
        { value: "visa_processing", label: "⚡ Proses Pengajuan Visa" },
        { value: "visa_issued", label: "✅ Visa Telah Terbit" },
        { value: "pkg_preparation", label: "🕌 Manasik & Persiapan" },
        { value: "pkg_visa_flight", label: "✈️ Proses Visa & Tiket" },
        { value: "pkg_waiting", label: "⏳ Menunggu Keberangkatan" },
        { value: "pkg_departed", label: "🚀 Jemaah Telah Berangkat" },
      ];
    }
  };

  const options = getStageOptions(filterType);
  const selectedLabel = options.find((o) => o.value === value)?.label ?? "Tahapan";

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
        <span>{isActive ? selectedLabel : "Tahapan Progres"}</span>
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
          <div className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[210px] rounded-xl shadow-xl py-1.5 max-h-[300px] overflow-y-auto" style={{ background: "#fff", border: "1px solid #e2e8f0" }}>
            {options.map((opt) => (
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

const SORT_OPTIONS = [
  { value: "newest", label: "🆕 Terbaru Dibuat" },
  { value: "departure_asc", label: "📅 Tanggal Dekat" },
  { value: "departure_desc", label: "📅 Tanggal Jauh" },
  { value: "price_asc", label: "💰 Harga Terendah" },
  { value: "price_desc", label: "💰 Harga Tertinggi" },
];

function SortFilterDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isActive = value !== "newest";
  const selectedLabel = SORT_OPTIONS.find((o) => o.value === value)?.label ?? "Urutkan";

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
        <span>{selectedLabel}</span>
        {isActive ? (
          <X
            className="w-3.5 h-3.5 shrink-0"
            onClick={(e) => { e.stopPropagation(); onChange("newest"); setOpen(false); }}
          />
        ) : (
          <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[190px] rounded-xl shadow-xl py-1.5" style={{ background: "#fff", border: "1px solid #e2e8f0" }}>
            {SORT_OPTIONS.map((opt) => (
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

// ─── Bulk status update ───────────────────────────────────────────────────────

const handleBulkStatusUpdate = async (items: Service[], newStatus: string) => {
  const payload = items.map((i) => ({ id: i.id, is_active: newStatus === "Active" }));
  await useServiceStore.getState().bulkUpdateData(payload);
};

// ─── Template Tahapan Defaults ───────────────────────────────────────────────

const STAGE_TEMPLATE_DEFAULTS: Record<string, { label: string; text: string }> = {
  preparation: {
    label: "Tahap 1: Persiapan",
    text: "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Persiapan*\n\nPaket perjalanan Anda saat ini telah memasuki tahap *Persiapan*. Tim kami sedang menyiapkan segala kebutuhan perjalanan Anda.\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT",
  },
  data_verification: {
    label: "Tahap 2: Verifikasi Data",
    text: "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Verifikasi Data*\n\nPaket perjalanan Anda saat ini memasuki tahap *Verifikasi Data*. Mohon periksa kembali kelengkapan paspor dan data pribadi Anda.\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT",
  },
  departure_preparation: {
    label: "Tahap 3: Persiapan Keberangkatan",
    text: "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Persiapan Keberangkatan*\n\nBerikut barang dan dokumen yang wajib dipersiapkan sebelum hari H keberangkatan:\n1. Paspor asli & dokumen identitas (KTP/KK)\n2. Pakaian ihram / pakaian secukupnya\n3. Obat-obatan pribadi\n4. Pelunasan tagihan & konfirmasi siap berangkat di website\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT",
  },
  in_journey: {
    label: "Tahap 4: Dalam Perjalanan",
    text: "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Dalam Perjalanan*\n\nSelamat menikmati perjalanan Anda! Semoga perjalanan ini lancar, aman, dan diberikan keberkahan oleh Allah SWT. 🤲\n\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.",
  },
  journey_completed: {
    label: "Tahap 5: Selesai",
    text: "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Selesai*\n\nPerjalanan paket ini telah resmi *Selesai*. Terima kasih telah memercayakan perjalanan Anda bersama EXIT BY MISYKAT! 🙏\n\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.",
  },
  visa_counting: {
    label: "Tahap Visa: Hitung Masa Aktif Visa",
    text: "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Hitung Masa Aktif Visa*\n\nMasa aktif visa Anda telah mulai dihitung. Silakan cek detail visa Anda di menu Lacak Visa.\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT",
  },
};

// ─── Modal Kirim Pesan Tahapan Manual Per Paket ──────────────────────────────

function PackageStageBroadcastModal({
  open,
  onOpenChange,
  packageItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packageItem: any;
}) {
  const { settings, fetchSettings } = useSettingsStore();
  const [selectedStage, setSelectedStage] = useState<string>("preparation");
  const [message, setMessage] = useState<string>("");
  const [loadingJamaah, setLoadingJamaah] = useState<boolean>(false);
  const [jamaahList, setJamaahList] = useState<any[]>([]);
  const [sending, setSending] = useState<boolean>(false);

  const getTemplateText = (stage: string) => {
    let raw = "";
    if (stage === "preparation") raw = settings.WA_TEMPLATE_STAGE_PREPARATION || STAGE_TEMPLATE_DEFAULTS.preparation.text;
    else if (stage === "data_verification") raw = settings.WA_TEMPLATE_STAGE_DATA_VERIFICATION || STAGE_TEMPLATE_DEFAULTS.data_verification.text;
    else if (stage === "departure_preparation") raw = settings.WA_TEMPLATE_STAGE_DEPARTURE_PREPARATION || STAGE_TEMPLATE_DEFAULTS.departure_preparation.text;
    else if (stage === "in_journey") raw = settings.WA_TEMPLATE_STAGE_IN_JOURNEY || STAGE_TEMPLATE_DEFAULTS.in_journey.text;
    else if (stage === "journey_completed") raw = settings.WA_TEMPLATE_STAGE_JOURNEY_COMPLETED || STAGE_TEMPLATE_DEFAULTS.journey_completed.text;
    else if (stage === "visa_counting") raw = settings.WA_TEMPLATE_STAGE_VISA_COUNTING || STAGE_TEMPLATE_DEFAULTS.visa_counting.text;
    else raw = STAGE_TEMPLATE_DEFAULTS.preparation.text;

    return raw.replace(/\{\{package_name\}\}/g, packageItem?.name || "Paket");
  };

  useEffect(() => {
    if (open && packageItem) {
      fetchSettings();
      const initialStage = packageItem.package_stage || "preparation";
      setSelectedStage(initialStage);
      setMessage(getTemplateText(initialStage));
      fetchPackageJamaah();
    }
  }, [open, packageItem]);

  const handleStageChange = (newStage: string) => {
    setSelectedStage(newStage);
    setMessage(getTemplateText(newStage));
  };

  const fetchPackageJamaah = async () => {
    if (!packageItem?.id) return;
    setLoadingJamaah(true);
    try {
      const res = await api.get(`/v1/jamaah/by-paket/?package_id=${packageItem.id}&verified=true&page_size=1000`);
      const list = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setJamaahList(Array.isArray(list) ? list : []);
    } catch (e) {
      try {
        const res2 = await api.get(`/v1/jamaah/?package=${packageItem.id}&verified=true&page_size=1000`);
        const list2 = res2.data?.results ?? res2.data?.data ?? (Array.isArray(res2.data) ? res2.data : []);
        setJamaahList(Array.isArray(list2) ? list2 : []);
      } catch (err) {
        console.error("Error fetching jamaah for broadcast:", err);
        setJamaahList([]);
      }
    } finally {
      setLoadingJamaah(false);
    }
  };

  const handleSendBroadcast = async () => {
    if (!message.trim()) {
      toast.warn("Isi pesan tidak boleh kosong.");
      return;
    }
    if (jamaahList.length === 0) {
      toast.warn("Tidak ada jamaah terdaftar di paket ini untuk dikirimi pesan.");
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
      toast.success(`Pesan WhatsApp tahapan berhasil dikirim ke ${jamaahList.length} jamaah paket "${packageItem?.name}".`);
      onOpenChange(false);
    } catch (error: any) {
      const errMsg = error.response?.data?.message || error.response?.data?.detail || "Gagal mengirim pesan WhatsApp broadcast.";
      toast.error(errMsg);
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="!bg-white !text-slate-900 border border-slate-200 shadow-2xl rounded-2xl sm:max-w-[580px] p-0 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#8B1E3F] shrink-0">
              <MessageSquare className="w-4 h-4 text-[#8B1E3F]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 leading-snug">
                Kirim Pesan Tahapan Paket (Manual)
              </h3>
              <p className="text-xs text-slate-500 font-normal">
                Pembaruan tahapan WA ke jamaah paket <span className="font-bold text-[#8B1E3F]">"{packageItem?.name}"</span>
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

        <div className="space-y-4 px-6 py-4 bg-white">
          {/* Penerima Info */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#8B1E3F] shrink-0 shadow-xs">
                <Users className="w-4 h-4 text-[#8B1E3F]" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">
                  {loadingJamaah ? "Memeriksa jamaah..." : `${jamaahList.length} Jamaah Terdaftar`}
                </div>
                <div className="text-xs text-slate-500 font-medium truncate max-w-[280px] mt-0.5">
                  {jamaahList.length > 0
                    ? jamaahList.slice(0, 3).map((j) => j.full_name).join(", ") + (jamaahList.length > 3 ? ` +${jamaahList.length - 3} lainnya` : "")
                    : "Belum ada jamaah"}
                </div>
              </div>
            </div>
            <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[#8B1E3F] text-white tracking-wider uppercase shadow-xs">
              Paket Aktif
            </span>
          </div>

          {/* Pilih Tahapan */}
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
              Pilih Tahapan Progres *
            </label>
            <select
              value={selectedStage}
              onChange={(e) => handleStageChange(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-xl text-xs font-semibold bg-white text-slate-900 focus:outline-none focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/20 cursor-pointer shadow-xs"
            >
              <option value="preparation">Tahap 1: Persiapan</option>
              <option value="data_verification">Tahap 2: Verifikasi Data</option>
              <option value="departure_preparation">Tahap 3: Persiapan Keberangkatan</option>
              <option value="in_journey">Tahap 4: Sedang Dalam Perjalanan</option>
              <option value="journey_completed">Tahap 5: Perjalanan Selesai</option>
              {packageItem?.has_visa_only && (
                <option value="visa_counting">Tahap Visa: Hitung Masa Aktif Visa</option>
              )}
            </select>
          </div>

          {/* Textarea Composer */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Isi Pesan WhatsApp *
              </label>
              <span className="text-xs text-slate-400 font-medium">
                {message.length} karakter
              </span>
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={8}
              placeholder="Tulis pesan..."
              className="w-full p-3.5 text-xs font-mono border border-slate-300 rounded-2xl bg-white text-slate-900 focus:outline-none focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/20 resize-none transition-all leading-relaxed shadow-inner"
            />
            <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
              💡 Placeholder <code className="bg-slate-100 text-[#8B1E3F] px-1.5 py-0.5 rounded border border-slate-200 font-bold">{"{{name}}"}</code> otomatis digantikan nama jamaah masing-masing.
            </p>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition-all cursor-pointer shadow-xs"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={sending || loadingJamaah || jamaahList.length === 0}
            onClick={handleSendBroadcast}
            className="bg-[#8B1E3F] hover:bg-[#6e1531] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl px-5 py-2.5 flex items-center gap-2 shadow-md transition-all cursor-pointer border border-[#6e1531]"
          >
            {sending ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                <span>Mengirim...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5 text-white" />
                <span>Kirim ke {jamaahList.length} Jamaah</span>
              </>
            )}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminServicePage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { services, getAllData, deleteData } = useServiceStore(
    useShallow((state) => ({
      services: state.services,
      isLoading: state.isLoading,
      isError: state.isError,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    })),
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [filterType, setFilterType] = useState<"all" | "full_package" | "visa_only">("all");
  const [filterStage, setFilterStage] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [renderedData, setRenderedData] = useState<any[]>([]);
  const [updatingStages, setUpdatingStages] = useState<Record<number, boolean>>({});

  // ─── Broadcast WA Tahapan Modal State ───
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [selectedPkgForBroadcast, setSelectedPkgForBroadcast] = useState<any | null>(null);

  useEffect(() => {
    setFilterStage("all");
  }, [filterType]);

  const handleStageChange = async (packageId: number, fieldName: 'package_stage', newStage: string) => {
    setUpdatingStages(prev => ({ ...prev, [packageId]: true }));
    // Optimistically update local state
    setRenderedData(prev => prev.map(p => p.id === packageId ? { ...p, [fieldName]: newStage } : p));
    try {
      const payload: Record<string, any> = { [fieldName]: newStage };
      let success = false;

      try {
        await api.patch(`/v1/paket/${packageId}/`, payload);
        success = true;
      } catch (patchErr: any) {
        console.warn("Primary PATCH failed, attempting store update fallback...", patchErr);
        try {
          await useServiceStore.getState().updateData({ id: packageId, ...payload });
          success = true;
        } catch (storeErr) {
          if (newStage === "journey_completed") {
            try {
              await api.post(`/v1/paket/${packageId}/complete/`);
              success = true;
            } catch (compErr) {
              throw patchErr;
            }
          } else {
            throw patchErr;
          }
        }
      }

      if (success) {
        if (newStage === "journey_completed") {
          toast.success("✅ Perjalanan paket berhasil diselesaikan!");
          // Prompt to calculate & sync visa countdown
          const pkgItem = (services as Service[]).find((p: Service) => p.id === packageId) || renderedData.find((p: any) => p.id === packageId);
          if (pkgItem && !pkgItem.has_visa_only) {
            setTimeout(() => {
              handleSyncPackageVisa(pkgItem);
            }, 600);
          }
        } else {
          toast.success("Tahapan progres sukses diperbarui dan disinkronkan ke seluruh jamaah.");
        }
        await getAllData();
      }
    } catch (err: any) {
      console.error("Error updating stage:", err);
      let errMsg = "Gagal memperbarui tahapan progres.";
      if (err?.response?.data) {
        if (typeof err.response.data === "string") {
          errMsg = err.response.data;
        } else if (typeof err.response.data === "object") {
          const keys = Object.keys(err.response.data);
          if (keys.length > 0) {
            const firstVal = err.response.data[keys[0]];
            errMsg = Array.isArray(firstVal)
              ? `${keys[0]}: ${firstVal[0]}`
              : typeof firstVal === "string"
              ? `${keys[0]}: ${firstVal}`
              : JSON.stringify(err.response.data);
          }
        }
      } else if (err?.message) {
        errMsg = err.message;
      }
      toast.error(errMsg);
      await getAllData();
    } finally {
      setUpdatingStages(prev => ({ ...prev, [packageId]: false }));
    }
  };

  const handleSyncPackageVisa = async (pkg: Service) => {
    const depDateStr = pkg.departure_date ? String(pkg.departure_date).split("T")[0] : new Date().toISOString().split("T")[0];
    const expDate = new Date(depDateStr);
    expDate.setDate(expDate.getDate() + 90);
    const expFormatted = expDate.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    const depFormatted = new Date(depDateStr).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

    const result = await Swal.fire({
      title: "Hitung Ulang Visa Jamaah?",
      html: `
        <div style="text-align: left; font-size: 13px; line-height: 1.6; color: #374151;">
          <p>Anda akan mengatur & menghitung ulang masa aktif visa untuk seluruh jamaah terverifikasi pada paket <b>"${pkg.name}"</b>:</p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; margin: 12px 0;">
            <div>📅 <b>Tanggal Mulai Berlaku:</b> ${depFormatted}</div>
            <div>⏳ <b>Durasi Masa Aktif:</b> 90 Hari</div>
            <div>🎯 <b>Tanggal Kedaluwarsa:</b> ${expFormatted}</div>
            <div>✅ <b>Status Visa:</b> Sudah Terbit (Countdown Aktif)</div>
          </div>
          <p style="font-size: 12px; color: #64748b;">Hitung mundur (countdown) masa aktif visa jamaah pada portal jamaah dan kalkulator akan langsung disinkronkan.</p>
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#7a1f1f",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Sinkronkan Sekarang",
      cancelButtonText: "Batal",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      toast.info(`Mengambil daftar jamaah paket "${pkg.name}"...`);
      let list: any[] = [];
      try {
        const res = await api.get(`/v1/jamaah/by-paket/?package_id=${pkg.id}&verified=true&page_size=1000`);
        list = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      } catch {
        const res2 = await api.get(`/v1/jamaah/?package=${pkg.id}&verified=true&page_size=1000`);
        list = res2.data?.results ?? res2.data?.data ?? (Array.isArray(res2.data) ? res2.data : []);
      }

      if (!list || list.length === 0) {
        toast.warn("Tidak ada jamaah terverifikasi pada paket ini.");
        return;
      }

      toast.info(`Memproses pembaruan visa untuk ${list.length} jamaah...`);
      let successCount = 0;
      const expDateStr = expDate.toISOString().split("T")[0];

      for (const j of list) {
        try {
          await api.patch(`/v1/jamaah/${j.id}/`, {
            departure_date: depDateStr,
            visa_expiry_date: expDateStr,
            visa_status: "visa_issued",
          });
          successCount++;
        } catch (patchErr) {
          console.error("Failed to update jamaah visa:", j.id, patchErr);
        }
      }

      toast.success(`Berhasil menghitung ulang & mengaktifkan countdown visa untuk ${successCount} jamaah paket "${pkg.name}"!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal menyinkronkan data visa paket.");
    }
  };

  const handleActiveStatusChange = async (packageId: number, isActive: boolean) => {
    setUpdatingStages(prev => ({ ...prev, [packageId]: true }));
    setRenderedData(prev => prev.map(p => p.id === packageId ? { ...p, is_active: isActive } : p));
    try {
      await api.patch(`/v1/paket/${packageId}/`, { is_active: isActive });
      toast.success("Status keaktifan paket berhasil diperbarui.");
      await getAllData();
    } catch (err: any) {
      console.error("Error updating active status:", err);
      const errMsg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        (typeof err?.response?.data === 'string' ? err.response.data : null) ||
        err?.message ||
        "Gagal memperbarui status keaktifan.";
      toast.error(errMsg);
      await getAllData();
    } finally {
      setUpdatingStages(prev => ({ ...prev, [packageId]: false }));
    }
  };


  // --- Modal Form State and Handlers ---
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedPkgForEdit, setSelectedPkgForEdit] = useState<any | null>(null);
  const [packageType, setPackageType] = useState<'full_package' | 'visa_only'>('full_package');
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    group: '',
    description: '',
    departure_date: '',
    price: '',
    dp: '',
    visa_price: '',
    package_stage: 'preparation',
    is_registration_closed: false,
    whatsapp_group: '',
    terms_and_conditions: '',
    registration_start_date: '',
    registration_end_date: '',
  });

  // Variant rows state (only for new package creation)
  const [variantRows, setVariantRows] = useState<Array<{
    name: string;
    price: string;
    dp_amount: string;
    variant_type: 'full_package' | 'visa_only';
    benefits: string; // newline-separated
  }>>([]);

  const addVariantRow = () => setVariantRows(prev => [...prev, {
    name: '', price: '', dp_amount: '', variant_type: packageType === 'visa_only' ? 'visa_only' : 'full_package', benefits: ''
  }]);

  const removeVariantRow = (idx: number) => setVariantRows(prev => prev.filter((_, i) => i !== idx));

  const updateVariantRow = (idx: number, field: string, value: string) =>
    setVariantRows(prev => prev.map((row, i) => i === idx ? { ...row, [field]: value } : row));

  useEffect(() => {
    if (selectedPkgForEdit) {
      const pType = selectedPkgForEdit.has_visa_only ? 'visa_only' : 'full_package';
      setPackageType(pType);

      const parsePrice = (val: any) => val ? String(Math.round(parseFloat(val))) : '';

      setFormData({
        name: selectedPkgForEdit.name || '',
        group: selectedPkgForEdit.group || '',
        description: selectedPkgForEdit.description || '',
        departure_date: selectedPkgForEdit.departure_date ? String(selectedPkgForEdit.departure_date).split('T')[0] : '',
        price: parsePrice(selectedPkgForEdit.price),
        dp: parsePrice(selectedPkgForEdit.dp),
        visa_price: parsePrice(selectedPkgForEdit.visa_price),
        package_stage: selectedPkgForEdit.package_stage || 'preparation',
        is_registration_closed: selectedPkgForEdit.is_registration_closed || false,
        whatsapp_group: selectedPkgForEdit.whatsapp_group || '',
        terms_and_conditions: selectedPkgForEdit.terms_and_conditions || '',
        registration_start_date: selectedPkgForEdit.registration_start_date || '',
        registration_end_date: selectedPkgForEdit.registration_end_date || '',
      });
    } else {
      setPackageType('full_package');
      setFormData({
        name: '',
        group: '',
        description: '',
        departure_date: '',
        price: '',
        dp: '',
        visa_price: '',
        package_stage: 'preparation',
        is_registration_closed: false,
        whatsapp_group: '',
        terms_and_conditions: '',
        registration_start_date: '',
        registration_end_date: '',
      });
    }
  }, [selectedPkgForEdit, isAddModalOpen]);

  const formatCurrency = (val: string | number) => {
    if (val === "" || val === null || val === undefined) return "";
    const clean = String(val).replace(/\D/g, "");
    if (!clean) return "";
    return `Rp ${Number(clean).toLocaleString("id-ID")}`;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (["price", "dp", "visa_price"].includes(name)) {
      const rawValue = value.replace(/\D/g, "");
      setFormData(prev => ({ ...prev, [name]: rawValue }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);

    let payload: Record<string, any> = {
      name: formData.name,
      group: formData.group,
      description: formData.description,
      whatsapp_group: formData.whatsapp_group,
      package_type: packageType,
      package_stage: formData.package_stage,
      is_registration_closed: formData.is_registration_closed,
      registration_start_date: formData.registration_start_date || null,
      registration_end_date: formData.registration_end_date || null,
    };

    if (packageType === 'full_package') {
      payload.departure_date = formData.departure_date;
      payload.terms_and_conditions = formData.terms_and_conditions;
      payload.price = formData.price ? Number(formData.price) : 0;
      payload.dp = formData.dp ? Number(formData.dp) : null;
      payload.visa_price = null;
    } else {
      const todayStr = new Date().toISOString().split('T')[0];
      payload.departure_date = formData.departure_date || todayStr;
      payload.terms_and_conditions = formData.terms_and_conditions;
      payload.price = 0; // Harus dikirim karena field backend mewajibkan price
      payload.dp = null;
      payload.visa_price = formData.visa_price ? Number(formData.visa_price) : 0;
      payload.visa_dp = null; // Strictly no DP for visa only
    }

    try {
      let res: any;
      if (selectedPkgForEdit) {
        res = await useServiceStore.getState().updateData({ ...payload, id: selectedPkgForEdit.id });
      } else {
        res = await useServiceStore.getState().createData(payload);
        // After package created, create variant rows if any
        if (res && res.id && variantRows.length > 0) {
          const variantPromises = variantRows
            .filter(v => v.name.trim() && v.price)
            .map(v => api.post('/v1/variants/', {
              package: res.id,
              name: v.name.trim(),
              price: Number(String(v.price).replace(/\D/g, '')),
              dp_amount: v.dp_amount ? Number(String(v.dp_amount).replace(/\D/g, '')) : null,
              variant_type: v.variant_type,
              benefits: v.benefits.split('\n').map((b: string) => b.trim()).filter(Boolean),
              is_active: true,
            }));
          await Promise.allSettled(variantPromises);
        }
      }
      if (res) {
        setVariantRows([]);
        setIsAddModalOpen(false);
        await useServiceStore.getState().getAllData();
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;
  const totalPages = Math.ceil(renderedData.length / pageSize) || 1;
  const displayedData = renderedData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Bulk confirm dialog state
  const [bulkConfirm, setBulkConfirm] = useState<{
    open: boolean;
    type: "Active" | "Inactive" | "Delete" | null;
    items: Service[];
  }>({ open: false, type: null, items: [] });

  // ── Derived filtered data ──
  useEffect(() => {
    let data = [...services];
    if (searchQuery) {
      data = data.filter((s) =>
        s.name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    if (filterStatus === "active") data = data.filter((s) => s.is_active);
    if (filterStatus === "inactive") data = data.filter((s) => !s.is_active);

    if (filterType === "full_package") {
      data = data.filter((s) => !s.has_visa_only);
    } else if (filterType === "visa_only") {
      data = data.filter((s) => s.has_visa_only);
    }

    if (filterStage !== "all") {
      data = data.filter((s) => s.package_stage === filterStage);
    }

    // Sort logic
    data.sort((a, b) => {
      if (sortBy === "departure_asc") {
        return new Date(a.departure_date).getTime() - new Date(b.departure_date).getTime();
      }
      if (sortBy === "departure_desc") {
        return new Date(b.departure_date).getTime() - new Date(a.departure_date).getTime();
      }
      if (sortBy === "price_asc") {
        const priceA = Math.max(Number(a.price || 0), Number(a.visa_price || 0));
        const priceB = Math.max(Number(b.price || 0), Number(b.visa_price || 0));
        return priceA - priceB;
      }
      if (sortBy === "price_desc") {
        const priceA = Math.max(Number(a.price || 0), Number(a.visa_price || 0));
        const priceB = Math.max(Number(b.price || 0), Number(b.visa_price || 0));
        return priceB - priceA;
      }
      // default: newest (by id descending)
      return Number(b.id) - Number(a.id);
    });

    setRenderedData(data);
    setCurrentPage(1); // Reset page to 1 on filter change
  }, [services, searchQuery, filterStatus, filterType, filterStage, sortBy]);

  useEffect(() => {
    getAllData();
  }, []);

  const handleExecuteBulk = async () => {
    if (!bulkConfirm.type) return;
    if (bulkConfirm.type === "Delete") {
      await useServiceStore.getState().bulkDeleteData(bulkConfirm.items.map((i) => i.id));
    } else {
      await handleBulkStatusUpdate(bulkConfirm.items, bulkConfirm.type);
    }
    setBulkConfirm({ open: false, type: null, items: [] });
  };

  const myBulkActions: BulkAction<Service>[] = [
    { label: "Set Aktif", onAction: (items: any) => setBulkConfirm({ open: true, type: "Active", items }) },
    { label: "Set Non-Aktif", onAction: (items: any) => setBulkConfirm({ open: true, type: "Inactive", items }) },
    { label: "Hapus Permanen", onAction: (items: any) => setBulkConfirm({ open: true, type: "Delete", items }) },
  ];

  // ── Columns ──
  const serviceColumn: ColumnConfig<any>[] = [
    {
      key: "name", label: "Nama Paket",
      render: (item) => {
        const dStr = formatDate(item.departure_date);
        return (
          <div className="max-w-[200px] min-w-[150px]">
            <div className="font-bold text-gray-900 text-xs leading-tight line-clamp-2">
              {item.name}
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex flex-wrap gap-x-1.5 items-center font-medium">
              <span>{item.group || "Reguler"}</span>
              <span className="text-gray-300">•</span>
              <span className="whitespace-nowrap">{dStr}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: "services", label: "Layanan",
      render: (item) => {
        return (
          <div className="flex flex-col gap-1.5">
            {!item.has_visa_only ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Full Paket
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-100 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Visa Only
              </span>
            )}
          </div>
        );
      }
    },
    {
      key: "price", label: "Harga",
      render: (item) => {
        return (
          <div className="flex flex-col gap-2">
            {!item.has_visa_only ? (
              <div>
                <div className="text-sm font-semibold text-gray-800">{formatRupiah(item.price)}</div>
                {item.dp ? (
                  <div className="text-xs text-gray-400">DP: {formatRupiah(item.dp)}</div>
                ) : null}
              </div>
            ) : (
              <div>
                <div className="text-sm font-semibold text-amber-600">{formatRupiah(item.visa_price || 0)}</div>
                <div className="text-[10px] text-amber-500 font-bold uppercase tracking-wider">(Visa Only)</div>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "departure_date", label: "Keberangkatan",
      render: (item) => {
        const dd = new Date(item.departure_date);
        const isPast = dd < new Date();
        if (item.has_visa_only) {
          return (
            <div className={`flex flex-col gap-0.5`}>
              <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Batas Daftar</span>
              <div className={`flex items-center gap-1.5 text-sm font-medium ${isPast ? "text-red-500" : "text-gray-700"}`}>
                <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                {formatDate(item.departure_date)}
              </div>
            </div>
          );
        }
        return (
          <div className={`flex items-center gap-1.5 text-sm font-medium ${isPast ? "text-red-500" : "text-gray-700"}`}>
            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
            {formatDate(item.departure_date)}
          </div>
        );
      },
    },
    {
      key: "quota", label: "Kuota / Bus",
      render: (item) => {
        return (
          <div className="flex flex-col gap-1.5">
            {!item.has_visa_only ? (
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1 text-sm text-gray-700">
                  <Users className="w-3.5 h-3.5 text-gray-400" />
                  {item.quota} orang (Full)
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <Bus className="w-3 h-3" />
                  {item.bus_count} bus
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1 text-sm text-gray-700">
                  <Users className="w-3.5 h-3.5 text-amber-500/70" />
                  Tanpa Batas (Visa)
                </div>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "package_stage", label: "Tahapan / Status",
      render: (item) => {
        const isLoading = !!updatingStages[item.id];

        const getStageStyle = (stage: string) => {
          if (!stage) return "bg-slate-50 text-slate-700 border-slate-200 focus:ring-slate-100";
          if (stage === 'preparation') {
            return "bg-slate-50 text-slate-700 border-slate-200 focus:ring-slate-100";
          }
          if (stage === 'data_verification') {
            return "bg-amber-50 text-amber-700 border-amber-200 focus:ring-amber-100";
          }
          if (stage === 'departure_preparation') {
            return "bg-indigo-50 text-indigo-700 border-indigo-200 focus:ring-indigo-100";
          }
          if (stage === 'in_journey') {
            return "bg-sky-50 text-sky-700 border-sky-200 focus:ring-sky-100";
          }
          if (stage === 'journey_completed') {
            return "bg-emerald-50 text-emerald-700 border-emerald-200 focus:ring-emerald-100";
          }
          return "bg-slate-50 text-slate-700 border-slate-200 focus:ring-slate-100";
        };

        const stageOptions = [
          { value: "preparation", label: "Persiapan", dotColor: "bg-slate-400" },
          { value: "data_verification", label: "Verifikasi Data", dotColor: "bg-amber-500" },
          { value: "departure_preparation", label: "Persiapan Keberangkatan", dotColor: "bg-indigo-500" },
          { value: "in_journey", label: "Sedang Dalam Perjalanan", dotColor: "bg-sky-500" },
          { value: "journey_completed", label: "Perjalanan Telah Selesai", dotColor: "bg-emerald-500" },
        ];

        const activeOptions = [
          { value: "active", label: "Aktif", dotColor: "bg-emerald-500" },
          { value: "inactive", label: "Tidak Aktif", dotColor: "bg-rose-500" },
        ];

        return (
          <div className="flex flex-col gap-2 min-w-[170px]" onClick={(e) => e.stopPropagation()}>
            {!item.has_visa_only ? (
              <div className="flex items-center gap-1.5">
                {isLoading ? (
                  <span className="w-4 h-4 border-2 border-[#8A1538]/30 border-t-[#8A1538] rounded-full animate-spin shrink-0" />
                ) : (
                  <span className="text-xs shrink-0">✈️</span>
                )}
                <CustomSelect
                  value={item.package_stage || "preparation"}
                  options={stageOptions}
                  disabled={isLoading}
                  onChange={(val) => handleStageChange(item.id, 'package_stage', val)}
                  getBadgeClass={getStageStyle}
                />
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                {isLoading ? (
                  <span className="w-4 h-4 border-2 border-[#8A1538]/30 border-t-[#8A1538] rounded-full animate-spin shrink-0" />
                ) : (
                  <span className="text-xs shrink-0">🟢</span>
                )}
                <CustomSelect
                  value={item.is_active ? "active" : "inactive"}
                  options={activeOptions}
                  disabled={isLoading}
                  onChange={(val) => handleActiveStatusChange(item.id, val === "active")}
                  getBadgeClass={(val) =>
                    val === "active"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 focus:ring-emerald-100"
                      : "bg-rose-50 text-rose-700 border-rose-200 focus:ring-rose-100"
                  }
                />
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "actions", label: "Aksi",
      render: (item) => {
        return (
          <div className="flex gap-1.5 flex-wrap">
            {/* Lihat Detail */}
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
              title="Lihat Detail Paket"
              onClick={() => navigate(`/admin/services/${item.id}`)}
            >
              <Eye className="w-4 h-4 text-emerald-600" />
            </Button>

            {/* Edit */}
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
              title="Edit Paket"
              onClick={() => {
                setSelectedPkgForEdit(item);
                setIsAddModalOpen(true);
              }}
            >
              <Pencil className="w-4 h-4 text-blue-600" />
            </Button>

            {/* 📢 Kirim Pesan Tahapan WA Manual Per Paket */}
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
              title={`Kirim Pesan Tahapan WA ke Jamaah Paket "${item.name}"`}
              onClick={() => {
                setSelectedPkgForBroadcast(item);
                setBroadcastModalOpen(true);
              }}
            >
              <MessageSquare className="w-4 h-4 text-emerald-700" />
            </Button>

            {/* ✅ Tombol Bus — navigasi ke halaman bus dengan filter package otomatis */}
            {!item.has_visa_only && (
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-600"
                title={`Lihat Bus Paket "${item.name}"`}
                onClick={() =>
                  navigate(`/admin/buses?package=${item.id}&packageName=${encodeURIComponent(item.name)}`)
                }
              >
                <Bus className="w-4 h-4" />
              </Button>
            )}

            {/* ⏱️ Hitung Ulang & Sinkronkan Masa Aktif Visa (90 Hari) Paket Selesai */}
            {!item.has_visa_only && item.package_stage === "journey_completed" && (
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-700 shadow-xs"
                title={`Hitung Ulang & Sinkronkan Masa Aktif Visa (90 Hari) untuk Jamaah Paket "${item.name}"`}
                onClick={() => handleSyncPackageVisa(item)}
              >
                <Timer className="w-4 h-4 text-amber-700" />
              </Button>
            )}

            {/* Toggle Aktif/Nonaktif */}
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
                  title={item.is_active ? "Nonaktifkan Paket" : "Aktifkan Paket"}
                  onClick={(e) => {
                    if (!item.is_active && !item.has_visa_only && (!item.bus_count || item.bus_count === 0)) {
                      e.preventDefault();
                      toast.error("Paket Full Paket tidak dapat diaktifkan karena belum memiliki bus aktif. Silakan tambahkan bus terlebih dahulu.");
                    }
                  }}
                >
                  {item.is_active
                    ? <BadgeX className="w-4 h-4 text-orange-500" />
                    : <BadgeCheck className="w-4 h-4 text-emerald-500" />}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold">
                    {item.is_active ? "Nonaktifkan Paket?" : "Aktifkan Paket?"}
                  </DialogTitle>
                  <DialogDescription>
                    Apakah Anda yakin ingin{" "}
                    {item.is_active ? "menonaktifkan" : "mengaktifkan"} paket{" "}
                    <span className="font-semibold text-gray-700">"{item.name}"</span>?
                    {item.is_active && (
                      <span className="block mt-1 text-orange-600 text-xs">
                        ⚠️ Jamaah tidak bisa mendaftar ke paket yang tidak aktif.
                      </span>
                    )}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="border-t pt-3">
                  <DialogClose asChild>
                    <Button>Batal</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button
                      className={item.is_active ? "bg-orange-500 hover:bg-orange-600 text-white" : "bg-emerald-600 hover:bg-emerald-700 text-white"}
                      onClick={async () => {
                        await useServiceStore.getState().updateData({ ...item, is_active: !item.is_active });
                      }}
                    >
                      Ya, {item.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Hapus */}
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 border border-red-200 bg-red-50 hover:bg-red-100"
                  title="Hapus Paket"
                >
                  <Trash className="w-4 h-4 text-red-500" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold">Hapus Paket?</DialogTitle>
                  <DialogDescription>
                    Data paket{" "}
                    <span className="font-semibold text-gray-700">"{item.name}"</span>{" "}
                    akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="border-t pt-3">
                  <DialogClose asChild>
                    <Button>Batal</Button>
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
        );
      },
    },
  ];

  const activeFilterCount = [
    filterStatus !== "all" ? filterStatus : "",
    filterType !== "all" ? filterType : "",
    filterStage !== "all" ? filterStage : "",
    sortBy !== "newest" ? sortBy : "",
  ].filter(Boolean).length;

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto px-4 py-6 md:py-10">
          <h1 className="text-xl md:text-2xl font-black text-gray-900 uppercase tracking-tight">
            Data{" "}
            {location.pathname.split("/")[2].charAt(0).toUpperCase() +
              location.pathname.split("/")[2].slice(1)}
          </h1>

          {/* ─── Toolbar ─── */}
          <div className="flex flex-col md:flex-row justify-between gap-3 py-3">
            {/* Search */}
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama paket..."
              />
            </div>
            <div className="flex gap-2 items-center shrink-0">
              <button
                onClick={() => {
                  setSelectedPkgForEdit(null);
                  setIsAddModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-bold bg-[#7a1f1f] text-white hover:bg-[#631818] transition-all shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Tambah Data
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100 mb-3">
            <FilterDropdown value={filterStatus} onChange={(v) => setFilterStatus(v as any)} />
            <TypeFilterDropdown value={filterType} onChange={(v) => setFilterType(v as any)} />
            {filterType === "full_package" && (
              <StageFilterDropdown value={filterStage} onChange={setFilterStage} filterType={filterType} />
            )}
            <SortFilterDropdown value={sortBy} onChange={setSortBy} />

            {activeFilterCount > 0 && (
              <button
                onClick={() => { setFilterStatus("all"); setFilterType("all"); setFilterStage("all"); setSortBy("newest"); }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Reset
              </button>
            )}

            {/* Info chip */}
            <span className="ml-auto text-xs text-gray-400">
              {renderedData.length} paket ditampilkan
            </span>
          </div>

          <MyTable
            columns={serviceColumn}
            data={displayedData}
            bulkActions={myBulkActions}
            showAddButton={false}
            detailURL="/admin/services"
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
                    ? "Aktifkan Paket?"
                    : "Nonaktifkan Paket?"}
              </DialogTitle>
              <DialogDescription>
                Apakah Anda yakin ingin{" "}
                {bulkConfirm.type === "Delete"
                  ? "menghapus permanen"
                  : bulkConfirm.type === "Active"
                    ? "mengaktifkan"
                    : "menonaktifkan"}{" "}
                <span className="font-semibold text-gray-700">
                  {bulkConfirm.items.length} paket
                </span>{" "}terpilih?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="border-t pt-3">
              <DialogClose
                onClick={() => setBulkConfirm({ open: false, type: null, items: [] })}
                asChild
              >
                <Button>Batal</Button>
              </DialogClose>
              <Button
                className={bulkConfirm.type === "Delete" ? "bg-red-500 hover:bg-red-600 text-white" : ""}
                onClick={handleExecuteBulk}
              >
                Ya, Lanjutkan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <MyPagination
          prevUrl={currentPage > 1 ? "prev" : null}
          nextUrl={currentPage < totalPages ? "next" : null}
          currentPage={currentPage}
          totalPages={totalPages}
          onNavigate={(dir) => {
            if (dir === "next") setCurrentPage((p) => Math.min(p + 1, totalPages));
            else if (dir === "prev") setCurrentPage((p) => Math.max(p - 1, 1));
            else setCurrentPage(dir);
          }}
        />
        {isAddModalOpen && (
          <div className="fixed inset-0 bg-slate-900/20 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <form onSubmit={handleFormSubmit} className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col border border-slate-100 animate-in zoom-in-95 duration-200">
              {/* Header */}
              <div className="bg-[#8A1538] text-white px-6 py-5 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-lg font-bold text-white">{selectedPkgForEdit ? "Ubah Data Paket" : "Tambah Gelombang Paket Baru"}</h3>
                  <p className="text-xs text-rose-100 opacity-90">Konfigurasi Full Paket atau penawaran layanan dokumen visa.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all"
                  title="Tutup dialog"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>

              {/* Form Body Scrollable */}
              <div className="p-6 space-y-4 overflow-y-auto flex-1 text-sm">
                {/* Jenis Layanan Selection */}
                {!selectedPkgForEdit && (
                  <div className="space-y-1.5 mb-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Jenis Layanan yang Disediakan *</label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-all ${packageType === 'full_package' ? "border-[#8A1538] bg-rose-50" : "border-slate-200 hover:bg-slate-50"}`}>
                        <input
                          type="radio"
                          name="package_type"
                          value="full_package"
                          disabled={!!selectedPkgForEdit && selectedPkgForEdit.confirmed_count > 0}
                          checked={packageType === 'full_package'}
                          onChange={() => setPackageType('full_package')}
                          className="w-4 h-4 text-[#8A1538] focus:ring-[#8A1538] rounded-full"
                        />
                        <span className="font-bold text-sm text-slate-800">✈️ Full Paket</span>
                      </label>
                      <label className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-all ${packageType === 'visa_only' ? "border-amber-500 bg-amber-50" : "border-slate-200 hover:bg-slate-50"}`}>
                        <input
                          type="radio"
                          name="package_type"
                          value="visa_only"
                          disabled={!!selectedPkgForEdit && selectedPkgForEdit.confirmed_count > 0}
                          checked={packageType === 'visa_only'}
                          onChange={() => setPackageType('visa_only')}
                          className="w-4 h-4 text-amber-600 focus:ring-amber-500 rounded-full"
                        />
                        <span className="font-bold text-sm text-slate-800">📄 Visa Only</span>
                      </label>
                      {selectedPkgForEdit && selectedPkgForEdit.confirmed_count > 0 && (
                        <div className="col-span-2 text-[11px] text-amber-600 font-medium">
                          * Tipe layanan tidak dapat diubah karena sudah ada jamaah yang terdaftar.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Row 1 */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium text-gray-700 mb-1">Nama Paket *</label>
                    <input type="text" name="name" value={formData.name} onChange={handleInputChange} required className="w-full border rounded-lg px-3 py-2 focus:ring-1 focus:ring-[#8A1538]" placeholder="e.g. Umroh Regular 2026" />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700 mb-1">Gelombang / Grup *</label>
                    <input type="text" name="group" value={formData.group} onChange={handleInputChange} required className="w-full border rounded-lg px-3 py-2 focus:ring-1 focus:ring-[#8A1538]" placeholder="e.g. Gelombang 1" />
                  </div>
                </div>

                {/* Row 2 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {packageType === 'full_package' && (
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Tanggal Keberangkatan *</label>
                      <GregorianDatePicker
                        value={formData.departure_date}
                        onChange={(val) => setFormData(prev => ({ ...prev, departure_date: val }))}
                      />
                    </div>
                  )}
                  {packageType === 'visa_only' && (
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">
                        Batas Daftar / Tanggal Mulai Proses *
                        <span className="ml-1 text-[10px] text-amber-600 font-bold">(Pendaftaran otomatis tutup di tanggal ini)</span>
                      </label>
                      <GregorianDatePicker
                        value={formData.departure_date}
                        onChange={(val) => setFormData(prev => ({ ...prev, departure_date: val }))}
                        borderColorClass="border-amber-300 focus-within:border-amber-500"
                      />
                    </div>
                  )}
                  {packageType === 'full_package' && (
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">Link Grup WhatsApp Paket</label>
                      <input type="text" name="whatsapp_group" value={formData.whatsapp_group} onChange={handleInputChange} className="w-full border rounded-lg px-3 py-2 focus:ring-1 focus:ring-[#8A1538]" placeholder="https://chat.whatsapp.com/..." />
                    </div>
                  )}
                </div>


                <div>
                  <label className="block font-medium text-gray-700 mb-1">Deskripsi Paket</label>
                  <textarea name="description" value={formData.description} onChange={handleInputChange} className="w-full border rounded-lg px-3 py-2 h-20 focus:ring-1 focus:ring-[#8A1538]" placeholder="Deskripsi mengenai rincian hotel, jadwal flight, dll..." />
                </div>

                <div>
                  <label className="block font-medium text-gray-700 mb-1">Syarat dan Ketentuan</label>
                  <div className="rounded-lg border bg-white shadow-sm overflow-hidden focus-within:ring-2 focus-within:ring-[#8A1538]/10 transition-all border-slate-200 focus-within:border-[#8A1538]">
                    <RichTextEditor
                      name="terms_and_conditions"
                      value={formData.terms_and_conditions || ""}
                      onChange={(name, val) => setFormData(prev => ({ ...prev, terms_and_conditions: val as string }))}
                      placeholder="Masukkan syarat dan ketentuan paket..."
                    />
                  </div>
                </div>

                <hr className="my-2" />

                {/* CASE A: Full Paket */}
                {packageType === 'full_package' && (
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-3 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-[#8A1538]">✈️ Pengaturan Full Paket</h4>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <span className="text-xs font-semibold text-slate-600">Tutup Pendaftaran (Manual)?</span>
                        <input
                          type="checkbox"
                          checked={formData.is_registration_closed}
                          onChange={(e) => setFormData(prev => ({ ...prev, is_registration_closed: e.target.checked }))}
                          className="w-4 h-4 text-red-500 focus:ring-red-500 rounded"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Tahapan Status Paket</label>
                        <select
                          name="package_stage"
                          value={formData.package_stage}
                          onChange={handleInputChange}
                          className="w-full border rounded-lg px-3 py-2 text-sm bg-white focus:ring-1 focus:ring-[#8A1538]"
                        >
                          <option value="preparation">Tahap 1: Persiapan</option>
                          <option value="data_verification">Tahap 2: Verifikasi Data</option>
                          <option value="departure_preparation">Tahap 3: Persiapan Keberangkatan</option>
                          <option value="in_journey">Tahap 4: Sedang Dalam Perjalanan</option>
                          <option value="journey_completed">Tahap 5: Perjalanan Telah Selesai</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Harga Penuh (Rupiah/Real) *</label>
                        <input type="text" name="price" value={formatCurrency(formData.price)} onChange={handleInputChange} required={packageType === 'full_package'} className="w-full border rounded-lg px-3 py-2" placeholder="e.g. 35000000" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Uang Muka / DP Paket</label>
                        <input type="text" name="dp" value={formatCurrency(formData.dp)} onChange={handleInputChange} className="w-full border rounded-lg px-3 py-2" placeholder="e.g. 10000000" />
                      </div>
                    </div>
                  </div>
                )}

                {/* CASE B: Murni Dokumen (Visa Only) */}
                {packageType === 'visa_only' && (
                  <div className="bg-amber-50/50 p-4 rounded-lg border border-amber-200 space-y-3 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-amber-800">📄 Pengaturan Visa Only</h4>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <span className="text-xs font-semibold text-amber-700">Tutup Pendaftaran?</span>
                        <input
                          type="checkbox"
                          checked={formData.is_registration_closed}
                          onChange={(e) => setFormData(prev => ({ ...prev, is_registration_closed: e.target.checked }))}
                          className="w-4 h-4 text-amber-600 focus:ring-amber-500 rounded"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Harga Dokumen Visa Only *</label>
                        <input type="text" name="visa_price" value={formatCurrency(formData.visa_price)} onChange={handleInputChange} required={packageType === 'visa_only'} className="w-full border rounded-lg px-3 py-2 focus:ring-[#D4AF37]" placeholder="e.g. 5000000" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Uang Muka / DP</label>
                        <input type="text" disabled value="Strictly No-DP" className="w-full bg-gray-100 border rounded-lg px-3 py-2 text-gray-400 cursor-not-allowed font-medium text-center text-xs" />
                      </div>
                    </div>
                  </div>
                )}

                {/* ── PILIHAN PROGRAM (VARIAN) — hanya saat tambah baru ── */}
                {!selectedPkgForEdit && (
                  <div className="space-y-3">
                    <hr className="my-1" />
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-gray-800">Pilihan Program (Varian)</p>
                        <p className="text-[11px] text-gray-400">Opsional — bisa ditambah/edit nanti di halaman detail paket</p>
                      </div>
                      <button
                        type="button"
                        onClick={addVariantRow}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#8A1538] text-white text-xs font-bold rounded-lg hover:bg-[#6b1030] transition-all"
                      >
                        <span className="text-base leading-none">+</span> Tambah Pilihan
                      </button>
                    </div>

                    {variantRows.length === 0 && (
                      <p className="text-xs text-gray-400 italic text-center py-2">Belum ada pilihan program. Klik "+ Tambah Pilihan" untuk menambah.</p>
                    )}

                    {variantRows.map((v, idx) => (
                      <div key={idx} className="border border-dashed border-gray-300 rounded-xl p-4 space-y-3 bg-gray-50/50 relative">
                        <button
                          type="button"
                          onClick={() => removeVariantRow(idx)}
                          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center text-xs font-black"
                          title="Hapus varian ini"
                        >✕</button>

                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Pilihan #{idx + 1}</p>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="col-span-2">
                            <label className="block text-xs font-medium text-gray-600 mb-1">Nama Pilihan *</label>
                            <input
                              type="text"
                              value={v.name}
                              onChange={e => updateVariantRow(idx, 'name', e.target.value)}
                              className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-[#8A1538]"
                              placeholder="e.g. Exit Qatar + Visa Umrah BRN 85 Hari"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Harga *</label>
                            <input
                              type="text"
                              value={v.price ? `Rp ${Number(String(v.price).replace(/\D/g,'')).toLocaleString('id-ID')}` : ''}
                              onChange={e => updateVariantRow(idx, 'price', String(e.target.value).replace(/\D/g,''))}
                              className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-[#8A1538]"
                              placeholder="e.g. 5200000"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">DP (kosongkan = wajib lunas)</label>
                            <input
                              type="text"
                              value={v.dp_amount ? `Rp ${Number(String(v.dp_amount).replace(/\D/g,'')).toLocaleString('id-ID')}` : ''}
                              onChange={e => updateVariantRow(idx, 'dp_amount', String(e.target.value).replace(/\D/g,''))}
                              className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-[#8A1538]"
                              placeholder="Kosongkan = Tanpa DP"
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-xs font-medium text-gray-600 mb-1">Benefit / Fasilitas <span className="text-gray-400 font-normal">(satu per baris)</span></label>
                            <textarea
                              value={v.benefits}
                              onChange={e => updateVariantRow(idx, 'benefits', e.target.value)}
                              rows={3}
                              className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-[#8A1538] resize-none"
                              placeholder={`Tiket Pesawat PP\nAkomodasi Bintang 4\nMakan 3x Sehari`}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="bg-gray-50 px-6 py-4 flex justify-end space-x-3 border-t shrink-0">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-white hover:bg-gray-100 rounded-lg transition-colors">Batal</button>
                <button type="submit" disabled={isSaving} className="px-5 py-2 bg-[#8A1538] text-white font-medium rounded-lg hover:bg-opacity-90 transition-all flex items-center gap-1.5 shadow-sm">
                  {isSaving ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    "Simpan Paket"
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ─── Modal Kirim Pesan Tahapan Paket Manual ─── */}
        {selectedPkgForBroadcast && (
          <PackageStageBroadcastModal
            open={broadcastModalOpen}
            onOpenChange={setBroadcastModalOpen}
            packageItem={selectedPkgForBroadcast}
          />
        )}
      </AdminLayout>
    </>
  );
}

import AdminLayout from "../../../../layouts/AdminLayout";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./../../../../components/ui/dialog";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { RichTextEditor } from "../../../../components/RichText";
import { MyTable } from "../../../../components/MyTable";
import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import {
  X,
  Bus,
  CalendarDays,
  Users,
  MessageSquare,
  Send,
  Layers,
  Plus,
  Trash2,
  FileText,
  ShieldCheck,
  RefreshCw,
  Clock,
} from "lucide-react";
import useServiceStore from "../../../../stores/serviceStore";
import { useSettingsStore } from "../../../../stores/settingsStore";
import { toast } from "react-toastify";
import { CatalogPriceInputs } from "../../../../features/package-catalog/CatalogPriceInputs";
import { formatDate } from "../../../../utils/formatDate";
import type { Service } from "../../../../types/service";
import api from "../../../../services/axios";
import GregorianDatePicker from "../../../../components/GregorianDatePicker";
import { usePackageCatalog } from "../../../../features/package-catalog/usePackageCatalog";
import { PackageCatalogToolbar } from "../../../../features/package-catalog/PackageCatalogToolbar";
import { catalogPriceFields, catalogPricePayload, catalogPriceText, catalogFormErrors, defaultPackageFilters, filterPackages, localDateKey, packageDate, packageServiceType, DEPARTURE_TIMEZONE_OPTIONS, type CatalogPackage, type PackageFilters } from "../../../../features/package-catalog/packageCatalog";
import { PackageRowActions, PackageStatusBadges } from "../../../../features/package-catalog/PackageRowActions";
import { useAuthStore } from "../../../../stores/authStore";
import { handleApiError } from "../../../../utils/handleError";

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
  const role = useAuthStore(state => state.role);
  const canManage = role === "admin" || role === "staff";
  const { catalog, loading, error, refresh } = usePackageCatalog();
  const [filters, setFilters] = useState<PackageFilters>(() => defaultPackageFilters());
  const [currentPage, setCurrentPage] = useState(1);
  const today = localDateKey();
  const renderedData = useMemo(() => filterPackages(catalog?.items ?? [], filters, today), [catalog, filters, today]);
  const pageSize = 25;
  const totalPages = Math.max(1, Math.ceil(renderedData.length / pageSize));
  const visiblePage = Math.min(currentPage, totalPages);
  const displayedData = renderedData.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);
  const getAllData = useCallback(() => { setCurrentPage(1); return refresh(); }, [refresh]);
  const changeFilters = (patch: Partial<PackageFilters>) => { setFilters(old => ({ ...old, ...(patch.archive ? { packageId: "all" } : {}), ...patch })); setCurrentPage(1); };
  const resetFilters = () => { setFilters(defaultPackageFilters(filters.service)); setCurrentPage(1); };

  // ─── Broadcast WA Tahapan Modal State ───
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [selectedPkgForBroadcast, setSelectedPkgForBroadcast] = useState<CatalogPackage | null>(null);


  // --- Modal Form State and Handlers ---
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedPkgForEdit, setSelectedPkgForEdit] = useState<any | null>(null);
  const [packageType, setPackageType] = useState<'full_package' | 'visa_only' | 'reactivation_visa'>('full_package');
  const [isSaving, setIsSaving] = useState(false);
  const [priceErrors, setPriceErrors] = useState<Record<string, string>>({});
  const savePending = useRef(false);
  const saveRequest = useRef(0);
  const sessionToken = useAuthStore(state => state.accessToken);

  const [formData, setFormData] = useState<Record<string, any>>({
    name: '',
    group: '',
    description: '',
    departure_date: '',
    package_stage: 'preparation',
    is_registration_closed: false,
    whatsapp_group: '',
    terms_and_conditions: '',
    registration_start_date: '',
    registration_end_date: '',
    departure_automation_enabled: false,
    departure_automation_timezone: 'Asia/Riyadh',
    departure_automation_time: '00:00',
    departure_itinerary: '',
  });

  // Variant rows state (only for new package creation)
  const [variantRows, setVariantRows] = useState<Array<Record<string, string>>>([]);
  const addVariantRow = () => setVariantRows(prev => [...prev, { name: '', benefits: '' }]);

  useEffect(() => {
    saveRequest.current++;
    savePending.current = false;
    setIsAddModalOpen(false);
    setSelectedPkgForEdit(null);
    setVariantRows([]);
    setPriceErrors({});
    setIsSaving(false);
  }, [sessionToken, role]);

  const removeVariantRow = (idx: number) => setVariantRows(prev => prev.filter((_, i) => i !== idx));

  const updateVariantRow = (idx: number, field: string, value: string) =>
    setVariantRows(prev => prev.map((row, i) => i === idx ? { ...row, [field]: value } : row));

  useEffect(() => {
    if (selectedPkgForEdit) {
      const detectedType = (selectedPkgForEdit.package_type as 'full_package' | 'visa_only' | 'reactivation_visa') ||
        (selectedPkgForEdit.has_visa_only ? 'visa_only' : 'full_package');
      setPackageType(detectedType);


      setFormData({
        name: selectedPkgForEdit.name || '',
        group: selectedPkgForEdit.group || '',
        description: selectedPkgForEdit.description || '',
        departure_date: selectedPkgForEdit.departure_date ? String(selectedPkgForEdit.departure_date).split('T')[0] : '',
        ...Object.fromEntries(catalogPriceFields(detectedType).map(field => [field.name, selectedPkgForEdit[field.name] ?? ""])),
        package_stage: selectedPkgForEdit.package_stage || 'preparation',
        is_registration_closed: selectedPkgForEdit.is_registration_closed || false,
        whatsapp_group: selectedPkgForEdit.whatsapp_group || '',
        terms_and_conditions: selectedPkgForEdit.terms_and_conditions || '',
        registration_start_date: selectedPkgForEdit.registration_start_date || '',
        registration_end_date: selectedPkgForEdit.registration_end_date || '',
        departure_automation_enabled: selectedPkgForEdit.departure_automation_enabled ?? false,
        departure_automation_timezone: selectedPkgForEdit.departure_automation_timezone || 'Asia/Riyadh',
        departure_automation_time: selectedPkgForEdit.departure_automation_time || '00:00',
        departure_itinerary: selectedPkgForEdit.departure_itinerary || '',
      });
    } else {
      const defaultType = (['full_package', 'visa_only', 'reactivation_visa'] as const).includes(filters.service as any)
        ? (filters.service as 'full_package' | 'visa_only' | 'reactivation_visa')
        : 'full_package';
      setPackageType(defaultType);
      setFormData({
        name: '',
        group: '',
        description: '',
        departure_date: '',
        package_stage: 'preparation',
        is_registration_closed: false,
        whatsapp_group: '',
        terms_and_conditions: '',
        registration_start_date: '',
        registration_end_date: '',
        departure_automation_enabled: false,
        departure_automation_timezone: 'Asia/Riyadh',
        departure_automation_time: '00:00',
        departure_itinerary: '',
      });
    }
    setPriceErrors({});
  }, [selectedPkgForEdit, isAddModalOpen]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === "whatsapp_group") setPriceErrors(prev => {
      const next = { ...prev };
      delete next.whatsapp_group;
      return next;
    });
  };

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (savePending.current || !canManage) return;
    const session = useAuthStore.getState();
    const version = ++saveRequest.current;
    const active = () => version === saveRequest.current && useAuthStore.getState().accessToken === session.accessToken && useAuthStore.getState().role === session.role;

    if (!formData.name.trim()) {
      toast.error("Nama paket wajib diisi.");
      return;
    }
    if (!formData.group.trim()) {
      toast.error("Gelombang / grup paket wajib diisi.");
      return;
    }
    if (packageType === "full_package" && !formData.departure_date) {
      toast.error("Tanggal keberangkatan wajib diisi.");
      return;
    }
    const cleanTerms = (formData.terms_and_conditions || "").replace(/<[^>]*>/g, "").trim();
    if (!cleanTerms) {
      toast.error("Syarat dan ketentuan paket wajib diisi.");
      return;
    }
    const whatsappGroup = packageType === "full_package" ? String(formData.whatsapp_group || "").trim() : "";
    if (whatsappGroup) {
      try {
        const url = new URL(whatsappGroup);
        if (!(["http:", "https:"].includes(url.protocol) && url.hostname.includes("."))) throw new Error("Invalid URL");
      } catch {
        setPriceErrors({ whatsapp_group: "Link grup WhatsApp harus berupa URL lengkap, misalnya https://chat.whatsapp.com/.... Kosongkan jika belum tersedia." });
        return;
      }
    }

    if (packageType === "full_package" && formData.departure_itinerary) {
      if (formData.departure_itinerary.includes("{{") || formData.departure_itinerary.includes("}}")) {
        toast.error("Rincian itinerary paket tidak boleh memuat placeholder {{...}}.");
        return;
      }
      if (formData.departure_itinerary.length > 1000) {
        toast.error("Rincian itinerary maksimal 1000 karakter.");
        return;
      }
    }

    savePending.current = true;
    setIsSaving(true);
    setPriceErrors({});
    try {
      const prices = catalogPricePayload(formData, packageType, false, selectedPkgForEdit ?? undefined);
      const initialVariants = selectedPkgForEdit ? [] : variantRows.map((variant, index) => {
        if (!variant.name.trim()) throw Object.assign(new Error("Isi nama setiap varian."), { fieldErrors: { form: `Nama pilihan #${index + 1} wajib diisi.` } });
        try {
          return { name: variant.name.trim(), ...catalogPricePayload(variant, packageType, true), variant_type: packageType, benefits: variant.benefits.split("\n").map(value => value.trim()).filter(Boolean), is_active: true };
        } catch (failure) {
          throw Object.assign(new Error("Periksa tarif varian."), { fieldErrors: Object.fromEntries(Object.entries(catalogFormErrors(failure)).map(([field, message]) => [`initial_variants.${index}.${field}`, message])) });
        }
      });
      if (initialVariants[0]) {
        const first = initialVariants[0] as Record<string, unknown>;
        for (const suffix of ["sar", "idr"]) {
          const base = packageType === "visa_only" ? "visa_price" : "price";
          if (Number(prices[`${base}_${suffix}`] ?? 0) !== Number(first[`price_${suffix}`] ?? 0) || Number(prices[`dp_${suffix}`] ?? 0) !== Number(first[`dp_amount_${suffix}`] ?? 0)) {
            throw Object.assign(new Error("Tarif varian pertama harus sama dengan paket."), { fieldErrors: { [`initial_variants.0.price_${suffix}`]: `Harga dan DP ${suffix.toUpperCase()} varian pertama harus sama dengan paket.` } });
          }
        }
      }
      const payload: Record<string, unknown> = {
        name: formData.name, group: formData.group, description: formData.description,
        whatsapp_group: whatsappGroup || null, terms_and_conditions: formData.terms_and_conditions,
        package_type: packageType, is_registration_closed: formData.is_registration_closed,
        registration_start_date: formData.registration_start_date || null, registration_end_date: formData.registration_end_date || null,
        departure_date: formData.departure_date || (packageType !== "full_package" ? localDateKey() : ""),
        package_stage: packageType === "reactivation_visa" ? "preparation" : formData.package_stage,
        ...prices,
      };
      if (packageType === "full_package") {
        payload.departure_automation_enabled = !!formData.departure_automation_enabled;
        payload.departure_automation_timezone = formData.departure_automation_timezone || "Asia/Riyadh";
        payload.departure_automation_time = formData.departure_automation_time || "00:00";
        payload.departure_itinerary = formData.departure_itinerary || "";
      }
      if (initialVariants.length) payload.initial_variants = initialVariants;
      const store = useServiceStore.getState();
      const result = selectedPkgForEdit ? await store.updateData({ ...payload, id: selectedPkgForEdit.id }) : await store.createData(payload);
      if (!active()) return;
      if (result) {
        setVariantRows([]);
        setIsAddModalOpen(false);
        await getAllData();
      }
    } catch (failure) {
      if (active()) setPriceErrors(catalogFormErrors(failure));
    } finally {
      if (version === saveRequest.current) savePending.current = false;
      if (active()) setIsSaving(false);
    }
  };

  // Bulk confirm dialog state
  const [bulkConfirm, setBulkConfirm] = useState<{
    open: boolean;
    type: "Active" | "Inactive" | "Delete" | null;
    items: Service[];
  }>({ open: false, type: null, items: [] });
  const [bulkPending, setBulkPending] = useState(false);
  const [bulkError, setBulkError] = useState("");

  const handleExecuteBulk = async () => {
    const session = useAuthStore.getState();
    if (!bulkConfirm.type || bulkPending || !canManage || !session.accessToken || !["admin", "staff"].includes(session.role || "")) return;
    setBulkPending(true);
    setBulkError("");
    const removedIds = new Set<string | number>();
    try {
      const config = { headers: { Authorization: `Bearer ${session.accessToken}` } };
      if (bulkConfirm.type === "Delete") {
        for (const item of bulkConfirm.items) {
          await api.delete(`/v1/paket/${encodeURIComponent(String(item.id))}/`, config);
          removedIds.add(item.id);
        }
      } else {
        await api.patch("/v1/paket/bulk-update/", bulkConfirm.items.map(item => ({ id: item.id, is_active: bulkConfirm.type === "Active" })), config);
      }
      if (useAuthStore.getState().accessToken !== session.accessToken) return;
      toast.success(bulkConfirm.type === "Delete" ? `${removedIds.size} paket berhasil dihapus.` : "Berhasil memperbarui data massal.");
      setBulkConfirm({ open: false, type: null, items: [] });
      await getAllData();
    } catch (failure) {
      if (useAuthStore.getState().accessToken !== session.accessToken) return;
      handleApiError(failure, "Aksi massal belum berhasil.");
      setBulkError(removedIds.size ? `${removedIds.size} paket sudah dihapus. Paket berikutnya ditolak server; paket yang tersisa belum dihapus. Lihat pesan penolakan.` : "Aksi massal ditolak. Lihat pesan server dan coba lagi setelah masalah diselesaikan.");
      if (removedIds.size) {
        setBulkConfirm(old => ({ ...old, items: old.items.filter(item => !removedIds.has(item.id)) }));
        await getAllData();
      }
    } finally {
      setBulkPending(false);
    }
  };

  const openBulk = (type: "Active" | "Inactive" | "Delete", items: Service[]) => { if (canManage) { setBulkError(""); setBulkConfirm({ open: true, type, items }); } };
  const myBulkActions: BulkAction<Service>[] = canManage && filters.service !== "paket_la" ? [
    { label: "Set Aktif", onAction: items => openBulk("Active", items) },
    { label: "Set Non-Aktif", onAction: items => openBulk("Inactive", items) },
    { label: "Hapus Permanen", onAction: items => openBulk("Delete", items) },
  ] : [];

  // ── Columns ──
  const serviceColumn: ColumnConfig<any>[] = [
    {
      key: "name", label: "Nama Paket",
      render: (item) => {
        return (
          <div className="min-w-[130px] max-w-[200px]">
            <div className="font-bold text-slate-900 text-xs leading-snug line-clamp-2" title={item.name}>
              {item.name}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 font-medium truncate">
              {item.group || "Reguler"}
            </div>
          </div>
        );
      },
    },
    {
      key: "services", label: "Layanan",
      render: (item) => {
        const sType = packageServiceType(item as CatalogPackage);
        if (sType === "visa_only") {
          return (
            <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200/80 whitespace-nowrap">
              Visa Only
            </span>
          );
        }
        if (sType === "reactivation_visa") {
          return (
            <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/80 whitespace-nowrap">
              Reactivation
            </span>
          );
        }
        if (sType === "paket_la") {
          return (
            <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/80 whitespace-nowrap">
              Paket LA
            </span>
          );
        }
        return (
          <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
            Full Paket
          </span>
        );
      }
    },
    {
      key: "price", label: "Harga",
      render: (item) => {
        const prefix = packageServiceType(item as CatalogPackage) === "visa_only" ? "visa_price" : "price";
        const priceText = catalogPriceText(item, prefix);
        const isNotSet = priceText === "Tarif SAR/IDR belum tersedia";
        return (
          <div className="space-y-0.5 min-w-[100px] max-w-[150px]">
            {isNotSet ? (
              <span className="text-xs text-slate-400 italic font-normal">Belum diatur</span>
            ) : (
              <div className="text-xs font-bold text-slate-900 leading-tight">
                {priceText.includes(" • ") ? (
                  priceText.split(" • ").map((p, idx) => (
                    <div key={idx} className="whitespace-nowrap">{p}</div>
                  ))
                ) : (
                  <span className="whitespace-nowrap">{priceText}</span>
                )}
              </div>
            )}
            {item.package_type === "full_package" && (item.dp_sar || item.dp_idr) && (
              <div className="text-[10px] text-slate-500 font-medium whitespace-nowrap">
                DP: {catalogPriceText(item, "dp")}
              </div>
            )}
            {["visa_only", "reactivation_visa"].includes(item.package_type) && (
              <div className="text-[10px] text-slate-400">Wajib lunas</div>
            )}
          </div>
        );
      },
    },
    {
      key: "departure_date", label: ["visa_only", "reactivation_visa"].includes(filters.service) ? "Batas Pendaftaran" : "Keberangkatan",
      render: (item) => {
        const date = packageDate(item as CatalogPackage);
        return (
          <div className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${date && date < today ? "text-slate-400" : "text-slate-800"}`}>
            <CalendarDays aria-hidden="true" className="size-3.5 shrink-0 text-slate-400" />
            {date ? <time dateTime={date}>{formatDate(date)}</time> : <span className="text-slate-400 italic font-normal">Belum ditetapkan</span>}
          </div>
        );
      },
    },
    {
      key: "quota", label: "Kuota / Bus",
      render: (item) => {
        const sType = packageServiceType(item as CatalogPackage);
        if (sType === "visa_only") {
          return (
            <div className="flex flex-col gap-0.5 whitespace-nowrap">
              <div className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Users className="w-3.5 h-3.5 text-amber-500/80" />
                Tanpa Batas
              </div>
              <span className="text-[10px] text-slate-400">Dokumen Visa</span>
            </div>
          );
        }
        if (sType === "reactivation_visa") {
          return (
            <div className="flex flex-col gap-0.5 whitespace-nowrap">
              <div className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Users className="w-3.5 h-3.5 text-indigo-500/80" />
                {item.quota ? `${item.quota} orang` : "Tanpa Batas"}
              </div>
              <span className="text-[10px] text-slate-400">Reaktivasi</span>
            </div>
          );
        }
        return (
          <div className="flex flex-col gap-0.5 whitespace-nowrap">
            <div className="flex items-center gap-1 text-xs font-semibold text-slate-700">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              {item.quota || 0} orang
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <Bus className="w-3 h-3 text-slate-400" />
              {item.bus_count || 0} bus
            </div>
          </div>
        );
      },
    },
    {
      key: "package_stage", label: "Tahapan / Status",
      render: (item) => <PackageStatusBadges item={item as CatalogPackage} />,
    },
    {
      key: "actions", label: "Aksi",
      render: (item) => <PackageRowActions
        item={item as CatalogPackage}
        onEdit={selected => { setSelectedPkgForEdit(selected); setIsAddModalOpen(true); }}
        onWhatsApp={selected => { setSelectedPkgForBroadcast(selected); setBroadcastModalOpen(true); }}
        onChanged={getAllData}
      />,
    },
  ];

  const categoryCount = catalog?.items.filter(item =>
    packageServiceType(item) === filters.service &&
    (item.is_archived === true) === (filters.archive === "archived")
  ).length ?? 0;
  return (
    <>
      <AdminLayout>
        <div className="min-w-0 space-y-5">
          <h1 id="package-catalog-heading" tabIndex={-1} className="font-bold">Paket Perjalanan</h1>
          <PackageCatalogToolbar filters={filters} packages={catalog?.items ?? []} resultCount={catalog && !loading && !error ? renderedData.length : null} loading={loading}
            onChange={changeFilters} onReset={resetFilters} onRefresh={() => void getAllData()}
            onAdd={() => { setSelectedPkgForEdit(null); setIsAddModalOpen(true); }} />

          {filters.service === "paket_la" && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700 font-bold shrink-0">ℹ</span>
                <div>
                  <p className="font-bold text-sm text-amber-900">Layanan Paket LA Ditunda</p>
                  <p className="text-amber-800 mt-0.5">
                    Layanan Paket LA ditunda hingga akhir tahun sesuai revisi client 17 Oktober 2026. Riwayat paket lama tetap dapat ditinjau, namun pembuatan paket baru dinonaktifkan.
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-amber-200/70 rounded-md font-bold uppercase text-[10px] tracking-wider shrink-0 text-amber-800">
                Ditunda s/d Akhir Tahun
              </span>
            </div>
          )}

          <section role="tabpanel" id="package-catalog-results" aria-labelledby={`package-tab-${filters.service}`} aria-busy={loading}>
            {loading ? <div role="status" className="admin-panel p-8 text-center text-sm text-muted-foreground">Memuat paket…</div>
              : error ? <div role="alert" className="admin-panel p-6"><p className="text-sm">{error}</p><button type="button" onClick={() => void getAllData()} className="mt-3 min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring">Coba Lagi</button></div>
              : !renderedData.length ? <div className="admin-panel p-8 text-center"><h2 className="!font-sans text-base font-semibold">{categoryCount ? "Tidak ada paket yang cocok" : filters.archive === "archived" ? "Belum ada paket arsip pada layanan ini" : filters.service === "full_package" ? "Belum ada paket Full Paket / Exit to Qatar" : filters.service === "visa_only" ? "Belum ada paket Visa Only" : filters.service === "reactivation_visa" ? "Belum ada paket Reactivation Visa" : "Belum ada riwayat Paket LA"}</h2><p className="mt-2 text-sm text-muted-foreground">{categoryCount ? "Coba kata kunci atau filter lain." : filters.service === "paket_la" ? "Layanan Paket LA ditunda hingga akhir tahun. Riwayat paket lama akan tampil bila tersedia." : "Paket pada layanan ini akan tampil setelah tersedia."}</p>{categoryCount > 0 && <button type="button" onClick={resetFilters} className="mt-3 min-h-11 rounded-lg border border-input bg-card px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring">Reset Filter</button>}</div>
              : <div className="w-full min-w-0 [&_tbody_td]:py-3.5 [&_tbody_td]:px-3 [&_thead_th]:px-3 [&_thead_th]:py-3 [&_tbody_td:last-child]:w-28 [&_thead_th:last-child]:w-28 [&_tbody_td:last-child]:text-right [&_thead_th:last-child]:text-right"><MyTable key={`${JSON.stringify(filters)}:${visiblePage}`} columns={serviceColumn} data={displayedData} bulkActions={myBulkActions} showAddButton={false} detailURL="/admin/services" /></div>}
          </section>
          {!loading && !error && renderedData.length > 0 && <MyPagination
            prevUrl={visiblePage > 1 ? "prev" : null} nextUrl={visiblePage < totalPages ? "next" : null}
            currentPage={visiblePage} totalPages={totalPages}
            onNavigate={direction => setCurrentPage(direction === "next" ? Math.min(visiblePage + 1, totalPages) : direction === "prev" ? Math.max(visiblePage - 1, 1) : direction)} />}
        </div>

        {/* ─── Bulk Confirmation Dialog ─── */}
        <Dialog
          open={bulkConfirm.open && canManage}
          onOpenChange={(open) => !open && !bulkPending && setBulkConfirm((p) => ({ ...p, open: false }))}
        >
          <DialogContent showCloseButton={!bulkPending}>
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
            {bulkError && <p role="alert" className="text-sm text-destructive">{bulkError}</p>}
            <DialogFooter className="border-t pt-3">
              <DialogClose
                onClick={() => setBulkConfirm({ open: false, type: null, items: [] })}
                asChild
              >
                <Button disabled={bulkPending}>Batal</Button>
              </DialogClose>
              <Button
                className={bulkConfirm.type === "Delete" ? "bg-red-500 hover:bg-red-600 text-white" : ""}
                onClick={handleExecuteBulk}
                disabled={bulkPending || !canManage}
              >
                {bulkPending ? "Memproses…" : "Ya, Lanjutkan"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isAddModalOpen && canManage} onOpenChange={open => { if (!isSaving) setIsAddModalOpen(open); }}>
          <DialogContent showCloseButton={false} className="sm:max-w-3xl p-0 max-h-[92vh] overflow-hidden rounded-3xl border-0 shadow-2xl">
            <DialogHeader className="sr-only"><DialogTitle>{selectedPkgForEdit ? "Ubah Data Paket" : "Tambah Gelombang Paket Baru"}</DialogTitle><DialogDescription>Lengkapi data paket dan tarif masing-masing mata uang.</DialogDescription></DialogHeader>
            <form onSubmit={handleFormSubmit} className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden max-h-[92vh] flex flex-col border border-slate-100 animate-in zoom-in-95 duration-200">
              {/* Header */}
              <div className="bg-gradient-to-r from-[#70102b] via-[#8A1538] to-[#9e183f] text-white px-6 py-4.5 flex justify-between items-center shrink-0 border-b border-[#a8244b]/30">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0 shadow-inner">
                    <Layers className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                      {selectedPkgForEdit ? "Ubah Data Paket" : "Tambah Gelombang Paket Baru"}
                    </h3>
                    <p className="text-xs text-rose-100/90 font-normal">
                      {selectedPkgForEdit ? "Perbarui informasi dan tarif paket perjalanan." : "Konfigurasi Full Paket, penawaran Visa Only, atau Reaktivasi Visa."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsAddModalOpen(false)}
                  className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
                  title="Tutup dialog"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>

              {/* Form Body Scrollable */}
              <div className="min-h-0 min-w-0 p-6 overflow-y-auto flex-1 text-sm space-y-5">
                <fieldset disabled={isSaving} className="min-w-0 space-y-5">
                  {Object.keys(priceErrors).length > 0 && (
                    <div role="alert" className="text-xs bg-red-50 text-red-700 border border-red-200 px-3.5 py-2.5 rounded-xl font-medium">
                      {[...new Set(Object.values(priceErrors))].join(" ")}
                    </div>
                  )}

                  {/* Jenis Layanan Selection */}
                  {!selectedPkgForEdit && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-3.5 bg-[#8A1538] rounded-full inline-block" />
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Jenis Layanan yang Disediakan <span className="text-red-500">*</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className={`relative flex flex-col p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                          packageType === 'full_package'
                            ? "border-[#8A1538] bg-rose-50/60 shadow-xs ring-1 ring-[#8A1538]/20"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/70"
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="w-8 h-8 rounded-lg bg-rose-100 text-[#8A1538] flex items-center justify-center shrink-0">
                              <Bus className="w-4 h-4" />
                            </div>
                            <input
                              type="radio"
                              name="package_type"
                              value="full_package"
                              disabled={!!selectedPkgForEdit && selectedPkgForEdit.confirmed_count > 0}
                              checked={packageType === 'full_package'}
                              onChange={() => setPackageType('full_package')}
                              className="w-4 h-4 text-[#8A1538] focus:ring-[#8A1538] accent-[#8A1538] rounded-full"
                            />
                          </div>
                          <span className="font-bold text-xs sm:text-sm text-slate-800">Full Paket</span>
                          <span className="text-[11px] text-slate-500 mt-0.5">Termasuk bus & akomodasi</span>
                        </label>

                        <label className={`relative flex flex-col p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                          packageType === 'visa_only'
                            ? "border-amber-500 bg-amber-50/60 shadow-xs ring-1 ring-amber-500/20"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/70"
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                              <ShieldCheck className="w-4 h-4" />
                            </div>
                            <input
                              type="radio"
                              name="package_type"
                              value="visa_only"
                              disabled={!!selectedPkgForEdit && selectedPkgForEdit.confirmed_count > 0}
                              checked={packageType === 'visa_only'}
                              onChange={() => setPackageType('visa_only')}
                              className="w-4 h-4 text-amber-600 focus:ring-amber-500 accent-amber-600 rounded-full"
                            />
                          </div>
                          <span className="font-bold text-xs sm:text-sm text-slate-800">Visa Only</span>
                          <span className="text-[11px] text-slate-500 mt-0.5">Pengurusan dokumen visa</span>
                        </label>

                        <label className={`relative flex flex-col p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                          packageType === 'reactivation_visa'
                            ? "border-indigo-600 bg-indigo-50/60 shadow-xs ring-1 ring-indigo-600/20"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/70"
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                              <RefreshCw className="w-4 h-4" />
                            </div>
                            <input
                              type="radio"
                              name="package_type"
                              value="reactivation_visa"
                              disabled={!!selectedPkgForEdit && selectedPkgForEdit.confirmed_count > 0}
                              checked={packageType === 'reactivation_visa'}
                              onChange={() => setPackageType('reactivation_visa')}
                              className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 accent-indigo-600 rounded-full"
                            />
                          </div>
                          <span className="font-bold text-xs sm:text-sm text-slate-800">Reactivation</span>
                          <span className="text-[11px] text-slate-500 mt-0.5">Perpanjangan masa aktif visa</span>
                        </label>

                        {selectedPkgForEdit && selectedPkgForEdit.confirmed_count > 0 && (
                          <div className="col-span-1 sm:col-span-3 text-[11px] text-amber-600 font-medium">
                            * Tipe layanan tidak dapat diubah karena sudah ada jamaah yang terdaftar.
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Informasi Dasar Paket */}
                  <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-4.5 space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-3.5 bg-slate-600 rounded-full inline-block" />
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Informasi Dasar Paket</h4>
                    </div>

                    {/* Row 1: Nama & Gelombang */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Paket *</label>
                        <input
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          required
                          className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 transition-all shadow-xs"
                          placeholder="e.g. Umroh Regular 2026"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Gelombang / Grup *</label>
                        <input
                          type="text"
                          name="group"
                          value={formData.group}
                          onChange={handleInputChange}
                          required
                          className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 transition-all shadow-xs"
                          placeholder="e.g. Gelombang 1"
                        />
                      </div>
                    </div>

                    {/* Row 2: Tanggal & WhatsApp */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {packageType === 'full_package' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Tanggal Keberangkatan <span className="text-red-500">*</span>
                          </label>
                          <GregorianDatePicker
                            value={formData.departure_date}
                            onChange={(val) => setFormData(prev => ({ ...prev, departure_date: val }))}
                            placeholder="Pilih tanggal keberangkatan..."
                          />
                        </div>
                      )}
                      {packageType === 'visa_only' && (
                        <div className="col-span-1 md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Batas Daftar / Tanggal Mulai Proses <span className="text-red-500">*</span>
                            <span className="ml-2 text-[10px] text-amber-600 font-bold">(Pendaftaran otomatis tutup di tanggal ini)</span>
                          </label>
                          <div className="max-w-md">
                            <GregorianDatePicker
                              value={formData.departure_date}
                              onChange={(val) => setFormData(prev => ({ ...prev, departure_date: val }))}
                              borderColorClass="border-amber-300 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/10"
                              placeholder="Pilih batas tanggal pendaftaran..."
                            />
                          </div>
                        </div>
                      )}
                      {packageType === 'reactivation_visa' && (
                        <div className="col-span-1 md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Batas Daftar / Tanggal Mulai Proses <span className="text-red-500">*</span>
                            <span className="ml-2 text-[10px] text-indigo-600 font-bold">(Pendaftaran otomatis tutup di tanggal ini)</span>
                          </label>
                          <div className="max-w-md">
                            <GregorianDatePicker
                              value={formData.departure_date}
                              onChange={(val) => setFormData(prev => ({ ...prev, departure_date: val }))}
                              borderColorClass="border-indigo-300 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/10"
                              placeholder="Pilih batas tanggal reaktivasi..."
                            />
                          </div>
                        </div>
                      )}
                      {packageType === 'full_package' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Link Grup WhatsApp Paket</label>
                          <input
                            type="text"
                            name="whatsapp_group"
                            value={formData.whatsapp_group}
                            onChange={handleInputChange}
                            aria-invalid={!!priceErrors.whatsapp_group}
                            aria-describedby={priceErrors.whatsapp_group ? "whatsapp-group-error" : undefined}
                            className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 transition-all shadow-xs"
                            placeholder="https://chat.whatsapp.com/..."
                          />
                          {priceErrors.whatsapp_group && <p id="whatsapp-group-error" className="mt-1.5 text-xs text-red-700">{priceErrors.whatsapp_group}</p>}
                        </div>
                      )}
                    </div>

                    {/* Deskripsi */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Deskripsi Paket</label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        rows={3}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 transition-all shadow-xs resize-none"
                        placeholder="Deskripsi mengenai rincian hotel, jadwal flight, dll..."
                      />
                    </div>

                    {/* Syarat & Ketentuan */}
                    <div>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <FileText className="w-4 h-4 text-slate-600" />
                        <label className="text-xs font-semibold text-slate-700">
                          Syarat dan Ketentuan Paket <span className="text-red-500">*</span>
                        </label>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs focus-within:ring-2 focus-within:ring-[#8A1538]/10 focus-within:border-[#8A1538] transition-all">
                        <RichTextEditor
                          name="terms_and_conditions"
                          value={formData.terms_and_conditions || ""}
                          onChange={(name, val) => setFormData(prev => ({ ...prev, terms_and_conditions: val as string }))}
                          placeholder="Masukkan syarat dan ketentuan paket..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* CASE A: Full Paket */}
                  {packageType === 'full_package' && (
                    <div className="bg-rose-50/40 p-4.5 rounded-2xl border border-rose-200/80 space-y-4 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between pb-3 border-b border-rose-100">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-rose-100 text-[#8A1538] flex items-center justify-center shrink-0">
                            <Bus className="w-4 h-4" />
                          </div>
                          <h4 className="font-bold text-xs sm:text-sm text-[#8A1538]">Pengaturan & Tarif Full Paket</h4>
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-rose-200 hover:bg-rose-50/50 transition-colors shadow-xs">
                          <span className="text-xs font-semibold text-slate-700">Tutup Pendaftaran (Manual)?</span>
                          <input
                            type="checkbox"
                            checked={formData.is_registration_closed}
                            onChange={(e) => setFormData(prev => ({ ...prev, is_registration_closed: e.target.checked }))}
                            className="w-4 h-4 text-red-600 focus:ring-red-500 accent-[#8A1538] rounded"
                          />
                        </label>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tahapan Status Paket</label>
                          <select
                            name="package_stage"
                            value={formData.package_stage}
                            onChange={handleInputChange}
                            className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 shadow-xs"
                          >
                            <option value="preparation">Tahap 1: Persiapan</option>
                            <option value="data_verification">Tahap 2: Verifikasi Data</option>
                            <option value="departure_preparation">Tahap 3: Persiapan Keberangkatan</option>
                            <option value="in_journey">Tahap 4: Sedang Dalam Perjalanan</option>
                            <option value="journey_completed">Tahap 5: Perjalanan Telah Selesai</option>
                          </select>
                        </div>
                        <div>
                          <CatalogPriceInputs packageType={packageType} values={formData} errors={priceErrors} disabled={isSaving} onChange={(name, value) => setFormData(prev => ({ ...prev, [name]: value }))} />
                        </div>

                        {/* ── Otomatisasi Keberangkatan & Itinerary ── */}
                        <div className="pt-3 border-t border-rose-200/60 space-y-3.5">
                          <div className="flex items-center justify-between">
                            <div>
                              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-[#8A1538]" />
                                Otomatisasi Pesan Keberangkatan
                              </label>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Mengirim pesan otomatis (H-7 visa, H-2 Hayya, H-1 titik kumpul, Hari H itinerary).
                              </p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={!!formData.departure_automation_enabled}
                                onChange={(e) => setFormData(prev => ({ ...prev, departure_automation_enabled: e.target.checked }))}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#8A1538]"></div>
                            </label>
                          </div>

                          <div className="p-3 bg-white rounded-xl border border-rose-100 text-slate-600 text-[11px] leading-relaxed">
                            💡 Sakelar nonaktif menjeda pengiriman pesan otomatis terjadwal paket ini. Ucapan Selesai manual dan pesan feedback tetap memiliki alur sendiri.
                          </div>

                          {/* Jam Pengiriman & Pilihan Zona Waktu Eksplisit */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Jam Mulai Antrean (Format 24 Jam)
                              </label>
                              <input
                                type="time"
                                name="departure_automation_time"
                                value={formData.departure_automation_time || "00:00"}
                                onChange={handleInputChange}
                                className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 shadow-xs"
                              />
                              <span className="text-[10px] text-slate-400 mt-1 block">
                                Default: 00:00. Jam mulai antrean pengiriman.
                              </span>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Zona Waktu Pengiriman
                              </label>
                              <select
                                name="departure_automation_timezone"
                                value={formData.departure_automation_timezone || "Asia/Riyadh"}
                                onChange={handleInputChange}
                                className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 shadow-xs"
                              >
                                {DEPARTURE_TIMEZONE_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <span className="text-[10px] text-slate-400 mt-1 block">
                                Tampil di sebelah jam saat proses antrean server.
                              </span>
                            </div>
                          </div>

                          {/* Rincian Itinerary */}
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-semibold text-slate-700">
                                Rincian Itinerary Perjalanan Paket
                              </label>
                              <span className={`text-[10px] font-semibold ${
                                (formData.departure_itinerary || "").length > 1000 ? "text-red-600" : "text-slate-400"
                              }`}>
                                {(formData.departure_itinerary || "").length}/1000 karakter
                              </span>
                            </div>
                            <textarea
                              name="departure_itinerary"
                              value={formData.departure_itinerary || ""}
                              onChange={handleInputChange}
                              rows={3}
                              maxLength={1000}
                              placeholder="Masukkan rincian rute, waktu, dan kegiatan perjalanan yang sudah dikonfirmasi staff..."
                              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 shadow-xs resize-y"
                            />
                            <div className="flex flex-col gap-1 mt-1 text-[11px] text-slate-500">
                              <span>
                                📌 Template pesan merupakan susunan bersama (global); rincian itinerary diisi khusus untuk paket ini. Pesan hari H wajib memuat rincian itinerary yang valid.
                              </span>
                              {(formData.departure_itinerary || "").includes("{{") && (
                                <span className="text-amber-700 font-semibold">
                                  ⚠️ Rincian itinerary tidak boleh memuat placeholder seperti {"{{...}}"}.
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* CASE B: Murni Dokumen (Visa Only) */}
                  {packageType === 'visa_only' && (
                    <div className="bg-amber-50/40 p-4.5 rounded-2xl border border-amber-200/80 space-y-4 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between pb-3 border-b border-amber-200/60">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <h4 className="font-bold text-xs sm:text-sm text-amber-800">Pengaturan & Tarif Visa Only</h4>
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-amber-200 hover:bg-amber-50/50 transition-colors shadow-xs">
                          <span className="text-xs font-semibold text-amber-800">Tutup Pendaftaran?</span>
                          <input
                            type="checkbox"
                            checked={formData.is_registration_closed}
                            onChange={(e) => setFormData(prev => ({ ...prev, is_registration_closed: e.target.checked }))}
                            className="w-4 h-4 text-amber-600 focus:ring-amber-500 accent-amber-600 rounded"
                          />
                        </label>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tahapan Status Paket</label>
                          <select
                            name="package_stage"
                            value={formData.package_stage}
                            onChange={handleInputChange}
                            className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/10 shadow-xs"
                          >
                            <option value="preparation">Tahap 1: Persiapan</option>
                            <option value="data_verification">Tahap 2: Verifikasi Data</option>
                            <option value="visa_counting">Tahap 3: Hitung Masa Aktif Visa</option>
                            <option value="journey_completed">Tahap 4: Perjalanan Telah Selesai</option>
                          </select>
                        </div>

                        <div>
                          <CatalogPriceInputs packageType={packageType} values={formData} errors={priceErrors} disabled={isSaving} onChange={(name, value) => setFormData(prev => ({ ...prev, [name]: value }))} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* CASE C: Reactivation Visa */}
                  {packageType === 'reactivation_visa' && (
                    <div className="bg-indigo-50/40 p-4.5 rounded-2xl border border-indigo-200/80 space-y-4 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between pb-3 border-b border-indigo-200/60">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                            <RefreshCw className="w-4 h-4" />
                          </div>
                          <h4 className="font-bold text-xs sm:text-sm text-indigo-900">Pengaturan & Tarif Reactivation Visa</h4>
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-indigo-200 hover:bg-indigo-50/50 transition-colors shadow-xs">
                          <span className="text-xs font-semibold text-indigo-800">Tutup Pendaftaran?</span>
                          <input
                            type="checkbox"
                            checked={formData.is_registration_closed}
                            onChange={(e) => setFormData(prev => ({ ...prev, is_registration_closed: e.target.checked }))}
                            className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 accent-indigo-600 rounded"
                          />
                        </label>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tahapan Status Paket</label>
                          <select
                            name="package_stage"
                            value="preparation"
                            disabled
                            className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm bg-slate-100 text-slate-500 cursor-not-allowed shadow-xs"
                          >
                            <option value="preparation">Tahap 1: Persiapan (Tahapan operasional reaktivasi aktif saat alur tersedia)</option>
                          </select>
                        </div>

                        <div>
                          <CatalogPriceInputs packageType={packageType} values={formData} errors={priceErrors} disabled={isSaving} onChange={(name, value) => setFormData(prev => ({ ...prev, [name]: value }))} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── PILIHAN PROGRAM (VARIAN) — hanya saat tambah baru ── */}
                  {!selectedPkgForEdit && (
                    <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-4.5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-3.5 bg-[#8A1538] rounded-full inline-block" />
                            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                              Pilihan Program (Varian)
                            </p>
                            {variantRows.length > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-[#8A1538] text-[11px] font-bold">
                                {variantRows.length} Pilihan
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">
                            Opsional — bisa ditambah/edit nanti di halaman detail paket. Harga dan DP varian pertama harus sama dengan paket.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={addVariantRow}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-[#8A1538] hover:bg-[#72102c] text-white text-xs font-bold rounded-xl shadow-xs hover:shadow transition-all shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Pilihan</span>
                        </button>
                      </div>

                      {variantRows.length === 0 ? (
                        <div className="text-center py-6 px-4 bg-white rounded-xl border border-dashed border-slate-200 text-slate-400">
                          <Layers className="w-7 h-7 mx-auto text-slate-300 mb-1.5 stroke-[1.5]" />
                          <p className="text-xs font-medium text-slate-600">Belum ada pilihan program (varian)</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">Klik "+ Tambah Pilihan" jika paket ini menyediakan beberapa varian harga atau fasilitas.</p>
                        </div>
                      ) : (
                        <div className="space-y-3.5">
                          {variantRows.map((v, idx) => (
                            <div key={idx} className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 shadow-xs space-y-3.5 transition-all relative">
                              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                <div className="flex items-center gap-2">
                                  <span className="px-2.5 py-0.5 rounded-md bg-rose-50 text-[#8A1538] text-xs font-bold border border-rose-100">
                                    Pilihan #{idx + 1}
                                  </span>
                                  {idx === 0 && (
                                    <span className="text-[10px] text-amber-700 font-medium bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                      Varian Utama (Wajib sama tarifnya dengan paket)
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeVariantRow(idx)}
                                  className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 font-semibold cursor-pointer"
                                  title="Hapus varian ini"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Hapus</span>
                                </button>
                              </div>

                              <div className="space-y-3">
                                <div>
                                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Nama Pilihan *
                                  </label>
                                  <input
                                    type="text"
                                    value={v.name}
                                    onChange={e => updateVariantRow(idx, 'name', e.target.value)}
                                    className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 transition-all shadow-xs"
                                    placeholder="e.g. Exit Qatar + Visa Umrah BRN 85 Hari"
                                  />
                                </div>

                                <CatalogPriceInputs
                                  packageType={packageType}
                                  variant
                                  values={v}
                                  disabled={isSaving}
                                  onChange={(name, value) => updateVariantRow(idx, name, value)}
                                  errors={Object.fromEntries(
                                    Object.entries(priceErrors)
                                      .filter(([key]) => key.startsWith(`initial_variants.${idx}.`))
                                      .map(([key, message]) => [key.slice(`initial_variants.${idx}.`.length), message])
                                  )}
                                />

                                <div>
                                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Benefit / Fasilitas <span className="text-slate-400 font-normal">(satu per baris)</span>
                                  </label>
                                  <textarea
                                    value={v.benefits}
                                    onChange={e => updateVariantRow(idx, 'benefits', e.target.value)}
                                    rows={3}
                                    className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 transition-all shadow-xs resize-none"
                                    placeholder={`Tiket Pesawat PP
Akomodasi Bintang 4
Makan 3x Sehari`}
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </fieldset>
              </div>

              {/* Footer Actions */}
              <div className="bg-slate-50/90 backdrop-blur-xs px-6 py-4 flex justify-end items-center gap-3 border-t border-slate-200/80 shrink-0">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-[#8A1538] hover:bg-[#72102c] disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow-xs hover:shadow transition-all flex items-center gap-2 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    "Simpan Paket"
                  )}
                </button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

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

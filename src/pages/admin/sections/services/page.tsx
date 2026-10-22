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
import { useCallback, useEffect, useMemo, useState } from "react";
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
  Loader2,
} from "lucide-react";
import useServiceStore from "../../../../stores/serviceStore";
import { useSettingsStore } from "../../../../stores/settingsStore";
import { toast } from "react-toastify";
import { formatRupiah } from "../../../../utils/formatRupiah";
import { formatDate } from "../../../../utils/formatDate";
import type { Service } from "../../../../types/service";
import api from "../../../../services/axios";
import GregorianDatePicker from "../../../../components/GregorianDatePicker";
import { usePackageCatalog } from "../../../../features/package-catalog/usePackageCatalog";
import { PackageCatalogToolbar } from "../../../../features/package-catalog/PackageCatalogToolbar";
import { defaultPackageFilters, filterPackages, localDateKey, packageDate, packageServiceType, type CatalogPackage, type PackageFilters } from "../../../../features/package-catalog/packageCatalog";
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
    benefits: string; // newline-separated
  }>>([]);

  const addVariantRow = () => setVariantRows(prev => [...prev, {
    name: '', price: '', dp_amount: '', benefits: ''
  }]);

  const removeVariantRow = (idx: number) => setVariantRows(prev => prev.filter((_, i) => i !== idx));

  const updateVariantRow = (idx: number, field: string, value: string) =>
    setVariantRows(prev => prev.map((row, i) => i === idx ? { ...row, [field]: value } : row));

  useEffect(() => {
    if (selectedPkgForEdit) {
      const detectedType = (selectedPkgForEdit.package_type as 'full_package' | 'visa_only' | 'reactivation_visa') ||
        (selectedPkgForEdit.has_visa_only ? 'visa_only' : 'full_package');
      setPackageType(detectedType);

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
      const defaultType = (['full_package', 'visa_only', 'reactivation_visa'] as const).includes(filters.service as any)
        ? (filters.service as 'full_package' | 'visa_only' | 'reactivation_visa')
        : 'full_package';
      setPackageType(defaultType);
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

    if (packageType === 'visa_only' && (!formData.visa_price || Number(formData.visa_price) <= 0)) {
      toast.error("Harga layanan Visa Only harus lebih dari 0.");
      setIsSaving(false);
      return;
    }
    if (packageType !== 'visa_only' && (!formData.price || Number(formData.price) <= 0)) {
      toast.error("Harga paket harus lebih dari 0.");
      setIsSaving(false);
      return;
    }
    if (packageType !== 'visa_only' && formData.dp && formData.price && Number(formData.dp) >= Number(formData.price)) {
      toast.error(`DP (Rp ${Number(formData.dp).toLocaleString("id-ID")}) harus lebih kecil dari harga paket (Rp ${Number(formData.price).toLocaleString("id-ID")}).`);
      setIsSaving(false);
      return;
    }

    const initialVariants = selectedPkgForEdit ? [] : variantRows.map(v => ({
      name: v.name.trim(),
      price: Number(v.price),
      dp_amount: packageType === 'visa_only' ? null : (v.dp_amount ? Number(v.dp_amount) : null),
      variant_type: packageType,
      benefits: v.benefits.split('\n').map(b => b.trim()).filter(Boolean),
      is_active: true,
    }));
    if (initialVariants.some(v => !v.name || !Number.isFinite(v.price) || v.price <= 0 ||
      (v.dp_amount !== null && (!Number.isFinite(v.dp_amount) || v.dp_amount < 0 || v.dp_amount >= v.price)))) {
      toast.error("Lengkapi nama dan harga setiap varian. DP harus lebih kecil dari harga varian.");
      setIsSaving(false);
      return;
    }
    const firstVariant = initialVariants[0];
    if (firstVariant && (firstVariant.price !== Number(packageType === 'visa_only' ? formData.visa_price : formData.price) ||
      firstVariant.dp_amount !== (packageType === 'visa_only' ? null : (formData.dp ? Number(formData.dp) : null)))) {
      toast.error("Harga dan DP paket harus sama dengan varian pertama.");
      setIsSaving(false);
      return;
    }

    let payload: Record<string, any> = {
      name: formData.name,
      group: formData.group,
      description: formData.description,
      whatsapp_group: formData.whatsapp_group,
      package_type: packageType,
      is_registration_closed: formData.is_registration_closed,
      registration_start_date: formData.registration_start_date || null,
      registration_end_date: formData.registration_end_date || null,
    };

    const todayStr = new Date().toISOString().split('T')[0];

    if (packageType === 'full_package') {
      payload.departure_date = formData.departure_date;
      payload.terms_and_conditions = formData.terms_and_conditions;
      payload.price = formData.price ? Number(formData.price) : 0;
      payload.dp = formData.dp ? Number(formData.dp) : null;
      payload.visa_price = null;
      payload.visa_dp = null;
      payload.package_stage = formData.package_stage;
    } else if (packageType === 'visa_only') {
      payload.departure_date = formData.departure_date || todayStr;
      payload.terms_and_conditions = formData.terms_and_conditions;
      payload.price = 0; // Harus dikirim karena field backend mewajibkan price
      payload.dp = null;
      payload.visa_price = formData.visa_price ? Number(formData.visa_price) : 0;
      payload.visa_dp = null; // Strictly no DP for visa only
      payload.package_stage = formData.package_stage;
    } else if (packageType === 'reactivation_visa') {
      payload.departure_date = formData.departure_date || todayStr;
      payload.terms_and_conditions = formData.terms_and_conditions;
      payload.price = formData.price ? Number(formData.price) : 0;
      payload.dp = formData.dp ? Number(formData.dp) : null;
      payload.visa_price = null;
      payload.visa_dp = null;
      payload.package_stage = 'preparation'; // Backend validator mewajibkan preparation untuk reactivation_visa
    }

    try {
      let res: any;
      if (selectedPkgForEdit) {
        res = await useServiceStore.getState().updateData({ ...payload, id: selectedPkgForEdit.id });
      } else {
        if (initialVariants.length) payload.initial_variants = initialVariants;
        res = await useServiceStore.getState().createData(payload);
      }
      if (res) {
        setVariantRows([]);
        setIsAddModalOpen(false);
        await getAllData();
      }
    } catch (err: any) {
      handleApiError(err, "Paket belum berhasil disimpan.");
    } finally {
      setIsSaving(false);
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
        const sType = packageServiceType(item as CatalogPackage);
        const isVisaDeadline = sType === "visa_only" || sType === "reactivation_visa";
        const date = packageDate(item as CatalogPackage);
        const dStr = date ? formatDate(date) : "Belum ditetapkan";
        return (
          <div className="max-w-[200px] min-w-[150px]">
            <div className="font-bold text-gray-900 text-xs leading-tight line-clamp-2">
              {item.name}
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex flex-wrap gap-x-1.5 items-center font-medium">
              <span>{item.group || "Reguler"}</span>
              <span className="text-gray-300">•</span>
              <span className="whitespace-nowrap">{isVisaDeadline ? "Batas daftar: " : ""}{dStr}</span>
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
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-100">
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Visa Only
              </span>
            </div>
          );
        }
        if (sType === "reactivation_visa") {
          return (
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                Reactivation Visa
              </span>
            </div>
          );
        }
        if (sType === "paket_la") {
          return (
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-rose-50 text-rose-700 border border-rose-100">
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                Paket LA (Ditunda)
              </span>
            </div>
          );
        }
        return (
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100">
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Full Paket
            </span>
          </div>
        );
      }
    },
    {
      key: "price", label: "Harga",
      render: (item) => {
        const sType = packageServiceType(item as CatalogPackage);
        if (sType === "visa_only") {
          return (
            <div className="flex flex-col gap-2">
              <div>
                <div className="text-sm font-semibold text-amber-600">{formatRupiah(item.visa_price || 0)}</div>
                <div className="text-[10px] text-amber-500 font-bold uppercase tracking-wider">(Visa Only · No DP)</div>
              </div>
            </div>
          );
        }
        if (sType === "reactivation_visa") {
          return (
            <div className="flex flex-col gap-2">
              <div>
                <div className="text-sm font-semibold text-indigo-700">{formatRupiah(item.price)}</div>
                {item.dp ? (
                  <div className="text-xs text-gray-400">DP: {formatRupiah(item.dp)}</div>
                ) : (
                  <div className="text-[10px] text-gray-400 font-medium">Wajib Lunas</div>
                )}
              </div>
            </div>
          );
        }
        return (
          <div className="flex flex-col gap-2">
            <div>
              <div className="text-sm font-semibold text-gray-800">{formatRupiah(item.price)}</div>
              {item.dp ? (
                <div className="text-xs text-gray-400">DP: {formatRupiah(item.dp)}</div>
              ) : null}
            </div>
          </div>
        );
      },
    },
    {
      key: "departure_date", label: ["visa_only", "reactivation_visa"].includes(filters.service) ? "Batas Pendaftaran" : "Keberangkatan",
      render: (item) => {
        const date = packageDate(item as CatalogPackage);
        return <div className={`flex items-center gap-1.5 text-sm font-medium ${date && date < today ? "text-muted-foreground" : "text-foreground"}`}>
          <CalendarDays aria-hidden="true" className="size-3.5 shrink-0" />
          {date ? <time dateTime={date}>{formatDate(date)}</time> : <span>Belum ditetapkan</span>}
        </div>;
      },
    },
    {
      key: "quota", label: "Kuota / Bus",
      render: (item) => {
        const sType = packageServiceType(item as CatalogPackage);
        if (sType === "visa_only") {
          return (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1 text-sm text-gray-700">
                <Users className="w-3.5 h-3.5 text-amber-500/70" />
                Tanpa Batas
              </div>
              <span className="text-[10px] text-muted-foreground">Dokumen Visa (Tanpa Bus)</span>
            </div>
          );
        }
        if (sType === "reactivation_visa") {
          return (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1 text-sm text-gray-700">
                <Users className="w-3.5 h-3.5 text-indigo-500/70" />
                {item.quota ? `${item.quota} orang` : "Tanpa Batas"}
              </div>
              <span className="text-[10px] text-muted-foreground">Reaktivasi (Tanpa Bus)</span>
            </div>
          );
        }
        return (
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1 text-sm text-gray-700">
                <Users className="w-3.5 h-3.5 text-gray-400" />
                {item.quota || 0} orang (Full)
              </div>
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <Bus className="w-3 h-3" />
                {item.bus_count || 0} bus
              </div>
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
              : <div className="[&_tbody_td]:py-3 [&_tbody_td:last-child]:w-36 [&_thead_th:last-child]:w-36"><MyTable key={`${JSON.stringify(filters)}:${visiblePage}`} columns={serviceColumn} data={displayedData} bulkActions={myBulkActions} showAddButton={false} detailURL="/admin/services" /></div>}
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

        {isAddModalOpen && (
          <div className="fixed inset-0 bg-slate-900/20 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <form onSubmit={handleFormSubmit} className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col border border-slate-100 animate-in zoom-in-95 duration-200">
              {/* Header */}
              <div className="bg-[#8A1538] text-white px-6 py-5 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-lg font-bold text-white">{selectedPkgForEdit ? "Ubah Data Paket" : "Tambah Gelombang Paket Baru"}</h3>
                  <p className="text-xs text-rose-100 opacity-90">Konfigurasi Full Paket, penawaran Visa Only, atau Reaktivasi Visa.</p>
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
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                        <span className="font-bold text-xs sm:text-sm text-slate-800">✈️ Full Paket</span>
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
                        <span className="font-bold text-xs sm:text-sm text-slate-800">📄 Visa Only</span>
                      </label>
                      <label className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-all ${packageType === 'reactivation_visa' ? "border-indigo-600 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"}`}>
                        <input
                          type="radio"
                          name="package_type"
                          value="reactivation_visa"
                          disabled={!!selectedPkgForEdit && selectedPkgForEdit.confirmed_count > 0}
                          checked={packageType === 'reactivation_visa'}
                          onChange={() => setPackageType('reactivation_visa')}
                          className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 rounded-full"
                        />
                        <span className="font-bold text-xs sm:text-sm text-slate-800">🔄 Reactivation</span>
                      </label>
                      {selectedPkgForEdit && selectedPkgForEdit.confirmed_count > 0 && (
                        <div className="col-span-1 sm:col-span-3 text-[11px] text-amber-600 font-medium">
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
                  {packageType === 'reactivation_visa' && (
                    <div>
                      <label className="block font-medium text-gray-700 mb-1">
                        Batas Daftar / Tanggal Mulai Proses *
                        <span className="ml-1 text-[10px] text-indigo-600 font-bold">(Pendaftaran otomatis tutup di tanggal ini)</span>
                      </label>
                      <GregorianDatePicker
                        value={formData.departure_date}
                        onChange={(val) => setFormData(prev => ({ ...prev, departure_date: val }))}
                        borderColorClass="border-indigo-300 focus-within:border-indigo-500"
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
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Tahapan Status Paket</label>
                        <select
                          name="package_stage"
                          value={formData.package_stage}
                          onChange={handleInputChange}
                          className="w-full border rounded-lg px-3 py-2 text-sm bg-white focus:ring-1 focus:ring-amber-500"
                        >
                          <option value="preparation">Tahap 1: Persiapan</option>
                          <option value="data_verification">Tahap 2: Verifikasi Data</option>
                          <option value="visa_counting">Tahap 3: Hitung Masa Aktif Visa</option>
                          <option value="journey_completed">Tahap 4: Perjalanan Telah Selesai</option>
                        </select>
                      </div>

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

                {/* CASE C: Reactivation Visa */}
                {packageType === 'reactivation_visa' && (
                  <div className="bg-indigo-50/50 p-4 rounded-lg border border-indigo-200 space-y-3 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-indigo-900">🔄 Pengaturan Reactivation Visa</h4>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <span className="text-xs font-semibold text-indigo-800">Tutup Pendaftaran?</span>
                        <input
                          type="checkbox"
                          checked={formData.is_registration_closed}
                          onChange={(e) => setFormData(prev => ({ ...prev, is_registration_closed: e.target.checked }))}
                          className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 rounded"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Tahapan Status Paket</label>
                        <select
                          name="package_stage"
                          value="preparation"
                          disabled
                          className="w-full border rounded-lg px-3 py-2 text-sm bg-gray-100 text-gray-600 cursor-not-allowed"
                        >
                          <option value="preparation">Tahap 1: Persiapan (Tahapan operasional reaktivasi aktif saat alur tersedia)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Harga Layanan Reaktivasi Visa *</label>
                        <input type="text" name="price" value={formatCurrency(formData.price)} onChange={handleInputChange} required={packageType === 'reactivation_visa'} className="w-full border rounded-lg px-3 py-2 focus:ring-indigo-500" placeholder="e.g. 7500000" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Uang Muka / DP (Opsional)</label>
                        <input type="text" name="dp" value={formatCurrency(formData.dp)} onChange={handleInputChange} className="w-full border rounded-lg px-3 py-2 focus:ring-indigo-500" placeholder="Kosongkan jika wajib lunas" />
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
                        <p className="text-[11px] text-gray-400">Opsional — bisa ditambah/edit nanti di halaman detail paket. Harga dan DP varian pertama harus sama dengan paket.</p>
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
                            {packageType === 'visa_only' ? (
                              <input
                                type="text"
                                disabled
                                value="Strictly No-DP"
                                className="w-full border rounded-lg px-3 py-2 text-sm bg-gray-100 text-gray-400 cursor-not-allowed"
                              />
                            ) : (
                              <input
                                type="text"
                                value={v.dp_amount ? `Rp ${Number(String(v.dp_amount).replace(/\D/g,'')).toLocaleString('id-ID')}` : ''}
                                onChange={e => updateVariantRow(idx, 'dp_amount', String(e.target.value).replace(/\D/g,''))}
                                className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-[#8A1538]"
                                placeholder="Kosongkan = Tanpa DP"
                              />
                            )}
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
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-slate-600 hover:text-slate-900 hover:bg-gray-200 rounded-lg transition-colors font-medium">Batal</button>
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

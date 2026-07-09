import AdminLayout from "../../../../layouts/AdminLayout";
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
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import useServiceStore from "../../../../stores/serviceStore";
import { toast } from "react-toastify";
import { formatRupiah } from "../../../../utils/formatRupiah";
import { formatDate } from "../../../../utils/formatDate";
import type { Service } from "../../../../types/service";
import api from "../../../../services/axios";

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
  { value: "full_package", label: "✈️ Paket Keberangkatan" },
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
        { value: "pkg_registration", label: "📝 Pendaftaran" },
        { value: "pkg_preparation", label: "🕌 Manasik & Persiapan" },
        { value: "pkg_visa_flight", label: "✈️ Proses Visa & Tiket" },
        { value: "pkg_waiting", label: "⏳ Menunggu Keberangkatan" },
        { value: "pkg_departed", label: "🚀 Jemaah Telah Berangkat" },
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

  useEffect(() => {
    setFilterStage("all");
  }, [filterType]);

  const handleStageChange = async (packageId: number, newStage: string) => {
    setUpdatingStages(prev => ({ ...prev, [packageId]: true }));
    try {
      await api.patch(`/v1/paket/${packageId}/`, { package_stage: newStage });
      toast.success("Tahapan progres sukses diperbarui dan disinkronkan ke seluruh jamaah.");
      getAllData();
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.message || "Gagal memperbarui tahapan progres.");
    } finally {
      setUpdatingStages(prev => ({ ...prev, [packageId]: false }));
    }
  };

  // --- Modal Form State and Handlers ---
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedPkgForEdit, setSelectedPkgForEdit] = useState<any | null>(null);
  const [packageCategory, setPackageCategory] = useState<"full" | "visa">("full");
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    group: '',
    description: '',
    departure_date: '',
    quota: 30,
    max_bus: 3,
    price: '',
    dp: '',
    isVisaSupported: false,
    visa_price: '',
    visa_dp: null as null | string | number,
    visa_quota: 30,
    package_stage: 'pkg_registration',
    whatsapp_group: '',
    terms_and_conditions: ''
  });

  useEffect(() => {
    if (selectedPkgForEdit) {
      const isVisaOnly = !selectedPkgForEdit.price || Number(selectedPkgForEdit.price) === 0;
      setPackageCategory(isVisaOnly ? "visa" : "full");
      setFormData({
        name: selectedPkgForEdit.name || '',
        group: selectedPkgForEdit.group || '',
        description: selectedPkgForEdit.description || '',
        departure_date: selectedPkgForEdit.departure_date ? String(selectedPkgForEdit.departure_date).split('T')[0] : '',
        quota: Number(selectedPkgForEdit.quota) || 30,
        max_bus: Number(selectedPkgForEdit.max_bus) || 3,
        price: selectedPkgForEdit.price || '',
        dp: selectedPkgForEdit.dp || '',
        isVisaSupported: !!selectedPkgForEdit.visa_price,
        visa_price: selectedPkgForEdit.visa_price || '',
        visa_dp: null,
        visa_quota: Number(selectedPkgForEdit.quota) || 30,
        package_stage: selectedPkgForEdit.package_stage || (isVisaOnly ? 'visa_form' : 'pkg_registration'),
        whatsapp_group: selectedPkgForEdit.whatsapp_group || '',
        terms_and_conditions: selectedPkgForEdit.terms_and_conditions || '',
      });
    } else {
      setPackageCategory("full");
      setFormData({
        name: '',
        group: '',
        description: '',
        departure_date: '',
        quota: 30,
        max_bus: 3,
        price: '',
        dp: '',
        isVisaSupported: false,
        visa_price: '',
        visa_dp: null,
        visa_quota: 30,
        package_stage: 'pkg_registration',
        whatsapp_group: '',
        terms_and_conditions: ''
      });
    }
  }, [selectedPkgForEdit, isAddModalOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);

    let payload: Record<string, any>;

    if (packageCategory === "visa") {
      // CASE B: Murni Dokumen (Visa Only) — strictly clear Full Package fields
      payload = {
        name: formData.name,
        group: formData.group,
        description: formData.description,
        departure_date: formData.departure_date,
        quota: Number(formData.visa_quota) || 30,
        max_bus: 1,        // minimum to satisfy backend min constraint
        price: 0,          // zero out — not a travel package
        dp: 0,             // zero out — no DP on visa only
        visa_price: formData.visa_price ? Number(formData.visa_price) : 0,
        visa_dp: null,     // always null — strict no-DP policy
        package_stage: formData.package_stage.startsWith('visa_') ? formData.package_stage : 'visa_form',
        whatsapp_group: formData.whatsapp_group,
        terms_and_conditions: formData.terms_and_conditions,
      };
    } else {
      // CASE A: Paket Perjalanan Lengkap (Full Package) — clear Visa Only fields
      payload = {
        name: formData.name,
        group: formData.group,
        description: formData.description,
        departure_date: formData.departure_date,
        quota: Number(formData.quota) || 30,
        max_bus: Number(formData.max_bus) || 3,
        price: formData.price ? Number(formData.price) : 0,
        dp: formData.dp ? Number(formData.dp) : null,
        visa_price: null,  // zero out — not a visa only package
        visa_dp: null,     // always null
        package_stage: formData.package_stage.startsWith('pkg_') ? formData.package_stage : 'pkg_registration',
        whatsapp_group: formData.whatsapp_group,
        terms_and_conditions: formData.terms_and_conditions,
      };
    }

    try {
      let res;
      if (selectedPkgForEdit) {
        res = await useServiceStore.getState().updateData({ ...payload, id: selectedPkgForEdit.id });
      } else {
        res = await useServiceStore.getState().createData(payload);
      }
      if (res) {
        setIsAddModalOpen(false);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  // Pagination state
  const [pagination, setPagination] = useState<{
    nextUrl: string | null;
    prevUrl: string | null;
    currentPage: number;
    totalPages: number;
    count: number;
  }>({ nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1, count: 0 });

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
      data = data.filter((s) => s.price && Number(s.price) > 0);
    } else if (filterType === "visa_only") {
      data = data.filter((s) => s.visa_price && Number(s.visa_price) > 0);
    }

    if (filterStage !== "all") {
      if (filterStage === "pendaftaran") {
        data = data.filter((s) => s.package_stage === "visa_form" || s.package_stage === "pkg_registration");
      } else {
        data = data.filter((s) => s.package_stage === filterStage);
      }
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
  }, [services, searchQuery, filterStatus, filterType, filterStage, sortBy]);

  useEffect(() => {
    if (services.length <= 0) getAllData();
  }, []);

  // Update pagination count when data changes
  useEffect(() => {
    setPagination((prev) => ({ ...prev, count: renderedData.length }));
  }, [renderedData]);

  // Pagination navigation (placeholder - store needs pagination support)
  const handlePagination = async (_direction: "prev" | "next" | number) => {
    toast.info("Pagination memerlukan dukungan server. Data saat ini diambil dari halaman pertama.");
  };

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
      key: "service_type", label: "Tipe Layanan",
      render: (item) => {
        if (item.visa_price) {
          return (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Visa Only Supported
            </span>
          );
        } else {
          return (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#7a1f1f]/10 text-[#7a1f1f] border border-[#7a1f1f]/20 whitespace-nowrap shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7a1f1f]" />
              Full Package Only
            </span>
          );
        }
      }
    },
    {
      key: "price", label: "Harga",
      render: (item) => {
        const isVisaProduct = !item.price || parseFloat(item.price) === 0;
        return (
          <div>
            {isVisaProduct ? (
              <>
                <div className="text-sm font-semibold text-amber-600">{formatRupiah(item.visa_price || 0)}</div>
                <div className="text-[10px] text-amber-500 font-bold uppercase tracking-wider">(Visa Only)</div>
              </>
            ) : (
              <>
                <div className="text-sm font-semibold text-gray-800">{formatRupiah(item.price)}</div>
                {item.dp ? (
                  <div className="text-xs text-gray-400">DP: {formatRupiah(item.dp)}</div>
                ) : null}
              </>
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
        const isVisaProduct = !item.price || parseFloat(item.price) === 0;
        return (
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1 text-sm text-gray-700">
              <Users className="w-3.5 h-3.5 text-gray-400" />
              {item.quota} {isVisaProduct ? "Slot" : "orang"}
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-400">
              <Bus className="w-3 h-3" />
              {isVisaProduct ? "Max 0 bus" : `Max ${item.max_bus} bus`}
            </div>
          </div>
        );
      },
    },
    {
      key: "package_stage", label: "Tahapan / Status",
      render: (item) => {
        const isVisaProduct = !item.price || parseFloat(item.price) === 0;
        const currentStage = item.package_stage || (isVisaProduct ? "visa_form" : "pkg_registration");
        const isLoading = !!updatingStages[item.id];

        if (isVisaProduct) {
          return (
            <div className="flex items-center min-h-[36px]">
              <button
                onClick={async () => {
                  await useServiceStore.getState().updateData({ ...item, is_active: !item.is_active });
                  toast.success(`Status keaktifan "${item.name}" berhasil diperbarui.`);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border active:scale-95 ${item.is_active
                    ? "bg-emerald-55 border-emerald-100 text-emerald-700 hover:bg-emerald-100/50"
                    : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                  }`}
                style={item.is_active ? { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' } : {}}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${item.is_active ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                {item.is_active ? "Aktif" : "Nonaktif"}
              </button>
            </div>
          );
        }

        const getStageStyle = (stage: string) => {
          if (['visa_form', 'visa_payment', 'pkg_registration', 'pkg_payment'].includes(stage)) {
            return "bg-gray-50 text-gray-700 border-gray-300 focus:ring-gray-400";
          }
          if (['visa_verification', 'visa_input', 'visa_processing', 'pkg_preparation', 'pkg_visa_flight', 'pkg_waiting'].includes(stage)) {
            return "bg-amber-50 text-amber-800 border-amber-200 focus:ring-amber-300";
          }
          if (['visa_issued', 'pkg_departed'].includes(stage)) {
            return "bg-emerald-50 text-emerald-800 border-emerald-200 focus:ring-emerald-300";
          }
          return "bg-gray-50 text-gray-700 border-gray-300 focus:ring-gray-400";
        };

        return (
          <div className="flex items-center gap-1.5 min-w-[170px]">
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#8A1538]/30 border-t-[#8A1538] rounded-full animate-spin shrink-0" />
            ) : null}
            <select
              value={currentStage}
              disabled={isLoading}
              onChange={(e) => handleStageChange(item.id, e.target.value)}
              className={`text-xs font-semibold px-2 py-1.5 rounded-lg border focus:ring-1 outline-none transition-all cursor-pointer w-full ${getStageStyle(currentStage)}`}
            >
              <option value="pkg_registration">📝 Pendaftaran</option>
              <option value="pkg_preparation">🕌 Manasik & Persiapan</option>
              <option value="pkg_visa_flight">✈️ Proses Visa & Tiket</option>
              <option value="pkg_waiting">⏳ Menunggu Keberangkatan</option>
              <option value="pkg_departed">🚀 Jemaah Telah Berangkat</option>
            </select>
          </div>
        );
      },
    },
    {
      key: "actions", label: "Aksi",
      render: (item) => {
        const isVisaProduct = !item.price || parseFloat(item.price) === 0;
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

            {/* ✅ Tombol Bus — navigasi ke halaman bus dengan filter package otomatis */}
            {!isVisaProduct && (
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

            {/* Toggle Aktif/Nonaktif */}
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50"
                  title={item.is_active ? "Nonaktifkan Paket" : "Aktifkan Paket"}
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
                    <Button variant="outline">Batal</Button>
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
                    <Button variant="outline">Batal</Button>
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
            <StageFilterDropdown value={filterStage} onChange={setFilterStage} filterType={filterType} />
            <SortFilterDropdown value={sortBy} onChange={setSortBy} />

            {activeFilterCount > 0 && (
              <button
                onClick={() => { setFilterStatus("all"); setFilterType("all"); setFilterStage("all"); setSortBy("newest"); }}
                className="flex items-center gap-1 text-sm text-[#7a1f1f] font-medium hover:underline"
              >
                <X className="w-3.5 h-3.5" /> Reset
              </button>
            )}

            {/* Info chip */}
            <span className="ml-auto text-xs text-gray-400">
              {renderedData.length} paket ditampilkan
            </span>
          </div>

          {/* ─── hint untuk tombol bus ─── */}
          <div className="flex items-center gap-2 mb-3 text-xs text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 w-fit">
            <Bus className="w-3.5 h-3.5 shrink-0" />
            Klik tombol <span className="font-semibold mx-1">Bus</span> pada setiap paket untuk melihat daftar bus yang terdaftar di paket tersebut.
          </div>

          <MyTable
            columns={serviceColumn}
            data={renderedData}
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
                <Button variant="outline">Batal</Button>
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
          prevUrl={pagination.prevUrl}
          nextUrl={pagination.nextUrl}
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          onNavigate={handlePagination}
        />
        {isAddModalOpen && (
          <div className="fixed inset-0 bg-slate-900/20 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <form onSubmit={handleFormSubmit} className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col border border-slate-100 animate-in zoom-in-95 duration-200">
              {/* Header */}
              <div className="bg-[#8A1538] text-white px-6 py-5 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="text-lg font-bold text-white">{selectedPkgForEdit ? "Ubah Data Paket" : "Tambah Gelombang Paket Baru"}</h3>
                  <p className="text-xs text-rose-100 opacity-90">Konfigurasi paket keberangkatan atau penawaran layanan dokumen visa.</p>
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
                {/* Master Package Category Selection */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Kategori Paket / Layanan *</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setPackageCategory("full");
                        // Clear visa-only fields to prevent dirty state leaking into payload
                        setFormData(prev => ({ ...prev, visa_price: '', visa_quota: 30 }));
                      }}
                      className={`py-3 rounded-2xl border text-center font-bold transition-all text-sm ${packageCategory === "full"
                          ? "border-[#8A1538] bg-[#8A1538] text-white ring-2 ring-[#8A1538]/20 shadow-md"
                          : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      ✈️ Paket Perjalanan Lengkap
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPackageCategory("visa");
                        // Clear full-package fields to prevent dirty state leaking into payload
                        setFormData(prev => ({ ...prev, price: '', dp: '', quota: 30, max_bus: 1 }));
                      }}
                      className={`py-3 rounded-2xl border text-center font-bold transition-all text-sm ${packageCategory === "visa"
                          ? "border-[#8A1538] bg-[#8A1538] text-white ring-2 ring-[#8A1538]/20 shadow-md"
                          : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      📄 Murni Dokumen (Visa Only)
                    </button>
                  </div>
                </div>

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
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium text-gray-700 mb-1">Tanggal Keberangkatan *</label>
                    <input type="date" name="departure_date" value={formData.departure_date} onChange={handleInputChange} required className="w-full border rounded-lg px-3 py-2" />
                  </div>
                  <div>
                    <label className="block font-medium text-gray-700 mb-1">Tahapan / Stage *</label>
                    <select
                      name="package_stage"
                      value={formData.package_stage}
                      onChange={handleInputChange}
                      required
                      className="w-full border rounded-lg px-3 py-2 focus:ring-1 focus:ring-[#8A1538] bg-white font-medium text-gray-700"
                    >
                      {packageCategory === "visa" ? (
                        <>
                          <option value="visa_form">📝 Pendaftaran</option>
                          <option value="visa_input">⌨️ Input Data ke Sistem</option>
                          <option value="visa_processing">⚡ Proses Pengajuan Visa</option>
                          <option value="visa_issued">✅ Visa Telah Terbit</option>
                        </>
                      ) : (
                        <>
                          <option value="pkg_registration">📝 Pendaftaran</option>
                          <option value="pkg_preparation">🕌 Manasik & Persiapan</option>
                          <option value="pkg_visa_flight">✈️ Proses Visa & Tiket</option>
                          <option value="pkg_waiting">⏳ Menunggu Keberangkatan</option>
                          <option value="pkg_departed">🚀 Jemaah Telah Berangkat</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-gray-700 mb-1">Deskripsi Paket</label>
                  <textarea name="description" value={formData.description} onChange={handleInputChange} className="w-full border rounded-lg px-3 py-2 h-20 focus:ring-1 focus:ring-[#8A1538]" placeholder="Deskripsi mengenai rincian hotel, jadwal flight, dll..." />
                </div>

                <div>
                  <label className="block font-medium text-gray-700 mb-1">Link Grup WhatsApp Paket</label>
                  <input type="text" name="whatsapp_group" value={formData.whatsapp_group} onChange={handleInputChange} className="w-full border rounded-lg px-3 py-2 focus:ring-1 focus:ring-[#8A1538]" placeholder="https://chat.whatsapp.com/..." />
                </div>

                <div>
                  <label className="block font-medium text-gray-700 mb-1">Syarat dan Ketentuan</label>
                  <textarea name="terms_and_conditions" value={formData.terms_and_conditions} onChange={handleInputChange} className="w-full border rounded-lg px-3 py-2 h-24 focus:ring-1 focus:ring-[#8A1538]" placeholder="Masukkan syarat dan ketentuan paket..." />
                </div>

                <hr className="my-2" />

                {/* CASE A: Paket Perjalanan Lengkap (Full Package) */}
                {packageCategory === "full" && (
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-3 animate-in fade-in duration-200">
                    <h4 className="font-bold text-[#8A1538]">1. Pengaturan Harga Paket Keberangkatan (Full Paket)</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Harga Penuh (Rupiah/Real) *</label>
                        <input type="number" name="price" value={formData.price} onChange={handleInputChange} required className="w-full border rounded-lg px-3 py-2" placeholder="e.g. 35000000" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Uang Muka / DP Paket</label>
                        <input type="number" name="dp" value={formData.dp} onChange={handleInputChange} className="w-full border rounded-lg px-3 py-2" placeholder="e.g. 10000000" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Kuota Kursi Paket Keberangkatan *</label>
                        <input type="number" name="quota" value={formData.quota} onChange={handleInputChange} required className="w-full border rounded-lg px-3 py-2 focus:ring-[#8A1538]" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Maksimal Bus *</label>
                        <input type="number" name="max_bus" value={formData.max_bus} onChange={handleInputChange} required className="w-full border rounded-lg px-3 py-2 focus:ring-[#8A1538]" />
                      </div>
                    </div>
                  </div>
                )}

                {/* CASE B: Murni Dokumen (Visa Only) */}
                {packageCategory === "visa" && (
                  <div className="bg-amber-50/50 p-4 rounded-lg border border-amber-200 space-y-3 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-amber-800">2. Layanan Tambahan Dokumen Visa Only</h4>
                      <span className="text-xs font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-200">
                        Wajib Aktif untuk Tipe Layanan Dokumen
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Harga Dokumen Visa Only *</label>
                        <input type="number" name="visa_price" value={formData.visa_price} onChange={handleInputChange} required className="w-full border rounded-lg px-3 py-2 focus:ring-[#D4AF37]" placeholder="e.g. 5000000" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Kuota Slot Dokumen Visa Only *</label>
                        <input type="number" name="visa_quota" value={formData.visa_quota} onChange={handleInputChange} required className="w-full border rounded-lg px-3 py-2 focus:ring-[#D4AF37]" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Uang Muka / DP Visa</label>
                        <input type="text" disabled value="Strictly No-DP (Wajib Lunas)" className="w-full bg-gray-100 border rounded-lg px-3 py-2 text-gray-400 cursor-not-allowed font-medium text-center text-xs" />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="bg-gray-50 px-6 py-4 flex justify-end space-x-3 border-t shrink-0">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">Batal</button>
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
      </AdminLayout>
    </>
  );
}

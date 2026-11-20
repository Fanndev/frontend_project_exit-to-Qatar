import { useNavigate, useSearchParams } from "react-router-dom";
import AdminLayout from "../../../../layouts/AdminLayout";
import { MyForm, type FormFieldConfig } from "../../../../components/MyForm";
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { ChevronLeft, Loader2 } from "lucide-react";
import useServiceStore from "../../../../stores/serviceStore";
import { useEffect, useState, useRef } from "react";
import api from "../../../../services/axios";
import { toast } from "react-toastify";
import { useAuthStore } from "../../../../stores/authStore";
import { catalogPriceFields, catalogPricePayload, catalogFormErrors } from "../../../../features/package-catalog/packageCatalog";

const FullPackageFields: FormFieldConfig[] = [
  {
    name: "name",
    label: "Nama Paket",
    type: "text",
    placeholder: "Masukkan nama paket...",
    required: true,
    validate: (value) => {
      if (!value || String(value).trim() === "")
        return "Nama paket wajib diisi";
      if (String(value).trim().length < 3)
        return "Nama paket minimal 3 karakter";
      return null;
    },
  },
  {
    name: "group",
    label: "Grup Perjalanan (Gelombang)",
    type: "text",
    placeholder: "Contoh: Gelombang 1...",
    required: true,
    validate: (value) => {
      if (!value || String(value).trim() === "")
        return "Grup perjalanan/gelombang wajib diisi";
      return null;
    },
  },
  {
    name: "description",
    label: "Deskripsi",
    type: "textarea",
    placeholder: "Masukkan deskripsi paket...",
    validate: (value) => {
      if (!value || String(value).trim() === "") return null;
      if (String(value).trim().length < 10)
        return "Deskripsi minimal 10 karakter";
      return null;
    },
  },


  {
    name: "departure_date",
    label: "Jadwal Keberangkatan",
    type: "date",
    placeholder: "Masukkan jadwal keberangkatan...",
    required: true,
    validate: (value) => {
      if (!value) return "Jadwal keberangkatan wajib diisi";
      const selected = new Date(String(value));
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selected < today)
        return "Jadwal keberangkatan tidak boleh di masa lalu";
      return null;
    },
  },
  {
    name: "quota",
    label: "Kuota",
    type: "number",
    placeholder: "Masukkan kuota paket...",
    required: true,
    validate: (value) => {
      if (value === "" || value === null || value === undefined)
        return "Kuota wajib diisi";
      if (!Number.isInteger(Number(value))) return "Kuota harus bilangan bulat";
      if (Number(value) < 1) return "Kuota minimal 1 orang";
      return null;
    },
  },
  {
    name: "whatsapp_group",
    label: "Link Grup WhatsApp Paket",
    type: "text",
    placeholder: "https://chat.whatsapp.com/...",
  },

  {
    name: "terms_and_conditions",
    label: "Syarat dan Ketentuan",
    type: "richtext",
    placeholder: "Masukkan syarat dan ketentuan...",
    validate: (value) => {
      if (
        !value ||
        String(value)
          .replace(/<[^>]*>/g, "")
          .trim() === ""
      ) {
        return "Syarat dan ketentuan wajib diisi";
      }
      return null;
    },
  },
  {
    name: "is_active",
    label: "Status Keaktifan",
    type: "boolean",
    placeholder: "Masukkan status keaktifan paket...",
  },
  {
    name: "is_registration_closed",
    label: "Tutup Pendaftaran (Manual)?",
    type: "boolean",
  },
  {
    name: "departure_automation_enabled",
    label: "Otomatisasi Pesan Keberangkatan Terjadwal?",
    type: "boolean",
  },
  {
    name: "departure_automation_time",
    label: "Jam Mulai Antrean (Format 24 Jam HH:MM)",
    type: "text",
    placeholder: "00:00",
    validate: (value) => {
      if (value && !/^([01]\d|2[0-3]):([0-5]\d)$/.test(String(value).trim())) {
        return "Format jam harus HH:MM (contoh: 00:00 atau 17:00)";
      }
      return null;
    },
  },
  {
    name: "departure_automation_timezone",
    label: "Zona Waktu Pengiriman",
    type: "select",
    options: [
      { label: "Saudi Arabia (Asia/Riyadh - AST)", value: "Asia/Riyadh" },
      { label: "WIB - Indonesia Barat (Asia/Jakarta - UTC+7)", value: "Asia/Jakarta" },
      { label: "WITA - Indonesia Tengah (Asia/Makassar - UTC+8)", value: "Asia/Makassar" },
      { label: "WIT - Indonesia Timur (Asia/Jayapura - UTC+9)", value: "Asia/Jayapura" },
    ],
  },
  {
    name: "departure_itinerary",
    label: "Rincian Itinerary Paket (Hari H)",
    type: "textarea",
    placeholder: "Tuliskan rincian perjalanan aktual paket yang sudah dikonfirmasi (tidak boleh ada placeholder {{...}})...",
    validate: (value) => {
      if (!value) return null;
      const str = String(value);
      if (str.includes("{{") || str.includes("}}")) {
        return "Rincian itinerary tidak boleh memuat placeholder {{...}}";
      }
      if (str.length > 1000) {
        return "Rincian itinerary maksimal 1000 karakter";
      }
      return null;
    },
  },
];

const VisaOnlyFields: FormFieldConfig[] = [
  {
    name: "name",
    label: "Nama Paket",
    type: "text",
    placeholder: "Masukkan nama paket...",
    required: true,
    validate: (value) => {
      if (!value || String(value).trim() === "")
        return "Nama paket wajib diisi";
      if (String(value).trim().length < 3)
        return "Nama paket minimal 3 karakter";
      return null;
    },
  },
  {
    name: "group",
    label: "Grup Perjalanan (Gelombang)",
    type: "text",
    placeholder: "Contoh: VISA-A...",
    required: true,
    validate: (value) => {
      if (!value || String(value).trim() === "")
        return "Grup perjalanan/gelombang wajib diisi";
      return null;
    },
  },
  {
    name: "description",
    label: "Deskripsi",
    type: "textarea",
    placeholder: "Masukkan deskripsi paket...",
    validate: (value) => {
      if (!value || String(value).trim() === "") return null;
      if (String(value).trim().length < 10)
        return "Deskripsi minimal 10 karakter";
      return null;
    },
  },

  {
    name: "departure_date",
    label: "Batas Daftar / Tanggal Mulai Proses (Tutup Otomatis)",
    type: "date",
    placeholder: "Pilih tanggal batas pendaftaran...",
    required: true,
    validate: (value) => {
      if (!value) return "Tanggal batas daftar wajib diisi";
      return null;
    },
  },
  {
    name: "terms_and_conditions",
    label: "Syarat dan Ketentuan",
    type: "richtext",
    placeholder: "Masukkan syarat dan ketentuan...",
    validate: (value) => {
      if (
        !value ||
        String(value)
          .replace(/<[^>]*>/g, "")
          .trim() === ""
      ) {
        return "Syarat dan ketentuan wajib diisi";
      }
      return null;
    },
  },
  {
    name: "is_active",
    label: "Status Keaktifan",
    type: "boolean",
    placeholder: "Masukkan status keaktifan paket...",
  },
  {
    name: "is_registration_closed",
    label: "Tutup Pendaftaran (Manual)?",
    type: "boolean",
  },
];

const ReactivationVisaFields: FormFieldConfig[] = [
  {
    name: "name",
    label: "Nama Paket",
    type: "text",
    placeholder: "Masukkan nama paket reaktivasi...",
    required: true,
    validate: (value) => {
      if (!value || String(value).trim() === "")
        return "Nama paket wajib diisi";
      if (String(value).trim().length < 3)
        return "Nama paket minimal 3 karakter";
      return null;
    },
  },
  {
    name: "group",
    label: "Grup Perjalanan (Gelombang)",
    type: "text",
    placeholder: "Contoh: REACT-1...",
    required: true,
    validate: (value) => {
      if (!value || String(value).trim() === "")
        return "Grup perjalanan/gelombang wajib diisi";
      return null;
    },
  },
  {
    name: "description",
    label: "Deskripsi",
    type: "textarea",
    placeholder: "Masukkan deskripsi paket reaktivasi...",
    validate: (value) => {
      if (!value || String(value).trim() === "") return null;
      if (String(value).trim().length < 10)
        return "Deskripsi minimal 10 karakter";
      return null;
    },
  },


  {
    name: "departure_date",
    label: "Batas Daftar / Tanggal Mulai Proses (Tutup Otomatis)",
    type: "date",
    placeholder: "Pilih tanggal batas pendaftaran...",
    required: true,
    validate: (value) => {
      if (!value) return "Tanggal batas daftar wajib diisi";
      return null;
    },
  },
  {
    name: "terms_and_conditions",
    label: "Syarat dan Ketentuan",
    type: "richtext",
    placeholder: "Masukkan syarat dan ketentuan...",
    validate: (value) => {
      if (
        !value ||
        String(value)
          .replace(/<[^>]*>/g, "")
          .trim() === ""
      ) {
        return "Syarat dan ketentuan wajib diisi";
      }
      return null;
    },
  },
  {
    name: "is_active",
    label: "Status Keaktifan",
    type: "boolean",
    placeholder: "Masukkan status keaktifan paket...",
  },
  {
    name: "is_registration_closed",
    label: "Tutup Pendaftaran (Manual)?",
    type: "boolean",
  },
];

export default function ServiceForm() {
  const { isLoading, createData, updateData } = useServiceStore(
    useShallow((state) => ({
      isLoading: state.isLoading,
      createData: state.createData,
      updateData: state.updateData,
    })),
  );

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");

  const [packageType, setPackageType] = useState<"full_package" | "visa_only" | "reactivation_visa">("full_package");
  const [initData, setInitData] = useState<any>(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState("");
  const pending = useRef(false);
  const token = useAuthStore(state => state.accessToken);
  const role = useAuthStore(state => state.role);
  const canManage = !!token && ["admin", "staff"].includes(role || "");

  useEffect(() => {
    const controller = new AbortController();
    const active = () => !controller.signal.aborted && useAuthStore.getState().accessToken === token && useAuthStore.getState().role === role;
    setInitData(null);
    setDataLoaded(false);
    setFormErrors({});
    setLoadError("");
    if (id && canManage) {
      void api.get(`/v1/paket/${id}/`, { signal: controller.signal, headers: { Authorization: `Bearer ${token}` } }).then(response => {
        if (!active()) return;
        setInitData(response.data);
        setPackageType(response.data.package_type || (response.data.has_visa_only ? "visa_only" : "full_package"));
      }).catch(failure => {
        if (active()) setLoadError(Object.values(catalogFormErrors(failure)).join(" "));
      }).finally(() => { if (active()) setDataLoaded(true); });
    } else setDataLoaded(true);
    return () => controller.abort();
  }, [id, token, role, canManage]);

  const currentFields: FormFieldConfig[] = [
    ...(packageType === "visa_only" ? VisaOnlyFields : packageType === "reactivation_visa" ? ReactivationVisaFields : FullPackageFields),
    ...catalogPriceFields(packageType).map(field => ({
      ...field, type: "number" as const, step: "0.01", preserveNumberText: true, placeholder: "Kosongkan jika belum tersedia; desimal memakai titik",
      validate: (_value: unknown, values: Record<string, unknown>) => {
        try { catalogPricePayload(values, packageType, false, initData ?? undefined); return null; }
        catch (failure) { return catalogFormErrors(failure)[field.name] ?? null; }
      },
    })),
  ];

  const handleSave = async (data: Record<string, unknown>) => {
    if (!canManage || pending.current) return;
    if (!id && data.is_active === false) { toast.error("Paket tidak aktif tidak bisa didaftarkan."); return; }
    const active = () => useAuthStore.getState().accessToken === token && useAuthStore.getState().role === role;
    pending.current = true;
    setFormErrors({});
    try {
      const payload = {
        ...Object.fromEntries(currentFields.filter(field => !/_(sar|idr)$/.test(field.name)).map(field => [field.name, data[field.name]])),
        ...catalogPricePayload(data, packageType, false, initData ?? undefined),
        package_type: packageType,
      };
      const result = id ? await updateData({ ...payload, id }) : await createData(payload);
      if (result && active()) navigate(-1);
    } catch (failure) {
      if (active()) setFormErrors(catalogFormErrors(failure));
    } finally { pending.current = false; }
  };

  if (!canManage) return <p role="alert" className="p-5">Akses pengelolaan tarif tidak tersedia.</p>;
  if (loadError) return <p role="alert" className="p-5">{loadError}</p>;

  if (dataLoaded && initData?.package_type === "land_arrangement") {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-5">
        <p role="status">Paket LA ditunda. Riwayat paket tersedia untuk dibaca.</p>
        <Button onClick={() => navigate(`/admin/services/${id}`)} variant="outline">Lihat Riwayat Paket</Button>
      </div>
    );
  }

  return (
    <AdminLayout>
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Operasional / Paket Perjalanan</p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-slate-900 sm:text-3xl">{id ? "Ubah Data Paket" : "Tambah Data Paket"}</h1>
          <p className="mt-1 text-sm text-slate-600">Kelola informasi gelombang, tarif, dan syarat paket perjalanan.</p>
        </div>
        <Button onClick={() => navigate(-1)} variant="outline" className="min-h-11 border-slate-300 px-4 text-sm">
          <ChevronLeft className="mr-1 h-4 w-4" /> Kembali ke Paket
        </Button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

      {/* Package Type Selector */}
      {!id && (
        <div className="flex bg-slate-100 p-1.5 rounded-2xl w-full max-w-lg mx-auto mb-6">
          <button
            type="button"
            onClick={() => {
              setPackageType("full_package");
            }}
            className={`flex-1 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all ${
              packageType === "full_package"
                ? "bg-white text-gray-900 shadow-md"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Full Paket
          </button>
          <button
            type="button"
            onClick={() => {
              setPackageType("visa_only");
            }}
            className={`flex-1 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all ${
              packageType === "visa_only"
                ? "bg-white text-gray-900 shadow-md"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Visa Only
          </button>
          <button
            type="button"
            onClick={() => {
              setPackageType("reactivation_visa");
            }}
            className={`flex-1 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all ${
              packageType === "reactivation_visa"
                ? "bg-white text-gray-900 shadow-md"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Reactivation Visa
          </button>
        </div>
      )}

      <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">Isi sekurangnya satu tarif SAR atau IDR. Kosongkan tarif yang belum tersedia. Visa Only dan Reactivation wajib lunas.</p>
      {Object.keys(formErrors).length > 0 && <div role="alert" className="text-sm text-destructive">{Object.values(formErrors).join(" ")}</div>}
      {!dataLoaded ? (
        <div className="flex justify-center p-10">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : id ? (
        <MyForm
          isLoading={isLoading}
          submitClassName="!min-h-11 !bg-[#7a1f1f] hover:!bg-[#631818]"
          fields={currentFields}
          onSubmit={handleSave}
          initialData={initData}
        />
      ) : (
        <MyForm
          isLoading={isLoading}
          submitClassName="!min-h-11 !bg-[#7a1f1f] hover:!bg-[#631818]"
          fields={currentFields}
          onSubmit={handleSave}
        />
      )}
      </div>
    </div>
    </AdminLayout>
  );
}

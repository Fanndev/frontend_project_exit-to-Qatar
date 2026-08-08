import { useNavigate, useSearchParams } from "react-router-dom";
import { MyForm, type FormFieldConfig } from "../../../../components/MyForm";
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { ChevronLeft, Loader2 } from "lucide-react";
import useServiceStore from "../../../../stores/serviceStore";
import { useEffect, useState } from "react";
import api from "../../../../services/axios";
import { toast } from "react-toastify";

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
    name: "price",
    label: "Harga Full Paket",
    type: "currency",
    placeholder: "Masukkan harga paket...",
    required: true,
    validate: (value) => {
      if (value === "" || value === null || value === undefined)
        return "Harga wajib diisi";
      if (Number(value) <= 0) return "Harga harus lebih dari 0";
      return null;
    },
  },
  {
    name: "dp",
    label: "DP Full Paket",
    type: "currency",
    placeholder: "Masukkan DP paket...",
    validate: (value, allValues) => {
      if (value === "" || value === null || value === undefined) return null;
      if (Number(value) <= 0) return "DP harus lebih dari 0";
      if (
        allValues.price !== "" &&
        allValues.price !== null &&
        Number(value) >= Number(allValues.price)
      ) {
        return `DP (Rp ${Number(value).toLocaleString("id-ID")}) harus lebih kecil dari harga paket (Rp ${Number(allValues.price).toLocaleString("id-ID")})`;
      }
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
    name: "registration_start_date",
    label: "Tanggal Mulai Pendaftaran (Buka)",
    type: "date",
    placeholder: "Pilih tanggal mulai...",
  },
  {
    name: "registration_end_date",
    label: "Tanggal Selesai Pendaftaran (Tutup)",
    type: "date",
    placeholder: "Pilih tanggal selesai...",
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
    name: "visa_price",
    label: "Harga Layanan (Visa Only - Pembayaran Langsung Full tanpa DP)",
    type: "currency",
    placeholder: "Masukkan harga layanan...",
    required: true,
    validate: (value) => {
      if (value === "" || value === null || value === undefined)
        return "Harga wajib diisi";
      if (Number(value) <= 0) return "Harga harus lebih dari 0";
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
    name: "registration_start_date",
    label: "Tanggal Mulai Pendaftaran (Buka)",
    type: "date",
    placeholder: "Pilih tanggal mulai...",
  },
  {
    name: "registration_end_date",
    label: "Tanggal Selesai Pendaftaran (Tutup)",
    type: "date",
    placeholder: "Pilih tanggal selesai...",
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

  const [packageType, setPackageType] = useState<"full_package" | "visa_only">("full_package");
  const [initData, setInitData] = useState<any>(null);
  const [dataLoaded, setDataLoaded] = useState(false);

  useEffect(() => {
    if (id) {
      api.get(`/v1/paket/${id}`).then((res) => {
        setInitData(res.data);
        if (res.data.visa_price && parseFloat(res.data.visa_price) > 0) {
          setPackageType("visa_only");
        } else {
          setPackageType("full_package");
        }
        setDataLoaded(true);
      });
    } else {
      setDataLoaded(true);
    }
  }, [id]);

  const cleanPayload = (data: any) => {
    const todayStr = new Date().toISOString().split("T")[0];
    const payload = {
      ...data,
      is_active: data.is_active !== undefined ? data.is_active : true,
      is_registration_closed: data.is_registration_closed !== undefined ? data.is_registration_closed : false,
    };

    if (packageType === "visa_only") {
      payload.price = 0;
      payload.dp = null;
      payload.visa_dp = null;
      payload.departure_date = todayStr; // Auto-set today to satisfy DB constraint
    } else {
      payload.visa_price = null;
      payload.visa_dp = null;
    }
    return payload;
  };


  const handleCreate = async (data: any) => {
    if (data.is_active === false) {
      toast.error("Paket tidak aktif tidak bisa didaftarkan.");
      return;
    }
    const payload = cleanPayload(data);
    const result = await createData(payload);
    if (result) navigate(-1);
  };

  const handleUpdate = async (data: any) => {
    const payload = {
      ...cleanPayload(data),
      id,
    };
    const result = await updateData(payload);
    if (result) navigate(-1);
  };

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-3 p-5">
      <div className="flex justify-start gap-2 items-center w-full mb-4">
        <Button onClick={() => navigate(-1)} variant="outline">
          <ChevronLeft className="w-4 h-4 mr-1" /> Kembali
        </Button>
        <h2 className="text-xl font-bold">{id ? "Ubah Data Paket" : "Tambah Data Paket"}</h2>
      </div>

      {/* Package Type Selector */}
      {!id && (
        <div className="flex bg-slate-100 p-1.5 rounded-2xl w-full max-w-md mx-auto mb-6">
          <button
            type="button"
            onClick={() => {
              setPackageType("full_package");
            }}
            className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${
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
            className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${
              packageType === "visa_only"
                ? "bg-white text-gray-900 shadow-md"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Visa Only
          </button>
        </div>
      )}

      {!dataLoaded ? (
        <div className="flex justify-center p-10">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : id ? (
        <MyForm
          isLoading={isLoading}
          fields={packageType === "visa_only" ? VisaOnlyFields : FullPackageFields}
          onSubmit={handleUpdate}
          initialData={initData}
        />
      ) : (
        <MyForm
          isLoading={isLoading}
          fields={packageType === "visa_only" ? VisaOnlyFields : FullPackageFields}
          onSubmit={handleCreate}
        />
      )}
    </div>
  );
}

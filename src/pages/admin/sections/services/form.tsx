import { useNavigate, useSearchParams } from "react-router-dom";
import { MyForm, type FormFieldConfig } from "../../../../components/MyForm";
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { ChevronLeft } from "lucide-react";
import useServiceStore from "../../../../stores/serviceStore";
import { useEffect, useState } from "react";
import api from "../../../../services/axios";

const ServiceFormField: FormFieldConfig[] = [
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
    placeholder: "Contoh: Gelombang 1 atau VISA-A...",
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
    type: "text",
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
    label: "Harga Paket Keberangkatan",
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
    label: "DP Paket Keberangkatan",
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
    name: "visa_price",
    label: "Harga Visa Only",
    type: "currency",
    placeholder: "Masukkan harga untuk layanan Visa Only...",
    validate: (value) => {
      if (value === "" || value === null || value === undefined) return null;
      if (Number(value) <= 0) return "Harga Visa Only harus lebih dari 0";
      return null;
    },
  },
  {
    name: "visa_dp",
    label: "DP Visa Only (Deprecated)",
    type: "currency",
    placeholder: "Layanan Visa Only wajib lunas, diisi jika diperlukan...",
    validate: (value) => {
      if (value === "" || value === null || value === undefined) return null;
      if (Number(value) <= 0) return "DP Visa Only harus lebih dari 0";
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
    name: "max_bus",
    label: "Jumlah Maksimal Bus",
    type: "number",
    placeholder: "Default: 3",
    defaultValue: 3,
    validate: (value) => {
      // Default ke 3 jika kosong — valid
      if (value === "" || value === null || value === undefined) return null;
      if (!Number.isInteger(Number(value)))
        return "Jumlah bus harus bilangan bulat";
      if (Number(value) < 1) return "Jumlah bus minimal 1";
      if (Number(value) > 20) return "Jumlah bus maksimal 20";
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
    name: "whatsapp_group",
    label: "Link Group WhatsApp",
    type: "text",
    placeholder: "Contoh: https://chat.whatsapp.com/Gj3...",
    validate: (value) => {
      if (!value || String(value).trim() === "") return null;
      const isValidLink = String(value).startsWith("https://chat.whatsapp.com/");
      if (!isValidLink) return "Link WhatsApp Group harus valid (https://chat.whatsapp.com/...)";
      return null;
    },
  },
  {
    name: "is_active",
    label: "Status Keaktifan",
    type: "boolean",
    placeholder: "Masukkan status keaktifan paket...",
    // Tidak ada validasi khusus — nilai boolean selalu valid
  },
];

export default function ServiceForm() {
  const { isLoading, createData, updateData } = useServiceStore(
    useShallow((state) => ({
      isLoading: state.isLoading,
      services: state.services,
      createData: state.createData,
      updateData: state.updateData,
    })),
  );

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");

  const [initData, setInitData] = useState({});

  const handleCreate = async (data: any) => {
    // Paket tidak aktif tidak bisa didaftarkan (guard layer kedua selain UI)
    if (data.is_active === false) {
      alert("Paket tidak aktif tidak bisa didaftarkan.");
      return;
    }
    // Terapkan default max_bus = 3 jika tidak diisi
    const payload = {
      ...data,
      max_bus:
        data.max_bus !== "" && data.max_bus !== null ? Number(data.max_bus) : 3,
    };
    const result = await createData(payload);
    if (result) navigate(-1);
  };

  const handleUpdate = async (data: any) => {
    const payload = {
      ...data,
      id,
      max_bus:
        data.max_bus !== "" && data.max_bus !== null ? Number(data.max_bus) : 3,
    };
    const result = await updateData(payload);
    if (result) navigate(-1);
  };

  useEffect(() => {
    api.get(`/v1/paket/${id}`).then((res) => setInitData(res.data));
  }, [id]);

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-3 p-5">
      <div className="flex justify-start gap-2 items-center w-full">
        <Button onClick={() => navigate(-1)}>
          <ChevronLeft /> Kembali
        </Button>
        <h2>{id ? "Ubah Data Paket" : "Tambah Data Paket"}</h2>
      </div>
      {id ? (
        <MyForm
          isLoading={isLoading}
          fields={ServiceFormField}
          onSubmit={handleUpdate}
          initialData={initData}
        />
      ) : (
        <MyForm
          isLoading={isLoading}
          fields={ServiceFormField}
          onSubmit={handleCreate}
        />
      )}
    </div>
  );
}

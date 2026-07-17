import { useNavigate, useSearchParams } from "react-router-dom";
import { MyForm, type FormFieldConfig } from "../../../../components/MyForm";
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { ChevronLeft, MapPin } from "lucide-react";
import useDestinationStore from "../../../../stores/destinationStore";
import { useEffect, useState } from "react";
import api from "../../../../services/axios";

const DestinasiFormField: FormFieldConfig[] = [
  {
    name: "title",
    label: "Judul Informasi",
    type: "text",
    placeholder: "Contoh: Museum of Islamic Art",
    required: true,
    validate: (value) => {
      if (!value || String(value).trim() === "")
        return "Judul wajib diisi";
      if (String(value).trim().length < 3)
        return "Judul minimal 3 karakter";
      return null;
    },
  },
  {
    name: "category",
    label: "Kategori",
    type: "select",
    placeholder: "Pilih kategori",
    options: [
      { label: "Informasi Terkini", value: "terkini" },
      { label: "Destinasi Qatar", value: "qatar" },
      { label: "Info Saudi", value: "saudi" },
    ],
    defaultValue: "qatar",
  },
  {
    name: "place_name",
    label: "Nama Tempat (Opsional)",
    type: "text",
    placeholder: "Nama spesifik tempat jika ada...",
  },
  {
    name: "location",
    label: "Lokasi",
    type: "text",
    placeholder: "Contoh: Doha, Qatar",
  },
  {
    name: "image",
    label: "Foto Cover",
    type: "file",
    placeholder: "Pilih foto destinasi...",
    required: true, // required for new data
  },
  {
    name: "content",
    label: "Konten",
    type: "richtext",
    placeholder: "Masukkan konten atau sejarah tempat ini...",
    required: true,
    validate: (value) => {
      if (!value || String(value).trim() === "")
        return "Konten wajib diisi";
      if (String(value).trim().length < 10)
        return "Konten minimal 10 karakter";
      return null;
    },
  },
  {
    name: "map_link",
    label: "Link Google Maps",
    type: "text",
    placeholder: "https://maps.app.goo.gl/...",
    validate: (value) => {
      if (!value || String(value).trim() === "") return null;
      const strVal = String(value).toLowerCase();
      if (!strVal.includes("maps") && !strVal.includes("share.google") && !strVal.includes("google"))
        return "Link Google Maps tidak valid";
      return null;
    },
  },
  {
    name: "is_active",
    label: "Tampilkan di Website",
    type: "boolean",
    defaultValue: true,
  },
];

export default function DestinasiForm() {
  const { isLoading, createData, updateData } = useDestinationStore(
    useShallow((state) => ({
      isLoading: state.isLoading,
      createData: state.createData,
      updateData: state.updateData,
    })),
  );

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");

  const [initData, setInitData] = useState<any>({});

  const handleCreate = async (data: any) => {
    const result = await createData({
      title: data.title,
      content: data.content,
      map_link: data.map_link,
      category: data.category || "qatar",
      place_name: data.place_name,
      location: data.location,
      image: data.image,
    });
    if (result) navigate(-1);
  };

  const handleUpdate = async (data: any) => {
    const result = await updateData(Number(id), {
      title: data.title,
      content: data.content,
      map_link: data.map_link,
      category: data.category,
      place_name: data.place_name,
      location: data.location,
      image: data.image,
      is_active: data.is_active,
    } as any);
    if (result) navigate(-1);
  };

  useEffect(() => {
    if (id) {
      api.get(`/v1/informasi-terkini/${id}/`).then((res) => {
        setInitData(res.data);
      });
    }
  }, [id]);

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6 p-5">
      <div className="flex justify-start gap-4 items-center w-full">
        <Button
          variant="outline"
          className="rounded-xl border-white text-white bg-[#8B1E3F]"
          onClick={() => navigate(-1)}
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Kembali
        </Button>
        <div>
           <h2 className="text-xl font-black text-gray-900 leading-none">
             {id ? "Ubah Informasi" : "Tambah Informasi Baru"}
           </h2>
           <p className="text-xs text-gray-400 mt-1 uppercase tracking-widest font-bold">
             Panel Manajemen Konten
           </p>
        </div>
      </div>

      <div className="bg-white rounded-[32px] p-8 shadow-xl shadow-gray-200/50 border border-gray-50">
        {id ? (
          <MyForm
            isLoading={isLoading}
            fields={DestinasiFormField}
            onSubmit={handleUpdate}
            initialData={initData}
          />
        ) : (
          <MyForm
            isLoading={isLoading}
            fields={DestinasiFormField}
            onSubmit={handleCreate}
          />
        )}
      </div>

      <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex gap-3 items-start">
         <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <MapPin size={18} />
         </div>
         <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
           <strong>Tips:</strong> Gunakan link "Share" dari Google Maps untuk kolom URL agar jamaah dapat langsung diarahkan ke aplikasi peta di HP mereka.
         </p>
      </div>
    </div>
  );
}

import { useNavigate, useSearchParams } from "react-router-dom";
import { MyForm, type FormFieldConfig } from "../../../../components/MyForm";
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { ChevronLeft } from "lucide-react";
import useServiceStore from "../../../../stores/serviceStore";

// Must Be Edited
const ServiceFormField: FormFieldConfig[] = [
  {
    name: "name",
    label: "Nama ",
    type: "text",
    placeholder: "Masukkan nama paket...",
    required: true,
  },
  {
    name: "group",
    label: "Link Group",
    type: "text",
    placeholder: "Masukkan link group...",
  },
  {
    name: "description",
    label: "Deskripsi ",
    type: "text",
    placeholder: "Masukkan deskripsi paket...",
  },
  {
    name: "price",
    label: "Harga ",
    type: "number",
    placeholder: "Masukkan harga paket...",
  },
  {
    name: "dp",
    label: "DP ",
    type: "number",
    placeholder: "Masukkan DP paket...",
  },
  {
    name: "departure_date",
    label: "Jadwal Keberangkatan",
    type: "date",
    placeholder: "Masukkan jadwal keberangkatan...",
  },
  {
    name: "quota",
    label: "Kuota",
    type: "number",
    placeholder: "Masukkan kuota paket...",
  },
  {
    name: "terms_and_conditions",
    label: "Syarat dan Ketentuan",
    type: "richtext",
    placeholder: "Masukkan syarat dan ketentuan paket...",
  },
  {
    name: "is_active",
    label: "Status Keaktifan",
    type: "boolean",
    placeholder: "Masukkan status keaktifa paket...",
  },
];

// Must Be Edited
export default function ServiceForm() {
  // Must Be Edited
  const { isLoading, services, createData, updateData } = useServiceStore(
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

  // Must Be Edited
  const staff: any = services.find((item) => String(item.id) === id);

  // Must Be Edited
  const handleCreate = async (data: any) => {
    await createData(data);
    navigate(-1);
  };

  // Must Be Edited
  const handleUpdate = async (data: any) => {
    await updateData({ ...data, id });
    navigate(-1);
  };

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-3 p-5 ">
      <div className="flex justify-start gap-2 items-center w-full">
        <Button onClick={() => navigate(-1)}>
          <ChevronLeft /> Kembali
        </Button>
        {/* MUST BE EDITED */}
        <h2>{id ? "Ubah Data Paket" : "Tambah Data Paket"}</h2>
      </div>
      {/* MUST BE EDITED */}
      {id ? (
        <MyForm
          isLoading={isLoading}
          fields={ServiceFormField}
          onSubmit={handleUpdate}
          initialData={staff}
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

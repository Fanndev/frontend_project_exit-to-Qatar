import { useNavigate, useSearchParams } from "react-router-dom";
import { MyForm, type FormFieldConfig } from "../../../../components/MyForm";
import useBusStore from "../../../../stores/busStore"; // Menggunakan busStore
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { ChevronLeft } from "lucide-react";

const BusFormField: FormFieldConfig[] = [
  {
    name: "bus_number",
    label: "Nomor Bus",
    type: "text",
    placeholder: "Contoh: BUS-01",
    required: true,
  },
  {
    name: "package",
    label: "ID Paket",
    type: "number",
    placeholder: "Masukkan ID Paket...",
    required: true,
  },
  {
    name: "capacity",
    label: "Kapasitas Penumpang",
    type: "number",
    placeholder: "Contoh: 30",
    required: true,
  },
  {
    name: "whatsapp_group",
    label: "Link Group WhatsApp",
    type: "text",
    placeholder: "https://chat.whatsapp.com/...",
  },
];

export default function BusForm() {
  const { isLoading, buses, createData, updateData } = useBusStore(
    useShallow((state) => ({
      isLoading: state.isLoading,
      buses: state.buses,
      createData: state.createData,
      updateData: state.updateData,
    })),
  );

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");

  // Mencari data bus berdasarkan ID dari search params
  const busData: any = buses.find((item) => String(item.id) === id);

  const handleCreate = async (data: any) => {
    await createData(data);
    navigate(-1);
  };

  const handleUpdate = async (data: any) => {
    await updateData({ ...data, id });
    navigate(-1);
  };

  return (
    <div className="max-w-md mx-auto flex flex-col items-center justify-center h-screen gap-3 p-5">
      <div className="flex justify-start gap-2 items-center w-full">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ChevronLeft className="mr-2 h-4 w-4" /> Kembali
        </Button>
        <h2 className="text-xl font-bold">
          {id ? "Ubah Data Bus" : "Tambah Data Bus"}
        </h2>
      </div>

      {id ? (
        <MyForm
          isLoading={isLoading}
          fields={BusFormField}
          onSubmit={handleUpdate}
          initialData={busData}
        />
      ) : (
        <MyForm
          isLoading={isLoading}
          fields={BusFormField}
          onSubmit={handleCreate}
        />
      )}
    </div>
  );
}

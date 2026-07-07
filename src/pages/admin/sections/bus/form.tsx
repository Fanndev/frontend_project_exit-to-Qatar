import { useNavigate, useSearchParams } from "react-router-dom";
import { MyForm, type FormFieldConfig } from "../../../../components/MyForm";
import useBusStore from "../../../../stores/busStore"; // Menggunakan busStore
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { ChevronLeft } from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import useServiceStore from "../../../../stores/serviceStore";
import api from "../../../../services/axios";

export default function BusForm() {
  const { isLoading, createData, updateData } = useBusStore(
    useShallow((state) => ({
      isLoading: state.isLoading,
      buses: state.buses,
      createData: state.createData,
      updateData: state.updateData,
    })),
  );

  const { services, getAllServices } = useServiceStore(
    useShallow((state) => ({
      services: state.services,
      getAllServices: state.getAllData,
    })),
  );

  const BusFormField = useMemo((): FormFieldConfig[] => [
    // {
    //   name: "bus_number",
    //   label: "Nomor Bus",
    //   type: "number",
    //   placeholder: "Masukkan Nomor Bus",
    //   required: true,
    // },
    {
      name: "package",
      label: "ID Paket",
      type: "select",
      placeholder: "Pilih Paket...",
      required: true,
      keyUpdate: "package_name",
      options: services
        .filter((value) => {
          const now = new Date();
          const departure_date = new Date(value.departure_date);

          return departure_date > now && value.is_active;
        })
        .map((value) => ({
          label: value.name,
          value: value.id.toString(),
        })),
    },
    {
      name: "capacity",
      label: "Kapasitas Penumpang",
      type: "number",
      placeholder: "Contoh: 30",
      required: true,
      validate: (value: any) => {
        if (value < 20 || value > 34)
          return "Kapasitas harus diatas 20 dan dibawah 34";
        return null;
      },
    },
    {
      name: "whatsapp_group",
      label: "Link Group WhatsApp",
      type: "text",
      placeholder: "https://chat.whatsapp.com/...",
    },
  ], [services]);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");

  // Mencari data bus berdasarkan ID dari search params

  const [initData, setInitData] = useState({});

  const handleCreate = async (data: any) => {
    await createData(data);
    navigate(-1);
  };

  const handleUpdate = async (data: any) => {
    await updateData({ ...data, id });
    navigate(-1);
  };

  useEffect(() => {
    if (services.length <= 0) getAllServices();
    if (id) api.get(`/v1/bus/${id}`).then((res) => setInitData(res.data));
  }, []);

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
          initialData={initData}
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

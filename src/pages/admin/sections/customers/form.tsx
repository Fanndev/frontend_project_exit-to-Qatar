import { useNavigate, useSearchParams } from "react-router-dom";
import { MyForm, type FormFieldConfig } from "../../../../components/MyForm";
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { ChevronLeft } from "lucide-react";
import useCustomerStore from "../../../../stores/customerStore";
import useServiceStore from "../../../../stores/serviceStore";
import { useEffect, useState } from "react";
import api from "../../../../services/axios";

export default function CustomerForm() {
  // Must Be Edited
  const { isLoading, customers, createData, updateData } = useCustomerStore(
    useShallow((state) => ({
      isLoading: state.isLoading,
      customers: state.customers,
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

  const CustomerFormField: FormFieldConfig[] = [
    {
      name: "package",
      label: "Paket ",
      type: "select",
      required: true,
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
      name: "full_name",
      label: "Nama Lengkap",
      type: "text",
      required: true,
    },
    {
      name: "ktp_number",
      label: "No KTP",
      type: "text",
      required: true,
      validate: (item: any, _) => {
        if (!/^\d+$/.test(item)) return "Nomor KTP harus berupa angka";
        if (item?.toString().length !== 16) return "Nomor KTP harus tepat 16 digit";
        return null;
      },
    },
    {
      name: "domicile",
      label: "Domisili",
      type: "text",
      required: true,
    },
    {
      name: "profession_saudi",
      label: "Profesi Saudi",
      type: "text",
      required: true,
    },
    {
      name: "passport_photo",
      label: "Foto Paspor",
      type: "file",
      required: true,
    },
    {
      name: "ktp_photo",
      label: "Foto KTP",
      type: "file",
      required: false,
    },
    {
      name: "phone",
      label: "Nomor Handphone",
      type: "text",
      required: true,
      validate: (item: any) => {
        if (!/^\d+$/.test(item)) return "Nomor Handphone harus berupa angka";
        return null;
      },
    },
    {
      name: "email",
      label: "Email",
      type: "email",
      required: true,
    },
  ];

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");

  // Must Be Edited

  const [initialData, setInitialData] = useState({});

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

  useEffect(() => {
    if (services.length <= 0) getAllServices();
    if (id) api.get(`/v1/jamaah/${id}`).then((res) => setInitialData(res.data));
  }, []);

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-3 p-5 ">
      <div className="flex justify-start gap-2 items-center w-full">
        <Button onClick={() => navigate(-1)}>
          <ChevronLeft /> Kembali
        </Button>
        {/* MUST BE EDITED */}
        <h2>{id ? "Ubah Data Customer" : "Tambah Data Customer"}</h2>
      </div>
      {/* MUST BE EDITED */}
      {id ? (
        <MyForm
          isLoading={isLoading}
          fields={CustomerFormField}
          onSubmit={handleUpdate}
          initialData={initialData}
        />
      ) : (
        <MyForm
          isLoading={isLoading}
          fields={CustomerFormField}
          onSubmit={handleCreate}
        />
      )}
    </div>
  );
}

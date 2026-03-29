import { useNavigate, useSearchParams } from "react-router-dom";
import { MyForm, type FormFieldConfig } from "../../../../components/MyForm";
import useStaffStore from "../../../../stores/staffStore";
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { ChevronLeft } from "lucide-react";

const createStaffField: FormFieldConfig[] = [
  {
    name: "username",
    label: "Username Staff",
    type: "text",
    placeholder: "Masukkan username...",
    required: true,
  },
  {
    name: "email",
    label: "Email Staff",
    type: "email",
    placeholder: "Masukkan email...",
  },
  {
    name: "password",
    label: "Password Staff",
    type: "password",
    placeholder: "Masukkan password...",
  },
];

const updateStaffField: FormFieldConfig[] = [
  {
    name: "username",
    label: "Username Staff",
    type: "text",
    placeholder: "Masukkan username...",
    required: true,
  },
  {
    name: "email",
    label: "Email Staff",
    type: "email",
    placeholder: "Masukkan email...",
  },
  {
    name: "is_active",
    label: "Status Keaktifan",
    type: "boolean",
  },
];

export default function StaffForm() {
  const { isLoading, staffs, createData, updateData } = useStaffStore(
    useShallow((state) => ({
      isLoading: state.isLoading,
      staffs: state.staffs,
      createData: state.createData,
      updateData: state.updateData,
    })),
  );

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");

  // Cari staff yang cocok langsung saat render, bukan di useEffect
  const staff: any = staffs.find((item) => String(item.id) === id);

  const handleCreate = async (data: any) => {
    await createData(data);
    navigate(-1);
  };

  const handleUpdate = async (data: any) => {
    await updateData({ ...data, id });
    navigate(-1);
  };

  return (
    <div className="max-w-md mx-auto flex flex-col items-center justify-center h-screen gap-3">
      <div className="flex justify-between items-center w-full">
        <Button onClick={() => navigate(-1)}>
          <ChevronLeft /> Kembali
        </Button>
        <h2>{id ? "Ubah Data Staff" : "Tambah Data Staff"}</h2>
      </div>

      {id ? (
        <MyForm
          isLoading={isLoading}
          fields={updateStaffField}
          onSubmit={handleUpdate}
          initialData={staff}
        />
      ) : (
        <MyForm
          isLoading={isLoading}
          fields={createStaffField}
          onSubmit={handleCreate}
        />
      )}
    </div>
  );
}

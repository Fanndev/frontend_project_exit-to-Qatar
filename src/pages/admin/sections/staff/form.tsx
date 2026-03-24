import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { MyForm, type FormFieldConfig } from "../../../../components/MyForm";
import { useEffect } from "react";
import useStaffStore from "../../../../stores/staffStore";
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { ChevronLeft } from "lucide-react";

const businessFields: FormFieldConfig[] = [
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

export default function StaffForm() {
  const handleCreate = (data: any) => {
    console.log("CREATE", data);
  };

  const handleUpdate = (data: any) => {
    console.log("UPDATE", data);
  };

  const param = useParams();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    console.log(param.mode);
    console.log(searchParams.get("id"));
  });

  const { isLoading } = useStaffStore(
    useShallow((state) => ({ isLoading: state.isLoading })),
  );

  const navigate = useNavigate();

  return (
    <div className="max-w-md mx-auto flex flex-col items-center justify-center h-screen gap-3">
      <div className="flex justify-between item-center w-full">
        <Button onClick={() => navigate(-1)}>
          <ChevronLeft /> Kembali
        </Button>
        <h2>
          {searchParams.get("id") ? "Ubah Data Staff" : "Tambah Data Staff"}
        </h2>
      </div>

      {searchParams.get("id") ? (
        <MyForm
          isLoading={isLoading}
          fields={businessFields}
          onSubmit={handleUpdate}
        />
      ) : (
        <MyForm
          isLoading={isLoading}
          fields={businessFields}
          onSubmit={handleCreate}
        />
      )}
    </div>
  );
}

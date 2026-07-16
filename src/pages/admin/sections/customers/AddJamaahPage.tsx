import React from "react";
import AdminLayout from "../../../../layouts/AdminLayout";
import { ArrowLeft } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import NewJamaahForm from "./NewJamaahForm";
import HistoricalJamaahForm from "./HistoricalJamaahForm";

export default function AddJamaahPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const type = searchParams.get("type") as "new" | "historical" | null;

  // If no type parameter, fallback redirect to customers list
  React.useEffect(() => {
    if (type !== "new" && type !== "historical") {
      navigate("/admin/customers");
    }
  }, [type, navigate]);

  if (type !== "new" && type !== "historical") {
    return null;
  }

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={() => navigate("/admin/customers")}
          className="p-2 -ml-2 rounded-full hover:bg-slate-100 transition-colors text-slate-500"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tambah Data Jamaah</h1>
          <p className="text-sm text-slate-500 mt-1">
            {type === "new"
              ? "Jalur Jamaah Baru — Form pendaftaran standar (masuk ke antrean approval)"
              : "Jalur Jamaah Lama (Historis) — Form input data lama (bypass approval & status manual)"}
          </p>
        </div>
      </div>

      {type === "new" ? (
        <NewJamaahForm onCancel={() => navigate("/admin/customers")} />
      ) : (
        <HistoricalJamaahForm onCancel={() => navigate("/admin/customers")} />
      )}
    </AdminLayout>
  );
}

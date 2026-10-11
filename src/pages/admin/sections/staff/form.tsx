import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../../../../components/ui/button";
import { useStaffAccount } from "../../../../hooks/useStaffAccount";
import AdminLayout from "../../../../layouts/AdminLayout";
import { useAuthStore } from "../../../../stores/authStore";
import useStaffStore from "../../../../stores/staffStore";
import { parseAccountId } from "../../../../utils/staffAccountFlow";
import AccountForm from "./AccountForm";

export default function StaffForm() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const edit = params.has("id");
  const id = parseAccountId(params.get("id"));
  const loaded = useStaffAccount(id);
  const role = useAuthStore(state => state.role);
  const token = useAuthStore(state => state.accessToken);
  const saving = useStaffStore(state => state.isSaving);
  const error = edit && id === null ? "Akun tidak ditemukan. ID akun tidak valid." : loaded.result && !loaded.result.ok ? loaded.result.message : null;

  return <AdminLayout><section className="mx-auto max-w-2xl space-y-5 py-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-sans text-2xl font-bold text-slate-900">{edit ? "Edit Akun" : "Tambah Akun"}</h1><Button variant="outline" disabled={saving} onClick={() => navigate("/admin/staffs")}>Kembali ke Daftar Akun</Button></div>
    {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"><p className="font-semibold">{loaded.result && !loaded.result.ok && loaded.result.status === 403 ? "Akses ditolak" : "Akun tidak dapat dimuat"}</p><p className="mt-2">{error}</p>{id !== null && <Button variant="outline" className="mt-4" onClick={loaded.retry}>Coba Lagi</Button>}</div> : edit && loaded.loading ? <p role="status" className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">Memuat data akun…</p> : !edit || loaded.result?.ok ?
      <AccountForm key={token + ":" + role + ":" + (id ?? "new")} account={loaded.result?.ok ? loaded.result.account : undefined} /> : null}
  </section></AdminLayout>;
}

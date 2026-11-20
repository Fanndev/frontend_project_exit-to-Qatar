import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../../../../components/ui/button";
import { useStaffAccount } from "../../../../hooks/useStaffAccount";
import AdminLayout from "../../../../layouts/AdminLayout";
import { useAuthStore } from "../../../../stores/authStore";
import { parseAccountId } from "../../../../utils/staffAccountFlow";
import { accountRoleLabel } from "../../../../utils/staffDirectory";
import { accountReportFormats } from "../../../../utils/reportFormats";

export default function StaffDetail() {
  const { id: rawId } = useParams();
  const id = parseAccountId(rawId);
  const loaded = useStaffAccount(id);
  const navigate = useNavigate();
  const role = useAuthStore(state => state.role);
  const account = loaded.result?.ok ? loaded.result.account : null;
  const failure = loaded.result && !loaded.result.ok ? loaded.result : null;

  return <AdminLayout><section className="mx-auto max-w-3xl space-y-5 py-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-sans text-2xl font-bold text-slate-900">Detail Akun</h1><Button variant="outline" onClick={() => navigate("/admin/staffs")}>Kembali ke Daftar Akun</Button></div>
    {id === null || failure ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"><h2 className="font-sans text-base font-semibold">{failure?.status === 403 ? "Akses ditolak" : failure?.status === 404 || id === null ? "Akun tidak ditemukan" : "Akun tidak dapat dimuat"}</h2><p className="mt-2">{failure?.message ?? "ID akun tidak valid."}</p>{id !== null && <Button variant="outline" className="mt-4" onClick={loaded.retry}>Coba Lagi</Button>}</div> : loaded.loading ? <p role="status" className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">Memuat data akun…</p> : account && <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="break-all font-sans text-lg font-semibold text-slate-900">{account.username}</h2>{(role === "admin" || role === "staff" && account.role === "staff") && <Button variant="outline" onClick={() => navigate("/admin/staffs/form?id=" + account.id)}>Edit Akun</Button>}</div>
      <dl className="divide-y divide-slate-100">{[["ID Akun", "#" + account.id], ["Username", account.username], ["Email", account.email || "Email belum tersedia"], ["Role", accountRoleLabel(account.role)], ["Status", account.is_active ? "Aktif" : "Tidak Aktif"]].map(([label, value]) => <div key={label} className="grid gap-1 py-3 sm:grid-cols-[160px_1fr]"><dt className="text-sm text-slate-500">{label}</dt><dd className="break-all text-sm font-semibold text-slate-800">{value}</dd></div>)}</dl>
      {account.role === "staff" && <p className="mt-4 text-sm text-slate-700">Format laporan: <strong>{account.report_format ? accountReportFormats[account.report_format] : account.report_format === null ? "Belum ditetapkan" : "Data belum tersedia"}</strong></p>}
      <p className="mt-5 text-xs text-slate-500">Password tidak ditampilkan. Kosongkan password pada form edit jika tidak ingin mengubahnya.</p>
    </div>}
  </section></AdminLayout>;
}

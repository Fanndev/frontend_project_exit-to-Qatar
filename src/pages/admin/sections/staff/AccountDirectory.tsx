import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useShallow } from "zustand/shallow";
import { Eye, Pencil, RefreshCw, Search, ShieldCheck, Users } from "lucide-react";
import { Button } from "../../../../components/ui/button";
import MyPagination from "../../../../components/MyPagination";
import { useAuthStore } from "../../../../stores/authStore";
import useStaffStore from "../../../../stores/staffStore";
import type { Staff, StaffQuery } from "../../../../types/staff";
import { accountRoleLabel, canManageAccount, DEFAULT_STAFF_QUERY, readAccountSession } from "../../../../utils/staffDirectory";

function RoleBadge({ role }: { role: string }) {
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${role === "admin" ? "border-rose-200 bg-rose-50 text-[#7a1f1f]" : "border-indigo-200 bg-indigo-50 text-indigo-700"}`}>
    {accountRoleLabel(role)}
  </span>;
}

function StatusBadge({ active }: { active: boolean }) {
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${active ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-slate-100 text-slate-600"}`}>
    {active ? "Aktif" : "Tidak Aktif"}
  </span>;
}

export default function AccountDirectory() {
  const navigate = useNavigate();
  const token = useAuthStore(state => state.accessToken);
  const loginRole = useAuthStore(state => state.role);
  const session = readAccountSession(token);
  const directory = useStaffStore(useShallow(state => ({
    staffs: state.directoryStaffs, count: state.count, totalPages: state.totalPages,
    currentPage: state.currentPage, nextUrl: state.nextUrl, prevUrl: state.prevUrl,
    isLoading: state.isLoading, isError: state.isError, errorStatus: state.errorStatus,
    errorMessage: state.errorMessage, sessionToken: state.sessionToken,
    viewerRole: state.viewerRole, getAllData: state.getAllData,
    query: state.query,
  })));
  const loadAccounts = directory.getAllData;
  const [query, setQuery] = useState<StaffQuery>(DEFAULT_STAFF_QUERY);
  const [refresh, setRefresh] = useState(0);
  const matchesSession = directory.sessionToken === token;
  const matchesFilters = directory.query.search === query.search && directory.query.role === query.role && directory.query.status === query.status;
  const loading = !session || !matchesSession || !matchesFilters || directory.isLoading || directory.count === null && !directory.isError;
  const failed = matchesSession && matchesFilters && directory.isError;
  const rows = !loading && !failed ? directory.staffs : [];
  const viewerRole = failed ? null : loginRole;
  const filtered = !!query.search.trim() || query.role !== "all" || query.status !== "all";

  useEffect(() => {
    if (!readAccountSession(token)) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      void loadAccounts(query, controller.signal);
    }, query.search ? 300 : 0);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [token, query, refresh, loadAccounts]);

  const changeFilters = (filters: Partial<Omit<StaffQuery, "page">>) => setQuery(previous => ({ ...previous, ...filters, page: 1 }));
  const actions = (staff: Staff) => canManageAccount(viewerRole, staff) ? <div className="flex flex-wrap gap-2">
    <Button variant="outline" size="sm" aria-label={`Lihat detail akun ${staff.username}`} onClick={() => navigate(`/admin/staffs/${staff.id}`)}><Eye /> Detail</Button>
    <Button variant="outline" size="sm" aria-label={`Edit akun ${staff.username}`} onClick={() => navigate(`/admin/staffs/form?id=${staff.id}`)}><Pencil /> Edit</Button>
  </div> : <span className="text-xs text-slate-500">Hanya lihat</span>;

  return <div className="space-y-6">
    <section aria-labelledby="account-access-title" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2"><ShieldCheck className="size-5 shrink-0 text-[#7a1f1f]" /><h2 id="account-access-title" className="font-sans text-base font-semibold text-slate-900">Ringkasan Hak Akses</h2><span className="ml-auto shrink-0 whitespace-nowrap text-xs text-slate-500">Hanya baca</span></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-rose-100 bg-rose-50/40 p-4"><h3 className="mb-2 font-sans text-base font-semibold text-[#7a1f1f]">Super Admin</h3>
          <ul className="list-disc space-y-1 pl-4 text-sm text-slate-600"><li>Melihat akun Super Admin dan Staff sesuai izin.</li><li>Mengelola akun dan perubahan role.</li><li>Mengakses laporan, profit, dan agregat keuangan.</li></ul>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4"><h3 className="mb-2 font-sans text-base font-semibold text-slate-900">Staff</h3>
          <ul className="list-disc space-y-1 pl-4 text-sm text-slate-600"><li>Melihat akun dan menjalankan aksi yang diizinkan.</li><li>Tidak mengelola akun Super Admin atau mengubah role.</li><li>Tidak mengakses laporan, profit, dan agregat keuangan.</li></ul>
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">Role akun login berbeda dari jabatan kontak pada website. Pengaturan role tidak tersedia di halaman ini.</p>
    </section>

    <section aria-labelledby="account-list-title" className="space-y-4" aria-busy={loading}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 id="account-list-title" className="flex items-center gap-2 font-sans text-base font-semibold text-slate-900"><Users className="size-5" /> Daftar Akun</h2>
          <p className="mt-1 text-sm text-slate-500" role="status">{failed ? "Jumlah akun belum tersedia." : loading ? "Memuat daftar akun…" : `${directory.count} akun ditemukan`}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(viewerRole === "admin" || viewerRole === "staff") && <Button onClick={() => navigate("/admin/staffs/form")}>Tambah Akun</Button>}
          <Button variant="outline" disabled={loading} onClick={() => setRefresh(value => value + 1)}><RefreshCw className={loading ? "animate-spin" : ""} /> Refresh Akun</Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(200px,1fr)_180px_180px_auto]">
        <div><label htmlFor="staff-search-input" className="mb-1 block text-xs font-medium text-slate-600">Username atau email</label>
          <div className="relative"><Search aria-hidden="true" className="absolute left-3 top-3 size-4 text-slate-400" /><input id="staff-search-input" type="search" value={query.search} placeholder="Cari akun…" onChange={event => changeFilters({ search: event.target.value })} className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm focus-visible:outline-2 focus-visible:outline-[#7a1f1f]" /></div>
        </div>
        <div><label htmlFor="staff-role-filter" className="mb-1 block text-xs font-medium text-slate-600">Role</label>
          <select id="staff-role-filter" value={query.role} onChange={event => changeFilters({ role: event.target.value as StaffQuery["role"] })} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="all">Semua Role</option><option value="admin">Super Admin</option><option value="staff">Staff</option></select>
        </div>
        <div><label htmlFor="staff-status-filter" className="mb-1 block text-xs font-medium text-slate-600">Status</label>
          <select id="staff-status-filter" value={query.status} onChange={event => changeFilters({ status: event.target.value as StaffQuery["status"] })} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="all">Semua Status</option><option value="active">Aktif</option><option value="inactive">Tidak Aktif</option></select>
        </div>
        <Button className="h-10 self-end" variant="outline" disabled={!filtered} onClick={() => setQuery(DEFAULT_STAFF_QUERY)}>Reset Filter</Button>
      </div>

      {failed ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6">
        <h3 className="font-sans text-base font-semibold text-red-800">{directory.errorStatus === 403 ? "Akses ditolak" : "Daftar akun gagal dimuat"}</h3>
        <p className="mt-2 text-sm text-red-700">{directory.errorMessage}</p>
        <Button variant="outline" className="mt-4" onClick={() => setRefresh(value => value + 1)}>Coba Lagi</Button>
      </div> : loading ? <div role="status" className="rounded-xl border bg-white p-10 text-center text-sm text-slate-500">Memuat daftar akun…</div> : rows.length === 0 ?
        <div role="status" className="rounded-xl border bg-white p-10 text-center"><h3 className="font-sans text-base font-semibold text-slate-800">{filtered ? "Tidak ada akun yang sesuai filter" : "Belum ada akun yang dapat ditampilkan"}</h3><p className="mt-2 text-sm text-slate-500">{filtered ? "Ubah pencarian atau reset filter untuk melihat daftar kembali." : "Akun yang diizinkan akan muncul di sini."}</p></div> : <>
          {viewerRole === "staff" && <p className="text-sm text-slate-500">Anda dapat mengelola akun Staff. Perubahan role hanya tersedia untuk Super Admin.</p>}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block"><table className="w-full text-left text-sm"><caption className="sr-only">Daftar akun login dan aksesnya</caption><thead className="bg-slate-50 text-slate-600"><tr>{["Username / Email", "Role", "Status", "Aksi"].map(label => <th key={label} scope="col" className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead>
            <tbody>{rows.map(staff => <tr key={staff.id} className="border-t border-slate-100"><th scope="row" className="px-4 py-4"><div className="font-semibold text-slate-900">{staff.username}</div><div className="break-all font-normal text-slate-500">{staff.email || "Email belum tersedia"}</div></th><td className="px-4 py-4"><RoleBadge role={staff.role} /></td><td className="px-4 py-4"><StatusBadge active={staff.is_active} /></td><td className="px-4 py-4">{actions(staff)}</td></tr>)}</tbody>
          </table></div>
          <ul className="m-0 list-none space-y-3 p-0 md:hidden" aria-label="Daftar akun login">{rows.map(staff => <li key={staff.id} className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="break-all font-sans text-base font-semibold text-slate-900">{staff.username}</h3><p className="mt-1 break-all text-sm text-slate-500">{staff.email || "Email belum tersedia"}</p><dl className="my-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="mb-1 text-slate-500">Role</dt><dd><RoleBadge role={staff.role} /></dd></div><div><dt className="mb-1 text-slate-500">Status</dt><dd><StatusBadge active={staff.is_active} /></dd></div></dl>{actions(staff)}</li>)}</ul>
        </>}

      {!loading && !failed && directory.count !== null && directory.count > 0 && <div className="space-y-3 [&_ul]:m-0 [&_ul]:flex-wrap [&_ul]:p-0 [&_li]:mb-0">
        <p className="text-center text-xs text-slate-500">Halaman {directory.currentPage} dari {directory.totalPages} · {directory.count} hasil</p>
        <MyPagination prevUrl={directory.prevUrl} nextUrl={directory.nextUrl} currentPage={directory.currentPage} totalPages={directory.totalPages} onNavigate={direction => setQuery(previous => ({ ...previous, page: typeof direction === "number" ? direction : directory.currentPage + (direction === "next" ? 1 : -1) }))} />
      </div>}
    </section>
  </div>;
}

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Button } from "../../../../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../../components/ui/dialog";
import { useAuthStore } from "../../../../stores/authStore";
import useStaffStore from "../../../../stores/staffStore";
import type { Staff, StaffFailure, StaffInput } from "../../../../types/staff";
import { accountRoleLabel } from "../../../../utils/staffDirectory";
import { accountFailure } from "../../../../utils/staffAccountFlow";
import { accountReportFormats, type AccountReportFormat } from "../../../../utils/reportFormats";

const fieldLabels = { username: "Username", email: "Email", password: "Password" };

export default function AccountForm({ account }: { account?: Staff }) {
  const navigate = useNavigate();
  const role = useAuthStore(state => state.role);
  const saving = useStaffStore(state => state.isSaving);
  const [input, setInput] = useState<StaffInput>({ username: account?.username ?? "", email: account?.email ?? "", password: "", is_active: account?.is_active ?? true, role: account?.role === "admin" ? "admin" : "staff", report_format: account?.report_format ?? null });
  const [failure, setFailure] = useState<StaffFailure | null>(null);
  const [confirmation, setConfirmation] = useState<StaffInput | null>(null);
  const submitLock = useRef(false);
  const mounted = useRef(true);
  const saveButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  if (!role || role === "staff" && account?.role === "admin") {
    return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">Akses ditolak. Anda tidak dapat mengelola akun ini.</div>;
  }

  const updateInput = (values: Partial<StaffInput>) => {
    setInput(previous => ({ ...previous, ...values }));
    setFailure(null);
  };

  const save = async (values: StaffInput) => {
    if (submitLock.current || saving) return;
    submitLock.current = true;
    setFailure(null);
    const payload = { username: values.username, email: values.email, password: values.password, is_active: values.is_active,
      ...(role === "admin" ? { role: values.role, report_format: values.role === "admin" ? null : values.report_format } : {}) };
    try {
      const store = useStaffStore.getState();
      const result = account ? await store.updateData({ ...payload, id: account.id }) : await store.createData(payload);
      if (result.ok && result.sessionUpdated) {
        toast.info("Akses sesi Anda telah diperbarui sesuai data akun terbaru.");
        navigate(useAuthStore.getState().accessToken ? "/admin/dashboard" : "/admin/login", { replace: true });
        return;
      }
      if (!mounted.current) return;
      setConfirmation(null);
      if (!result.ok) {
        setFailure(result);
        return;
      }
      toast.success(account ? "Akun berhasil diperbarui." : "Akun berhasil dibuat.");
      navigate(role === "admin" ? "/admin/staffs/" + result.account.id : "/admin/dashboard", { replace: true });
    } finally {
      submitLock.current = false;
    }
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || submitLock.current) return;
    if (!input.username.trim()) {
      setFailure(accountFailure("Username wajib diisi.", 400, { username: "Username wajib diisi." }));
      return;
    }
    if (!account && !input.password?.trim()) {
      setFailure(accountFailure("Password wajib saat membuat akun.", 400, { password: "Password wajib saat membuat akun." }));
      return;
    }
    const accessChanged = account ? input.is_active !== account.is_active || role === "admin" && (input.role !== account.role || input.report_format !== (account.report_format ?? null)) : input.role === "admin" || !input.is_active;
    if (accessChanged) setConfirmation({ ...input });
    else void save({ ...input });
  };

  return <>
    <form onSubmit={submit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6" aria-busy={saving}>
      {failure && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <p className="font-semibold">{failure.status === 403 ? "Akses ditolak" : "Akun belum berhasil disimpan"}</p>
        <p className="mt-1">{failure.message}</p>
      </div>}
      <fieldset disabled={saving} className="space-y-5">
        <legend className="sr-only">Data akun</legend>
        {(["username", "email", "password"] as const).map(name => <div key={name}>
          <label htmlFor={"account-" + name} className="mb-1.5 block text-sm font-semibold text-slate-700">{fieldLabels[name]}{name === "username" || name === "password" && !account ? " *" : ""}</label>
          <input id={"account-" + name} name={name} type={name === "password" ? "password" : name === "email" ? "email" : "text"}
            autoComplete={name === "password" ? "new-password" : name === "username" ? "username" : "email"}
            required={name === "username" || name === "password" && !account} value={input[name] ?? ""}
            aria-invalid={!!failure?.fieldErrors[name]} aria-describedby={name === "password" ? "password-help" + (failure?.fieldErrors.password ? " error-password" : "") : failure?.fieldErrors[name] ? "error-" + name : undefined}
            onChange={event => updateInput({ [name]: event.target.value })}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-[#7a1f1f] aria-invalid:border-red-500" />
          {name === "password" && <p id="password-help" className="mt-1.5 text-xs text-slate-500">{account ? "Kosongkan untuk mempertahankan password saat ini." : "Password wajib untuk akun baru."}</p>}
          {failure?.fieldErrors[name] && <p id={"error-" + name} className="mt-1.5 text-sm text-red-700">{failure.fieldErrors[name]}</p>}
        </div>)}
        {role === "admin" ? <div>
          <label htmlFor="account-role" className="mb-1.5 block text-sm font-semibold text-slate-700">Role</label>
          <select id="account-role" value={input.role} onChange={event => updateInput({ role: event.target.value as StaffInput["role"] })} aria-invalid={!!failure?.fieldErrors.role} aria-describedby={failure?.fieldErrors.role ? "error-role" : undefined} className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
            <option value="staff">Staff</option><option value="admin">Super Admin</option>
          </select>
          <p className="mt-1.5 text-xs text-slate-500">Super Admin memiliki akses pengelolaan akun, laporan, profit, dan agregat keuangan.</p>
          {failure?.fieldErrors.role && <p id="error-role" className="mt-1.5 text-sm text-red-700">{failure.fieldErrors.role}</p>}
        </div> : <p className="text-sm text-slate-600">Role akun: <strong>Staff</strong>. Perubahan role hanya tersedia untuk Super Admin.</p>}
        <div><label className="flex items-center gap-3 text-sm font-semibold text-slate-700"><input id="account-active" type="checkbox" checked={input.is_active} onChange={event => updateInput({ is_active: event.target.checked })} aria-invalid={!!failure?.fieldErrors.is_active} aria-describedby={failure?.fieldErrors.is_active ? "error-is_active" : undefined} className="size-4 accent-[#7a1f1f]" />Akun aktif</label>
          {failure?.fieldErrors.is_active && <p id="error-is_active" className="mt-1.5 text-sm text-red-700">{failure.fieldErrors.is_active}</p>}
        </div>
        {role === "admin" && input.role === "staff" && <div>
          <label htmlFor="account-report-format" className="mb-1.5 block text-sm font-semibold text-slate-700">Format laporan akun</label>
          <select id="account-report-format" value={input.report_format ?? ""}
            onChange={event => updateInput({ report_format: event.target.value as AccountReportFormat || null })}
            aria-invalid={!!failure?.fieldErrors.report_format} aria-describedby="report-format-help error-report-format"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
            <option value="">Belum ditetapkan</option>
            {Object.entries(accountReportFormats).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <p id="report-format-help" className="mt-1.5 text-xs text-slate-500">Berlaku untuk laporan baru, tanpa mengubah role atau laporan lama. Visa masih menunggu revisi.</p>
          <p id="error-report-format" className="mt-1.5 text-sm text-red-700">{failure?.fieldErrors.report_format}</p>
        </div>}
      </fieldset>
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4"><Button type="button" variant="outline" disabled={saving} onClick={() => navigate("/admin/staffs")}>Batal</Button><Button ref={saveButton} type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan Akun"}</Button></div>
    </form>

    <Dialog open={!!confirmation} onOpenChange={open => { if (!open && !saving) setConfirmation(null); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg" showCloseButton={!saving}
        onEscapeKeyDown={event => { if (saving) event.preventDefault(); }} onInteractOutside={event => { if (saving) event.preventDefault(); }}
        onCloseAutoFocus={event => { event.preventDefault(); saveButton.current?.focus(); }}>
        <DialogHeader><DialogTitle className="font-sans text-lg">Konfirmasi Perubahan Akses</DialogTitle><DialogDescription>Periksa akun target serta dampak akses sebelum menyimpan.</DialogDescription></DialogHeader>
        {confirmation && <div className="space-y-3 text-sm text-slate-700">
          <p>Akun target: <strong>{account?.username || confirmation.username}</strong>{account ? " (#" + account.id + ")" : " (akun baru)"}</p>
          <p>Role baru: <strong>{accountRoleLabel(confirmation.role)}</strong></p>
          <p>Status baru: <strong>{confirmation.is_active ? "Aktif" : "Tidak Aktif"}</strong></p>
          {confirmation.role === "staff" && <p>Format laporan: <strong>{confirmation.report_format ? accountReportFormats[confirmation.report_format] : "Belum ditetapkan"}</strong>. Laporan lama tidak berubah.</p>}
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3">{!confirmation.is_active ? "Akun tidak dapat login setelah dinonaktifkan. Jika ini akun Anda, sesi Anda akan diakhiri." : confirmation.role === "admin" ? "Super Admin dapat mengelola akun dan mengakses laporan, profit, serta agregat keuangan." : "Staff tidak dapat mengubah role atau mengakses laporan, profit, dan agregat keuangan khusus Super Admin. Akses halaman mengikuti izin server."}</p>
          {account?.role === "admin" && (confirmation.role !== "admin" || !confirmation.is_active) && <p className="text-xs text-slate-500">Server dapat menolak perubahan jika akun ini adalah Super Admin aktif terakhir.</p>}
        </div>}
        <DialogFooter><Button type="button" variant="outline" disabled={saving} onClick={() => setConfirmation(null)}>Batal Perubahan</Button><Button type="button" disabled={saving} onClick={() => { if (confirmation) void save(confirmation); }}>{saving ? "Menyimpan…" : "Konfirmasi & Simpan"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}

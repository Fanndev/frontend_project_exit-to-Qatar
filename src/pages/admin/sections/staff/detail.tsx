import AdminLayout from "../../../../layouts/AdminLayout";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "../../../../components/ui/button";
import useStaffStore from "../../../../stores/staffStore";
import { useShallow } from "zustand/shallow";
import api from "../../../../services/axios";
import {
  ArrowLeft,
  Pencil,
  User,
  AtSign,
  ShieldCheck,
  ShieldOff,
  CheckCircle2,
  XCircle,
  Calendar,
  KeyRound,
} from "lucide-react";

// ─── Sub-components ─────────────────────────────────────────────────────────

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
      <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
        {children}
      </h2>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-slate-100 last:border-0">
      <div className="flex items-center gap-2.5 text-gray-500 text-sm">
        <span className="text-[#7a1f1f] shrink-0">{icon}</span>
        {label}
      </div>
      <div className="font-semibold text-gray-900 text-sm text-right">
        {value}
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function StaffDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { staffs, getAllData } = useStaffStore(
    useShallow((state) => ({
      staffs: state.staffs,
      getAllData: state.getAllData,
    })),
  );

  const [staff, setStaff] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);

    // Prefer store data if already loaded
    const found = staffs.find((s: any) => String(s.id) === String(id));
    if (found) {
      setStaff(found);
      setLoading(false);
      return;
    }

    // Fallback: fetch directly from API
    api
      .get(`/v1/accounts/staff/${id}/`)
      .then((res) => setStaff(res.data))
      .catch(() => {
        // Try loading all & searching
        getAllData().then(() => {
          const s = useStaffStore
            .getState()
            .staffs.find((s: any) => String(s.id) === String(id));
          setStaff(s ?? null);
        });
      })
      .finally(() => setLoading(false));
  }, [id]);

  const isAdmin = staff?.role?.toLowerCase() === "admin";
  const isActive = !!staff?.is_active;

  return (
    <AdminLayout>
      <div className="container mx-auto py-8 max-w-3xl">

        {/* ── Header ── */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate("/admin/staffs")}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#7a1f1f] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Daftar Staff
          </button>

          {staff && (
            <Button
              size="sm"
              className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white"
              onClick={() => navigate(`/admin/staffs/form?id=${id}`)}
            >
              <Pencil className="w-4 h-4" />
              Edit Staff
            </Button>
          )}
        </div>

        {/* ── States ── */}
        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
            Memuat data...
          </div>
        ) : !staff ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400 gap-3">
            <User className="w-10 h-10 opacity-30" />
            <p className="text-sm">Data staff tidak ditemukan.</p>
            <Button variant="outline" size="sm" onClick={() => navigate("/admin/staffs")}>
              Kembali ke Daftar
            </Button>
          </div>
        ) : (
          <div className="space-y-5">

            {/* ── Hero Card ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div
                className={`px-6 py-6 ${
                  isAdmin
                    ? "bg-gradient-to-r from-[#7a1f1f] to-[#5a1515]"
                    : "bg-gradient-to-r from-indigo-600 to-indigo-800"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-white/15 flex items-center justify-center text-white text-2xl font-bold uppercase shrink-0">
                      {staff.username?.charAt(0) ?? "?"}
                    </div>
                    <div>
                      <div
                        className={`text-xs font-semibold uppercase tracking-widest mb-0.5 ${
                          isAdmin ? "text-red-200" : "text-indigo-200"
                        }`}
                      >
                        {isAdmin ? "Administrator" : "Staff Operasional"}
                      </div>
                      <h1 className="text-2xl font-bold text-white">
                        {staff.username}
                      </h1>
                      <div className="text-sm text-white/60 mt-0.5">
                        {staff.email}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isActive ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 text-sm font-semibold">
                        <CheckCircle2 className="w-4 h-4" /> Aktif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-400/20 text-red-200 border border-red-400/30 text-sm font-semibold">
                        <XCircle className="w-4 h-4" /> Tidak Aktif
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick stats strip */}
              <div className="grid grid-cols-2 divide-x divide-slate-100">
                <div className="px-5 py-4 text-center">
                  <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-1">
                    Role
                  </div>
                  <div className="text-base font-bold text-gray-900 capitalize">
                    {staff.role ?? "Staff"}
                  </div>
                </div>
                <div className="px-5 py-4 text-center">
                  <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-1">
                    Status Akun
                  </div>
                  <div
                    className={`text-base font-bold ${
                      isActive ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    {isActive ? "Aktif" : "Dinonaktifkan"}
                  </div>
                </div>
              </div>
            </div>

            {/* ── Info Detail ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <SectionTitle>Informasi Akun</SectionTitle>

              <InfoRow
                icon={<User className="w-4 h-4" />}
                label="Username"
                value={staff.username}
              />
              <InfoRow
                icon={<AtSign className="w-4 h-4" />}
                label="Email"
                value={
                  <a
                    href={`mailto:${staff.email}`}
                    className="text-[#7a1f1f] hover:underline"
                  >
                    {staff.email}
                  </a>
                }
              />
              <InfoRow
                icon={
                  isAdmin ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )
                }
                label="Role"
                value={
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      isAdmin
                        ? "bg-[#7a1f1f]/10 text-[#7a1f1f] border border-[#7a1f1f]/20"
                        : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                    }`}
                  >
                    {isAdmin ? (
                      <ShieldCheck className="w-3 h-3" />
                    ) : (
                      <User className="w-3 h-3" />
                    )}
                    {staff.role
                      ? staff.role.charAt(0).toUpperCase() + staff.role.slice(1)
                      : "Staff"}
                  </span>
                }
              />
              <InfoRow
                icon={
                  isActive ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <ShieldOff className="w-4 h-4" />
                  )
                }
                label="Status Keaktifan"
                value={
                  isActive ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Aktif
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      Tidak Aktif
                    </span>
                  )
                }
              />
              {staff.id && (
                <InfoRow
                  icon={<Calendar className="w-4 h-4" />}
                  label="ID Staff"
                  value={
                    <span className="font-mono text-gray-500 text-xs bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
                      #{staff.id}
                    </span>
                  }
                />
              )}
            </div>

            {/* ── Role Description ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <SectionTitle>Hak Akses</SectionTitle>
              {isAdmin ? (
                <div className="flex items-start gap-3 p-4 bg-[#7a1f1f]/5 border border-[#7a1f1f]/15 rounded-xl">
                  <ShieldCheck className="w-5 h-5 text-[#7a1f1f] mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-[#7a1f1f] text-sm mb-0.5">
                      Administrator
                    </div>
                    <div className="text-xs text-gray-500">
                      Memiliki akses penuh ke semua fitur: manajemen jamaah,
                      bus, paket, invoice, pembayaran, dan staf.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
                  <User className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-indigo-700 text-sm mb-0.5">
                      Staff Operasional
                    </div>
                    <div className="text-xs text-gray-500">
                      Memiliki akses operasional terbatas seperti melihat dan
                      memperbarui data jamaah sesuai tugasnya.
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ── Footer Actions ── */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Button
                variant="outline"
                className="flex-1 gap-2"
                onClick={() => navigate("/admin/staffs")}
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Daftar Staff
              </Button>
              <Button
                className="flex-1 gap-2 bg-[#7a1f1f] hover:bg-[#651818] text-white"
                onClick={() => navigate(`/admin/staffs/form?id=${id}`)}
              >
                <Pencil className="w-4 h-4" />
                Edit Staff
              </Button>
            </div>

          </div>
        )}
      </div>
    </AdminLayout>
  );
}

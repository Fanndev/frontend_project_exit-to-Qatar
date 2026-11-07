import AdminLayout from "../../../../layouts/AdminLayout";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../../../../services/axios";
import { Button } from "../../../../components/ui/button";
import {
  ArrowLeft,
  Pencil,
  Bus,
  Users,
  Hash,
  MessageSquare,
  ExternalLink,
  Activity,
  UserCheck,
  Luggage,
  Phone,
  CheckCircle2,
  XCircle,
} from "lucide-react";

// ─── Sub-components 

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
      <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">{children}</h2>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-slate-100 last:border-0">
      <div className="flex items-center gap-2.5 text-gray-500 text-sm">
        <span className="text-[#7a1f1f] shrink-0">{icon}</span>
        {label}
      </div>
      <div className="font-semibold text-gray-900 text-sm text-right">{value}</div>
    </div>
  );
}

// ─── Capacity Ring

function CapacityRing({ current, capacity }: { current: number; capacity: number }) {
  const pct = Math.min(Math.round((current / capacity) * 100), 100);
  const isFull = pct >= 100;
  const color = isFull ? "#ef4444" : pct >= 80 ? "#f59e0b" : "#10b981";
  const r = 38, circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-24 h-24">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f5f9" strokeWidth="10" />
          <circle
            cx="50" cy="50" r={r} fill="none"
            stroke={color} strokeWidth="10"
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dasharray 0.6s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-gray-900">{pct}%</span>
        </div>
      </div>
      <div className="text-center">
        <div className="text-sm font-semibold text-gray-800">{current} / {capacity}</div>
        <div className="text-xs text-gray-400">jamaah</div>
      </div>
    </div>
  );
}

// ─── Page

export default function BusDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [bus, setBus] = useState<any>(null);
  const [jamaahList, setJamaahList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get(`/v1/bus/${id}`)
      .then((res) => {
        setBus(res.data);
      })
      .catch(() => setBus(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (bus?.package) {
      api.get(`/v1/jamaah/?bus=${id}&page=${page}&page_size=50`)
        .then((r) => {
          const data = r.data?.data ?? r.data?.results ?? [];
          setJamaahList(Array.isArray(data) ? data : []);
          const pagination = r.data?.pagination || {};
          setHasNext(!!(pagination.next || r.data?.next));
          setHasPrev(!!(pagination.previous || r.data?.previous));
        })
        .catch(() => {
          setJamaahList([]);
          setHasNext(false);
          setHasPrev(false);
        });
    }
  }, [id, bus?.package, page]);

  const isActive = bus?.status === "active";
  const current = bus?.current_count ?? 0;
  const capacity = bus?.capacity ?? 34;

  return (
    <AdminLayout>
      <div className="container mx-auto py-8 max-w-5xl">

        {/* ── Header ── */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate("/admin/buses")}
            className="flex items-center gap-1.5 text-sm text-white hover:text-[#7a1f1f] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Daftar Bus
          </button>

          <Button
            size="sm"
            className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white"
            onClick={() => navigate(`/admin/buses/form?id=${id}`)}
          >
            <Pencil className="w-4 h-4" />
            Edit Bus
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Memuat data...</div>
        ) : !bus ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Data tidak ditemukan.</div>
        ) : (
          <div className="space-y-6">

            {/* ── Hero Card ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-700 to-indigo-900 px-6 py-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="text-indigo-200 text-xs font-semibold uppercase tracking-widest mb-1">
                      {bus.package_name || "Nama Paket"}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                        <Bus className="w-6 h-6 text-white" />
                      </div>
                      <h1 className="text-2xl md:text-3xl font-bold text-white">
                        Bus {bus.bus_number}
                      </h1>
                    </div>
                  </div>
                  <div className="shrink-0">
                    {isActive ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 text-sm font-semibold">
                        <CheckCircle2 className="w-4 h-4" /> Aktif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-400/20 text-red-200 border border-red-400/30 text-sm font-semibold">
                        <XCircle className="w-4 h-4" /> Dibatalkan
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 divide-x divide-slate-100">
                {[
                  { label: "Kapasitas", value: `${capacity} Kursi` },
                  { label: "Terisi", value: `${current} Orang` },
                  { label: "Sisa", value: `${Math.max(capacity - current, 0)} Kursi` },
                ].map((s) => (
                  <div key={s.label} className="px-5 py-4 text-center">
                    <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-1">{s.label}</div>
                    <div className="text-base font-bold text-gray-900">{s.value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Main Grid ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* Left col: Capacity visual + info */}
              <div className="lg:col-span-1 space-y-4">
                {/* Capacity ring */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col items-center gap-4">
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">Kapasitas Terisi</div>
                  <CapacityRing current={current} capacity={capacity} />
                  <div className={`w-full text-center py-2 rounded-lg text-sm font-semibold ${bus.is_full ? "bg-red-50 text-red-600 border border-red-200" : "bg-emerald-50 text-emerald-600 border border-emerald-200"}`}>
                    {bus.is_full ? "Bus Penuh" : "Kursi Tersedia"}
                  </div>
                </div>

                {/* Info rows */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <InfoRow icon={<Hash className="w-4 h-4" />} label="Nomor Bus" value={`Bus ${bus.bus_number}`} />
                  <InfoRow icon={<UserCheck className="w-4 h-4" />} label="Koordinator / Sopir" value={bus.coordinator_name || "Belum ditentukan"} />
                  <InfoRow icon={<Users className="w-4 h-4" />} label="Kapasitas" value={`${capacity} kursi`} />
                  <InfoRow icon={<UserCheck className="w-4 h-4" />} label="Terisi" value={`${current} orang`} />
                  <InfoRow
                    icon={<Activity className="w-4 h-4" />}
                    label="Status"
                    value={
                      isActive
                        ? <span className="text-emerald-600 font-semibold">Aktif</span>
                        : <span className="text-red-500 font-semibold">Dibatalkan</span>
                    }
                  />
                </div>
              </div>

              {/* Right col: Package + WA + Jamaah list */}
              <div className="lg:col-span-2 space-y-4">

                {/* Paket info */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <SectionTitle>Paket Terkait</SectionTitle>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-[#7a1f1f]/10 flex items-center justify-center shrink-0">
                        <Luggage className="w-5 h-5 text-[#7a1f1f]" />
                      </div>
                      <div>
                        <div className="font-semibold text-gray-800">{bus.package_name || "—"}</div>
                        <div className="text-xs text-gray-400">Paket perjalanan bus ini</div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="gap-1.5 shrink-0"
                      onClick={() => navigate(`/admin/buses?package=${bus.package}&packageName=${encodeURIComponent(bus.package_name ?? "")}`)}
                    >
                      <Bus className="w-4 h-4 text-indigo-500" />
                      Semua Bus Paket Ini
                    </Button>
                  </div>
                </div>


                {/* Jamaah list */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
                    <SectionTitle>Daftar Jamaah di Bus Ini</SectionTitle>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 font-medium">{bus?.current_count ?? jamaahList.length} jamaah</span>
                      {jamaahList.length > 0 && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          ✓ {jamaahList.filter((j: any) => j.departure_confirmation === "confirmed" || Boolean(j.departure_confirmed_at)).length} Siap Berangkat
                        </span>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs gap-1.5 h-8 text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200"
                        onClick={() => navigate(`/admin/customers?package=${bus.package}&packageName=${encodeURIComponent(bus.package_name ?? "")}&bus=${bus.id}&busNumber=${bus.bus_number}`)}
                      >
                        <Users className="w-3.5 h-3.5" />
                        Kelola di Jamaah
                      </Button>
                    </div>
                  </div>

                  {jamaahList.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                      <Users className="w-8 h-8 mb-2 opacity-40" />
                      <p className="text-sm">Belum ada jamaah terdaftar di bus ini</p>
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto">
                        {jamaahList.map((j: any, i: number) => {
                          const rowNumber = (page - 1) * 50 + (i + 1);
                          const isConfirmed = j.departure_confirmation === "confirmed" || Boolean(j.departure_confirmed_at);
                          const isUnable = j.departure_confirmation === "unable";
                          
                          // Label Status Siap Berangkat
                          let statusBadge = (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Belum Siap
                            </span>
                          );
                          if (isConfirmed) {
                            statusBadge = (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Siap Berangkat
                              </span>
                            );
                          } else if (isUnable) {
                            statusBadge = (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                                Batal Berangkat
                              </span>
                            );
                          }

                          return (
                            <div key={j.id ?? i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50 transition-colors">
                              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                                {/* Nomor Urut Bulatan */}
                                <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 text-xs font-black shrink-0 border border-slate-200">
                                  {rowNumber}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-black text-gray-800 tracking-tight">{j.full_name}</span>
                                    <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full capitalize">
                                      {j.gender === "male" ? "Laki-laki" : j.gender === "female" ? "Perempuan" : "—"}
                                    </span>
                                    {statusBadge}
                                  </div>
                                  
                                  {/* Info Detail Paket & Varian */}
                                  <p className="text-[11px] text-gray-500 font-medium mt-1">
                                    <span className="font-bold text-[#8B1E3F]">{j.package_name || "Tanpa Paket"}</span>
                                    {j.variant_name && <span className="text-gray-400"> • {j.variant_name}</span>}
                                  </p>

                                  <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5">
                                    {j.seat_number && <span className="font-semibold text-gray-600 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">Kursi {j.seat_number}</span>}
                                    {j.phone && (
                                      <span className="flex items-center gap-1">
                                        <Phone className="w-3 h-3" />{j.phone}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center justify-end sm:justify-start shrink-0">
                                <span
                                  role="button"
                                  onClick={() => navigate(`/admin/customers/${j.id}`)}
                                  className="text-xs text-[#8B1E3F] font-black hover:underline cursor-pointer bg-transparent border-none outline-none hover:text-rose-900"
                                >
                                  Detail
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {(hasPrev || hasNext) && (
                        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between bg-slate-50">
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-xs h-8 text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200"
                            disabled={!hasPrev}
                            onClick={() => setPage((p) => p - 1)}
                          >
                            Sebelumnya
                          </Button>
                          <span className="text-xs text-gray-500 font-medium">Halaman {page}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-xs h-8 text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200"
                            disabled={!hasNext}
                            onClick={() => setPage((p) => p + 1)}
                          >
                            Selanjutnya
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>

              </div>
            </div>

            {/* ── Footer actions ── */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                className="flex-1 gap-2"
                onClick={() => navigate("/admin/buses")}
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Daftar Bus
              </Button>
              <Button
                className="flex-1 gap-2 bg-[#7a1f1f] hover:bg-[#651818] text-white"
                onClick={() => navigate(`/admin/buses/form?id=${id}`)}
              >
                <Pencil className="w-4 h-4" />
                Edit Bus
              </Button>
            </div>

          </div>
        )}
      </div>
    </AdminLayout>
  );
}

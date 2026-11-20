import { useNavigate, useSearchParams } from "react-router-dom";
import { useShallow } from "zustand/shallow";
import { useEffect, useState, useMemo } from "react";
import { toast } from "react-toastify";
import {
  Bus,
  ChevronLeft,
  Package,
  Users,
  Link2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ChevronDown,
} from "lucide-react";
import useBusStore from "../../../../stores/busStore";
import useServiceStore from "../../../../stores/serviceStore";
import api from "../../../../services/axios";

export default function BusForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");
  const preselectedPackageId = searchParams.get("package") ?? "";
  const preselectedPackageName = searchParams.get("packageName")
    ? decodeURIComponent(searchParams.get("packageName")!)
    : "";

  const { isLoading, createData, updateData } = useBusStore(
    useShallow((state) => ({
      isLoading: state.isLoading,
      createData: state.createData,
      updateData: state.updateData,
    }))
  );

  const { services, getAllServices } = useServiceStore(
    useShallow((state) => ({
      services: state.services,
      getAllServices: state.getAllData,
    }))
  );

  // ── Form state ──
  const [packageId, setPackageId] = useState(preselectedPackageId);
  const [busNumber, setBusNumber] = useState("");
  const [capacity, setCapacity] = useState("");
  const [coordinatorName, setCoordinatorName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [packageDropdownOpen, setPackageDropdownOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active packages only
  const activeServices = useMemo(
    () =>
      services.filter((s) => {
        const now = new Date();
        const dep = new Date(s.departure_date);
        return dep > now && s.is_active;
      }),
    [services]
  );

  const selectedPackage = useMemo(
    () => activeServices.find((s) => s.id.toString() === packageId) ?? null,
    [activeServices, packageId]
  );

  // Load services + load existing bus if editing
  useEffect(() => {
    getAllServices();
    if (id) {
      api.get(`/v1/bus/${id}/`).then(res => {
        const data = res.data?.data || res.data;
        setPackageId(data.package?.toString() ?? data.package_id?.toString() ?? "");
        setBusNumber(data.bus_number?.toString() ?? "");
        setCapacity(data.capacity?.toString() ?? "");
        setCoordinatorName(data.coordinator_name ?? "");
      }).catch(err => {
        console.error(err);
        toast.error("Gagal memuat data bus.");
      });
    }
  }, [id, getAllServices]);

  // ── Validation ──
  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!packageId) newErrors.package = "Paket wajib dipilih.";
    if (busNumber) {
      const num = parseInt(busNumber, 10);
      if (isNaN(num) || num < 1) {
        newErrors.busNumber = "Nomor bus harus lebih dari 0.";
      }
    }
    if (!capacity) {
      newErrors.capacity = "Kapasitas wajib diisi.";
    } else {
      const num = parseInt(capacity, 10);
      if (isNaN(num) || num < 20 || num > 60) {
        newErrors.capacity = "Kapasitas harus 20 sampai 60 kursi.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ── Submit ──
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const payload: any = {
        package: packageId,
        bus_number: busNumber ? parseInt(busNumber, 10) : undefined,
        capacity: parseInt(capacity, 10),
        coordinator_name: coordinatorName.trim(),
      };
      if (id) {
        await updateData({ ...payload, id });
        toast.success("Bus berhasil diperbarui.");
      } else {
        await createData(payload);
        toast.success("Bus berhasil ditambahkan.");
      }
      navigate(-1);
    } catch {
      toast.error("Gagal menyimpan data bus.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEdit = !!id;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* ── Back button ── */}
        <button
          onClick={() => navigate(-1)}
          className="flex min-h-11 items-center gap-2 text-sm font-medium text-[#7a1f1f] hover:text-[#631818] transition-colors mb-6 group"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Kembali ke daftar bus
        </button>

        {/* ── Card ── */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
          {/* Header */}
          <div
            className="relative px-8 pt-8 pb-10"
            style={{ background: "linear-gradient(135deg, #7a1f1f 0%, #9a2828 100%)" }}
          >
            <div
              className="absolute inset-0 opacity-10"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)",
                backgroundSize: "40px 40px",
              }}
            />
            <div className="relative flex items-center gap-4">
              <div
                className="h-14 w-14 rounded-2xl flex items-center justify-center border shadow-inner"
                style={{ background: "rgba(255,255,255,0.15)", borderColor: "rgba(255,255,255,0.2)" }}
              >
                <Bus className="w-7 h-7 text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest mb-0.5" style={{ color: "rgba(255,255,255,0.7)" }}>
                  Manajemen Bus
                </p>
                <h1 className="text-2xl font-bold text-white">
                  {isEdit ? "Edit Data Bus" : "Tambah Bus Baru"}
                </h1>
              </div>
            </div>
          </div>

          {/* Context badge if from package filter */}
          {!isEdit && preselectedPackageId && (
            <div className="mx-6 -mt-5 mb-2">
              <div className="flex items-center gap-2.5 px-4 py-3 bg-indigo-50 border border-indigo-200 rounded-2xl shadow-sm">
                <Package className="w-4 h-4 text-indigo-600 shrink-0" />
                <p className="text-sm text-indigo-700">
                  Bus akan ditambahkan untuk paket{" "}
                  <span className="font-bold">{preselectedPackageName || `ID ${preselectedPackageId}`}</span>
                </p>
              </div>
            </div>
          )}

          {/* ── Form ── */}
          <form onSubmit={handleSubmit} className="px-8 py-8 space-y-6">
            {/* Package selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">
                Paket Perjalanan <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPackageDropdownOpen((v) => !v)}
                  className={[
                    "w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border-2 text-left transition-all",
                    errors.package
                      ? "border-rose-300 bg-rose-50"
                      : packageId
                        ? "border-[#7a1f1f]/30 bg-rose-50/[0.03]"
                        : "border-slate-200 bg-slate-50 hover:border-[#7a1f1f]/40 hover:bg-white",
                  ].join(" ")}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${packageId ? "bg-rose-100" : "bg-slate-100"
                        }`}
                    >
                      <Package
                        className={`w-4 h-4 ${packageId ? "text-[#7a1f1f]" : "text-slate-400"}`}
                      />
                    </div>
                    <span
                      className={`text-sm font-medium truncate ${packageId ? "text-slate-800" : "text-slate-400"
                        }`}
                    >
                      {selectedPackage ? selectedPackage.name : "Pilih paket perjalanan..."}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${packageDropdownOpen ? "rotate-180" : ""
                      }`}
                  />
                </button>

                {packageDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setPackageDropdownOpen(false)} />
                    <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 max-h-60 overflow-y-auto">
                      {activeServices.length === 0 ? (
                        <div className="px-4 py-6 text-center">
                          <p className="text-sm text-slate-400">Tidak ada paket aktif tersedia</p>
                        </div>
                      ) : (
                        activeServices.map((s) => (
                          <div
                            key={s.id}
                            role="button"
                            onClick={() => {
                              setPackageId(s.id.toString());
                              setPackageDropdownOpen(false);
                              setErrors((prev) => ({ ...prev, package: "" }));
                            }}
                            className={[
                              "w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-rose-50/20 transition-colors cursor-pointer",
                              s.id.toString() === packageId ? "bg-rose-50/30" : "bg-white",
                            ].join(" ")}
                          >
                            <div
                              className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${s.id.toString() === packageId ? "bg-rose-100 text-[#7a1f1f]" : "bg-slate-100"
                                }`}
                            >
                              <Package
                                className={`w-3.5 h-3.5 ${s.id.toString() === packageId ? "text-[#7a1f1f]" : "text-slate-400"
                                  }`}
                              />
                            </div>
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-semibold truncate ${s.id.toString() === packageId ? "text-[#7a1f1f]" : "text-slate-700"
                                  }`}
                              >
                                {s.name}
                              </p>
                              <p className="text-xs text-slate-400">
                                Keberangkatan:{" "}
                                {new Date(s.departure_date).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                                })}
                              </p>
                            </div>
                            {s.id.toString() === packageId && (
                              <CheckCircle2 className="w-4 h-4 text-[#7a1f1f] ml-auto shrink-0" />
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </>
                )}
              </div>
              {errors.package && (
                <p className="flex items-center gap-1.5 text-xs text-rose-600 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.package}
                </p>
              )}
            </div>

            {/* Bus Number */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">
                Nomor Bus <span className="text-slate-300 normal-case font-normal">(Auto-generated jika dikosongkan)</span>
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2">
                  <Bus
                    className={`w-4 h-4 ${errors.busNumber ? "text-rose-400" : "text-slate-400"}`}
                  />
                </div>
                <input
                  type="number"
                  min={1}
                  placeholder="Contoh: 1"
                  value={busNumber}
                  onChange={(e) => {
                    setBusNumber(e.target.value);
                    setErrors((prev) => ({ ...prev, busNumber: "" }));
                  }}
                  className={[
                    "w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 text-sm font-medium bg-slate-50 outline-none transition-all",
                    errors.busNumber
                      ? "border-rose-300 bg-rose-50 text-rose-700 focus:border-rose-400"
                      : "border-slate-200 text-slate-800 focus:border-indigo-400 focus:bg-white",
                  ].join(" ")}
                />
              </div>
              {errors.busNumber ? (
                <p className="flex items-center gap-1.5 text-xs text-rose-600 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.busNumber}
                </p>
              ) : (
                <p className="text-xs text-slate-400">
                  Masukkan nomor urut bus. Jika dikosongkan saat tambah baru, sistem akan otomatis menggunakan nomor urut berikutnya.
                </p>
              )}
            </div>

            {/* Capacity */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">
                Kapasitas Penumpang <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2">
                  <Users
                    className={`w-4 h-4 ${errors.capacity ? "text-rose-400" : "text-slate-400"}`}
                  />
                </div>
                <input
                  type="number"
                  min={20}
                  max={60}
                  placeholder="Contoh: 30"
                  value={capacity}
                  onChange={(e) => {
                    setCapacity(e.target.value);
                    setErrors((prev) => ({ ...prev, capacity: "" }));
                  }}
                  className={[
                    "w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 text-sm font-medium bg-slate-50 outline-none transition-all",
                    errors.capacity
                      ? "border-rose-300 bg-rose-50 text-rose-700 focus:border-rose-400"
                      : "border-slate-200 text-slate-800 focus:border-indigo-400 focus:bg-white",
                  ].join(" ")}
                />
              </div>
              {/* Capacity guide bar */}
              {capacity && !errors.capacity && (
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-bold text-slate-400">{capacity} kursi</span>
                </div>
              )}
              {errors.capacity ? (
                <p className="flex items-center gap-1.5 text-xs text-rose-600 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {errors.capacity}
                </p>
              ) : (
                <p className="text-xs text-slate-400">
                  Masukkan jumlah kapasitas penumpang.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="bus-coordinator-name" className="block text-xs font-bold uppercase tracking-widest text-slate-500">Nama Koordinator Bus / Sopir</label>
              <input id="bus-coordinator-name" type="text" maxLength={120} value={coordinatorName} onChange={(event) => setCoordinatorName(event.target.value)} placeholder="Nama petugas yang bertanggung jawab" className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-medium text-slate-800 outline-none focus:border-[#7a1f1f] focus:bg-white" />
              <p className="text-xs text-slate-500">Nama ini akan tampil pada informasi armada untuk jamaah. Kosongkan jika belum ditentukan.</p>
            </div>

            {/* ── Actions ── */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="flex-1 py-3.5 rounded-2xl border-2 border-slate-200 text-sm font-bold text-slate-600 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-[0.98]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isLoading}
                className="flex-1 py-3.5 rounded-2xl text-sm font-bold text-white shadow-lg transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{
                  background: isSubmitting || isLoading
                    ? "#aaa"
                    : "linear-gradient(135deg, #7a1f1f 0%, #9a2828 100%)",
                  boxShadow: "0 8px 24px rgba(122,31,31,0.25)",
                }}
              >
                {isSubmitting || isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Bus className="w-4 h-4" />
                    {isEdit ? "Simpan Perubahan" : "Tambah Bus"}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

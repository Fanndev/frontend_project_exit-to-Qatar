import React, { useState, useEffect, useRef } from "react";
import api from "../../../../services/axios";
import { toast } from "react-toastify";

interface BulkPindahKursiModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: any[];
  onSuccess: () => void;
}

export default function BulkPindahKursiModal({
  isOpen,
  onClose,
  items,
  onSuccess
}: BulkPindahKursiModalProps) {
  const [buses, setBuses] = useState<any[]>([]);
  const [selectedBusId, setSelectedBusId] = useState<number | "">("");
  const [method, setMethod] = useState<"auto" | "manual">("auto");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && items.length > 0) {
      // Validate that all items are from the same package
      const packageIds = new Set(items.map(item => item.package?.id || item.package_id).filter(Boolean));
      
      // Validate pending payments
      const pendingPayItems = items.filter(item => {
        const payStatus = item.invoice?.status ?? item.invoice_status;
        return payStatus === "pending";
      });

      if (pendingPayItems.length > 0) {
        const names = pendingPayItems.map(j => j.full_name).join(", ");
        setValidationError(`Beberapa jamaah memiliki status pembayaran Pending dan tidak dapat dimasukkan ke dalam bus: ${names}`);
      } else if (packageIds.size > 1) {
        setValidationError("Semua jamaah yang dipilih harus berada dalam paket yang sama.");
      } else if (packageIds.size === 1) {
        setValidationError(null);
        fetchBuses(Number(Array.from(packageIds)[0]));
      } else {
        setValidationError("Tidak dapat mengidentifikasi paket keberangkatan jamaah.");
      }
      setSelectedBusId("");
      setMethod("auto");
    }
  }, [isOpen, items]);

  const fetchBuses = async (packageId: number) => {
    setLoading(true);
    try {
      const res = await api.get(`/v1/bus/`, {
        params: {
          package: packageId,
          is_active: "true",
          page_size: 100
        }
      });
      const data = res.data.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setBuses(data);
    } catch (err: any) {
      toast.error("Gagal memuat daftar bus");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (method === "auto") {
        const ids = items.map(item => item.id);
        const res = await api.post("/v1/jamaah/bulk-assign-bus/", { ids });
        const { success, errors } = res.data;
        if (errors && errors.length > 0) {
          const errMsgs = errors.map((e: any) => `${e.name}: ${e.reason}`).join("\n• ");
          toast.warn(`${success.length} berhasil ditugaskan bus. ${errors.length} gagal:\n• ${errMsgs}`, { autoClose: 8000 });
        } else {
          toast.success(`Semua ${success.length} jamaah berhasil ditugaskan ke bus yang tersedia!`);
        }
      } else {
        if (!selectedBusId) {
          toast.error("Pilih bus tujuan terlebih dahulu");
          setSubmitting(false);
          return;
        }
        
        // Validasi sisa kapasitas
        const targetBus = buses.find(b => b.id === Number(selectedBusId));
        if (targetBus) {
          const sisaCapacity = targetBus.capacity - (targetBus.current_count ?? 0);
          if (sisaCapacity < items.length) {
            toast.error(`Kapasitas bus tidak cukup. Sisa kursi: ${sisaCapacity}, Jamaah dipindah: ${items.length}`);
            setSubmitting(false);
            return;
          }
        }

        const payload = items.map(item => ({
          id: item.id,
          bus: Number(selectedBusId)
        }));

        const res = await api.patch(`/v1/jamaah/bulk-update/`, payload);
        toast.success(res.data?.message || "Berhasil menetapkan bus secara massal!");
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal memproses penugasan bus massal");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box w-11/12 max-w-2xl rounded-2xl p-6 border border-slate-100 shadow-2xl">
        <h3 className="font-bold text-lg text-slate-800 mb-4">Assign / Pindah Bus Massal</h3>
        
        {validationError ? (
          <div className="alert alert-error rounded-xl text-sm">
            {validationError}
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-slate-600 leading-relaxed">
              Anda akan memproses penugasan bus untuk <span className="font-bold text-[#7a1f1f]">{items.length} jamaah</span> terpilih.
            </p>

            {/* Metode Selection */}
            <div className="mb-6">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2.5">
                Metode Penugasan Bus
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMethod("auto")}
                  className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    method === "auto"
                      ? "border-[#7a1f1f] bg-[#7a1f1f]/5 ring-2 ring-[#7a1f1f]/10"
                      : "border-slate-200 bg-white hover:bg-slate-50/50"
                  }`}
                >
                  <span className="font-bold text-sm text-slate-800">Otomatis (Auto-Assign)</span>
                  <span className="text-xs text-slate-500 mt-1">
                    Sistem akan otomatis mencarikan dan mengisi kursi kosong pada bus yang aktif.
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("manual")}
                  className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    method === "manual"
                      ? "border-[#7a1f1f] bg-[#7a1f1f]/5 ring-2 ring-[#7a1f1f]/10"
                      : "border-slate-200 bg-white hover:bg-slate-50/50"
                  }`}
                >
                  <span className="font-bold text-sm text-slate-800">Pilih Bus Manual</span>
                  <span className="text-xs text-slate-500 mt-1">
                    Tentukan secara spesifik bus tujuan yang diinginkan untuk seluruh jemaah ini.
                  </span>
                </button>
              </div>
            </div>

            {method === "manual" && (
              <div className="form-control mb-5 animate-in fade-in slide-in-from-top-2 duration-200">
                <label className="label">
                  <span className="label-text font-semibold text-slate-700">Pilih Bus Tujuan</span>
                </label>
                <select
                  className="select select-bordered w-full rounded-xl"
                  value={selectedBusId}
                  onChange={(e) => setSelectedBusId(Number(e.target.value))}
                  disabled={loading}
                >
                  <option value="" disabled>-- Pilih Bus --</option>
                  {buses.map((bus) => {
                    const sisaCapacity = bus.capacity - (bus.current_count ?? 0);
                    const isInsufficient = sisaCapacity < items.length;
                    return (
                      <option key={bus.id} value={bus.id} disabled={isInsufficient}>
                        Bus {bus.bus_number} (Sisa Kursi: {sisaCapacity}) 
                        {isInsufficient ? " - Kapasitas Tidak Cukup" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
            
            {method === "manual" && selectedBusId !== "" && (
              <div className="mt-4 p-4 bg-info/10 text-info rounded-xl font-semibold text-center text-xs">
                Jamaah akan dipindahkan ke Bus {buses.find(b => b.id === Number(selectedBusId))?.bus_number} tanpa nomor kursi spesifik. Anda dapat mengatur kursinya nanti di dalam Seat Map.
              </div>
            )}
          </>
        )}

        <div className="modal-action border-t pt-4">
          <button className="btn rounded-xl" onClick={onClose} disabled={submitting}>
            Tutup
          </button>
          {!validationError && (
            <button
              className="btn bg-[#7a1f1f] hover:bg-[#631818] text-white rounded-xl"
              onClick={handleSubmit}
              disabled={(method === "manual" && !selectedBusId) || submitting}
            >
              {submitting ? <span className="loading loading-spinner"></span> : "Konfirmasi Penugasan"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

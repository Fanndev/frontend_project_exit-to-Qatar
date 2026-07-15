import React, { useState, useEffect } from "react";
import api from "../../../../services/axios";
import SeatMap from "../../../../components/SeatMap";
import { toast } from "react-toastify";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";

interface PindahKursiModalProps {
  isOpen: boolean;
  onClose: () => void;
  jamaahId: number;
  jamaahName: string;
  packageId: number;
  currentBusId: number | null;
  currentSeatNumber: number | null;
  onSuccess: () => void;
}

export default function PindahKursiModal({
  isOpen,
  onClose,
  jamaahId,
  jamaahName,
  packageId,
  currentBusId,
  currentSeatNumber,
  onSuccess
}: PindahKursiModalProps) {
  const [buses, setBuses] = useState<any[]>([]);
  const [selectedBusId, setSelectedBusId] = useState<number | "">("");
  const [selectedSeat, setSelectedSeat] = useState<number | null>(null);
  const [occupiedJamaah, setOccupiedJamaah] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showSwapConfirm, setShowSwapConfirm] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchBuses();
      setSelectedBusId(currentBusId || "");
      setSelectedSeat(null);
      setOccupiedJamaah(null);
    }
  }, [isOpen, packageId, currentBusId]);

  const fetchBuses = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/v1/bus/`, {
        params: {
          package: packageId,
          status: "active",
          page_size: 100
        }
      });
      setBuses(res.data?.data ?? res.data?.results ?? (Array.isArray(res.data) ? res.data : []));
    } catch (err: any) {
      toast.error("Gagal memuat daftar bus");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedBusId || !selectedSeat) {
      toast.error("Pilih bus dan kursi terlebih dahulu");
      return;
    }
    
    if (occupiedJamaah && !showSwapConfirm) {
        setShowSwapConfirm(true);
        return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        bus_id: Number(selectedBusId),
        seat_number: selectedSeat
      };
      if (occupiedJamaah) {
        payload.swap_with_jamaah_id = occupiedJamaah.jamaah_id;
      }
      await api.patch(`/v1/jamaah/${jamaahId}/pindah-bus/`, payload);
      toast.success(occupiedJamaah ? "Berhasil menukar kursi" : "Berhasil pindah kursi");
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal memindahkan/menukar kursi");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        className="sm:max-w-[720px] max-h-[90vh] overflow-y-auto rounded-2xl"
        onPointerDownOutside={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            Pindah Kursi - {jamaahName}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">Pilih Bus Tujuan</span>
            </label>
            <select
              className="select select-bordered w-full rounded-xl"
              value={selectedBusId}
              onChange={(e) => {
                setSelectedBusId(Number(e.target.value));
                setSelectedSeat(null);
                setOccupiedJamaah(null);
              }}
              disabled={loading}
            >
              <option value="" disabled>-- Pilih Bus --</option>
              {buses.map((bus) => (
                <option key={bus.id} value={bus.id}>
                  Bus {bus.bus_number} (Sisa Kursi: {bus.sisa_capacity})
                </option>
              ))}
            </select>
          </div>

          {selectedBusId !== "" && (
            <div className="mt-2">
              <SeatMap
                busId={Number(selectedBusId)}
                onSeatSelect={(seatNumber, occupied) => {
                    setSelectedSeat(seatNumber);
                    setOccupiedJamaah(occupied || null);
                }}
                selectedSeat={selectedSeat}
                currentSeat={Number(selectedBusId) === currentBusId ? currentSeatNumber : null}
              />
            </div>
          )}

          {selectedSeat && !occupiedJamaah && (
            <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl font-semibold text-center border border-emerald-100 text-sm">
              Anda akan memindahkan {jamaahName} ke Bus {buses.find(b => b.id === Number(selectedBusId))?.bus_number} - Kursi {selectedSeat}
            </div>
          )}

          {selectedSeat && occupiedJamaah && (
            <div className="p-4 bg-amber-50 text-amber-800 rounded-xl font-semibold text-center border border-amber-200 text-sm">
              ⚠️ PERHATIAN: Kursi {selectedSeat} sudah terisi oleh {occupiedJamaah.jamaah_name}.<br/>
              Jika dilanjutkan, {jamaahName} akan bertukar kursi (SWAP) dengan {occupiedJamaah.jamaah_name}.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Batal
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={loading || submitting || !selectedBusId || !selectedSeat || showSwapConfirm}
            >
              {submitting ? "Menyimpan..." : "Simpan Pindah Kursi"}
            </Button>
          </div>
        </div>

        {/* Swap Confirmation Modal */}
        {showSwapConfirm && (
          <Dialog open={showSwapConfirm} onOpenChange={setShowSwapConfirm}>
            <DialogContent
              className="sm:max-w-[440px] rounded-2xl"
              onPointerDownOutside={(e) => e.preventDefault()}
              onClick={(e) => e.stopPropagation()}
            >
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-amber-600">
                  Konfirmasi Tukar Kursi (SWAP)
                </DialogTitle>
              </DialogHeader>
              <p className="text-sm text-gray-600">
                Kursi ini sudah terisi oleh <span className="font-bold">{occupiedJamaah?.jamaah_name}</span>. 
                Apakah Anda yakin ingin menukar (SWAP) posisi jamaah {jamaahName} dengan jamaah tersebut?
              </p>
              <div className="flex justify-end gap-2 pt-4 border-t mt-4">
                <Button 
                  variant="outline"
                  onClick={() => setShowSwapConfirm(false)}
                  disabled={submitting}
                >
                  Batal
                </Button>
                <Button 
                  className="bg-amber-600 hover:bg-amber-700 text-white"
                  onClick={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? "Memproses..." : "Ya, Tukar Kursi"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
    </Dialog>
  );
}

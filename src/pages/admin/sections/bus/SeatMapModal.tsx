import React from "react";
import SeatMap from "../../../../components/SeatMap";

interface SeatMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  busId: number;
}

export default function SeatMapModal({ isOpen, onClose, busId }: SeatMapModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box w-11/12 max-w-4xl max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg">Seat Map</h3>
          <button className="btn btn-sm btn-circle btn-ghost" onClick={onClose}>✕</button>
        </div>
        
        <div className="flex-1 overflow-auto">
          <SeatMap busId={busId} />
        </div>
        
        <div className="modal-action mt-4">
          <button className="btn" onClick={onClose}>Tutup</button>
        </div>
      </div>
    </div>
  );
}

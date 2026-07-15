import React, { useEffect, useState } from "react";
import api from "../services/axios";

export interface OccupiedSeat {
  seat_number: number;
  jamaah_id: number;
  jamaah_name: string;
  gender: string;
}

export interface BusSeatsData {
  bus_id: number;
  bus_number: number;
  capacity: number;
  occupied_seats: OccupiedSeat[];
  total_occupied: number;
}

interface SeatMapProps {
  busId: number;
  onSeatSelect?: (seatNumber: number, occupiedBy?: OccupiedSeat) => void;
  selectedSeat?: number | null;
  currentSeat?: number | null; // Kursi saat ini (jika sedang memindahkan jamaah)
}

export default function SeatMap({ busId, onSeatSelect, selectedSeat, currentSeat }: SeatMapProps) {
  const [data, setData] = useState<BusSeatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSeats();
  }, [busId]);

  const fetchSeats = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/v1/bus/${busId}/seats/`);
      setData(res.data?.data ?? res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Gagal memuat data kursi");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8"><span className="loading loading-spinner loading-lg"></span></div>;
  }

  if (error || !data) {
    return <div className="alert alert-error">{error || "Data tidak ditemukan"}</div>;
  }

  const { capacity, occupied_seats } = data;

  const seats = [];
  for (let i = 1; i <= capacity; i++) {
    const occupied = occupied_seats.find((s) => s.seat_number === i);
    const isCurrent = currentSeat === i;
    const isSelected = selectedSeat === i;
    const isAvailable = !occupied || isCurrent;

    let seatClass = "btn btn-outline"; // Available
    if (isSelected) {
      seatClass = "btn btn-primary";
    } else if (isCurrent) {
      seatClass = "btn btn-success text-white"; // Kursi jamaah saat ini
    } else if (occupied) {
      // Beda warna berdasarkan gender jika sudah terisi
      seatClass = occupied.gender === "L" ? "btn btn-info text-white" : "btn btn-secondary text-white";
    }

    seats.push(
      <button
        key={i}
        className={`w-12 h-12 m-1 rounded flex items-center justify-center text-sm font-bold tooltip ${seatClass}`}
        disabled={!isAvailable && !isCurrent && !onSeatSelect}
        onClick={() => {
          if (onSeatSelect) {
            onSeatSelect(i, occupied);
          }
        }}
        data-tip={occupied ? `${occupied.jamaah_name} (${occupied.gender})` : `Kursi ${i} (Kosong)`}
      >
        {i}
      </button>
    );
  }

  // Pisahkan menjadi baris dengan asumsi 4 kursi per baris (2 kiri, 2 kanan, dengan lorong)
  const rows = [];
  for (let i = 0; i < seats.length; i += 4) {
    rows.push(
      <div key={i} className="flex justify-center mb-2">
        <div className="flex gap-1">{seats.slice(i, i + 2)}</div>
        <div className="w-8"></div> {/* Aisle */}
        <div className="flex gap-1">{seats.slice(i + 2, i + 4)}</div>
      </div>
    );
  }

  return (
    <div className="bg-base-200 p-4 rounded-lg">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold">Seat Map - Bus {data.bus_number}</h3>
        <div className="text-sm">
          Terisi: {data.total_occupied} / {capacity}
        </div>
      </div>
      
      <div className="flex gap-4 mb-4 text-xs justify-center flex-wrap">
        <div className="flex items-center gap-1"><div className="w-4 h-4 bg-base-100 border rounded"></div> Kosong</div>
        <div className="flex items-center gap-1"><div className="w-4 h-4 bg-info rounded"></div> Laki-laki</div>
        <div className="flex items-center gap-1"><div className="w-4 h-4 bg-secondary rounded"></div> Perempuan</div>
        {currentSeat && <div className="flex items-center gap-1"><div className="w-4 h-4 bg-success rounded"></div> Kursi Saat Ini</div>}
        <div className="flex items-center gap-1"><div className="w-4 h-4 bg-primary rounded"></div> Dipilih</div>
      </div>

      <div className="overflow-auto py-4 bg-base-100 rounded-lg border flex flex-col items-center">
        {/* Setir di depan */}
        <div className="w-full flex justify-end px-12 mb-6">
          <div className="w-10 h-10 border-4 border-base-300 rounded-full flex items-center justify-center tooltip" data-tip="Sopir">
            <span className="text-xs font-bold text-base-300">S</span>
          </div>
        </div>
        
        {rows}
      </div>
    </div>
  );
}

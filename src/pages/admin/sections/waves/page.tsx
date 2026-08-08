import { useEffect, useState, useCallback } from "react";
import AdminLayout from "../../../../layouts/AdminLayout";
import MyTable from "../../../../components/MyTable";
import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "../../../../components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../../../components/ui/dropdown-menu";
import { MoreVertical, Edit, Trash2, CalendarDays } from "lucide-react";
import useWaveStore from "../../../../stores/waveStore";
import useServiceStore from "../../../../stores/serviceStore";
import type { Wave, WaveRequest } from "../../../../types/wave";
import type { ColumnConfig } from "../../../../types/table";

export default function AdminWavesPage() {
  const { waves, loading, pagination, getAllWaves, createWave, updateWave, deleteWave } = useWaveStore();
  const { services, getAllData: getPackages } = useServiceStore();

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedWave, setSelectedWave] = useState<Wave | null>(null);

  const fetchWaves = useCallback((page = 1) => {
    getAllWaves(page, 25);
  }, [getAllWaves]);

  useEffect(() => {
    fetchWaves();
    getPackages();
  }, [fetchWaves, getPackages]);

  const handlePagination = (direction: "prev" | "next" | number) => {
    if (direction === "next") {
      if (pagination.nextUrl) fetchWaves(pagination.currentPage + 1);
    } else if (direction === "prev") {
      if (pagination.prevUrl) fetchWaves(pagination.currentPage - 1);
    } else {
      fetchWaves(direction);
    }
  };

  const columns: ColumnConfig<Wave>[] = [
    {
      key: "wave_name",
      label: "Nama Gelombang",
      render: (item) => (
        <div>
          <div className="font-semibold text-gray-900">{item.wave_name}</div>
          <div className="text-xs text-gray-500">
            {services.find((s) => Number(s.id) === Number(item.package))?.name || `Paket ID: ${item.package}`}
          </div>
        </div>
      )
    },
    {
      key: "departure_date",
      label: "Keberangkatan",
      render: (item) => (
        <div>
          <div className="text-sm font-medium">{item.departure_date}</div>
          <div className="text-xs text-gray-500">{item.departure_time} - {item.destination}</div>
        </div>
      )
    },
    {
      key: "quota",
      label: "Kuota",
      render: (item) => <div className="text-sm">{item.quota} Pax</div>
    },
    {
      key: "price",
      label: "Harga",
      render: (item) => (
        <div>
          <div className="text-sm font-semibold text-[#7a1f1f]">Rp {Number(item.price).toLocaleString("id-ID")}</div>
          <div className="text-xs text-gray-500">DP: Rp {Number(item.dp_amount).toLocaleString("id-ID")}</div>
        </div>
      )
    },
    {
      key: "is_active",
      label: "Status",
      render: (item) => (
        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${item.is_active ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
          {item.is_active ? "Aktif" : "Non-Aktif"}
        </span>
      )
    },
    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4 text-gray-500" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem className="cursor-pointer" onClick={() => { setSelectedWave(item); setEditOpen(true); }}>
              <Edit className="mr-2 h-4 w-4" /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer text-red-600 focus:bg-red-50 focus:text-red-700" onClick={() => { setSelectedWave(item); setDeleteOpen(true); }}>
              <Trash2 className="mr-2 h-4 w-4" /> Hapus
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    }
  ];

  return (
    <AdminLayout>
      <div className="py-6 sm:py-10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#7a1f1f]/10 rounded-lg text-[#7a1f1f]">
              <CalendarDays className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Gelombang Keberangkatan</h1>
              <p className="text-sm text-gray-500">Kelola jadwal gelombang untuk paket-paket Anda.</p>
            </div>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="bg-[#7a1f1f] hover:bg-[#651818] text-white w-full sm:w-auto">
            + Tambah Gelombang
          </Button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <MyTable columns={columns} data={waves} isLoading={loading} detailURL="" />
        </div>

        {!loading && pagination.totalPages > 1 && (
          <div className="mt-6 flex justify-center">
            <MyPagination
              prevUrl={pagination.prevUrl}
              nextUrl={pagination.nextUrl}
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              onNavigate={handlePagination}
            />
          </div>
        )}
      </div>

      <WaveFormModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        packages={services}
        onSubmit={async (data: WaveRequest) => { await createWave(data); setCreateOpen(false); }}
      />

      {selectedWave && (
        <WaveFormModal
          open={editOpen}
          onOpenChange={setEditOpen}
          initialData={selectedWave}
          packages={services}
          onSubmit={async (data: WaveRequest) => { await updateWave(selectedWave.id, data); setEditOpen(false); }}
        />
      )}

      {selectedWave && (
        <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Hapus Gelombang</DialogTitle>
              <DialogDescription>
                Apakah Anda yakin ingin menghapus gelombang <strong>{selectedWave.wave_name}</strong>? Tindakan ini tidak dapat dibatalkan.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-4">
              <DialogClose asChild><Button variant="outline">Batal</Button></DialogClose>
              <Button variant="destructive" onClick={async () => { await deleteWave(selectedWave.id); setDeleteOpen(false); }}>
                Ya, Hapus
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </AdminLayout>
  );
}

function WaveFormModal({ open, onOpenChange, initialData, packages, onSubmit }: any) {
  const [data, setData] = useState<WaveRequest>({
    package: 0, wave_name: "", departure_date: "", departure_time: "00:00:00", destination: "",
    quota: 0, price: 0, dp_amount: 0, visa_price: 0, visa_dp: 0, terms_and_conditions: "", is_active: true
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialData) {
      setData({
        package: Number(initialData.package), wave_name: initialData.wave_name, departure_date: initialData.departure_date,
        departure_time: initialData.departure_time, destination: initialData.destination, quota: initialData.quota,
        price: initialData.price, dp_amount: initialData.dp_amount, visa_price: initialData.visa_price,
        visa_dp: initialData.visa_dp, terms_and_conditions: initialData.terms_and_conditions || "", is_active: initialData.is_active
      });
    } else {
      setData({
        package: packages[0]?.id ? Number(packages[0].id) : 0, wave_name: "", departure_date: "", departure_time: "00:00", destination: "",
        quota: 0, price: 0, dp_amount: 0, visa_price: 0, visa_dp: 0, terms_and_conditions: "", is_active: true
      });
    }
  }, [initialData, packages, open]);

  const handleSubmit = async () => {
    setLoading(true);
    try { await onSubmit(data); }
    finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Gelombang" : "Tambah Gelombang"}</DialogTitle>
          <DialogDescription>Masukkan rincian gelombang keberangkatan.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
          <div>
            <label className="text-sm font-medium block mb-1">Paket Induk *</label>
            <select value={data.package} onChange={e => setData({ ...data, package: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm">
              <option value={0} disabled>Pilih Paket</option>
              {packages.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Nama Gelombang *</label>
            <input type="text" value={data.wave_name} onChange={e => setData({ ...data, wave_name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="Contoh: Gelombang 1 - Maret 2026" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Tanggal Berangkat *</label>
            <input type="date" value={data.departure_date} onChange={e => setData({ ...data, departure_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Waktu Berangkat *</label>
            <input type="time" step="1" value={data.departure_time} onChange={e => setData({ ...data, departure_time: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Destinasi *</label>
            <input type="text" value={data.destination} onChange={e => setData({ ...data, destination: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="Contoh: Makkah" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Kuota *</label>
            <input type="number" value={data.quota} onChange={e => setData({ ...data, quota: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Harga *</label>
            <input type="number" value={data.price} onChange={e => setData({ ...data, price: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">DP Amount *</label>
            <input type="number" value={data.dp_amount} onChange={e => setData({ ...data, dp_amount: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Visa Price</label>
            <input type="number" value={data.visa_price} onChange={e => setData({ ...data, visa_price: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Visa DP</label>
            <input type="number" value={data.visa_dp} onChange={e => setData({ ...data, visa_dp: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm font-medium block mb-1">Syarat & Ketentuan</label>
            <textarea rows={3} value={data.terms_and_conditions} onChange={e => setData({ ...data, terms_and_conditions: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="md:col-span-2 flex items-center gap-2">
            <input type="checkbox" id="isActive" checked={data.is_active} onChange={e => setData({ ...data, is_active: e.target.checked })} className="rounded text-[#7a1f1f] focus:ring-[#7a1f1f]" />
            <label htmlFor="isActive" className="text-sm font-medium cursor-pointer">Status Aktif</label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>Batal</Button>
          <Button onClick={handleSubmit} disabled={loading} className="bg-[#7a1f1f] hover:bg-[#651818] text-white">Simpan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

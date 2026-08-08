import React, { useEffect, useState } from "react";
import AdminLayout from "../../../../layouts/AdminLayout";
import { MyTable } from "../../../../components/MyTable";
import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import { Search, ShieldAlert, Plus, ShieldCheck, Pencil } from "lucide-react";
import api from "../../../../services/axios";
import { toast } from "react-toastify";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "../../../../components/ui/dialog";

type BlacklistedIdentity = {
  id: number;
  ktp_number: string | null;
  passport_number: string | null;
  full_name: string | null;
  reason: string;
  source: string;
  is_active: boolean;
  blacklisted_by_name: string | null;
  created_at: string;
  unblocked_by_name: string | null;
  unblocked_at: string | null;
  unblock_reason: string | null;
};

export default function AdminBlacklist() {
  const [data, setData] = useState<BlacklistedIdentity[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("true"); // 'true', 'false', or ''

  const [unblockModal, setUnblockModal] = useState<{ isOpen: boolean; id: number | null }>({ isOpen: false, id: null });
  const [unblockReason, setUnblockReason] = useState("");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"add" | "edit">("add");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState({
    ktp_number: "",
    passport_number: "",
    full_name: "",
    reason: "",
  });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), page_size: "25" });
      if (search) params.append("search", search);
      if (activeFilter) params.append("is_active", activeFilter);

      const res = await api.get(`/v1/blacklist/?${params.toString()}`);
      setData(res.data.data || []);
      setTotalCount(res.data.pagination?.count || 0);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Gagal mengambil data blacklist");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [page, search, activeFilter]);

  const handleUnblock = async () => {
    if (!unblockModal.id) return;
    if (!unblockReason.trim()) {
      toast.error("Alasan wajib diisi");
      return;
    }
    try {
      await api.patch(`/v1/blacklist/${unblockModal.id}/unblock/`, { unblock_reason: unblockReason });
      toast.success("Berhasil membuka blacklist jamaah");
      setUnblockModal({ isOpen: false, id: null });
      setUnblockReason("");
      fetchData();
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Gagal membuka blacklist");
    }
  };

  const handleSave = async () => {
    if (!form.reason.trim()) {
      toast.error("Alasan wajib diisi");
      return;
    }
    if (!form.ktp_number.trim() && !form.passport_number.trim()) {
      toast.error("Nomor KTP atau Paspor harus diisi minimal salah satu");
      return;
    }
    setSaving(true);
    try {
      if (modalType === "add") {
        await api.post("/v1/blacklist/", form);
        toast.success("Berhasil menambahkan data blacklist manual");
      } else {
        await api.patch(`/v1/blacklist/${selectedId}/`, form);
        toast.success("Berhasil memperbarui data blacklist");
      }
      setFormModalOpen(false);
      fetchData();
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Gagal menyimpan data blacklist");
    } finally {
      setSaving(false);
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns: any[] = [
    { key: "full_name", label: "Nama / KTP", render: (item: BlacklistedIdentity) => (
      <div>
        <p className="font-semibold text-gray-800">{item.full_name || "-"}</p>
        <p className="text-xs text-gray-500">KTP: {item.ktp_number || "-"}</p>
        <p className="text-xs text-gray-500">Paspor: {item.passport_number || "-"}</p>
      </div>
    )},
    { key: "reason", label: "Alasan Blacklist", render: (item: BlacklistedIdentity) => (
      <div>
        <p className="text-sm">{item.reason}</p>
        <p className="text-xs text-gray-400 mt-1">Oleh: {item.blacklisted_by_name || "Sistem"} via {item.source}</p>
      </div>
    )},
    { key: "status", label: "Status", render: (item: BlacklistedIdentity) => (
      <div>
        {item.is_active ? (
          <span className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
            Aktif
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold bg-green-100 text-green-800 border border-green-200">
            Tidak Aktif
          </span>
        )}
      </div>
    )},
    { key: "actions", label: "Aksi", render: (item: BlacklistedIdentity) => (
      <div className="flex gap-2">
        {item.is_active && (
          <>
            <div
              role="button"
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-white text-[var(--primary)] border border-[var(--primary)] hover:bg-slate-50 transition-colors"
              onClick={() => setUnblockModal({ isOpen: true, id: item.id })}
            >
              <ShieldCheck size={14} />
              Buka Blacklist
            </div>
            <div
              role="button"
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-white text-blue-600 border border-blue-600 hover:bg-slate-50 transition-colors cursor-pointer"
              onClick={() => {
                setModalType("edit");
                setSelectedId(item.id);
                setForm({
                  ktp_number: item.ktp_number || "",
                  passport_number: item.passport_number || "",
                  full_name: item.full_name || "",
                  reason: item.reason,
                });
                setFormModalOpen(true);
              }}
            >
              <Pencil size={14} />
              Ubah
            </div>
          </>
        )}
      </div>
    )}
  ];

  return (
    <AdminLayout>
      <div className="flex flex-col h-full bg-slate-50/50">
        <div className="p-6">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <ShieldAlert className="text-[var(--primary)]" />
                Manajemen Blacklist
              </h1>
              <p className="text-gray-500 text-sm mt-1">
                Kelola daftar hitam jamaah (KTP / Paspor) yang dilarang mendaftar.
              </p>
            </div>
            <div
              role="button"
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--primary)] text-white hover:bg-[#651818] transition-colors cursor-pointer shadow-sm"
              onClick={() => {
                setModalType("add");
                setForm({ ktp_number: "", passport_number: "", full_name: "", reason: "" });
                setFormModalOpen(true);
              }}
            >
              <Plus size={16} />
              Tambah Manual
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm mb-6 flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                placeholder="Cari NIK / Paspor / Nama..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all"
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua Status</option>
              <option value="true">Aktif</option>
              <option value="false">Tidak Aktif</option>
            </select>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/60 shadow-sm overflow-hidden">
            <MyTable
              data={data}
              columns={columns}
              isLoading={loading}
            />
            {totalCount > 25 && (
              <div className="border-t border-slate-200/60 p-4">
                <MyPagination
                  prevUrl={null}
                  nextUrl={null}
                  currentPage={page}
                  totalPages={Math.ceil(totalCount / 25)}
                  onNavigate={(d) => {
                    if (typeof d === "number") setPage(d);
                    else if (d === "prev") setPage((p) => Math.max(1, p - 1));
                    else setPage((p) => Math.min(Math.ceil(totalCount / 25), p + 1));
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog open={unblockModal.isOpen} onOpenChange={(open) => !open && setUnblockModal({ isOpen: false, id: null })}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Buka Blacklist Jamaah</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-gray-500">
              Apakah Anda yakin ingin membuka status blacklist ini? Jamaah akan kembali bisa mendaftar atau melanjutkan proses sebelumnya.
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Alasan Unblock <span className="text-red-500">*</span>
              </label>
              <textarea
                value={unblockReason}
                onChange={(e) => setUnblockReason(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                placeholder="Contoh: Kesalahpahaman dokumen telah diselesaikan..."
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <div
                role="button"
                className="px-4 py-2 text-sm font-semibold rounded bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Batal
              </div>
            </DialogClose>
            <div
              role="button"
              onClick={handleUnblock}
              className="px-4 py-2 text-sm font-semibold rounded bg-white text-[var(--primary)] border border-[var(--primary)] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Konfirmasi Unblock
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={formModalOpen} onOpenChange={(open) => !open && setFormModalOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{modalType === "add" ? "Tambah Blacklist Manual" : "Ubah Data Blacklist"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                placeholder="Masukkan nama lengkap jamaah"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nomor KTP (NIK)
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={form.ktp_number}
                  onChange={(e) => setForm({ ...form, ktp_number: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                  placeholder="16 digit NIK"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nomor Paspor
                </label>
                <input
                  type="text"
                  value={form.passport_number}
                  onChange={(e) => setForm({ ...form, passport_number: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                  placeholder="Nomor paspor"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Alasan Blacklist <span className="text-red-500">*</span>
              </label>
              <textarea
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                placeholder="Masukkan alasan pemblokiran..."
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <div
                role="button"
                className="px-4 py-2 text-sm font-semibold rounded bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Batal
              </div>
            </DialogClose>
            <div
              role="button"
              onClick={handleSave}
              className={`px-4 py-2 text-sm font-semibold rounded text-white transition-colors cursor-pointer ${saving ? 'bg-gray-400' : 'bg-[var(--primary)] hover:bg-[#651818]'}`}
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

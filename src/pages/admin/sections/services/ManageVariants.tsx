import { useState } from "react";
import api from "../../../../services/axios";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import { Textarea } from "../../../../components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "../../../../components/ui/dialog";
import { Plus, Pencil, Trash2, Check } from "lucide-react";
import { toast } from "react-toastify";
import { formatRupiah } from "../../../../utils/formatRupiah";

export default function ManageVariants({ packageId, variants, onUpdate }: { packageId: string; variants: any[]; onUpdate: () => void }) {
  const [open, setOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    dp_amount: "",
    variant_type: "full_package",
    benefits: "",
    is_active: true
  });
  
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [variantToDelete, setVariantToDelete] = useState<{ id: number; name: string } | null>(null);

  const resetForm = () => {
    setFormData({
      name: "",
      price: "",
      dp_amount: "",
      variant_type: "full_package",
      benefits: "",
      is_active: true
    });
    setEditingVariant(null);
  };

  const handleEdit = (variant: any) => {
    setEditingVariant(variant);
    setFormData({
      name: variant.name,
      price: variant.price,
      dp_amount: variant.dp_amount || "",
      variant_type: variant.variant_type,
      benefits: Array.isArray(variant.benefits) ? variant.benefits.join("\n") : variant.benefits,
      is_active: variant.is_active
    });
    setOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (deleting !== null) return;
    setDeleting(id);
    try {
      await api.delete(`/v1/variants/${id}/`);
      toast.success("Varian berhasil dihapus");
      setVariantToDelete(null);
      onUpdate();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Gagal menghapus varian");
    } finally {
      setDeleting(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        package: packageId,
        ...formData,
        price: Number(formData.price),
        dp_amount: formData.dp_amount ? Number(formData.dp_amount) : null,
        benefits: formData.benefits.split("\n").filter(b => b.trim() !== "")
      };

      if (editingVariant) {
        await api.put(`/v1/variants/${editingVariant.id}/`, payload);
        toast.success("Pilihan program berhasil diperbarui");
      } else {
        await api.post("/v1/variants/", payload);
        toast.success("Pilihan program berhasil ditambahkan");
      }
      setOpen(false);
      resetForm();
      onUpdate();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Gagal menyimpan varian");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 mt-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
          <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Pilihan Program (Varian)</h2>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if(!v) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-[#7a1f1f] hover:bg-[#651818] text-white gap-2">
              <Plus className="w-4 h-4" /> Tambah Pilihan
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingVariant ? "Edit Pilihan Program" : "Tambah Pilihan Program"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nama Pilihan (Judul)</Label>
                <Input id="name" required placeholder="Contoh: EXIT QATAR + VISA UMRAH BRN 85 HARI" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Harga (Rp)</Label>
                <Input id="price" type="number" required placeholder="Contoh: 7500000" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dp_amount">Minimal DP (Rp) - Opsional</Label>
                <Input id="dp_amount" type="number" placeholder="Kosongkan jika wajib bayar lunas" value={formData.dp_amount} onChange={e => setFormData({...formData, dp_amount: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="variant_type">Tipe Layanan (Sistem)</Label>
                <select id="variant_type" className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background" value={formData.variant_type} onChange={e => setFormData({...formData, variant_type: e.target.value})}>
                  <option value="full_package">Full Package (Termasuk Bus & Kursi)</option>
                  <option value="visa_only">Visa Only (Tanpa Bus)</option>
                </select>
                <p className="text-xs text-gray-500">Menentukan apakah jamaah butuh alokasi kursi di bus atau tidak.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="benefits">Fasilitas / Benefit</Label>
                <Textarea id="benefits" placeholder="Tulis satu fasilitas per baris (tekan Enter untuk baris baru)" className="h-24" value={formData.benefits} onChange={e => setFormData({...formData, benefits: e.target.value})} />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="is_active" checked={formData.is_active} onChange={e => setFormData({...formData, is_active: e.target.checked})} />
                <Label htmlFor="is_active">Aktif (Dapat dipilih jamaah)</Label>
              </div>
              <DialogFooter className="pt-4">
                <Button type="submit" disabled={loading} className="w-full bg-[#7a1f1f] hover:bg-[#651818]">
                  {loading ? "Menyimpan..." : "Simpan Pilihan"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {variants && variants.length > 0 ? (
          variants.map((v) => (
            <div key={v.id} className={`p-4 rounded-xl border ${v.is_active ? 'border-slate-200 bg-white' : 'border-slate-100 bg-slate-50'}`}>
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className={`font-bold ${v.is_active ? 'text-slate-800' : 'text-slate-500'}`}>{v.name}</h3>
                  <div className="text-sm font-semibold text-[#7a1f1f] mt-1">
                    {formatRupiah(v.price)}
                    {v.dp_amount ? <span className="text-gray-500 font-normal ml-2">(DP: {formatRupiah(v.dp_amount)})</span> : <span className="text-gray-500 font-normal ml-2">(Wajib Lunas)</span>}
                  </div>
                  <div className="mt-2 space-y-1">
                    {v.benefits && Array.isArray(v.benefits) && v.benefits.map((b: string, i: number) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-slate-600">
                        <Check className="w-3 h-3 text-green-500 shrink-0" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3">
                    <span className="inline-block px-2 py-1 bg-slate-100 text-slate-600 text-[10px] uppercase font-bold rounded">
                      {v.variant_type === 'full_package' ? 'Bus & Kursi' : 'Tanpa Bus'}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-2 shrink-0">
                  <Button variant="outline" size="sm" className="h-8 gap-2 text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200" onClick={() => handleEdit(v)}>
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 gap-2 text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => setVariantToDelete({ id: v.id, name: v.name })} disabled={deleting !== null}>
                    <Trash2 className="w-3.5 h-3.5" /> {deleting === v.id ? "Hapus..." : "Hapus"}
                  </Button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-sm text-gray-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            Belum ada pilihan program untuk paket ini.<br />
            Jika tidak ada, jamaah tidak bisa mendaftar.
          </div>
        )}
      </div>
      <Dialog open={variantToDelete !== null} onOpenChange={(isOpen) => { if (!isOpen && deleting === null) setVariantToDelete(null); }}>
        <DialogContent className="sm:max-w-md bg-white rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">Hapus pilihan program?</DialogTitle>
            <DialogDescription className="text-sm text-slate-600 leading-relaxed">
              Pilihan <strong>{variantToDelete?.name}</strong> akan dihapus dari paket ini. Periksa kembali sebelum melanjutkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" disabled={deleting !== null} onClick={() => setVariantToDelete(null)}>Batal</Button>
            <Button type="button" disabled={deleting !== null} onClick={() => { if (variantToDelete) void handleDelete(variantToDelete.id); }} className="bg-red-700 hover:bg-red-800 text-white">
              {deleting !== null ? "Menghapus..." : "Hapus Pilihan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

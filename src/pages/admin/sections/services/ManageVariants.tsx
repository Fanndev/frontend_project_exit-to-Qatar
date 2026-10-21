import { useEffect, useState, useRef } from "react";
import api from "../../../../services/axios";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import { Textarea } from "../../../../components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "../../../../components/ui/dialog";
import { Plus, Pencil, Trash2, Check } from "lucide-react";
import { toast } from "react-toastify";
import { catalogPriceFields, catalogPricePayload, catalogPriceText, catalogFormErrors } from "../../../../features/package-catalog/packageCatalog";
import { CatalogPriceInputs } from "../../../../features/package-catalog/CatalogPriceInputs";
import { useAuthStore } from "../../../../stores/authStore";

export default function ManageVariants({ packageId, variants, onUpdate, readOnly = false, packageType }: { packageId: string; variants: any[]; onUpdate: () => void; readOnly?: boolean; packageType?: string }) {
  const [open, setOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<any>(null);
  
  const [formData, setFormData] = useState<Record<string, any>>({
    name: "",
    variant_type: packageType || "full_package",
    benefits: "",
    is_active: true
  });
  
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const pending = useRef(false);
  const requestVersion = useRef(0);
  const token = useAuthStore(state => state.accessToken);
  const role = useAuthStore(state => state.role);
  const canManage = !readOnly && !!token && ["admin", "staff"].includes(role || "");
  useEffect(() => {
    requestVersion.current++;
    pending.current = false;
    setLoading(false);
    setOpen(false);
    resetForm();
  }, [packageId, packageType, token, role]);

  const resetForm = () => {
    setFormData({
      name: "",
      variant_type: packageType || "full_package",
      benefits: "",
      is_active: true
    });
    setEditingVariant(null);
    setErrors({});
  };

  const handleEdit = (variant: any) => {
    setErrors({});
    setEditingVariant(variant);
    setFormData({
      name: variant.name,
      ...Object.fromEntries(catalogPriceFields(variant.variant_type, true).map(field => [field.name, variant[field.name] ?? ""])),
      variant_type: variant.variant_type,
      benefits: Array.isArray(variant.benefits) ? variant.benefits.join("\n") : variant.benefits,
      is_active: variant.is_active
    });
    setOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!canManage) return;
    if (!confirm("Yakin ingin menghapus pilihan program ini?")) return;
    setDeleting(id);
    try {
      await api.delete(`/v1/variants/${id}/`);
      toast.success("Varian berhasil dihapus");
      onUpdate();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Gagal menghapus varian");
    } finally {
      setDeleting(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending.current || !canManage) return;
    const version = ++requestVersion.current;
    const active = () => version === requestVersion.current && useAuthStore.getState().accessToken === token && useAuthStore.getState().role === role;
    pending.current = true;
    setLoading(true);
    setErrors({});
    try {
      const payload = {
        package: packageId, name: formData.name, variant_type: formData.variant_type,
        is_active: formData.is_active,
        ...catalogPricePayload(formData, formData.variant_type, true, editingVariant ?? undefined),
        benefits: formData.benefits.split("\n").map((value: string) => value.trim()).filter(Boolean),
      };
      const config = { headers: { Authorization: `Bearer ${token}` } };
      if (editingVariant) await api.patch(`/v1/variants/${editingVariant.id}/`, payload, config);
      else await api.post("/v1/variants/", payload, config);
      if (!active()) return;
      toast.success(editingVariant ? "Pilihan program berhasil diperbarui" : "Pilihan program berhasil ditambahkan");
      setOpen(false);
      resetForm();
      onUpdate();
    } catch (failure) {
      if (active()) setErrors(catalogFormErrors(failure));
    } finally {
      if (version === requestVersion.current) pending.current = false;
      if (active()) setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 mt-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
          <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Pilihan Program (Varian)</h2>
        </div>
        {canManage && <Dialog open={open} onOpenChange={(v) => { if (loading) return; setOpen(v); if(!v) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-[#7a1f1f] hover:bg-[#651818] text-white gap-2">
              <Plus className="w-4 h-4" /> Tambah Pilihan
            </Button>
          </DialogTrigger>
          <DialogContent showCloseButton={!loading} className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingVariant ? "Edit Pilihan Program" : "Tambah Pilihan Program"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 py-4">
              <fieldset disabled={loading} className="space-y-4">
              {Object.keys(errors).length > 0 && <div role="alert" className="text-sm text-destructive">{Object.values(errors).join(" ")}</div>}
              <div className="space-y-2">
                <Label htmlFor="name">Nama Pilihan (Judul)</Label>
                <Input id="name" required placeholder="Contoh: EXIT QATAR + VISA UMRAH BRN 85 HARI" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <CatalogPriceInputs packageType={formData.variant_type} variant values={formData} errors={errors} disabled={loading} onChange={(name, value) => setFormData(old => ({ ...old, [name]: value }))} />
              <div className="space-y-2">
                <Label htmlFor="variant_type">Tipe Layanan (Sistem)</Label>
                <select id="variant_type" disabled={!!packageType} className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background" value={formData.variant_type} onChange={e => setFormData({...formData, variant_type: e.target.value, ...(e.target.value === 'visa_only' ? { dp_amount: '' } : {})})}>
                  <option value="full_package">Full Package (Termasuk Bus & Kursi)</option>
                  <option value="visa_only">Visa Only (Tanpa Bus)</option>
                  <option value="reactivation_visa">Reactivation Visa (Tanpa Bus)</option>
                  {formData.variant_type === "plane_bus" && <option value="plane_bus">Full Package (Pesawat & Bus)</option>}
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
              </fieldset>
            </form>
          </DialogContent>
        </Dialog>}
      </div>

      <div className="space-y-3">
        {variants && variants.length > 0 ? (
          variants.map((v) => (
            <div key={v.id} className={`p-4 rounded-xl border ${v.is_active ? 'border-slate-200 bg-white' : 'border-slate-100 bg-slate-50'}`}>
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className={`font-bold ${v.is_active ? 'text-slate-800' : 'text-slate-500'}`}>{v.name}</h3>
                  <div className="text-sm font-semibold text-[#7a1f1f] mt-1">
                    {catalogPriceText(v, "price")}
                    {!["visa_only", "reactivation_visa"].includes(v.variant_type) && (v.dp_amount_sar || v.dp_amount_idr) ? <span className="text-gray-500 font-normal ml-2">(DP: {catalogPriceText(v, "dp_amount")})</span> : <span className="text-gray-500 font-normal ml-2">(Wajib Lunas)</span>}
                    {v.variant_type === "visa_only" && (v.hotel_aziziyyah_price_sar || v.hotel_aziziyyah_price_idr) && <div className="text-xs text-muted-foreground">Hotel Aziziyyah: {catalogPriceText(v, "hotel_aziziyyah_price")}</div>}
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
                      {v.variant_type === 'full_package' ? 'Bus & Kursi' : v.variant_type === 'visa_only' ? 'Visa Only (Tanpa Bus)' : v.variant_type === 'reactivation_visa' ? 'Reactivation (Tanpa Bus)' : 'Tanpa Bus'}
                    </span>
                  </div>
                </div>
                {canManage && <div className="flex flex-col gap-2 shrink-0">
                  <Button variant="outline" size="sm" className="h-8 gap-2 text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200" onClick={() => handleEdit(v)}>
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 gap-2 text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => handleDelete(v.id)} disabled={deleting === v.id}>
                    <Trash2 className="w-3.5 h-3.5" /> {deleting === v.id ? "Hapus..." : "Hapus"}
                  </Button>
                </div>}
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
    </div>
  );
}

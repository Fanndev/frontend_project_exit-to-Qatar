import { useEffect, useState, useRef } from "react";
import api from "../../../../services/axios";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import { Textarea } from "../../../../components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "../../../../components/ui/dialog";
import { Plus, Pencil, Trash2, Check, Layers } from "lucide-react";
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
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleteError, setDeleteError] = useState("");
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
    setDeleteTarget(null);
    setDeleteError("");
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

  const handleDelete = async () => {
    if (!canManage || !deleteTarget || deleting !== null) return;
    setDeleting(deleteTarget.id);
    setDeleteError("");
    try {
      await api.delete(`/v1/variants/${deleteTarget.id}/`);
      toast.success("Varian berhasil dihapus");
      setDeleteTarget(null);
      onUpdate();
    } catch (error: any) {
      setDeleteError(error.response?.data?.detail || error.response?.data?.message || "Gagal menghapus varian.");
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
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 mt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="h-5 w-1 rounded-full bg-[#8A1538]" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Pilihan Program (Varian)</h2>
              {variants && variants.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[#8A1538] border border-rose-100 text-[11px] font-bold">
                  {variants.length} Pilihan
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 font-normal mt-0.5">Daftar opsi program dan tarif yang dapat dipilih calon jamaah</p>
          </div>
        </div>
        {canManage && (
          <Dialog open={open} onOpenChange={(v) => { if (loading) return; setOpen(v); if(!v) resetForm(); }}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-[#8A1538] hover:bg-[#70102b] text-white text-xs font-semibold px-4 py-2 rounded-xl gap-2 shadow-xs hover:shadow transition-all cursor-pointer">
                <Plus className="w-4 h-4" /> Tambah Pilihan
              </Button>
            </DialogTrigger>
            <DialogContent showCloseButton={!loading} className="sm:max-w-lg p-0 max-h-[90vh] overflow-hidden rounded-2xl border-0 shadow-2xl">
              <div className="bg-gradient-to-r from-[#70102b] via-[#8A1538] to-[#9e183f] text-white px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center">
                    <Layers className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <DialogTitle className="text-base font-bold text-white">
                      {editingVariant ? "Edit Pilihan Program" : "Tambah Pilihan Program"}
                    </DialogTitle>
                    <p className="text-[11px] text-rose-100/90 font-normal">
                      Konfigurasi opsi paket, tarif multi-mata uang, dan fasilitas.
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-80px)] space-y-4">
                <fieldset disabled={loading} className="space-y-4">
                  {Object.keys(errors).length > 0 && (
                    <div role="alert" className="text-xs bg-red-50 text-red-700 border border-red-200 px-3.5 py-2.5 rounded-xl font-medium">
                      {Object.values(errors).join(" ")}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-xs font-semibold text-slate-700">Nama Pilihan (Judul) *</Label>
                    <Input
                      id="name"
                      required
                      placeholder="Contoh: EXIT QATAR + VISA UMRAH BRN 85 HARI"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      className="rounded-xl border-slate-200 text-sm focus-visible:ring-[#8A1538]"
                    />
                  </div>

                  <CatalogPriceInputs
                    packageType={formData.variant_type}
                    variant
                    values={formData}
                    errors={errors}
                    disabled={loading}
                    onChange={(name, value) => setFormData(old => ({ ...old, [name]: value }))}
                  />

                  <div className="space-y-1.5">
                    <Label htmlFor="variant_type" className="text-xs font-semibold text-slate-700">Tipe Layanan (Sistem)</Label>
                    <select
                      id="variant_type"
                      disabled={!!packageType}
                      className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#8A1538] focus:ring-2 focus:ring-[#8A1538]/10 disabled:opacity-60 disabled:bg-slate-100 shadow-xs"
                      value={formData.variant_type}
                      onChange={e => setFormData({...formData, variant_type: e.target.value, ...(e.target.value === 'visa_only' ? { dp_amount: '' } : {})})}
                    >
                      <option value="full_package">Full Package (Termasuk Bus & Kursi)</option>
                      <option value="visa_only">Visa Only (Tanpa Bus)</option>
                      <option value="reactivation_visa">Reactivation Visa (Tanpa Bus)</option>
                      {formData.variant_type === "plane_bus" && <option value="plane_bus">Full Package (Pesawat & Bus)</option>}
                    </select>
                    <p className="text-[11px] text-slate-500">Menentukan apakah jamaah butuh alokasi kursi di bus atau tidak.</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="benefits" className="text-xs font-semibold text-slate-700">Fasilitas / Benefit</Label>
                    <Textarea
                      id="benefits"
                      placeholder="Tulis satu fasilitas per baris (tekan Enter untuk baris baru)"
                      className="h-24 rounded-xl border-slate-200 text-sm resize-none focus-visible:ring-[#8A1538]"
                      value={formData.benefits}
                      onChange={e => setFormData({...formData, benefits: e.target.value})}
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      id="is_active"
                      checked={formData.is_active}
                      onChange={e => setFormData({...formData, is_active: e.target.checked})}
                      className="w-4 h-4 text-[#8A1538] focus:ring-[#8A1538] accent-[#8A1538] rounded"
                    />
                    <Label htmlFor="is_active" className="text-xs font-semibold text-slate-700 cursor-pointer">
                      Aktif (Dapat dipilih jamaah saat pendaftaran)
                    </Label>
                  </div>

                  <DialogFooter className="pt-4 border-t border-slate-100 flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={loading}
                      onClick={() => setOpen(false)}
                      className="rounded-xl text-xs font-semibold"
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      disabled={loading}
                      className="bg-[#8A1538] hover:bg-[#70102b] text-white rounded-xl text-xs font-semibold px-5"
                    >
                      {loading ? "Menyimpan..." : "Simpan Pilihan"}
                    </Button>
                  </DialogFooter>
                </fieldset>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="space-y-3.5">
        {variants && variants.length > 0 ? (
          variants.map((v) => (
            <div key={v.id} className={`p-4.5 rounded-xl border transition-all ${v.is_active ? 'border-slate-200 bg-white hover:border-slate-300 shadow-xs' : 'border-slate-200/60 bg-slate-50/80 opacity-80'}`}>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className={`font-bold text-sm sm:text-base ${v.is_active ? 'text-slate-900' : 'text-slate-600'}`}>
                      {v.name}
                    </h3>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${v.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                      {v.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] uppercase font-bold rounded-md border border-slate-200">
                      {v.variant_type === 'full_package' ? '✈️ Bus & Kursi' : v.variant_type === 'visa_only' ? '📄 Visa Only (Tanpa Bus)' : v.variant_type === 'reactivation_visa' ? '🔄 Reactivation (Tanpa Bus)' : 'Tanpa Bus'}
                    </span>
                  </div>

                  {/* Pricing Display */}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#8A1538] bg-rose-50/50 border border-rose-100 px-3 py-1.5 rounded-lg w-fit">
                    <span>Tarif: {catalogPriceText(v, "price")}</span>
                    {!["visa_only", "reactivation_visa"].includes(v.variant_type) && (v.dp_amount_sar || v.dp_amount_idr) ? (
                      <span className="text-slate-600 font-normal">(DP: {catalogPriceText(v, "dp_amount")})</span>
                    ) : (
                      <span className="text-slate-600 font-normal">(Wajib Lunas)</span>
                    )}
                    {v.variant_type === "visa_only" && (v.hotel_aziziyyah_price_sar || v.hotel_aziziyyah_price_idr) && (
                      <span className="text-amber-700 font-medium pl-2 border-l border-rose-200">
                        Hotel Aziziyyah: {catalogPriceText(v, "hotel_aziziyyah_price")}
                      </span>
                    )}
                  </div>

                  {/* Benefits List */}
                  {v.benefits && Array.isArray(v.benefits) && v.benefits.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100">
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Fasilitas Termasuk:</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {v.benefits.map((b: string, i: number) => (
                          <div key={i} className="flex items-center gap-1.5 text-xs text-slate-700">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="line-clamp-1">{b}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {canManage && (
                  <div className="flex sm:flex-col gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 border-slate-200 rounded-lg cursor-pointer"
                      onClick={() => handleEdit(v)}
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 rounded-lg cursor-pointer"
                      onClick={() => { setDeleteTarget(v); setDeleteError(""); }}
                      disabled={deleting === v.id}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> {deleting === v.id ? "Hapus..." : "Hapus"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-sm text-slate-500 bg-slate-50/70 rounded-xl border border-dashed border-slate-200 space-y-2">
            <Layers className="w-8 h-8 mx-auto text-slate-300 stroke-[1.5]" />
            <p className="font-medium text-slate-700">Belum ada pilihan program untuk paket ini.</p>
            <p className="text-xs text-slate-400">Pilihan program diperlukan agar calon jamaah dapat memilih tarif saat mendaftar.</p>
          </div>
        )}
      </div>
      <Dialog open={!!deleteTarget} onOpenChange={value => { if (!value && deleting === null) { setDeleteTarget(null); setDeleteError(""); } }}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-white p-5 sm:p-6">
          <DialogHeader className="pr-6">
            <DialogTitle className="text-lg font-bold text-slate-900">Hapus pilihan program?</DialogTitle>
            <DialogDescription className="leading-relaxed text-slate-600">Pilihan <strong className="text-slate-900">{deleteTarget?.name}</strong> akan dihapus dari paket ini. Pastikan tidak diperlukan lagi oleh pendaftaran.</DialogDescription>
          </DialogHeader>
          {deleteError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{deleteError}</p>}
          <DialogFooter className="-mx-5 -mb-5 mt-2 rounded-b-2xl border-t border-slate-100 bg-slate-50 p-4 sm:-mx-6 sm:-mb-6 sm:px-6">
            <Button type="button" variant="outline" disabled={deleting !== null} onClick={() => setDeleteTarget(null)}>Kembali</Button>
            <Button type="button" disabled={deleting !== null} onClick={() => void handleDelete()} className="bg-red-700 text-white hover:bg-red-800">{deleting !== null ? "Menghapus..." : "Ya, Hapus"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

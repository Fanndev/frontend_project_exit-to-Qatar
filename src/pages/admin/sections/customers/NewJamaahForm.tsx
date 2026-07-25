import React, { useState, useEffect, useCallback } from "react";
import { User, CalendarDays, Globe, FileImage, Briefcase, MapPin, Phone, Mail, IdCard, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../../../services/axios";

function FormSection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100">
        <span className="text-[#7a1f1f]">{icon}</span>
        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">{title}</h3>
      </div>
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>
    </div>
  );
}

function FormField({ label, required, colSpan, children }: { label: string; required?: boolean; colSpan?: boolean; children: React.ReactNode }) {
  return (
    <div className={colSpan ? "md:col-span-2" : ""}>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls = "w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f] focus:ring-2 focus:ring-[#7a1f1f]/15 transition-all";
const selectCls = `${inputCls} bg-white`;

export default function NewJamaahForm({ onCancel }: { onCancel: () => void }) {
  const [isLoading, setIsLoading] = useState(false);
  const [packagesList, setPackagesList] = useState<{ id: number; name: string; price?: string | number; visa_price?: string | number; dp?: string | number }[]>([]);
  
  const [formData, setFormData] = useState({
    package: "",
    service_type: "full_package",
    full_name: "",
    ktp_number: "",
    gender: "",
    place_of_birth: "",
    date_of_birth: "",
    phone: "",
    email: "",
    passport_number: "",
    indonesia_address: "",
    saudi_address: "",
    domicile: "",
    profession_saudi: "",
    emergency_contact_indonesia: "",
    social_media_link: "",
  });

  const [passportPhotoFile, setPassportPhotoFile] = useState<File | null>(null);
  const [ktpPhotoFile, setKtpPhotoFile] = useState<File | null>(null);

  const set = (field: string, value: string) => setFormData((prev) => ({ ...prev, [field]: value }));

  const fetchPackages = useCallback(async () => {
    try {
      const res = await api.get("/v1/paket/?page_size=100");
      const data = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setPackagesList(Array.isArray(data) ? data : []);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([key, val]) => {
        if (val) fd.append(key, val);
      });
      if (passportPhotoFile) fd.append("passport_photo", passportPhotoFile);
      if (ktpPhotoFile) fd.append("ktp_photo", ktpPhotoFile);

      await api.post("/v1/jamaah/admin/create/full-package/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Berhasil mendaftarkan jamaah baru!");
      window.location.href = "/admin/customers"; // Redirect and reload
    } catch (err: any) {
      const data = err?.response?.data;
      let errorMsg = "";
      if (data && typeof data === "object") {
        errorMsg = Object.entries(data)
          .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(", ") : JSON.stringify(val)}`)
          .join(" | ");
      } else {
        errorMsg = err?.response?.data?.detail || "Gagal menyimpan data jamaah.";
      }
      toast.error(errorMsg || "Gagal menyimpan data jamaah.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-6">
      <FormSection title="Layanan & Paket" icon={<Globe className="w-5 h-5" />}>
        <FormField label="Jenis Layanan" required>
          <select 
            value={formData.service_type} 
            onChange={(e) => {
              const val = e.target.value;
              setFormData(prev => ({ ...prev, service_type: val, package: "" }));
            }} 
            className={selectCls} 
            required
          >
            <option value="full_package">Full Package</option>
            <option value="visa_only">Visa Only</option>
          </select>
        </FormField>
        
        <FormField label="Pilih Paket" required>
          <select value={formData.package} onChange={(e) => set("package", e.target.value)} className={selectCls} required>
            <option value="">-- Pilih Paket --</option>
            {packagesList
              .filter(p => formData.service_type !== "visa_only" || ((p as any).visa_price && Number((p as any).visa_price) > 0))
              .map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
          </select>
        </FormField>
      </FormSection>

      <FormSection title="Identitas & Kontak" icon={<User className="w-5 h-5" />}>
        <FormField label="Nama Sesuai Paspor" required>
          <input value={formData.full_name} onChange={(e) => set("full_name", e.target.value)} className={inputCls} required />
        </FormField>
        <FormField label="Jenis Kelamin" required>
          <select value={formData.gender} onChange={(e) => set("gender", e.target.value)} className={selectCls} required>
            <option value="">-- Pilih --</option>
            <option value="male">Laki-laki</option>
            <option value="female">Perempuan</option>
          </select>
        </FormField>
        <FormField label="Tempat Lahir" required>
          <input value={formData.place_of_birth} onChange={(e) => set("place_of_birth", e.target.value)} className={inputCls} required />
        </FormField>
        <FormField label="Tanggal Lahir" required>
          <input type="date" value={formData.date_of_birth} onChange={(e) => set("date_of_birth", e.target.value)} className={inputCls} required />
        </FormField>
        <FormField label="Nomor Telepon/WhatsApp" required>
          <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden focus-within:border-[#7a1f1f] focus-within:ring-2 focus-within:ring-[#7a1f1f]/15 transition-all">
            <span className="px-3 py-2.5 bg-slate-50 text-sm text-gray-500 border-r border-slate-200 shrink-0 font-medium">+62</span>
            <input 
              type="tel"
              className="flex-1 px-3 py-2.5 text-sm focus:outline-none bg-white"
              placeholder="81234567890"
              value={formData.phone.startsWith("0") ? formData.phone.slice(1) : formData.phone} 
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, "");
                set("phone", raw ? "0" + raw : "");
              }} 
            />
          </div>
          <p className="text-[10px] text-gray-400 mt-1">Masukkan nomor tanpa angka 0 di awal (contoh: 81234567890)</p>
        </FormField>
        <FormField label="Email" required>
          <input type="email" value={formData.email} onChange={(e) => set("email", e.target.value)} className={inputCls} required />
        </FormField>
        <FormField label="Kontak Darurat (Indonesia)" required>
          <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden focus-within:border-[#7a1f1f] focus-within:ring-2 focus-within:ring-[#7a1f1f]/15 transition-all">
            <span className="px-3 py-2.5 bg-slate-50 text-sm text-gray-500 border-r border-slate-200 shrink-0 font-medium">+62</span>
            <input 
              type="tel"
              className="flex-1 px-3 py-2.5 text-sm focus:outline-none bg-white"
              placeholder="81234567890"
              required
              value={formData.emergency_contact_indonesia.startsWith("0") ? formData.emergency_contact_indonesia.slice(1) : formData.emergency_contact_indonesia} 
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, "");
                set("emergency_contact_indonesia", raw ? "0" + raw : "");
              }} 
            />
          </div>
          <p className="text-[10px] text-gray-400 mt-1">Masukkan nomor tanpa angka 0 di awal (contoh: 81234567890)</p>
        </FormField>
      </FormSection>

      <FormSection title="Dokumen & Foto (KTP & Paspor)" icon={<IdCard className="w-5 h-5" />}>
        {/* KTP Section */}
        <FormField label="Nomor Induk Kependudukan (NIK)" required colSpan={true}>
          <input value={formData.ktp_number} onChange={(e) => set("ktp_number", e.target.value)} className={inputCls} required maxLength={16} />
        </FormField>
        <FormField label="Foto KTP" required colSpan={true}>
          <div className="space-y-2">
            {ktpPhotoFile && (
              <img 
                src={URL.createObjectURL(ktpPhotoFile)} 
                alt="Preview KTP" 
                className="h-28 rounded-xl object-cover border border-slate-200" 
              />
            )}
            <input 
              type="file" 
              accept="image/*" 
              className="block w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#7a1f1f]/5 file:text-[#7a1f1f] hover:file:bg-[#7a1f1f]/10 cursor-pointer"
              onChange={(e) => setKtpPhotoFile(e.target.files?.[0] || null)} 
              required 
            />
          </div>
        </FormField>

        {/* Paspor Section */}
        <FormField label="Nomor Paspor" required colSpan={true}>
          <input value={formData.passport_number} onChange={(e) => set("passport_number", e.target.value)} className={inputCls} required />
        </FormField>
        <FormField label="Foto Paspor" required colSpan={true}>
          <div className="space-y-2">
            {passportPhotoFile && (
              <img 
                src={URL.createObjectURL(passportPhotoFile)} 
                alt="Preview Paspor" 
                className="h-28 rounded-xl object-cover border border-slate-200" 
              />
            )}
            <input 
              type="file" 
              accept="image/*" 
              className="block w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#7a1f1f]/5 file:text-[#7a1f1f] hover:file:bg-[#7a1f1f]/10 cursor-pointer"
              onChange={(e) => setPassportPhotoFile(e.target.files?.[0] || null)} 
              required 
            />
          </div>
        </FormField>
      </FormSection>

      <FormSection title="Alamat & Pekerjaan" icon={<MapPin className="w-5 h-5" />}>
        <FormField label="Domisili Asal" required>
          <input value={formData.domicile} onChange={(e) => set("domicile", e.target.value)} className={inputCls} required />
        </FormField>
        <FormField label="Pekerjaan (Saudi)" required>
          <input value={formData.profession_saudi} onChange={(e) => set("profession_saudi", e.target.value)} className={inputCls} required />
        </FormField>
        <FormField label="Alamat di Indonesia" required colSpan>
          <textarea value={formData.indonesia_address} onChange={(e) => set("indonesia_address", e.target.value)} className={inputCls} rows={2} required />
        </FormField>
        <FormField label="Alamat Kedua / Saudi Arabia (Opsional)" colSpan>
          <textarea 
            value={formData.saudi_address} 
            onChange={(e) => set("saudi_address", e.target.value)} 
            className={inputCls} 
            rows={2} 
            placeholder="Masukkan alamat di Saudi Arabia (opsional)"
          />
          <p className="text-[10px] text-gray-400 mt-1">Gunakan field ini untuk menulis alamat kedua jamaah selama di Saudi Arabia jika ada.</p>
        </FormField>
      </FormSection>

      <div className="flex items-center justify-end gap-3 pt-6 pb-20">
        <button type="button" onClick={onCancel} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 transition-colors">
          Batal
        </button>
        <button type="submit" disabled={isLoading} className="inline-flex items-center justify-center px-8 py-2.5 rounded-xl text-sm font-bold text-white bg-[#7a1f1f] hover:bg-[#631818] transition-colors disabled:opacity-70 min-w-[140px]">
          {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Submit & Simpan"}
        </button>
      </div>
    </form>
  );
}

import React, { useState, useEffect, useCallback } from "react";
import { User, Globe, IdCard, MapPin, Loader2, CreditCard, Clock, Activity, Bus } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../../../services/axios";

function FormSection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100 bg-slate-50/50">
        <span className="text-[#7a1f1f]">{icon}</span>
        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">{title}</h3>
      </div>
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>
    </div>
  );
}

function FormField({ label, required, colSpan, children, subtitle }: { label: string; required?: boolean; colSpan?: boolean; children: React.ReactNode, subtitle?: string }) {
  return (
    <div className={colSpan ? "md:col-span-2" : ""}>
      <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {subtitle && <p className="text-[11px] text-gray-500 mb-2 leading-relaxed">{subtitle}</p>}
      {children}
    </div>
  );
}

const inputCls = "w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#7a1f1f] focus:ring-2 focus:ring-[#7a1f1f]/15 transition-all";
const selectCls = `${inputCls} bg-white`;

export default function HistoricalJamaahForm({ onCancel }: { onCancel: () => void }) {
  const [isLoading, setIsLoading] = useState(false);
  const [packagesList, setPackagesList] = useState<{ id: number; name: string; price?: string | number; visa_price?: string | number; dp?: string | number }[]>([]);
  
  const [formData, setFormData] = useState({
    service_type: "full_package",
    package: "",
    full_name: "",
    ktp_number: "",
    gender: "",
    place_of_birth: "",
    date_of_birth: "",
    phone: "",
    email: "",
    passport_number: "",
    passport_issue_date: "",
    passport_expiry_date: "",
    place_of_issue: "",
    saudi_address: "",
    domicile: "",
    profession_saudi: "",
    emergency_contact_indonesia: "",
    social_media_link: "",
    // Extra fields for historical
    status: "registered",
    visa_status: "form_filled",
    is_checked_in: "false",
    seat_number: "",
    invoice_status: "fully_paid",
    invoice_total_amount: "",
    invoice_dp_amount: "",
    can_edit_data: "false",
  });

  const [passportPhotoFile, setPassportPhotoFile] = useState<File | null>(null);
  const [ktpPhotoFile, setKtpPhotoFile] = useState<File | null>(null);

  const set = (field: string, value: string) => setFormData((prev) => ({ ...prev, [field]: value }));

  const setNumeric = (field: string, value: string) => {
    const cleaned = value.replace(/\D/g, ""); // strip non-digits
    setFormData((prev) => ({ ...prev, [field]: cleaned }));
  };

  const handleServiceTypeChange = (val: string) => {
    setFormData(prev => ({
      ...prev,
      service_type: val,
      package: "",
      invoice_total_amount: "",
      invoice_dp_amount: "",
      // Reset visa status if switching to full package
      visa_status: val === "visa_only" ? "form_filled" : prev.visa_status
    }));
  };

  const handlePackageChange = (packageId: string) => {
    const selectedPkg = packagesList.find(p => String(p.id) === String(packageId));
    if (!selectedPkg) {
      setFormData(prev => ({ ...prev, package: "", invoice_total_amount: "", invoice_dp_amount: "" }));
      return;
    }

    let total = "0";
    let dp = "0";

    if (formData.service_type === "visa_only") {
      total = String(selectedPkg.visa_price || selectedPkg.price || "0");
      dp = "0"; // No DP for visa only
    } else {
      total = String(selectedPkg.price || "0");
      dp = String(selectedPkg.dp || "0");
    }

    // Strip decimals if they are .00
    total = total.split(".")[0];
    dp = dp.split(".")[0];

    setFormData(prev => {
      const updated = {
        ...prev,
        package: packageId,
        invoice_total_amount: total,
      };

      // Set DP amount based on invoice_status
      if (prev.invoice_status === "fully_paid") {
        updated.invoice_dp_amount = total;
      } else if (prev.invoice_status === "dp_paid") {
        updated.invoice_dp_amount = dp;
      } else {
        updated.invoice_dp_amount = "0";
      }

      return updated;
    });
  };

  const handleInvoiceStatusChange = (statusVal: string) => {
    setFormData(prev => {
      const updated = { ...prev, invoice_status: statusVal };
      const selectedPkg = packagesList.find(p => String(p.id) === String(prev.package));
      
      let total = prev.invoice_total_amount || "0";
      let dp = "0";
      if (selectedPkg) {
        dp = String(selectedPkg.dp || "0").split(".")[0];
      }

      if (statusVal === "fully_paid") {
        updated.invoice_dp_amount = total;
      } else if (statusVal === "dp_paid") {
        updated.invoice_dp_amount = dp;
      } else {
        updated.invoice_dp_amount = "0";
      }

      return updated;
    });
  };

  const [showConfirmModal, setShowConfirmModal] = useState(false);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowConfirmModal(true);
  };

  const submitHistoricalData = async () => {
    setShowConfirmModal(false);
    setIsLoading(true);

    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([key, val]) => {
        if (val) fd.append(key, val);
      });
      if (passportPhotoFile) fd.append("passport_photo", passportPhotoFile);
      if (ktpPhotoFile) fd.append("ktp_photo", ktpPhotoFile);

      await api.post("/v1/jamaah/admin-create-historical/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Data historis berhasil ditambahkan!");
      window.location.href = "/admin/customers"; // Redirect and reload
    } catch (err: any) {
      const data = err?.response?.data;
      let errorMsg = "";
      if (data && typeof data === "object") {
        errorMsg = Object.entries(data)
          .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(", ") : JSON.stringify(val)}`)
          .join(" | ");
      } else {
        errorMsg = err?.response?.data?.detail || "Gagal menyimpan data historis.";
      }
      toast.error(errorMsg || "Gagal menyimpan data historis.");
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
            onChange={(e) => handleServiceTypeChange(e.target.value)} 
            className={selectCls} 
            required
          >
            <option value="full_package">Full Package</option>
            <option value="visa_only">Visa Only</option>
            <option value="reactivation_visa">Reactivation Visa</option>
          </select>
        </FormField>
        
        <FormField label="Pilih Paket" required>
          <select value={formData.package} onChange={(e) => handlePackageChange(e.target.value)} className={selectCls} required>
            <option value="">-- Pilih Paket --</option>
            {packagesList
              .filter((p: any) => {
                if (formData.service_type === "visa_only") return p.has_visa_only || p.package_type === "visa_only" || (p.visa_price && Number(p.visa_price) > 0);
                if (formData.service_type === "reactivation_visa") return p.package_type === "reactivation_visa";
                return p.package_type === "full_package" || (!p.has_visa_only && p.package_type !== "visa_only" && p.package_type !== "reactivation_visa" && p.package_type !== "land_arrangement");
              })
              .map((p: any) => (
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
        <FormField label="Tanggal Lahir">
          <input type="date" value={formData.date_of_birth} onChange={(e) => set("date_of_birth", e.target.value)} className={inputCls} />
        </FormField>
        <FormField label="Nomor Telepon" required>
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
        <FormField label="Email">
          <input type="email" value={formData.email} onChange={(e) => set("email", e.target.value)} className={inputCls} />
        </FormField>
        <FormField label="Kontak Darurat (Indonesia)" required>
          <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden focus-within:border-[#7a1f1f] focus-within:ring-2 focus-within:ring-[#7a1f1f]/15 transition-all">
            <span className="px-3 py-2.5 bg-slate-50 text-sm text-gray-500 border-r border-slate-200 shrink-0 font-medium">+62</span>
            <input 
              type="tel"
              className="flex-1 px-3 py-2.5 text-sm focus:outline-none bg-white"
              placeholder="81234567890"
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

      <FormSection title="Dokumen (Opsional)" icon={<IdCard className="w-5 h-5" />}>
        {/* KTP Section */}
        <FormField label="Nomor Induk Kependudukan (NIK)" required colSpan={true}>
          <input value={formData.ktp_number} onChange={(e) => setNumeric("ktp_number", e.target.value)} className={inputCls} required maxLength={16} />
        </FormField>
        <FormField label="Foto KTP" subtitle="Tidak wajib untuk data historis" colSpan={true}>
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
            />
          </div>
        </FormField>

        {/* Paspor Section */}
        <FormField label="Nomor Paspor" required colSpan={true}>
          <input value={formData.passport_number} onChange={(e) => set("passport_number", e.target.value)} className={inputCls} required />
        </FormField>
        <FormField label="Foto Paspor" subtitle="Tidak wajib untuk data historis" colSpan={true}>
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

      {/* ─── Status Operasional ─── */}
      <FormSection title="Status Operasional & Progres" icon={<Activity className="w-5 h-5" />}>
        <FormField label="Status Jamaah" required>
          <select value={formData.status} onChange={(e) => set("status", e.target.value)} className={selectCls}>
            <option value="pending_approval">Menunggu Persetujuan</option>
            <option value="registered">Disetujui (Approve)</option>
            <option value="manasik">Manasik</option>
            <option value="active">Aktif</option>
            <option value="departed">Sudah Berangkat</option>
            <option value="returned">Sudah Pulang</option>
            <option value="cancelled">Batal Keberangkatan</option>
          </select>
        </FormField>

        {formData.service_type === "visa_only" && (
          <FormField label="Status Pengajuan Visa">
            <select value={formData.visa_status} onChange={(e) => set("visa_status", e.target.value)} className={selectCls}>
              <option value="form_filled">Pengisian Formulir</option>
              <option value="payment_confirmed">Konfirmasi Pembayaran</option>
              <option value="doc_verified">Verifikasi Dokumen</option>
              <option value="data_inputted">Input Data ke Sistem</option>
              <option value="visa_processing">Proses Pengajuan Visa</option>
              <option value="visa_issued">Visa Telah Terbit</option>
            </select>
          </FormField>
        )}

        <FormField label="Akses Edit Mandiri">
          <select value={formData.can_edit_data} onChange={(e) => set("can_edit_data", e.target.value)} className={selectCls}>
            <option value="false">Terkunci (Tidak bisa edit)</option>
            <option value="true">Terbuka (Bisa edit mandiri)</option>
          </select>
        </FormField>
      </FormSection>

      {/* ─── Check-in ─── */}
      {formData.service_type === "full_package" && (
        <FormSection title="Status Check-in & Kursi" icon={<Bus className="w-5 h-5" />}>
          <FormField label="Sudah Check-in?">
            <select value={formData.is_checked_in} onChange={(e) => set("is_checked_in", e.target.value)} className={selectCls}>
              <option value="false">Belum</option>
              <option value="true">Sudah</option>
            </select>
          </FormField>
          
          <FormField label="Nomor Kursi (Opsional)">
            <input type="text" value={formData.seat_number} onChange={(e) => setNumeric("seat_number", e.target.value)} className={inputCls} placeholder="Contoh: 12" />
          </FormField>
        </FormSection>
      )}

      {/* ─── Tagihan & Pembayaran ─── */}
      <FormSection title="Tagihan & Invoice" icon={<CreditCard className="w-5 h-5" />}>
        <FormField label="Status Pembayaran" required>
          <select value={formData.invoice_status} onChange={(e) => handleInvoiceStatusChange(e.target.value)} className={selectCls} required>
            <option value="pending">Pending (Belum Bayar)</option>
            <option value="dp_paid">DP Dibayar</option>
            <option value="fully_paid">Lunas (Fully Paid)</option>
            <option value="cancelled">Dibatalkan</option>
            <option value="refunded">Refunded</option>
          </select>
        </FormField>

        <FormField label="Total Tagihan (Rp)" required subtitle="Nominal tagihan keseluruhan berdasarkan paket terpilih.">
          <input type="text" value={formData.invoice_total_amount} onChange={(e) => setNumeric("invoice_total_amount", e.target.value)} className={inputCls} required />
        </FormField>
        
        <FormField label="Nominal Sudah Dibayar (Rp)" subtitle="Jumlah DP atau pembayaran awal. Otomatis disesuaikan status.">
          <input type="text" value={formData.invoice_dp_amount} onChange={(e) => setNumeric("invoice_dp_amount", e.target.value)} className={inputCls} />
        </FormField>

        <div className="md:col-span-2 bg-[#7a1f1f]/5 border border-[#7a1f1f]/10 p-4 rounded-xl">
          <div className="flex justify-between items-center text-sm font-bold text-slate-700">
            <span>SISA TAGIHAN UNTUK PELUNASAN:</span>
            <span className="text-lg text-[#7a1f1f]">
              Rp {(() => {
                const total = Number(formData.invoice_total_amount || 0);
                const dp = Number(formData.invoice_dp_amount || 0);
                const remaining = formData.invoice_status === "fully_paid" ? 0 : Math.max(0, total - dp);
                return remaining.toLocaleString("id-ID");
              })()}
            </span>
          </div>
        </div>
      </FormSection>


      <div className="flex items-center justify-end gap-3 pt-6 pb-20">
        <button type="button" onClick={onCancel} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 transition-colors">
          Batal
        </button>
        <button type="submit" disabled={isLoading} className="inline-flex items-center justify-center px-8 py-2.5 rounded-xl text-sm font-bold text-white bg-[#7a1f1f] hover:bg-[#631818] transition-colors disabled:opacity-70 min-w-[140px]">
          {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Simpan Data Historis"}
        </button>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-black text-slate-900 mb-2">Konfirmasi Penyimpanan</h3>
            <p className="text-sm text-slate-500 leading-relaxed mb-6">
              Data historis jamaah ini akan disimpan langsung ke database sistem. Tagihan invoice akan otomatis diterbitkan. Apakah Anda yakin data ini sudah benar?
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 border border-slate-200 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={submitHistoricalData}
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-[#7a1f1f] hover:bg-[#631818] shadow-lg shadow-red-900/15 transition-colors"
              >
                Ya, Simpan Data
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

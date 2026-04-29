import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  ChevronLeft, 
  User, 
  CreditCard, 
  Phone, 
  Mail, 
  MapPin, 
  Briefcase, 
  Camera, 
  Upload,
  AlertCircle,
  Loader2,
  CheckCircle2
} from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import { useRegisterJamaah } from "../../hooks/useRegisterJamaah";

const RegisterPage: React.FC = () => {
  const { selectedPaket, setCurrentJamaah, setCurrentInvoice } = useBookingStore();
  const { register, loading, error: apiError } = useRegisterJamaah();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    full_name: "",
    ktp_number: "",
    phone: "",
    email: "",
    domicile: "",
    profession_saudi: "",
  });

  const [files, setFiles] = useState<{
    passport_photo: File | null;
    ktp_photo: File | null;
  }>({
    passport_photo: null,
    ktp_photo: null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!selectedPaket) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Sesi Habis</h2>
          <p className="text-gray-500 mb-6">Silakan pilih jadwal keberangkatan terlebih dahulu.</p>
          <Link 
            to="/jadwal-bus" 
            className="block w-full bg-[#8B1E3F] text-white py-4 rounded-2xl font-bold"
          >
            Pilih Jadwal
          </Link>
        </div>
      </div>
    );
  }

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.full_name) newErrors.full_name = "Nama lengkap wajib diisi";
    if (!formData.ktp_number) newErrors.ktp_number = "Nomor KTP wajib diisi";
    else if (formData.ktp_number.length !== 16) newErrors.ktp_number = "Nomor KTP harus 16 digit";
    if (!formData.phone) newErrors.phone = "Nomor HP wajib diisi";
    if (!formData.email) newErrors.email = "Email wajib diisi";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Format email tidak valid";
    if (!formData.domicile) newErrors.domicile = "Kota tinggal wajib diisi";
    if (!formData.profession_saudi) newErrors.profession_saudi = "Pekerjaan wajib diisi";
    if (!files.passport_photo) newErrors.passport_photo = "Foto paspor wajib diupload";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const response = await register({
        package: selectedPaket.id,
        ...formData,
        passport_photo: files.passport_photo!,
        ktp_photo: files.ktp_photo || undefined,
      });

      if (response) {
        setCurrentJamaah(response);
        if (response.invoice) {
            setCurrentInvoice(response.invoice);
        }
        navigate("/invoice-detail");
      }
    } catch (err) {
      console.error("Registration error", err);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: "passport_photo" | "ktp_photo") => {
    if (e.target.files && e.target.files[0]) {
      setFiles({ ...files, [field]: e.target.files[0] });
      if (errors[field]) {
        const newErrors = { ...errors };
        delete newErrors[field];
        setErrors(newErrors);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-20">
      {/* Header */}
      <div className="bg-white px-6 pt-12 pb-6 flex items-center gap-4 sticky top-0 z-10 border-b border-gray-100 shadow-sm">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-gray-500">
          <ChevronLeft size={24} />
        </button>
        <div>
          <h1 className="text-xl font-bold text-[#111]">Pendaftaran Jamaah</h1>
          <p className="text-xs text-gray-400 font-medium">{selectedPaket.name}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8 max-w-2xl mx-auto">
        {/* Step Info */}
        <div className="bg-[#8B1E3F]/5 rounded-3xl p-6 border border-[#8B1E3F]/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#8B1E3F] text-white flex items-center justify-center font-bold text-lg">1</div>
          <div>
            <h3 className="font-bold text-[#8B1E3F]">Data Diri & Dokumen</h3>
            <p className="text-xs text-gray-500 font-medium">Lengkapi data untuk proses verifikasi</p>
          </div>
        </div>

        {/* Form Fields */}
        <div className="space-y-5">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-gray-700 ml-1">Nama Lengkap (Sesuai Paspor)</label>
            <div className="relative group">
              <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#8B1E3F] transition-colors" />
              <input 
                type="text" 
                placeholder="Masukkan nama lengkap"
                className={`w-full bg-white border-2 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all ${errors.full_name ? "border-red-300 focus:border-red-500" : "border-gray-100 focus:border-[#8B1E3F]"}`}
                value={formData.full_name}
                onChange={(e) => setFormData({...formData, full_name: e.target.value})}
              />
            </div>
            {errors.full_name && <p className="text-xs text-red-500 font-bold ml-1">{errors.full_name}</p>}
          </div>

          {/* KTP Number */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-gray-700 ml-1">Nomor KTP (16 Digit)</label>
            <div className="relative group">
              <CreditCard size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#8B1E3F] transition-colors" />
              <input 
                type="text" 
                inputMode="numeric"
                placeholder="320xxxxxxxxxxxxx"
                className={`w-full bg-white border-2 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all ${errors.ktp_number ? "border-red-300 focus:border-red-500" : "border-gray-100 focus:border-[#8B1E3F]"}`}
                value={formData.ktp_number}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  if (val.length <= 16) setFormData({...formData, ktp_number: val});
                }}
              />
            </div>
            {errors.ktp_number && <p className="text-xs text-red-500 font-bold ml-1">{errors.ktp_number}</p>}
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-gray-700 ml-1">Nomor WhatsApp Aktif</label>
            <div className="relative group">
              <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#8B1E3F] transition-colors" />
              <input 
                type="tel" 
                placeholder="628xxxxxxxx"
                className={`w-full bg-white border-2 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all ${errors.phone ? "border-red-300 focus:border-red-500" : "border-gray-100 focus:border-[#8B1E3F]"}`}
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
              />
            </div>
            {errors.phone && <p className="text-xs text-red-500 font-bold ml-1">{errors.phone}</p>}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-gray-700 ml-1">Alamat Email</label>
            <div className="relative group">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#8B1E3F] transition-colors" />
              <input 
                type="email" 
                placeholder="contoh@email.com"
                className={`w-full bg-white border-2 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all ${errors.email ? "border-red-300 focus:border-red-500" : "border-gray-100 focus:border-[#8B1E3F]"}`}
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
            </div>
            {errors.email && <p className="text-xs text-red-500 font-bold ml-1">{errors.email}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Domicile */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-gray-700 ml-1">Kota Tinggal</label>
              <div className="relative group">
                <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#8B1E3F] transition-colors" />
                <input 
                  type="text" 
                  placeholder="Makkah"
                  className={`w-full bg-white border-2 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all ${errors.domicile ? "border-red-300 focus:border-red-500" : "border-gray-100 focus:border-[#8B1E3F]"}`}
                  value={formData.domicile}
                  onChange={(e) => setFormData({...formData, domicile: e.target.value})}
                />
              </div>
            </div>

            {/* Profession */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-gray-700 ml-1">Pekerjaan</label>
              <div className="relative group">
                <Briefcase size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#8B1E3F] transition-colors" />
                <input 
                  type="text" 
                  placeholder="Pekerja"
                  className={`w-full bg-white border-2 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all ${errors.profession_saudi ? "border-red-300 focus:border-red-500" : "border-gray-100 focus:border-[#8B1E3F]"}`}
                  value={formData.profession_saudi}
                  onChange={(e) => setFormData({...formData, profession_saudi: e.target.value})}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Document Upload */}
        <div className="space-y-6">
          <h3 className="text-lg font-bold text-[#111] px-1">Dokumen Pendukung</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Passport Photo */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1 flex items-center gap-2">
                Foto Paspor <span className="text-red-500">*</span>
              </label>
              <div 
                className={`relative h-44 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${files.passport_photo ? "border-emerald-200 bg-emerald-50" : errors.passport_photo ? "border-red-300 bg-red-50" : "border-gray-200 bg-white hover:border-[#8B1E3F]/30"}`}
                onClick={() => document.getElementById("passport_photo")?.click()}
              >
                {files.passport_photo ? (
                  <>
                    <CheckCircle2 size={32} className="text-emerald-500 mb-2" />
                    <span className="text-xs font-bold text-emerald-700 px-4 text-center truncate w-full">{files.passport_photo.name}</span>
                    <button 
                      type="button" 
                      className="mt-2 text-[10px] font-black uppercase text-gray-400 hover:text-red-500"
                      onClick={(e) => { e.stopPropagation(); setFiles({...files, passport_photo: null}); }}
                    >Ganti File</button>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-400 mb-2">
                      <Camera size={24} />
                    </div>
                    <span className="text-xs font-bold text-gray-400">Klik untuk upload Paspor</span>
                  </>
                )}
                <input 
                  id="passport_photo" 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={(e) => handleFileChange(e, "passport_photo")} 
                />
              </div>
              {errors.passport_photo && <p className="text-xs text-red-500 font-bold ml-1">{errors.passport_photo}</p>}
            </div>

            {/* KTP Photo */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Foto KTP (Opsional)</label>
              <div 
                className={`relative h-44 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${files.ktp_photo ? "border-emerald-200 bg-emerald-50" : "border-gray-200 bg-white hover:border-[#8B1E3F]/30"}`}
                onClick={() => document.getElementById("ktp_photo")?.click()}
              >
                {files.ktp_photo ? (
                  <>
                    <CheckCircle2 size={32} className="text-emerald-500 mb-2" />
                    <span className="text-xs font-bold text-emerald-700 px-4 text-center truncate w-full">{files.ktp_photo.name}</span>
                    <button 
                      type="button" 
                      className="mt-2 text-[10px] font-black uppercase text-gray-400 hover:text-red-500"
                      onClick={(e) => { e.stopPropagation(); setFiles({...files, ktp_photo: null}); }}
                    >Ganti File</button>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-400 mb-2">
                      <Upload size={24} />
                    </div>
                    <span className="text-xs font-bold text-gray-400">Klik untuk upload KTP</span>
                  </>
                )}
                <input 
                  id="ktp_photo" 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={(e) => handleFileChange(e, "ktp_photo")} 
                />
              </div>
            </div>
          </div>
        </div>

        {/* API Error Message */}
        {apiError && (
          <div className="bg-red-50 border border-red-100 rounded-2xl p-4 flex gap-3 items-start">
            <AlertCircle size={20} className="text-red-500 shrink-0 mt-0.5" />
            <div className="text-xs text-red-700 font-medium">
              {typeof apiError === "string" ? apiError : Object.entries(apiError).map(([k, v]) => `${k}: ${v}`).join(", ")}
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button 
          type="submit"
          disabled={loading}
          className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] disabled:bg-gray-300 text-white font-bold py-5 rounded-[24px] text-[16px] shadow-xl shadow-maroon-900/10 transition-all flex items-center justify-center gap-3"
        >
          {loading ? (
            <>
              <Loader2 size={20} className="animate-spin" />
              Memproses Pendaftaran...
            </>
          ) : (
            "Daftar Sekarang"
          )}
        </button>
      </form>
    </div>
  );
};

export default RegisterPage;

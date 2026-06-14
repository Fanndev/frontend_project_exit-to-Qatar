import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Loader2,
  AlertCircle,
  User,
  Phone,
  Upload,
  X,
  IdCard,
  MapPin
} from "lucide-react";
import useVisaStore from "../../stores/useVisaStore";
import useDepartureWaveStore from "../../stores/useDepartureWaveStore";

const VisaRegistrationPage: React.FC = () => {
  const navigate = useNavigate();
  const { applyVisa, isLoading } = useVisaStore();
  const { simpleWaves, getSimpleWaves, isLoading: isWavesLoading } = useDepartureWaveStore();

  const [currentStep, setCurrentStep] = useState(1);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdVisaId, setCreatedVisaId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    departure_wave_id: "",
    full_name: "",
    passport_number: "",
    contact_phone: "",
    emergency_phone: "",
    disclaimer: false,
  });
  
  const [passportPhoto, setPassportPhoto] = useState<File | null>(null);

  useEffect(() => {
    getSimpleWaves();
  }, [getSimpleWaves]);

  const validateImage = (file: File) => {
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!validTypes.includes(file.type)) {
      setError("File harus berupa gambar (JPG, PNG, atau WEBP).");
      return false;
    }
    setError(null);
    return true;
  };

  const validateStep1 = () => {
    if (!formData.departure_wave_id) return "Silakan pilih gelombang keberangkatan.";
    if (!formData.full_name) return "Nama lengkap wajib diisi.";
    if (formData.full_name.length > 200) return "Nama lengkap maksimal 200 karakter.";
    if (!formData.passport_number) return "Nomor paspor wajib diisi.";
    if (formData.passport_number.length > 20) return "Nomor paspor maksimal 20 karakter.";
    
    let contact = formData.contact_phone;
    if (contact.startsWith("0")) contact = "62" + contact.substring(1);
    if (!contact || !contact.startsWith("62")) return "Nomor telepon/WhatsApp wajib diisi dan diawali 62 atau 0.";
    if (contact.length < 10 || contact.length > 20) return "Nomor telepon/WhatsApp harus antara 10 - 20 digit.";
    
    let emergency = formData.emergency_phone;
    if (emergency.startsWith("0")) emergency = "62" + emergency.substring(1);
    if (!emergency || !emergency.startsWith("62")) return "Nomor darurat wajib diisi dan diawali 62 atau 0.";
    if (emergency.length < 10 || emergency.length > 20) return "Nomor darurat harus antara 10 - 20 digit.";
    
    return null;
  };

  const validateStep2 = () => {
    if (!formData.disclaimer) return "Anda harus menyetujui syarat dan ketentuan.";
    return null;
  };

  const handleNextStep = async () => {
    setError(null);

    if (currentStep === 1) {
      const err = validateStep1();
      if (err) { setError(err); return; }
      
      let contact = formData.contact_phone;
      if (contact.startsWith("0")) contact = "62" + contact.substring(1);
      
      let emergency = formData.emergency_phone;
      if (emergency.startsWith("0")) emergency = "62" + emergency.substring(1);
      
      setFormData({ ...formData, contact_phone: contact, emergency_phone: emergency });
      
      setCurrentStep(2);
      window.scrollTo(0, 0);
    }
    else if (currentStep === 2) {
      const err = validateStep2();
      if (err) { setError(err); return; }

      try {
        const payload = {
          departure_wave_id: Number(formData.departure_wave_id),
          full_name: formData.full_name,
          passport_number: formData.passport_number,
          contact_phone: formData.contact_phone,
          emergency_phone: formData.emergency_phone,
          disclaimer: formData.disclaimer,
          passport_photo: passportPhoto
        };

        const res = await applyVisa(payload);
        if (res?.data?.id) {
          setCreatedVisaId(res.data.id);
          setShowSuccessModal(true);
        }
      } catch (e: any) {
        if (e.response?.data?.errors) {
          const errors = e.response.data.errors;
          const firstErrorKey = Object.keys(errors)[0];
          const firstErrorMessage = errors[firstErrorKey][0] || errors[firstErrorKey];
          setError(`Input tidak valid (${firstErrorKey}): ${firstErrorMessage}`);
        } else {
          setError(e.response?.data?.message || "Terjadi kesalahan saat mengirim pengajuan.");
        }
      }
    }
  };

  const selectedWave = simpleWaves.find(w => w.id === Number(formData.departure_wave_id));

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-32">
      {/* HEADER */}
      <div className="bg-white px-6 pt-12 pb-6 flex items-center justify-between sticky top-0 z-30 border-b border-gray-50">
        <button onClick={() => currentStep > 1 ? setCurrentStep(currentStep - 1) : navigate(-1)} className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-900 transition-all active:scale-90">
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <h1 className="text-lg font-black text-gray-900 uppercase tracking-tight">Pendaftaran Visa</h1>
          <p className="text-[10px] text-rose-500 font-bold uppercase tracking-widest">VISA ONLY</p>
        </div>
        <div className="w-10" />
      </div>

      <div className="max-w-xl mx-auto px-6 mt-8">

        {/* STEPPER PROGRESS */}
        <div className="flex gap-2 mb-10">
          <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${currentStep >= 1 ? "bg-[#8B1E3F]" : "bg-gray-100"}`} />
          <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${currentStep >= 2 ? "bg-[#8B1E3F]" : "bg-gray-100"}`} />
        </div>

        {/* STEP 1: DATA DIRI */}
        {currentStep === 1 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-3">
              <h2 className="text-2xl font-black text-gray-900 leading-tight">Data Pemohon Visa</h2>
              <p className="text-sm text-gray-400 font-medium">Lengkapi informasi diri untuk pengajuan visa Anda.</p>
            </div>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Pilih Gelombang *</label>
                <div className="relative">
                  <MapPin size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <select
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 appearance-none cursor-pointer"
                    value={formData.departure_wave_id}
                    onChange={(e) => setFormData({ ...formData, departure_wave_id: e.target.value })}
                    disabled={isWavesLoading}
                  >
                    <option value="" disabled>Pilih Jadwal Keberangkatan</option>
                    {simpleWaves.map((wave) => (
                      <option key={wave.id} value={wave.id}>
                        {wave.wave_name} - {wave.package_name} (Berangkat: {wave.departure_date})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nama Sesuai Paspor *</label>
                <div className="relative">
                  <User size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Ahmad Fauzi"
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nomor Paspor *</label>
                <div className="relative">
                  <IdCard size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="A1234567"
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                    value={formData.passport_number}
                    onChange={(e) => setFormData({ ...formData, passport_number: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nomor WhatsApp *</label>
                <div className="relative">
                  <Phone size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    placeholder="628xxxxxxxxxx"
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                    value={formData.contact_phone}
                    onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value.replace(/\D/g, "") })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Kontak Darurat *</label>
                <div className="relative">
                  <Phone size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    placeholder="628xxxxxxxxxx"
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                    value={formData.emergency_phone}
                    onChange={(e) => setFormData({ ...formData, emergency_phone: e.target.value.replace(/\D/g, "") })}
                  />
                </div>
              </div>
            </div>

            {error && <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100">
              <AlertCircle size={14} /> {error}
            </div>}

            <button
              onClick={handleNextStep}
              className="w-full bg-gray-900 text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-gray-200"
            >
              Lanjutkan <ChevronRight size={18} />
            </button>
          </div>
        )}

        {/* STEP 2: DOKUMEN & DISCLAIMER */}
        {currentStep === 2 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="space-y-3">
              <h2 className="text-2xl font-black text-gray-900 leading-tight">Unggah Dokumen</h2>
              <p className="text-sm text-gray-400 font-medium">Unggah foto paspor (opsional) dan setujui syarat & ketentuan.</p>
            </div>

            <div className="space-y-3 pt-2">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Foto Paspor (Opsional)</label>
              <div
                className={`relative h-44 rounded-[32px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${passportPhoto ? "border-emerald-500/30 bg-emerald-50/30" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
                onClick={() => document.getElementById("passport_photo")?.click()}
              >
                {passportPhoto ? (
                  <div className="flex flex-col items-center animate-in zoom-in-95 duration-300 text-center px-6">
                    <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-3">
                      <CheckCircle2 size={24} />
                    </div>
                    <span className="text-[11px] font-black text-emerald-800 line-clamp-1">{passportPhoto.name}</span>
                    <button className="mt-1 text-[9px] font-black text-emerald-600/50 uppercase" onClick={(e) => { e.stopPropagation(); setPassportPhoto(null); }}>Ganti Foto</button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center px-6">
                    <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-gray-400 mb-3">
                      <Upload size={20} />
                    </div>
                    <span className="text-[13px] font-black text-gray-900">Upload Foto Paspor</span>
                  </div>
                )}
                <input id="passport_photo" type="file" accept="image/jpeg,image/png,image/webp,image/jpg" className="hidden" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && validateImage(file)) setPassportPhoto(file);
                }} />
              </div>
            </div>

            {selectedWave && (
              <div className="bg-[#F8FAFC] rounded-[28px] p-5 flex flex-col gap-2 border border-slate-100">
                <p className="text-[11px] text-slate-500 font-bold uppercase tracking-widest">Informasi Biaya</p>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-gray-700">DP Visa:</span>
                  <span className="text-sm font-black text-[#8B1E3F]">Rp {Number(selectedWave.visa_dp || 0).toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-gray-700">Total Biaya Visa:</span>
                  <span className="text-sm font-black text-gray-900">Rp {Number(selectedWave.visa_price || 0).toLocaleString('id-ID')}</span>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
              <input
                type="checkbox"
                id="disclaimer"
                className="mt-1 w-5 h-5 rounded border-gray-300 text-[#8B1E3F] focus:ring-[#8B1E3F]"
                checked={formData.disclaimer}
                onChange={(e) => setFormData({ ...formData, disclaimer: e.target.checked })}
              />
              <label htmlFor="disclaimer" className="text-sm text-gray-600 leading-relaxed cursor-pointer select-none">
                Saya menyatakan bahwa data yang saya masukkan adalah benar dan saya menyetujui seluruh syarat & ketentuan layanan pengurusan Visa.
              </label>
            </div>

            {error && <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100 mt-4">
              <AlertCircle size={14} /> {error}
            </div>}

            <button
              disabled={isLoading}
              onClick={handleNextStep}
              className="w-full bg-[#8B1E3F] text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-rose-900/20 disabled:bg-gray-200 disabled:shadow-none mt-6"
            >
              {isLoading ? <Loader2 className="animate-spin" /> : <>Kirim Pengajuan <CheckCircle2 size={18} /></>}
            </button>
          </div>
        )}

      </div>

      {/* SUCCESS MODAL */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-sm rounded-[40px] p-8 shadow-2xl animate-in zoom-in-95 duration-300 relative overflow-hidden">
            <button onClick={() => { setShowSuccessModal(false); navigate("/"); }} className="absolute top-6 right-6 text-gray-400 hover:text-gray-900 transition-colors">
              <X size={24} />
            </button>

            <div className="flex flex-col items-center text-center space-y-6">
              <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 shadow-inner">
                <CheckCircle2 size={44} />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-gray-900">Pengajuan Berhasil!</h3>
                <p className="text-sm text-gray-400 font-medium">Data Anda telah kami terima. Silakan selesaikan pembayaran untuk memproses Visa Anda.</p>
              </div>

              <div className="w-full bg-gray-50 rounded-3xl p-6 space-y-4 text-left border border-gray-100">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Nama</span>
                  <span className="text-sm font-bold text-gray-900">{formData.full_name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Paspor</span>
                  <span className="text-sm font-bold text-gray-900">{formData.passport_number}</span>
                </div>
              </div>

              <button
                onClick={() => { setShowSuccessModal(false); if(createdVisaId) navigate(`/visa-payment/${createdVisaId}`); else navigate("/"); }}
                className="w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-gray-200 active:scale-[0.98] transition-all"
              >
                Lanjutkan ke Pembayaran
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default VisaRegistrationPage;

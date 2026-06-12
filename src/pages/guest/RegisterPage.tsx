import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Camera,
  CheckCircle2,
  Loader2,
  AlertCircle,
  CreditCard,
  User,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Upload,
  ShieldCheck,
  X,
  IdCard,
  CalendarDays,
} from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import { useJamaahStore } from "../../stores/useJamaahStore";
import usePaymentStore from "../../stores/paymentStore";
import api from "../../services/axios";

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedPaket } = useBookingStore();
  const { preCheck, createData, isLoading } = useJamaahStore();
  const { uploadBankTransfer, isLoading: isPaymentLoading } = usePaymentStore();

  // ── STEPS ──
  const [currentStep, setCurrentStep] = useState(1);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // ── PAYMENT API STATE ──
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [isLoadingBankAccounts, setIsLoadingBankAccounts] = useState(false);

  React.useEffect(() => {
    if (currentStep === 3 && paymentMethod === 'transfer_manual') {
      const fetchBankAccounts = async () => {
        setIsLoadingBankAccounts(true);
        try {
          const response = await api.get("/v1/payment/bank-accounts/");
          if (response.data && response.data.data) {
            setBankAccounts(response.data.data);
          }
        } catch (err) {
          console.error(err);
        } finally {
          setIsLoadingBankAccounts(false);
        }
      };
      fetchBankAccounts();
    }
  }, [currentStep]);


  // ── STEP 1 DATA ──
  const [nik, setNik] = useState("");
  const [ktpPhoto, setKtpPhoto] = useState<File | null>(null);

  // ── STEP 2 DATA ──
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    email: "",
    domicile: "",
    profession_saudi: "",
    gender: "",
    passport_number: "",
    indonesia_address: "",
    emergency_contact_indonesia: "",
    place_of_birth: "",
    date_of_birth: "",
  });
  const [passportPhoto, setPassportPhoto] = useState<File | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer_manual' | 'payment_gateway'>('cash');
  const [transferProof, setTransferProof] = useState<File | null>(null);

  if (!selectedPaket) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mb-6">
          <AlertCircle size={40} className="text-rose-500" />
        </div>
        <h2 className="text-2xl font-black text-gray-900 mb-2">Sesi Habis</h2>
        <p className="text-gray-500 mb-8 leading-relaxed">Silakan pilih kembali jadwal bus Anda.</p>
        <button onClick={() => navigate("/jadwal-bus")} className="w-full max-w-xs bg-[#8B1E3F] text-white py-4 rounded-2xl font-bold">
          Pilih Jadwal
        </button>
      </div>
    );
  }

  // Helper untuk validasi tipe gambar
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
    if (!ktpPhoto) return "Foto KTP wajib diunggah.";
    if (!nik || nik.length !== 16) return "Nomor KTP (NIK) harus 16 digit.";
    return null;
  };

  const validateStep2 = () => {
    if (!formData.full_name) return "Nama lengkap wajib diisi.";
    if (!formData.gender) return "Jenis kelamin wajib dipilih.";
    if (!formData.phone) return "Nomor WhatsApp wajib diisi.";
    if (!formData.email) return "Email wajib diisi.";
    if (!formData.domicile) return "Kota domisili wajib diisi.";
    if (!formData.profession_saudi) return "Pekerjaan wajib diisi.";
    if (!formData.passport_number) return "Nomor paspor wajib diisi.";
    if (!formData.indonesia_address) return "Alamat Indonesia wajib diisi.";
    if (!formData.emergency_contact_indonesia) return "Kontak darurat Indonesia wajib diisi.";
    if (!passportPhoto) return "Foto Paspor wajib diunggah.";
    return null;
  };

  const handleNextStep = async () => {
    setError(null);

    if (currentStep === 1) {
      const err = validateStep1();
      if (err) { setError(err); return; }

      const result = await preCheck({
        package_id: selectedPaket.id,
        ktp_number: nik
      });

      if (result) {
        setCurrentStep(2);
        window.scrollTo(0, 0);
      }
    }
    else if (currentStep === 2) {
      const err = validateStep2();
      if (err) { setError(err); return; }

      setCurrentStep(3);
      window.scrollTo(0, 0);
    }
    else if (currentStep === 3) {
      if (paymentMethod === 'transfer_manual' && !transferProof) {
        setError("Bukti transfer wajib diunggah.");
        return;
      }

      const res = await createData({
        package_id: selectedPaket.id,
        ktp_number: nik,
        ktp_photo: ktpPhoto!,
        passport_photo: passportPhoto!,
        payment_type: "dp",
        ...formData
      });

      if (paymentMethod === 'transfer_manual' && res && res.data && res.data.invoice) {
        const uploadRes = await uploadBankTransfer({
          invoice_id: res.data.invoice.id,
          payment_type: "dp",
          transfer_proof: transferProof!
        });

        if (uploadRes) {
          setShowSuccessModal(true);
        } else {
          setError("Gagal mengunggah bukti transfer, namun pendaftaran Anda sudah berhasil.");
        }
      } else if (res) {
        setShowSuccessModal(true);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-32">
      {/* HEADER */}
      <div className="bg-white px-6 pt-12 pb-6 flex items-center justify-between sticky top-0 z-30 border-b border-gray-50">
        <button onClick={() => currentStep > 1 ? setCurrentStep(currentStep - 1) : navigate(-1)} className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-900 transition-all active:scale-90">
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <h1 className="text-lg font-black text-gray-900 uppercase tracking-tight">Pendaftaran</h1>
          <p className="text-[10px] text-rose-500 font-bold uppercase tracking-widest">{selectedPaket.name}</p>
        </div>
        <div className="w-10" />
      </div>

      <div className="max-w-xl mx-auto px-6 mt-8">

        {/* STEPPER PROGRESS */}
        <div className="flex gap-2 mb-10">
          <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${currentStep >= 1 ? "bg-[#8B1E3F]" : "bg-gray-100"}`} />
          <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${currentStep >= 2 ? "bg-[#8B1E3F]" : "bg-gray-100"}`} />
          <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${currentStep >= 3 ? "bg-[#8B1E3F]" : "bg-gray-100"}`} />
        </div>

        {/* STEP 1: KTP UPLOAD & NIK CHECK */}
        {currentStep === 1 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-3">
              <h2 className="text-2xl font-black text-gray-900 leading-tight">Verifikasi Identitas</h2>
              <p className="text-sm text-gray-400 font-medium">Unggah foto KTP dan masukkan NIK Anda untuk memulai pendaftaran.</p>
            </div>

            <div className="space-y-3">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Foto KTP</label>
              <div
                className={`relative h-56 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden ${ktpPhoto ? "border-emerald-500/30 bg-emerald-50/30" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
                onClick={() => document.getElementById("ktp_photo")?.click()}
              >
                {ktpPhoto ? (
                  <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                    <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
                      <CheckCircle2 size={32} />
                    </div>
                    <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{ktpPhoto.name}</span>
                    <button className="mt-2 text-[10px] font-black text-emerald-600/50 uppercase hover:text-rose-500 transition-colors" onClick={(e) => { e.stopPropagation(); setKtpPhoto(null); }}>Ganti Foto</button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center px-6">
                    <div className="w-16 h-16 rounded-3xl bg-white shadow-sm flex items-center justify-center text-[#8B1E3F] mb-4">
                      <Camera size={28} />
                    </div>
                    <span className="text-[14px] font-black text-gray-900">Ketuk untuk Ambil Foto KTP</span>
                    <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-tighter">Pastikan data terlihat jelas</p>
                  </div>
                )}
                <input id="ktp_photo" type="file" accept="image/jpeg,image/png,image/webp,image/jpg" className="hidden" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && validateImage(file)) setKtpPhoto(file);
                }} />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nomor KTP (NIK)</label>
              <div className="relative">
                <CreditCard size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="320xxxxxxxxxxxxx"
                  className="w-full bg-gray-50 border-none rounded-[24px] py-5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                  value={nik}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    if (val.length <= 16) setNik(val);
                  }}
                />
              </div>
            </div>

            <div className="bg-[#F8FAFC] rounded-[28px] p-5 flex gap-4 border border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-sm">
                <ShieldCheck size={20} className="text-blue-500" />
              </div>
              <p className="text-[11px] text-slate-500 font-bold leading-relaxed">
                Pengecekan NIK diperlukan untuk memastikan Anda belum terdaftar pada paket <span className="text-gray-900">"{selectedPaket.name}"</span>.
              </p>
            </div>

            {error && <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100">
              <AlertCircle size={14} /> {error}
            </div>}

            <button
              disabled={isLoading}
              onClick={handleNextStep}
              className="w-full bg-gray-900 text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-gray-200 disabled:bg-gray-200"
            >
              {isLoading ? <Loader2 className="animate-spin" /> : <>Validasi Identitas <ChevronRight size={18} /></>}
            </button>
          </div>
        )}

        {/* STEP 2: COMPLETE DATA & PASSPORT */}
        {currentStep === 2 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="space-y-3">
              <h2 className="text-2xl font-black text-gray-900 leading-tight">Lengkapi Data</h2>
              <p className="text-sm text-gray-400 font-medium">Lengkapi informasi diri dan unggah paspor untuk keperluan manifes.</p>
            </div>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nama Lengkap</label>
                <div className="relative">
                  <User size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Sesuai KTP / Paspor"
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nomor WhatsApp</label>
                  <div className="relative">
                    <Phone size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="tel"
                      placeholder="628xxxxxxxx"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Email</label>
                  <div className="relative">
                    <Mail size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="email"
                      placeholder="email@example.com"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Kota Domisili</label>
                  <div className="relative">
                    <MapPin size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Makkah"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-4 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      value={formData.domicile}
                      onChange={(e) => setFormData({ ...formData, domicile: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Pekerjaan</label>
                  <div className="relative">
                    <Briefcase size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Driver"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-4 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      value={formData.profession_saudi}
                      onChange={(e) => setFormData({ ...formData, profession_saudi: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Gender */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Jenis Kelamin *</label>
                <div className="grid grid-cols-2 gap-3">
                  {[{ value: "male", label: "Laki-laki" }, { value: "female", label: "Perempuan" }].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: opt.value })}
                      className={`py-4 rounded-[22px] text-sm font-bold transition-all border-2 ${formData.gender === opt.value
                        ? "bg-[#8B1E3F] text-white border-[#8B1E3F]"
                        : "bg-gray-50 text-gray-600 border-gray-100 hover:border-gray-200"
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Birth Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Tempat Lahir</label>
                  <div className="relative">
                    <MapPin size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Jakarta"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-4 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      value={formData.place_of_birth}
                      onChange={(e) => setFormData({ ...formData, place_of_birth: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Tanggal Lahir</label>
                  <div className="relative">
                    <CalendarDays size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="date"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-4 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      value={formData.date_of_birth}
                      onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Passport Number */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nomor Paspor *</label>
                <div className="relative">
                  <IdCard size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="A12345678"
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                    value={formData.passport_number}
                    onChange={(e) => setFormData({ ...formData, passport_number: e.target.value })}
                  />
                </div>
              </div>

              {/* Indonesia Address */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Alamat Indonesia *</label>
                <div className="relative">
                  <MapPin size={18} className="absolute left-5 top-5 text-gray-400" />
                  <textarea
                    placeholder="Alamat lengkap di Indonesia"
                    rows={2}
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300 resize-none"
                    value={formData.indonesia_address}
                    onChange={(e) => setFormData({ ...formData, indonesia_address: e.target.value })}
                  />
                </div>
              </div>

              {/* Emergency Contact Indonesia */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Kontak Darurat Indonesia *</label>
                <div className="relative">
                  <Phone size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    placeholder="628xxxxxxxx"
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                    value={formData.emergency_contact_indonesia}
                    onChange={(e) => setFormData({ ...formData, emergency_contact_indonesia: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Foto Paspor</label>
                <div
                  className={`relative h-44 rounded-[32px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden ${passportPhoto ? "border-emerald-500/30 bg-emerald-50/30" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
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
            </div>

            {error && <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100 mt-4">
              <AlertCircle size={14} /> {error}
            </div>}

            <button
              disabled={isLoading}
              onClick={handleNextStep}
              className="w-full bg-[#8B1E3F] text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-rose-900/20 disabled:bg-gray-200 disabled:shadow-none mt-6"
            >
              {isLoading ? <Loader2 className="animate-spin" /> : <>Lanjut ke Pembayaran <ChevronRight size={18} /></>}
            </button>
          </div>
        )}

        {/* STEP 3: UPLOAD PAYMENT PROOF */}
        {currentStep === 3 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="space-y-3">
              <h2 className="text-2xl font-black text-gray-900 leading-tight">Metode Pembayaran</h2>
              <p className="text-sm text-gray-400 font-medium">Pilih metode pembayaran dan selesaikan pendaftaran Anda.</p>
            </div>

            {/* Payment Method */}
            <div className="space-y-1.5 pt-2">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Metode Pembayaran *</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { value: "cash", label: "Cash (Tunai)" },
                  { value: "transfer_manual", label: "Transfer Manual" },
                  { value: "payment_gateway", label: "Payment Gateway" }
                ].map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      if (opt.value === 'payment_gateway') {
                        return;
                      }
                      setPaymentMethod(opt.value as any)
                    }}
                    className={`py-4 rounded-[22px] text-sm font-bold transition-all border-2 flex flex-col items-center justify-center ${paymentMethod === opt.value
                      ? "bg-[#8B1E3F] text-white border-[#8B1E3F]"
                      : "bg-gray-50 text-gray-600 border-gray-100 hover:border-gray-200"
                      } ${opt.value === 'payment_gateway' ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <span>{opt.label}</span>
                    {opt.value === 'payment_gateway' && <span className="text-[10px] mt-1 opacity-70 font-normal">Belum Tersedia</span>}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'transfer_manual' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                  <h4 className="text-xs font-black text-blue-900 uppercase tracking-widest mb-2">Informasi Rekening</h4>
                  {isLoadingBankAccounts ? (
                    <div className="flex items-center gap-2 text-blue-600 text-sm">
                      <Loader2 size={16} className="animate-spin" /> Memuat data rekening...
                    </div>
                  ) : bankAccounts.length > 0 ? (
                    <div className="space-y-3">
                      {bankAccounts.map((account: any) => (
                        <div key={account.id} className="bg-white rounded-xl p-3 shadow-sm border border-blue-50">
                          <p className="text-xs text-gray-500 font-medium">{account.bank_name}</p>
                          <p className="text-sm font-black text-gray-900 tracking-wider">{account.account_number}</p>
                          <p className="text-[10px] text-gray-400 uppercase mt-0.5">{account.account_name}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-blue-600">Tidak ada data rekening tersedia.</p>
                  )}
                </div>

                <div className="space-y-3">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Bukti Transfer</label>
                  <div
                    className={`relative h-64 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden ${transferProof ? "border-emerald-500/30 bg-emerald-50/30" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
                    onClick={() => document.getElementById("transfer_proof")?.click()}
                  >
                    {transferProof ? (
                      <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                        <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
                          <CheckCircle2 size={32} />
                        </div>
                        <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{transferProof.name}</span>
                        <button className="mt-2 text-[10px] font-black text-emerald-600/50 uppercase hover:text-rose-500 transition-colors" onClick={(e) => { e.stopPropagation(); setTransferProof(null); }}>Ganti Foto</button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-center px-6">
                        <div className="w-16 h-16 rounded-3xl bg-white shadow-sm flex items-center justify-center text-[#8B1E3F] mb-4">
                          <Upload size={28} />
                        </div>
                        <span className="text-[14px] font-black text-gray-900">Ketuk untuk Ambil Foto/Screenshot</span>
                      </div>
                    )}
                    <input id="transfer_proof" type="file" accept="image/jpeg,image/png,image/webp,image/jpg" className="hidden" onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file && validateImage(file)) setTransferProof(file);
                    }} />
                  </div>
                </div>
              </div>
            )}

            {error && <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100">
              <AlertCircle size={14} /> {error}
            </div>}

            <button
              disabled={isLoading || isPaymentLoading}
              onClick={handleNextStep}
              className="w-full bg-[#8B1E3F] text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-rose-900/20 disabled:bg-gray-200 disabled:shadow-none"
            >
              {(isLoading || isPaymentLoading) ? <Loader2 className="animate-spin" /> : <>{paymentMethod === 'transfer_manual' ? 'Upload & Selesaikan' : 'Selesaikan Pendaftaran'} <ChevronRight size={18} /></>}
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
                <h3 className="text-2xl font-black text-gray-900">Pendaftaran Berhasil!</h3>
                <p className="text-sm text-gray-400 font-medium">Data Anda telah kami terima. Berikut adalah rangkuman data Anda:</p>
              </div>

              <div className="w-full bg-gray-50 rounded-3xl p-6 space-y-4 text-left border border-gray-100">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Nama</span>
                  <span className="text-sm font-bold text-gray-900">{formData.full_name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">NIK</span>
                  <span className="text-sm font-bold text-gray-900">{nik}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">WhatsApp</span>
                  <span className="text-sm font-bold text-gray-900">{formData.phone}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Paket</span>
                  <span className="text-sm font-bold text-[#8B1E3F]">{selectedPaket.name}</span>
                </div>
              </div>

              <button
                onClick={() => { setShowSuccessModal(false); navigate("/"); }}
                className="w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-gray-200 active:scale-[0.98] transition-all"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default RegisterPage;

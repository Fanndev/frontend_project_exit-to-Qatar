import { useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import api from "../../../../services/axios";
import AdminLayout from "../../../../layouts/AdminLayout";
import { toast } from "react-toastify";
import { Button } from "../../../../components/ui/button";
import {
  ArrowLeft, Save, User, Phone, Mail, MapPin, Briefcase,
  IdCard, CalendarDays, Globe, FileImage, Bus,
} from "lucide-react";

// ─── Field Components ─────────────────────────────────────────────────────────

function FormSection({ title, icon, children }: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100">
        <span className="text-[#7a1f1f]">{icon}</span>
        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">{title}</h3>
      </div>
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>
    </div>
  );
}

function FormField({ label, required, colSpan, children }: {
  label: string;
  required?: boolean;
  colSpan?: boolean;
  children: React.ReactNode;
}) {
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

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function CustomerForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");

  const [isLoading, setIsLoading] = useState(false);
  const [packagesList, setPackagesList] = useState<{ id: number; name: string }[]>([]);

  const [formData, setFormData] = useState({
    package: "",
    service_type: "",
    full_name: "",
    ktp_number: "",
    gender: "",
    place_of_birth: "",
    date_of_birth: "",
    domicile: "",
    profession_saudi: "",
    phone: "",
    email: "",
    passport_number: "",
    passport_issue_date: "",
    passport_expiry_date: "",
    place_of_issue: "",
    saudi_address: "",
    emergency_contact_indonesia: "",
    social_media_link: "",
    seat_number: "",
    status: "",
    can_edit_data: false,
    flight_number: "",
    flight_origin: "CGK",
    flight_destination: "JED",
    visa_flight_departure_at: "",
    booked_duration_days: "30",
    include_hotel_aziziyyah: false,
  });

  const [passportPhotoFile, setPassportPhotoFile] = useState<File | null>(null);
  const [ktpPhotoFile, setKtpPhotoFile] = useState<File | null>(null);
  
  const [visaDocumentFile, setVisaDocumentFile] = useState<File | null>(null);
  const [ticketDocumentFile, setTicketDocumentFile] = useState<File | null>(null);

  const [existingPassportUrl, setExistingPassportUrl] = useState<string | null>(null);
  const [existingKtpUrl, setExistingKtpUrl] = useState<string | null>(null);
  const [existingVisaUrl, setExistingVisaUrl] = useState<string | null>(null);
  const [existingTicketUrl, setExistingTicketUrl] = useState<string | null>(null);

  const set = (field: string, value: string) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  // Fetch packages for dropdown
  const fetchPackages = useCallback(async () => {
    try {
      const res = await api.get("/v1/paket/?page_size=100");
      const data = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setPackagesList(Array.isArray(data) ? data : []);
    } catch { /* silent */ }
  }, []);

  // Load existing data when editing
  useEffect(() => {
    fetchPackages();
    if (id) {
      api.get(`/v1/jamaah/${id}`).then((res) => {
        const raw = res.data?.data ?? res.data;
        setFormData({
          package: typeof raw.package === "object" ? String(raw.package?.id ?? "") : String(raw.package ?? ""),
          service_type: raw.service_type ?? "",
          full_name: raw.full_name ?? "",
          ktp_number: raw.ktp_number ?? "",
          gender: raw.gender ?? "",
          place_of_birth: raw.place_of_birth ?? "",
          date_of_birth: raw.date_of_birth ?? "",
          domicile: raw.domicile ?? "",
          profession_saudi: raw.profession_saudi ?? "",
          phone: raw.phone ?? "",
          email: raw.email ?? "",
          passport_number: raw.passport_number ?? "",
          passport_issue_date: raw.passport_issue_date ?? "",
          passport_expiry_date: raw.passport_expiry_date ?? "",
          place_of_issue: raw.place_of_issue ?? "",
          saudi_address: raw.saudi_address ?? "",
          emergency_contact_indonesia: raw.emergency_contact_indonesia ?? "",
          social_media_link: raw.social_media_link ?? "",
          seat_number: raw.seat_number ? String(raw.seat_number) : "",
          status: raw.status ?? "",
          can_edit_data: raw.can_edit_data ?? false,
          flight_number: raw.flight_number ?? "",
          flight_origin: raw.flight_origin ?? "CGK",
          flight_destination: raw.flight_destination ?? "JED",
          visa_flight_departure_at: raw.visa_flight_departure_at ? String(raw.visa_flight_departure_at).slice(0, 16) : "",
          booked_duration_days: raw.booked_duration_days ? String(raw.booked_duration_days) : "30",
          include_hotel_aziziyyah: !!raw.include_hotel_aziziyyah,
        });
        if (raw.passport_photo) setExistingPassportUrl(raw.passport_photo);
        if (raw.ktp_photo) setExistingKtpUrl(raw.ktp_photo);
        if (raw.visa_document) setExistingVisaUrl(raw.visa_document);
        if (raw.ticket_document) setExistingTicketUrl(raw.ticket_document);
      }).catch(() => toast.error("Gagal memuat data jamaah."));
    }
  }, [id, fetchPackages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validations
    if (!formData.full_name.trim()) { toast.error("Nama lengkap wajib diisi."); return; }
    if (!formData.ktp_number || formData.ktp_number.length !== 16) { toast.error("Nomor KTP harus 16 digit."); return; }
    if (!formData.phone.trim()) { toast.error("Nomor HP wajib diisi."); return; }
    if (!formData.email.trim()) { toast.error("Email wajib diisi."); return; }
    if (!formData.passport_number.trim()) { toast.error("Nomor Paspor wajib diisi."); return; }
    if (!formData.emergency_contact_indonesia.trim()) { toast.error("Kontak darurat Indonesia wajib diisi."); return; }

    setIsLoading(true);
    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (v !== "" && v !== null && v !== undefined) fd.append(k, v as string);
      });
      if (passportPhotoFile) fd.append("passport_photo", passportPhotoFile);
      if (ktpPhotoFile) fd.append("ktp_photo", ktpPhotoFile);
      if (visaDocumentFile) fd.append("visa_document", visaDocumentFile);
      if (ticketDocumentFile) fd.append("ticket_document", ticketDocumentFile);

      if (id) {
        await api.patch(`/v1/jamaah/${id}/`, fd);
        toast.success("Data jamaah berhasil diperbarui.");
      } else {
        await api.post("/v1/jamaah/", fd);
        toast.success("Jamaah berhasil didaftarkan.");
      }
      navigate(-1);
    } catch (err: any) {
      const detail = err?.response?.data?.detail
        || Object.values(err?.response?.data ?? {}).flat().join(" ")
        || "Gagal menyimpan data.";
      toast.error(String(detail));
    } finally {
      setIsLoading(false);
    }
  };

  const baseUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/api\/?$/, "");
  const resolveUrl = (url: string) => url.startsWith("http") ? url : `${baseUrl}${url.startsWith("/") ? "" : "/"}${url}`;

  return (
    <AdminLayout>
      <div className="container mx-auto py-1 max-w-4xl">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#7a1f1f] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{id ? "Edit Data Jamaah" : "Tambah Jamaah"}</h1>
            <p className="text-xs text-gray-400">{id ? `ID: ${id}` : "Registrasi manual oleh admin"}</p>
          </div>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading}
            className="gap-2 bg-[#7a1f1f] hover:bg-[#651818] text-white px-5"
          >
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {isLoading ? "Menyimpan..." : "Simpan Data"}
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Section: Informasi Paket */}
          <FormSection title="Informasi Paket" icon={<Bus className="w-4 h-4" />}>
            <FormField label="Paket" required colSpan>
              <select className={selectCls} value={formData.package} onChange={e => set("package", e.target.value)}>
                <option value="">-- Pilih Paket --</option>
                {packagesList.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Tipe Layanan">
              <select className={selectCls} value={formData.service_type} onChange={e => set("service_type", e.target.value)}>
                <option value="">-- Pilih Tipe --</option>
                <option value="full_package">Full Paket</option>
                <option value="visa_only">Visa Only</option>
              </select>
            </FormField>
            <FormField label="Nomor Kursi">
              <input
                type="number"
                className={inputCls}
                placeholder="Nomor kursi (opsional)"
                value={formData.seat_number}
                onChange={e => set("seat_number", e.target.value)}
              />
            </FormField>
          </FormSection>

          {/* Section: Data Pribadi */}
          <FormSection title="Data Pribadi" icon={<User className="w-4 h-4" />}>
            <FormField label="Nama Lengkap" required colSpan>
              <input
                type="text"
                className={inputCls}
                placeholder="Nama sesuai KTP / Paspor"
                value={formData.full_name}
                onChange={e => set("full_name", e.target.value)}
              />
            </FormField>
            <FormField label="Nomor KTP (NIK)" required>
              <input
                type="text"
                maxLength={16}
                className={inputCls}
                placeholder="16 digit NIK"
                value={formData.ktp_number}
                onChange={e => set("ktp_number", e.target.value.replace(/\D/g, ""))}
              />
            </FormField>
            <FormField label="Jenis Kelamin" required>
              <select className={selectCls} value={formData.gender} onChange={e => set("gender", e.target.value)}>
                <option value="">-- Pilih --</option>
                <option value="male">Laki-laki</option>
                <option value="female">Perempuan</option>
              </select>
            </FormField>
            <FormField label="Tempat Lahir">
              <input
                type="text"
                className={inputCls}
                placeholder="Kota tempat lahir"
                value={formData.place_of_birth}
                onChange={e => set("place_of_birth", e.target.value)}
              />
            </FormField>
            <FormField label="Tanggal Lahir">
              <input
                type="date"
                className={inputCls}
                value={formData.date_of_birth}
                onChange={e => set("date_of_birth", e.target.value)}
              />
            </FormField>
            <FormField label="Domisili" required>
              <input
                type="text"
                className={inputCls}
                placeholder="Kota/Kabupaten domisili"
                value={formData.domicile}
                onChange={e => set("domicile", e.target.value)}
              />
            </FormField>
            <FormField label="Profesi di Saudi" required>
              <input
                type="text"
                className={inputCls}
                placeholder="Profesi saat di Arab Saudi"
                value={formData.profession_saudi}
                onChange={e => set("profession_saudi", e.target.value)}
              />
            </FormField>
            {id && (
              <FormField label="Status Keberangkatan / Approval">
                <select
                  className={selectCls}
                  value={formData.status}
                  onChange={e => set("status", e.target.value)}
                >
                  {formData.service_type === "full_package" ? (
                    <>
                      <option value="pending_approval">Menunggu Persetujuan</option>
                      <option value="registered">Disetujui (Approve)</option>
                      <option value="rejected">Ditolak (Reject)</option>
                      <option value="cancelled">Batal Keberangkatan</option>
                    </>
                  ) : (
                    <>
                      <option value="pending_approval">Menunggu Persetujuan</option>
                      <option value="registered">Disetujui (Approve)</option>
                      <option value="manasik">Manasik</option>
                      <option value="active">Aktif</option>
                      <option value="inactive">Tidak Aktif</option>
                      <option value="departed">Sudah Berangkat</option>
                      <option value="returned">Sudah Pulang</option>
                      <option value="cancelled">Batal Keberangkatan</option>
                      <option value="blacklist">Blacklist</option>
                      <option value="switched">Switched</option>
                      <option value="rejected">Ditolak (Reject)</option>
                    </>
                  )}
                </select>
              </FormField>
            )}
            <FormField label="Akses Ubah Data di Tracker">
              <label className="flex items-center gap-2 cursor-pointer mt-2">
                <input
                  type="checkbox"
                  className="w-4 h-4 text-[#7a1f1f] rounded border-gray-300 focus:ring-[#7a1f1f]"
                  checked={formData.can_edit_data}
                  onChange={(e) => setFormData(prev => ({ ...prev, can_edit_data: e.target.checked as any }))}
                />
                <span className="text-sm text-gray-700">Izinkan jamaah mengubah data mereka sendiri</span>
              </label>
            </FormField>
          </FormSection>

          {/* Section: Kontak */}
          <FormSection title="Kontak" icon={<Phone className="w-4 h-4" />}>
            <FormField label="Nomor HP" required>
              <input
                type="tel"
                className={inputCls}
                placeholder="08xxxxxxxxx"
                value={formData.phone}
                onChange={e => set("phone", e.target.value.replace(/\D/g, ""))}
              />
            </FormField>
            <FormField label="Email" required>
              <input
                type="email"
                className={inputCls}
                placeholder="email@contoh.com"
                value={formData.email}
                onChange={e => set("email", e.target.value)}
              />
            </FormField>
            <FormField label="Link Media Sosial" colSpan>
              <input
                type="text"
                className={inputCls}
                placeholder="https://instagram.com/username"
                value={formData.social_media_link}
                onChange={e => set("social_media_link", e.target.value)}
              />
            </FormField>
          </FormSection>

          {/* Section: Data Paspor */}
          <FormSection title="Data Paspor" icon={<IdCard className="w-4 h-4" />}>
            <FormField label="Nomor Paspor" required>
              <input
                type="text"
                className={inputCls}
                placeholder="Nomor paspor"
                value={formData.passport_number}
                onChange={e => set("passport_number", e.target.value)}
              />
            </FormField>
            <FormField label="Tempat Penerbitan Paspor">
              <input
                type="text"
                className={inputCls}
                placeholder="Kota penerbit paspor"
                value={formData.place_of_issue}
                onChange={e => set("place_of_issue", e.target.value)}
              />
            </FormField>
            <FormField label="Tanggal Terbit Paspor">
              <input
                type="date"
                className={inputCls}
                value={formData.passport_issue_date}
                onChange={e => set("passport_issue_date", e.target.value)}
              />
            </FormField>
            <FormField label="Tanggal Kedaluwarsa Paspor">
              <input
                type="date"
                className={inputCls}
                value={formData.passport_expiry_date}
                onChange={e => set("passport_expiry_date", e.target.value)}
              />
            </FormField>
          </FormSection>

          {/* Section: Alamat & Kontak Darurat */}
          <FormSection title="Alamat & Kontak Darurat" icon={<MapPin className="w-4 h-4" />}>
            <FormField label="Alamat Saudi (Opsional)" colSpan>
              <input
                type="text"
                className={inputCls}
                placeholder="Alamat di Saudi Arabia (opsional)"
                value={formData.saudi_address}
                onChange={e => set("saudi_address", e.target.value)}
              />
            </FormField>
            <FormField label="Kontak Darurat Indonesia" required colSpan>
              <input
                type="tel"
                className={inputCls}
                placeholder="08xxxxxxxxx"
                value={formData.emergency_contact_indonesia}
                onChange={e => set("emergency_contact_indonesia", e.target.value.replace(/\D/g, ""))}
              />
            </FormField>
          </FormSection>

          {/* Section: Penerbangan & Pengurusan Visa */}
          <FormSection title="Jadwal Penerbangan & Layanan Visa" icon={<Globe className="w-4 h-4" />}>
            <FormField label="Tanggal & Jam Penerbangan">
              <input
                type="datetime-local"
                className={inputCls}
                value={formData.visa_flight_departure_at}
                onChange={e => set("visa_flight_departure_at", e.target.value)}
              />
            </FormField>
            <FormField label="Nomor Penerbangan (Flight Number)">
              <input
                type="text"
                className={inputCls}
                placeholder="Contoh: GA123 / SV819"
                value={formData.flight_number}
                onChange={e => set("flight_number", e.target.value.toUpperCase())}
              />
            </FormField>
            <FormField label="Rute Asal (Origin)">
              <input
                type="text"
                className={inputCls}
                placeholder="CGK"
                value={formData.flight_origin}
                onChange={e => set("flight_origin", e.target.value.toUpperCase())}
              />
            </FormField>
            <FormField label="Rute Tujuan (Destination)">
              <input
                type="text"
                className={inputCls}
                placeholder="JED"
                value={formData.flight_destination}
                onChange={e => set("flight_destination", e.target.value.toUpperCase())}
              />
            </FormField>
            <FormField label="Durasi Varian Visa">
              <select
                className={selectCls}
                value={formData.booked_duration_days}
                onChange={e => set("booked_duration_days", e.target.value)}
              >
                {[9, 12, 16, 30, 60, 90].map(dur => (
                  <option key={dur} value={String(dur)}>{dur} Hari</option>
                ))}
              </select>
            </FormField>
            <FormField label="Akomodasi Hotel Aziziyyah">
              <label className="flex items-start gap-2.5 cursor-pointer mt-2">
                <input
                  type="checkbox"
                  className="w-4 h-4 text-[#7a1f1f] rounded border-gray-300 focus:ring-[#7a1f1f] mt-0.5"
                  checked={formData.include_hotel_aziziyyah}
                  onChange={e => setFormData(p => ({ ...p, include_hotel_aziziyyah: e.target.checked }))}
                />
                <div>
                  <span className="text-sm font-semibold text-slate-700 block">Include Hotel Aziziyyah</span>
                  <span className="text-xs text-slate-400 block">Biaya dinamis menyesuaikan event/musim di Arab Saudi</span>
                </div>
              </label>
            </FormField>
          </FormSection>

          {/* Section: Dokumen Foto */}
          <FormSection title="Dokumen Foto" icon={<FileImage className="w-4 h-4" />}>
            <FormField label="Foto Paspor" required={!id}>
              <div className="space-y-2">
                {existingPassportUrl && !passportPhotoFile && (
                  <img src={resolveUrl(existingPassportUrl)} alt="Paspor" className="h-28 rounded-xl object-cover border border-slate-200" />
                )}
                {passportPhotoFile && (
                  <img src={URL.createObjectURL(passportPhotoFile)} alt="Preview" className="h-28 rounded-xl object-cover border border-slate-200" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="block w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#7a1f1f]/5 file:text-[#7a1f1f] hover:file:bg-[#7a1f1f]/10 cursor-pointer"
                  onChange={e => setPassportPhotoFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </FormField>
            <FormField label="Foto KTP">
              <div className="space-y-2">
                {existingKtpUrl && !ktpPhotoFile && (
                  <img src={resolveUrl(existingKtpUrl)} alt="KTP" className="h-28 rounded-xl object-cover border border-slate-200" />
                )}
                {ktpPhotoFile && (
                  <img src={URL.createObjectURL(ktpPhotoFile)} alt="Preview" className="h-28 rounded-xl object-cover border border-slate-200" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="block w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#7a1f1f]/5 file:text-[#7a1f1f] hover:file:bg-[#7a1f1f]/10 cursor-pointer"
                  onChange={e => setKtpPhotoFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </FormField>
          </FormSection>

          {/* Section: Dokumen Perjalanan */}
          <FormSection title="Dokumen Perjalanan (Visa & Tiket)" icon={<IdCard className="w-4 h-4" />}>
            <FormField label="Dokumen Visa (PDF)">
              <div className="space-y-2">
                {existingVisaUrl && !visaDocumentFile && (
                  <div className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-600">
                    <span className="truncate">Dokumen Tersedia</span>
                    <a href={resolveUrl(existingVisaUrl)} target="_blank" rel="noreferrer" className="text-blue-600 font-bold ml-auto shrink-0 hover:underline">Lihat</a>
                  </div>
                )}
                {visaDocumentFile && (
                  <div className="flex items-center gap-2 p-2 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700 font-bold">
                    <span className="truncate">{visaDocumentFile.name}</span>
                  </div>
                )}
                <input
                  type="file"
                  accept="application/pdf"
                  className="block w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#7a1f1f]/5 file:text-[#7a1f1f] hover:file:bg-[#7a1f1f]/10 cursor-pointer"
                  onChange={e => setVisaDocumentFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </FormField>
            
            <FormField label="Dokumen Tiket Pesawat (PDF)">
              <div className="space-y-2">
                {existingTicketUrl && !ticketDocumentFile && (
                  <div className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-600">
                    <span className="truncate">Dokumen Tersedia</span>
                    <a href={resolveUrl(existingTicketUrl)} target="_blank" rel="noreferrer" className="text-blue-600 font-bold ml-auto shrink-0 hover:underline">Lihat</a>
                  </div>
                )}
                {ticketDocumentFile && (
                  <div className="flex items-center gap-2 p-2 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700 font-bold">
                    <span className="truncate">{ticketDocumentFile.name}</span>
                  </div>
                )}
                <input
                  type="file"
                  accept="application/pdf"
                  className="block w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#7a1f1f]/5 file:text-[#7a1f1f] hover:file:bg-[#7a1f1f]/10 cursor-pointer"
                  onChange={e => setTicketDocumentFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </FormField>
          </FormSection>

          {/* Bottom action */}
          <div className="flex justify-end pt-2 pb-8">
            <Button
              type="submit"
              disabled={isLoading}
              className="gap-2 bg-[#7a1f1f] hover:bg-[#651818] text-white px-8 py-3 text-sm font-bold"
            >
              {isLoading ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isLoading ? "Menyimpan..." : id ? "Simpan Perubahan" : "Daftarkan Jamaah"}
            </Button>
          </div>

        </form>
      </div>
    </AdminLayout>
  );
}

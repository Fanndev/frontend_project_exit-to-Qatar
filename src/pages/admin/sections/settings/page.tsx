import React, { useEffect, useState } from "react";
import { Settings, Save, MessageSquare, Info, Send, Coins, ArrowRightLeft, Sparkles, KeyRound, Lock, Eye, EyeOff, CheckCircle2, Clock } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../../../services/axios";
import { useSettingsStore } from "../../../../stores/settingsStore";
import { Button } from "../../../../components/ui/button";
import AdminLayout from "../../../../layouts/AdminLayout";
import { TemplateSection } from "../../../../components/admin/TemplateSection";
import { SendPreparationBroadcastModal } from "../../../../components/admin/SendPreparationBroadcastModal";
import { DEFAULT_SAR_RATE, formatRupiah, formatSar, convertIdrToSar } from "../../../../utils/currency";
import { company } from "../../../../config/company";

const DEFAULT_WA_REGISTRATION = "Assalamualaikum, {{name}} 🕌\n\n✅ PENDAFTARAN BERHASIL!\n\n📋 DETAIL PENDAFTARAN\n* Paket: {{package_name}}\n* No. Invoice: {{invoice_number}}\n\n💳 TAGIHAN PEMBAYARAN\n* Total: {{total_amount}}\n* Down Payment: {{dp_amount}}\n\n{{bank_info}}📌 CARA PEMBAYARAN\n1. Transfer sesuai nominal ke rekening di atas.\n2. Simpan bukti transfer.\n3. Upload bukti transfer melalui website untuk proses konfirmasi.\n\n💵 PEMBAYARAN DI TEMPAT\nJika memilih pembayaran di tempat, mohon menyiapkan uang pas sesuai nominal pembayaran agar proses pembayaran lebih cepat dan tidak perlu menunggu kembalian.\n\n⚠️ Segera lakukan pembayaran agar pendaftaran dan kursi Anda dapat segera dikonfirmasi.\n\nJazakumullahu khairan 🙏\n\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";
const DEFAULT_WA_PROOF_UPLOADED = "Assalamualaikum, {{name}}! 🙏\n\n📋 BUKTI TRANSFER TELAH DITERIMA 📄\n\n* Invoice: {{invoice_number}}\n* Nominal: {{amount}}\n* Status: ⏳ Menunggu Verifikasi\n\nTerima kasih telah mengirimkan bukti transfer. 🙏\n\n📌 Selanjutnya:\nTim Exit By Misykat akan segera melakukan verifikasi pembayaran.\n\nJika membutuhkan bantuan, silakan hubungi:\n\n👤 Tim Admin Exit By Misykat\n💬 https://wa.me/6287824111114\n\nTerima kasih atas perhatian dan kerja samanya.🙏😇\n\n🇶🇦 EXIT QATAR BY MISYKAT\n🚌 Exit Hemat, Perjalanan Hebat";
const DEFAULT_WA_PAYMENT_DP = "Assalamu'alaikum, *{{name}}*! 🕌\n\n✅ *DP berhasil diterima!*\n\n📋 *Detail Pembayaran:*\n• Invoice: {{invoice_number}}\n• Nominal: *{{amount}}*\n• Tipe: DP\n\n💳 Sisa pembayaran: *{{remaining_amount}}*\nSilakan lunasi sebelum jatuh tempo.\n\n{{whatsapp_group}}\nJazakumullah khairan 🙏\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";
const DEFAULT_WA_PAYMENT_FULL = "PENDAFTARAN ANDA TELAH DISETUJUI & DIKONFIRMASI!\n\n📋 DETAIL PENDAFTARAN\n* Paket: {{package_name}}\n* Tanggal Keberangkatan: {{departure_date}}\n* No. Invoice: {{invoice_number}}\n* Bus: {{bus_name}}\n* No. Kursi: {{seat_number}}\n\n✅ PEMBAYARAN TELAH DIKONFIRMASI\n\nPembayaran Anda telah berhasil diverifikasi oleh sistem.\n\n📋 INFORMASI KEBERANGKATAN\n\n📍 Titik Kumpul:\nhttps://maps.app.goo.gl/cygDdk65iAyzfhJBA?g_st=ic\n\n🕔 Jam Keberangkatan:\n17.00 SLT (Saudi Local Time) 🇸🇦\n\n⏳ Wajib Tiba:\n1 jam sebelum keberangkatan, paling lambat 16.00 SLT\n\n🕌 PERSIAPAN SEBELUM BERANGKAT\n\nJangan lupa menunaikan shalat Ashar terlebih dahulu sebelum berangkat. 🤲\n\n📱 GRUP WHATSAPP KEBERANGKATAN\n\n🔗 Link Grup WhatsApp:\n{{whatsapp_group}}\n\nMohon hadir tepat waktu.\n\nJazakumullahu khairan 🙏\n\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";
const DEFAULT_WA_INSTALLMENT = "Assalamu'alaikum, *{{name}}*! 🕌\n\n✅ *Pembayaran Cicilan Berhasil Diterima!*\n\n📋 *Detail Transaksi:*\n• Paket: {{package_name}}\n• Invoice: {{invoice_number}}\n• Nominal Cicilan: *{{amount}}*\n• Sisa Tagihan: *{{remaining_amount}}*\n\nTerima kasih atas pembayaran Anda.\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";
const DEFAULT_WA_PAYMENT_FAILED = "Assalamu'alaikum, {{name}}.\n\n❌ PENDAFTARAN BELUM TERKONFIRMASI\n\nMohon maaf, pendaftaran Anda untuk:\n\n📋 Paket: {{package_name}}\n\nbelum dapat kami konfirmasi.\n\n📝 Keterangan:\n{{reason}}\n\n➡️ LANJUTAN:\nSilakan buka data pribadi Anda di Lacak Visa untuk melakukan perbaikan.\n\nJika membutuhkan bantuan:\n👤 Tim Admin Exit By Misykat\n💬 https://wa.me/6287824111114\n\nTerima kasih.🙏\n\n🇶🇦 EXIT QATAR BY MISYKAT\n🚌 Exit Hemat, Perjalanan Hebat";
const DEFAULT_WA_CANCELLED = "Assalamualaikum, *{{name}}*.\n\n❌ PENDAFTARAN BELUM TERKONFIRMASI\n\nMohon maaf, pendaftaran Anda untuk:\n\n📋 Paket: {{package_name}}\n\nbelum dapat kami konfirmasi.\n\n📝 Keterangan:\n{{reason}}\n\n➡️ LANJUTAN:\nSilakan buka data pribadi Anda di Lacak Visa.\n\nJika membutuhkan bantuan:\n👤 Tim Admin Exit By Misykat\n💬 https://wa.me/6287824111114\n\nTerima kasih.🙏\n\n🇶🇦 EXIT QATAR BY MISYKAT\n🚌 Exit Hemat, Perjalanan Hebat";
const DEFAULT_WA_TRANSFER = "Assalamu'alaikum, *{{name}}*! 🕌\n\n✅ *Pindah Paket Berhasil!*\n\n📋 *Detail Perubahan:*\n• Paket Lama: {{old_package_name}}\n• Paket Baru: *{{new_package_name}}*\n• Tanggal Berangkat: {{new_departure_date}}\n• Nomor Bus: {{bus_number}}\n• Nomor Kursi: {{seat_number}}\n\n💳 *Info Pembayaran:*\n• Total: {{total_amount}}\n• Sisa: *{{remaining_amount}}*\n\nSegera lunasi pembayaran Anda untuk mendapatkan QR Code.\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";
const DEFAULT_WA_REFUND_APPROVED = "Assalamu'alaikum, *{{name}}*! 🕌\n\n✅ *Permintaan Refund Disetujui!*\n\n📋 *Detail Refund:*\n• Invoice: {{invoice_number}}\n• Jumlah Refund: *{{amount}}*\n\nDana akan segera dikembalikan.\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";
const DEFAULT_WA_REFUND_REJECTED = "Assalamu'alaikum, *{{name}}*.\n\n❌ Mohon maaf, permintaan refund Anda *tidak dapat diproses.*\n\n📋 *Detail:*\n• Invoice: {{invoice_number}}\n• Jumlah yang Diminta: {{amount}}\n\n📝 *Alasan:* {{reason}}\n\nJika ada pertanyaan:\n📞 {{company_wa}}\n\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";
const DEFAULT_WA_VISA_AWAL = "Assalamualaikum, {{name}}\n\nPemberitahuan: Masa aktif visa Anda akan segera berakhir.\n\nSisa Masa Berlaku: *{{days_remaining}} Hari*\nTanggal Kedaluwarsa: {{visa_expiry_date}}\n\nMohon segera mengurus kepulangan atau perpanjangan visa Anda.\n\nJazakumullahu khairan,\nEXIT BY MISYKAT";
const DEFAULT_WA_VISA_SEDANG = "Assalamualaikum, {{name}}\n\nPeringatan: Masa aktif visa Anda tinggal sebentar lagi.\n\nSisa Masa Berlaku: *{{days_remaining}} Hari*\nTanggal Kedaluwarsa: {{visa_expiry_date}}\n\nMohon segera mengurus kepulangan atau perpanjangan visa Anda.\n\nJazakumullahu khairan,\nEXIT BY MISYKAT";
const DEFAULT_WA_VISA_KERAS = "Assalamualaikum, {{name}}\n\nPERINGATAN KERAS: Masa aktif visa Anda HAMPIR HABIS!\n\nSisa Masa Berlaku: *{{days_remaining}} Hari*\nTanggal Kedaluwarsa: {{visa_expiry_date}}\n\nMohon segera mengurus kepulangan atau perpanjangan visa Anda.\n\nJazakumullahu khairan,\nEXIT BY MISYKAT";
const DEFAULT_WA_PENDING_REMINDER = "Assalamu'alaikum, *{{name}}*.\n\n📋 Invoice Anda *{{invoice_number}}* masih pending.\n⏰ Sudah {{days_ago}} hari sejak pendaftaran.\n\nSegera lakukan pembayaran untuk mengamankan kursi Anda.\nJika tidak ada konfirmasi dalam {{days_left}} hari, pendaftaran akan dibatalkan.\n\n📞 Hubungi kami: {{company_wa}}\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";
const DEFAULT_WA_PENDING_CANCEL = "Assalamu'alaikum, *{{name}}*.\n\n❌ Mohon maaf, pendaftaran Anda telah dibatalkan.\n📋 Invoice: *{{invoice_number}}*\nAlasan: Tidak ada konfirmasi pembayaran dalam {{days_pending}} hari.\n\nAnda dapat mendaftar kembali kapan saja.\n📞 Hubungi kami: {{company_wa}}\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";

const DEFAULT_WA_STAGE_PREPARATION = "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Persiapan*\n\nPaket perjalanan Anda saat ini telah memasuki tahap *Persiapan*. Tim kami sedang menyiapkan segala kebutuhan perjalanan Anda.\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT";
const DEFAULT_WA_STAGE_DATA_VERIFICATION = "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Verifikasi Data*\n\nPaket perjalanan Anda saat ini memasuki tahap *Verifikasi Data*. Mohon periksa kembali kelengkapan paspor dan data pribadi Anda.\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT";
const DEFAULT_WA_STAGE_DEPARTURE_PREPARATION = "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Persiapan Keberangkatan*\n\nBerikut barang dan dokumen yang wajib dipersiapkan sebelum hari H keberangkatan:\n1. Paspor asli & dokumen identitas (KTP/KK)\n2. Pakaian ihram / pakaian secukupnya\n3. Obat-obatan pribadi\n4. Pelunasan tagihan & konfirmasi siap berangkat di website\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT";
const DEFAULT_WA_STAGE_IN_JOURNEY = "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Dalam Perjalanan*\n\nSelamat menikmati perjalanan Anda! Semoga perjalanan ini lancar, aman, dan diberikan keberkahan oleh Allah SWT. 🤲\n\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";
const DEFAULT_WA_STAGE_JOURNEY_COMPLETED = "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Selesai*\n\nPerjalanan paket ini telah resmi *Selesai*. Terima kasih telah memercayakan perjalanan Anda bersama EXIT BY MISYKAT! 🙏\n\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";
const DEFAULT_WA_STAGE_VISA_COUNTING = "Assalamu'alaikum, *{{name}}*! 🕌\n\n📢 *PEMBARUAN TAHAPAN PAKET PERJALANAN*\n\n• Paket: *{{package_name}}*\n• Tahapan Status: *Hitung Masa Aktif Visa*\n\nMasa aktif visa Anda telah mulai dihitung. Silakan cek detail visa Anda di menu Lacak Visa.\n\nJazakumullah khairan 🙏\nEXIT BY MISYKAT";

const DEFAULT_WA_DEPARTURE_VISA_REMINDER = "Assalamu'alaikum, {{name}}.\n\n*PENGINGAT PEMBUATAN VISA H-7*\nPaket: {{package_name}}\nKeberangkatan: {{departure_date}}\n\nMohon pastikan dokumen pengajuan visa sudah lengkap dan koordinasikan prosesnya dengan staff. Checklist kesiapan dan konfirmasi keberangkatan tetap tersedia melalui Lacak Pendaftaran.\n\nEXIT BY MISYKAT";
const DEFAULT_WA_DEPARTURE_HAYYA = "Assalamu'alaikum, {{name}}.\n\n*CHECKLIST/VERIFIKASI HAYYA H-2*\nPaket: {{package_name}}\nKeberangkatan: {{departure_date}}\n\nSilakan periksa checklist kesiapan pada Lacak Pendaftaran dan koordinasikan verifikasi Hayya serta kelengkapan dokumen dengan staff.\n\nEXIT BY MISYKAT";
const DEFAULT_WA_DEPARTURE_MEETING_POINT = "Assalamu'alaikum, {{name}}.\n\n*INFO TITIK KUMPUL H-1*\nPaket: {{package_name}}\nKeberangkatan: {{departure_date}}\n\nTitik kumpul: https://maps.app.goo.gl/cygDdk65iAyzfhJBA?g_st=ic\nKeberangkatan pukul 17.00 waktu Saudi. Mohon hadir paling lambat pukul 16.00 waktu Saudi dan ikuti arahan tim pendamping.\n\nEXIT BY MISYKAT";
const DEFAULT_WA_DEPARTURE_ITINERARY = "Assalamu'alaikum, {{name}}.\n\n*INFORMASI ITINERARY PERJALANAN*\nPaket: {{package_name}}\nTanggal keberangkatan: {{departure_date}}\n\nBerikut susunan perjalanan untuk paket Anda:\n\n{{itinerary}}\n\nMohon mempersiapkan dokumen perjalanan dan mengikuti waktu serta arahan tim pendamping. Jika ada informasi yang belum jelas, silakan hubungi staff melalui grup WhatsApp keberangkatan.\n\nSemoga perjalanan Anda diberikan kelancaran, keselamatan, dan keberkahan.\n\nEXIT BY MISYKAT\nExit Hemat, Perjalanan Hebat.";

const SettingsPage = () => {
  const { settings, fetchSettings, updateSettings, isLoading } = useSettingsStore();
  const [activeTab, setActiveTab] = useState<"system" | "whatsapp" | "password">("system");
  const [passwordForm, setPasswordForm] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.old_password || !passwordForm.new_password) {
      toast.error("Password lama dan password baru wajib diisi.");
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error("Konfirmasi password baru tidak cocok.");
      return;
    }
    if (passwordForm.new_password.length < 8) {
      toast.error("Password baru minimal 8 karakter.");
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await api.post("/v1/accounts/change-password/", passwordForm);
      toast.success(res.data?.message || "Password berhasil diubah!");
      setPasswordForm({ old_password: "", new_password: "", confirm_password: "" });
    } catch (err: any) {
      const detail = err?.response?.data?.detail || "Gagal mengubah password.";
      toast.error(String(detail));
    } finally {
      setIsChangingPassword(false);
    }
  };
  const [isPreparationModalOpen, setIsPreparationModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    SAR_EXCHANGE_RATE: String(DEFAULT_SAR_RATE),
    ADMIN_WA: String(company.whatsappNumber),
    DEFAULT_VISA_DAYS: "85",
    VISA_REMINDER_DAYS_LEVEL_1: "30",
    VISA_REMINDER_DAYS_LEVEL_2: "20",
    VISA_REMINDER_DAYS_LEVEL_3: "5",
    ENABLE_PENDING_REMINDER: "false",
    PENDING_REMINDER_DAYS: "3",
    ENABLE_AUTO_CANCEL: "false",
    AUTO_CANCEL_DAYS: "7",
    WA_TEMPLATE_REGISTRATION: DEFAULT_WA_REGISTRATION,
    WA_TEMPLATE_PROOF_UPLOADED: DEFAULT_WA_PROOF_UPLOADED,
    WA_TEMPLATE_PAYMENT_DP: DEFAULT_WA_PAYMENT_DP,
    WA_TEMPLATE_PAYMENT_FULL: DEFAULT_WA_PAYMENT_FULL,
    WA_TEMPLATE_INSTALLMENT: DEFAULT_WA_INSTALLMENT,
    WA_TEMPLATE_PAYMENT_FAILED: DEFAULT_WA_PAYMENT_FAILED,
    WA_TEMPLATE_CANCELLED: DEFAULT_WA_CANCELLED,
    WA_TEMPLATE_TRANSFER: DEFAULT_WA_TRANSFER,
    WA_TEMPLATE_REFUND_APPROVED: DEFAULT_WA_REFUND_APPROVED,
    WA_TEMPLATE_REFUND_REJECTED: DEFAULT_WA_REFUND_REJECTED,
    WA_TEMPLATE_VISA_AWAL: DEFAULT_WA_VISA_AWAL,
    WA_TEMPLATE_VISA_SEDANG: DEFAULT_WA_VISA_SEDANG,
    WA_TEMPLATE_VISA_KERAS: DEFAULT_WA_VISA_KERAS,
    WA_TEMPLATE_PENDING_REMINDER: DEFAULT_WA_PENDING_REMINDER,
    WA_TEMPLATE_PENDING_CANCEL: DEFAULT_WA_PENDING_CANCEL,
    WA_TEMPLATE_STAGE_PREPARATION: DEFAULT_WA_STAGE_PREPARATION,
    WA_TEMPLATE_STAGE_DATA_VERIFICATION: DEFAULT_WA_STAGE_DATA_VERIFICATION,
    WA_TEMPLATE_STAGE_DEPARTURE_PREPARATION: DEFAULT_WA_STAGE_DEPARTURE_PREPARATION,
    WA_TEMPLATE_STAGE_IN_JOURNEY: DEFAULT_WA_STAGE_IN_JOURNEY,
    WA_TEMPLATE_STAGE_JOURNEY_COMPLETED: DEFAULT_WA_STAGE_JOURNEY_COMPLETED,
    WA_TEMPLATE_STAGE_VISA_COUNTING: DEFAULT_WA_STAGE_VISA_COUNTING,
    WA_TEMPLATE_DEPARTURE_VISA_REMINDER: DEFAULT_WA_DEPARTURE_VISA_REMINDER,
    WA_TEMPLATE_DEPARTURE_HAYYA: DEFAULT_WA_DEPARTURE_HAYYA,
    WA_TEMPLATE_DEPARTURE_MEETING_POINT: DEFAULT_WA_DEPARTURE_MEETING_POINT,
    WA_TEMPLATE_DEPARTURE_ITINERARY: DEFAULT_WA_DEPARTURE_ITINERARY,
  });

  useEffect(() => { fetchSettings(); }, []);

  useEffect(() => {
    if (Object.keys(settings).length > 0) {
      setFormData({
        SAR_EXCHANGE_RATE: settings.SAR_EXCHANGE_RATE || settings.KURS_SAR_TO_IDR || String(DEFAULT_SAR_RATE),
        ADMIN_WA: settings.ADMIN_WA || settings.COMPANY_WA || company.whatsappNumber,
        DEFAULT_VISA_DAYS: settings.DEFAULT_VISA_DAYS || "85",
        VISA_REMINDER_DAYS_LEVEL_1: settings.VISA_REMINDER_DAYS_LEVEL_1 || "30",
        VISA_REMINDER_DAYS_LEVEL_2: settings.VISA_REMINDER_DAYS_LEVEL_2 || "20",
        VISA_REMINDER_DAYS_LEVEL_3: settings.VISA_REMINDER_DAYS_LEVEL_3 || "5",
        ENABLE_PENDING_REMINDER: settings.ENABLE_PENDING_REMINDER || "false",
        PENDING_REMINDER_DAYS: settings.PENDING_REMINDER_DAYS || "3",
        ENABLE_AUTO_CANCEL: settings.ENABLE_AUTO_CANCEL || "false",
        AUTO_CANCEL_DAYS: settings.AUTO_CANCEL_DAYS || "7",
        WA_TEMPLATE_REGISTRATION: settings.WA_TEMPLATE_REGISTRATION || DEFAULT_WA_REGISTRATION,
        WA_TEMPLATE_PROOF_UPLOADED: settings.WA_TEMPLATE_PROOF_UPLOADED || DEFAULT_WA_PROOF_UPLOADED,
        WA_TEMPLATE_PAYMENT_DP: settings.WA_TEMPLATE_PAYMENT_DP || DEFAULT_WA_PAYMENT_DP,
        WA_TEMPLATE_PAYMENT_FULL: settings.WA_TEMPLATE_PAYMENT_FULL || DEFAULT_WA_PAYMENT_FULL,
        WA_TEMPLATE_INSTALLMENT: settings.WA_TEMPLATE_INSTALLMENT || DEFAULT_WA_INSTALLMENT,
        WA_TEMPLATE_PAYMENT_FAILED: settings.WA_TEMPLATE_PAYMENT_FAILED || DEFAULT_WA_PAYMENT_FAILED,
        WA_TEMPLATE_CANCELLED: settings.WA_TEMPLATE_CANCELLED || DEFAULT_WA_CANCELLED,
        WA_TEMPLATE_TRANSFER: settings.WA_TEMPLATE_TRANSFER || DEFAULT_WA_TRANSFER,
        WA_TEMPLATE_REFUND_APPROVED: settings.WA_TEMPLATE_REFUND_APPROVED || DEFAULT_WA_REFUND_APPROVED,
        WA_TEMPLATE_REFUND_REJECTED: settings.WA_TEMPLATE_REFUND_REJECTED || DEFAULT_WA_REFUND_REJECTED,
        WA_TEMPLATE_VISA_AWAL: settings.WA_TEMPLATE_VISA_AWAL || DEFAULT_WA_VISA_AWAL,
        WA_TEMPLATE_VISA_SEDANG: settings.WA_TEMPLATE_VISA_SEDANG || DEFAULT_WA_VISA_SEDANG,
        WA_TEMPLATE_VISA_KERAS: settings.WA_TEMPLATE_VISA_KERAS || DEFAULT_WA_VISA_KERAS,
        WA_TEMPLATE_PENDING_REMINDER: settings.WA_TEMPLATE_PENDING_REMINDER || DEFAULT_WA_PENDING_REMINDER,
        WA_TEMPLATE_PENDING_CANCEL: settings.WA_TEMPLATE_PENDING_CANCEL || DEFAULT_WA_PENDING_CANCEL,
        WA_TEMPLATE_STAGE_PREPARATION: settings.WA_TEMPLATE_STAGE_PREPARATION || DEFAULT_WA_STAGE_PREPARATION,
        WA_TEMPLATE_STAGE_DATA_VERIFICATION: settings.WA_TEMPLATE_STAGE_DATA_VERIFICATION || DEFAULT_WA_STAGE_DATA_VERIFICATION,
        WA_TEMPLATE_STAGE_DEPARTURE_PREPARATION: settings.WA_TEMPLATE_STAGE_DEPARTURE_PREPARATION || DEFAULT_WA_STAGE_DEPARTURE_PREPARATION,
        WA_TEMPLATE_STAGE_IN_JOURNEY: settings.WA_TEMPLATE_STAGE_IN_JOURNEY || DEFAULT_WA_STAGE_IN_JOURNEY,
        WA_TEMPLATE_STAGE_JOURNEY_COMPLETED: settings.WA_TEMPLATE_STAGE_JOURNEY_COMPLETED || DEFAULT_WA_STAGE_JOURNEY_COMPLETED,
        WA_TEMPLATE_STAGE_VISA_COUNTING: settings.WA_TEMPLATE_STAGE_VISA_COUNTING || DEFAULT_WA_STAGE_VISA_COUNTING,
        WA_TEMPLATE_DEPARTURE_VISA_REMINDER: settings.WA_TEMPLATE_DEPARTURE_VISA_REMINDER || DEFAULT_WA_DEPARTURE_VISA_REMINDER,
        WA_TEMPLATE_DEPARTURE_HAYYA: settings.WA_TEMPLATE_DEPARTURE_HAYYA || DEFAULT_WA_DEPARTURE_HAYYA,
        WA_TEMPLATE_DEPARTURE_MEETING_POINT: settings.WA_TEMPLATE_DEPARTURE_MEETING_POINT || DEFAULT_WA_DEPARTURE_MEETING_POINT,
        WA_TEMPLATE_DEPARTURE_ITINERARY: settings.WA_TEMPLATE_DEPARTURE_ITINERARY || DEFAULT_WA_DEPARTURE_ITINERARY,
      });
    }
  }, [settings]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    // Only send modified keys per spec: "Body POST berupa object key-value. Simpan hanya key yang diubah."
    const changedKeys: Record<string, string> = {};
    for (const [key, val] of Object.entries(formData)) {
      if ((settings[key] ?? "") !== (val ?? "")) {
        changedKeys[key] = val;
      }
    }
    if (Object.keys(changedKeys).length === 0) {
      toast.info("Tidak ada perubahan pengaturan untuk disimpan.");
      return;
    }
    await updateSettings(changedKeys);
  };

  const activeSarRate = parseFloat(formData.SAR_EXCHANGE_RATE.replace(/\D/g, "")) || DEFAULT_SAR_RATE;

  // Simulator package list
  const samplePackages = [
    { name: "Full Paket Exit Qatar", price: 7500000, dp: 1500000 },
    { name: "Bus + Visa + Penginapan Makkah", price: 9750000, dp: 1500000 },
    { name: "Pesawat Berangkat + Bus Pulang", price: 6800000, dp: 1500000 },
    { name: "PP Pesawat + Visa", price: 6000000, dp: 1500000 },
    { name: "Bus Tanpa Visa", price: 3000000, dp: 1500000 },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
              <Settings className="w-8 h-8 text-[#8B1E3F]" />
              Pengaturan Aplikasi
            </h2>
            <p className="text-sm font-medium text-gray-500 mt-1">Konfigurasi nilai default, kurs mata uang, batas waktu, dan template notifikasi.</p>
          </div>
        </div>

        <div className="flex border-b border-gray-200">
          {(["system", "whatsapp", "password"] as const).map((tab) => (
            <div key={tab} role="button" onClick={() => setActiveTab(tab)}
              className={`flex items-center gap-2 py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer bg-transparent ${
                activeTab === tab ? "border-[#8B1E3F] text-[#8B1E3F]" : "border-transparent text-gray-500 hover:text-gray-700"
              }`}>
              {tab === "system" ? <><Settings size={18} /> Pengaturan Sistem &amp; Kurs</> : tab === "whatsapp" ? <><MessageSquare size={18} /> Template WhatsApp</> : <><KeyRound size={18} /> Ubah Password</>}
            </div>
          ))}
        </div>

        <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm w-full">

          {activeTab === "system" && (
            <div className="space-y-8">
              {/* 1. Pengaturan Kurs Mata Uang (SAR / Real Saudi <-> IDR) */}
              <div className="bg-gradient-to-br from-amber-50/50 via-white to-orange-50/30 rounded-3xl p-6 border-2 border-amber-200/80 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-amber-100">
                  <div>
                    <h3 className="text-lg font-black text-gray-900 flex items-center gap-2">
                      <Coins className="w-5 h-5 text-amber-600" />
                      Pengaturan Kurs Mata Uang (Real Saudi 🇸🇦 / Rupiah 🇮🇩)
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Tentukan nilai konversi kurs 1 Real Saudi (SAR) ke Rupiah (IDR). Perubahan kurs akan langsung diterapkan ke seluruh tagihan, DP, dan invoice.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 text-xs font-black border border-amber-200 self-start sm:self-auto">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    Aktif: 1 SAR = {formatRupiah(activeSarRate)}
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Input Box & Presets */}
                  <div className="lg:col-span-5 space-y-4">
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1.5">
                        Nilai Kurs (1 Real Saudi = Rp...)
                      </label>
                      <div className="relative">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-xs text-amber-800 bg-amber-100 px-2 py-1 rounded-md border border-amber-200">
                          1 SAR =
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          name="SAR_EXCHANGE_RATE"
                          value={
                            formData.SAR_EXCHANGE_RATE
                              ? Number(formData.SAR_EXCHANGE_RATE.replace(/\D/g, "")).toLocaleString("id-ID")
                              : ""
                          }
                          onChange={(e) => {
                            const raw = e.target.value.replace(/\D/g, "");
                            setFormData({ ...formData, SAR_EXCHANGE_RATE: raw });
                          }}
                          placeholder="Contoh: 4.750"
                          className="w-full pl-24 pr-4 py-3 rounded-2xl border-2 border-amber-300 focus:border-amber-600 focus:ring-4 focus:ring-amber-500/10 text-gray-900 font-black text-lg bg-white shadow-2xs outline-none transition-all"
                        />
                      </div>
                      <p className="text-[11px] text-gray-500 mt-1.5">
                        💡 Masukkan angka bulat nominal Rupiah per 1 SAR (misal: <b>4750</b> untuk Rp 4.750 / 1 Real).
                      </p>
                    </div>

                    {/* Quick Preset Buttons */}
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1.5">Pilih Cepat Kurs Populer:</label>
                      <div className="flex flex-wrap gap-2">
                        {["4750", "4800", "4700", "4650", "4500", "4200"].map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => setFormData({ ...formData, SAR_EXCHANGE_RATE: rate })}
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all border ${
                              formData.SAR_EXCHANGE_RATE === rate
                                ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                                : "bg-white text-gray-700 border-amber-200 hover:bg-amber-50 hover:border-amber-300"
                            }`}
                          >
                            Rp {Number(rate).toLocaleString("id-ID")}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Live Simulation Preview */}
                  <div className="lg:col-span-7 bg-white rounded-2xl p-4 border border-amber-200/70 shadow-xs">
                    <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-gray-100">
                      <span className="text-xs font-black text-gray-800 flex items-center gap-1.5">
                        <ArrowRightLeft className="w-3.5 h-3.5 text-amber-600" />
                        Simulasi Konversi Tagihan Paket (Realtime)
                      </span>
                      <span className="text-[10px] font-bold text-gray-400">Kurs: Rp {activeSarRate.toLocaleString("id-ID")}</span>
                    </div>

                    <div className="divide-y divide-gray-100 text-xs">
                      {samplePackages.map((pkg, idx) => {
                        const sarPrice = convertIdrToSar(pkg.price, activeSarRate);
                        const sarDp = convertIdrToSar(pkg.dp, activeSarRate);
                        const sisaIdr = pkg.price - pkg.dp;
                        const sarSisa = convertIdrToSar(sisaIdr, activeSarRate);

                        return (
                          <div key={idx} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <div>
                              <div className="font-bold text-gray-900">{pkg.name}</div>
                              <div className="text-[10px] text-gray-500">
                                DP: {formatRupiah(pkg.dp)} <span className="text-amber-700 font-semibold">({formatSar(sarDp)})</span> • Sisa: {formatRupiah(sisaIdr)} <span className="text-amber-700 font-semibold">({formatSar(sarSisa)})</span>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-extrabold text-gray-900">{formatRupiah(pkg.price)}</div>
                              <div className="font-black text-amber-700 text-[11px]">{formatSar(sarPrice)}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Nomor WhatsApp Admin / Kontak Umum */}
              <div className="bg-gradient-to-br from-green-50/50 via-white to-emerald-50/30 rounded-3xl p-6 border-2 border-green-200/80 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-green-100">
                  <div>
                    <h3 className="text-lg font-black text-gray-900 flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-green-600" />
                      Nomor WhatsApp Admin (Kontak Umum)
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Nomor ini digunakan sebagai tombol "Hubungi Admin" di halaman pembayaran, refund, dan konfirmasi duplikasi data. Format: kode negara + nomor (tanpa +, spasi, atau tanda hubung).
                    </p>
                  </div>
                  <a
                    href={`https://wa.me/${formData.ADMIN_WA.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/10 text-green-800 text-xs font-black border border-green-200 hover:bg-green-100 transition-colors self-start sm:self-auto shrink-0"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-green-600" />
                    Test WA
                  </a>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1.5">
                      Nomor WA (Format Internasional)
                    </label>
                    <div className="relative">
                      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-xs text-green-800 bg-green-100 px-2 py-1 rounded-md border border-green-200 select-none">
                        wa.me/
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        name="ADMIN_WA"
                        value={formData.ADMIN_WA}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/[^\d]/g, "");
                          setFormData({ ...formData, ADMIN_WA: raw });
                        }}
                        placeholder={company.whatsappNumber}
                        className="w-full pl-20 pr-4 py-3 rounded-2xl border-2 border-green-300 focus:border-green-600 focus:ring-4 focus:ring-green-500/10 text-gray-900 font-bold bg-white shadow-2xs outline-none transition-all"
                      />
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1.5">
                      💡 Contoh: <b>{company.whatsappNumber}</b> (untuk {company.whatsappDisplay})
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl p-4 border border-green-200/70 shadow-xs">
                    <div className="text-xs font-black text-gray-700 mb-2 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-green-600" />
                      Preview Link WA
                    </div>
                    <div className="text-xs text-gray-500 font-mono break-all bg-gray-50 p-2 rounded-lg border border-gray-100">
                      https://wa.me/<span className="text-green-700 font-bold">{formData.ADMIN_WA.replace(/\D/g, "") || company.whatsappNumber}</span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-2">
                      Nomor ini tampil di halaman: Status Pembayaran, Refund, Konfirmasi Data Duplikat, dan template WA.
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. Pengaturan Visa */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-6 border-b pb-4">Pengaturan Visa</h3>
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Default Masa Aktif Visa (Hari)</label>
                    <p className="text-xs text-gray-500 mb-2">Angka ini digunakan sebagai batas default masa aktif visa setelah keberangkatan.</p>
                    <input type="number" name="DEFAULT_VISA_DAYS" value={formData.DEFAULT_VISA_DAYS} onChange={handleChange}
                      className="w-full sm:w-1/2 p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 focus:border-[#8B1E3F] transition-all bg-gray-50/50" />
                  </div>
                  <div className="pt-4 border-t border-dashed">
                    <label className="block text-sm font-bold text-gray-700 mb-1">Pengingat Masa Aktif Visa (Hari)</label>
                    <p className="text-xs text-gray-500 mb-3">Notifikasi WhatsApp otomatis akan dikirim ke jamaah ketika sisa masa aktif visa mencapai angka-angka di bawah ini.</p>
                    <div className="space-y-3">
                      {[
                        { label: "Peringatan Awal", name: "VISA_REMINDER_DAYS_LEVEL_1", ring: "focus:ring-[#8B1E3F]/20 focus:border-[#8B1E3F]" },
                        { label: "Peringatan Sedang", name: "VISA_REMINDER_DAYS_LEVEL_2", ring: "focus:ring-yellow-500/20 focus:border-yellow-500" },
                        { label: "Peringatan Keras", name: "VISA_REMINDER_DAYS_LEVEL_3", ring: "focus:ring-red-500/20 focus:border-red-500" },
                      ].map((item) => (
                        <div key={item.name} className="flex items-center gap-3">
                          <span className="w-36 text-sm font-medium text-gray-600">{item.label}</span>
                          <input type="number" name={item.name} value={formData[item.name as keyof typeof formData]} onChange={handleChange}
                            className={`w-24 p-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 ${item.ring} text-center`} />
                          <span className="text-sm text-gray-500">Hari</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}


          {activeTab === "whatsapp" && (
            <div className="space-y-8">

              {/* 1. Auto-Cancel & Reminder */}
              <div className="border-b pb-8">
                <h3 className="text-lg font-bold text-gray-900 mb-1">Sistem Auto-Cancel &amp; Reminder Pembayaran</h3>
                <p className="text-xs text-gray-500 mb-6">Konfigurasi batas waktu dan pesan peringatan/pembatalan otomatis untuk tagihan pending.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                      <label className="text-sm font-bold text-gray-700">Pengingat Pembayaran Pending</label>
                      <select name="ENABLE_PENDING_REMINDER" value={formData.ENABLE_PENDING_REMINDER} onChange={handleChange}
                        className="p-1.5 rounded-lg border border-gray-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20">
                        <option value="false">Nonaktif</option><option value="true">Aktif</option>
                      </select>
                    </div>
                    <div className="mb-4">
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Kirim Pengingat Setelah (Hari)</label>
                      <input type="number" name="PENDING_REMINDER_DAYS" value={formData.PENDING_REMINDER_DAYS} onChange={handleChange} className="w-full p-2 rounded-xl border border-gray-200 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Template WhatsApp Pengingat</label>
                      <textarea name="WA_TEMPLATE_PENDING_REMINDER" value={formData.WA_TEMPLATE_PENDING_REMINDER} onChange={handleChange} rows={6} className="w-full p-3 rounded-xl border border-gray-200 text-xs font-mono" />
                      <div className="flex gap-1.5 items-start mt-2 text-[10px] text-gray-500 bg-white p-2 rounded-lg border border-gray-100">
                        <Info size={14} className="shrink-0 text-sky-500 mt-0.5" />
                        <span>Placeholders: <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{name}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{invoice_number}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{days_ago}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{days_left}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{company_wa}}"}</code></span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                      <label className="text-sm font-bold text-gray-700">Pembatalan Otomatis (Auto-Cancel)</label>
                      <select name="ENABLE_AUTO_CANCEL" value={formData.ENABLE_AUTO_CANCEL} onChange={handleChange}
                        className="p-1.5 rounded-lg border border-gray-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20">
                        <option value="false">Nonaktif</option><option value="true">Aktif</option>
                      </select>
                    </div>
                    <div className="mb-4">
                      <label className="block text-xs font-bold text-gray-700 mb-1">Batalkan Otomatis Setelah Lewat Tanggal Keberangkatan</label>
                      <p className="text-[10px] text-gray-500 mb-2">Tagihan pending akan otomatis dibatalkan ketika hari ini melewati tanggal keberangkatan paket.</p>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Fallback Batas Hari (Jika Tanggal Keberangkatan Kosong)</label>
                      <input type="number" name="AUTO_CANCEL_DAYS" value={formData.AUTO_CANCEL_DAYS} onChange={handleChange} className="w-full p-2 rounded-xl border border-gray-200 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Template WhatsApp Pembatalan</label>
                      <textarea name="WA_TEMPLATE_PENDING_CANCEL" value={formData.WA_TEMPLATE_PENDING_CANCEL} onChange={handleChange} rows={6} className="w-full p-3 rounded-xl border border-gray-200 text-xs font-mono" />
                      <div className="flex gap-1.5 items-start mt-2 text-[10px] text-gray-500 bg-white p-2 rounded-lg border border-gray-100">
                        <Info size={14} className="shrink-0 text-sky-500 mt-0.5" />
                        <span>Placeholders: <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{name}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{invoice_number}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{days_pending}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{company_wa}}"}</code></span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Pendaftaran & Pembayaran */}
              <div className="border-b pb-8">
                <h3 className="text-lg font-bold text-gray-900 mb-1">Template Pendaftaran &amp; Pembayaran</h3>
                <p className="text-xs text-gray-500 mb-5">Pesan otomatis yang dikirim pada setiap tahap transaksi jamaah. Klik untuk membuka &amp; mengedit.</p>
                <div className="space-y-3">
                  <TemplateSection label="Pendaftaran Berhasil" description="Dikirim segera setelah jamaah berhasil mengisi form pendaftaran." name="WA_TEMPLATE_REGISTRATION" value={formData.WA_TEMPLATE_REGISTRATION} onChange={handleChange} placeholders={["name","package_name","invoice_number","total_amount","dp_amount","bank_info"]} badge="Otomatis" badgeColor="bg-green-100 text-green-700" rows={10} />
                  <TemplateSection label="Bukti Transfer Diterima" description="Dikirim setelah jamaah mengunggah bukti transfer, menunggu verifikasi admin." name="WA_TEMPLATE_PROOF_UPLOADED" value={formData.WA_TEMPLATE_PROOF_UPLOADED} onChange={handleChange} placeholders={["name","invoice_number","amount"]} badge="Otomatis" badgeColor="bg-green-100 text-green-700" />
                  <TemplateSection label="DP Diterima" description="Dikirim setelah pembayaran down payment dikonfirmasi oleh sistem." name="WA_TEMPLATE_PAYMENT_DP" value={formData.WA_TEMPLATE_PAYMENT_DP} onChange={handleChange} placeholders={["name","invoice_number","amount","remaining_amount","whatsapp_group"]} badge="Otomatis" badgeColor="bg-green-100 text-green-700" />
                  <TemplateSection label="Pembayaran Lunas / Konfirmasi Keberangkatan" description="Dikirim setelah pembayaran penuh dikonfirmasi — berisi info bus, kursi, dan titik kumpul." name="WA_TEMPLATE_PAYMENT_FULL" value={formData.WA_TEMPLATE_PAYMENT_FULL} onChange={handleChange} placeholders={["package_name","departure_date","invoice_number","bus_name","seat_number","whatsapp_group"]} badge="Otomatis" badgeColor="bg-green-100 text-green-700" rows={14} />
                  <TemplateSection label="Cicilan Diterima" description="Dikirim setiap kali pembayaran cicilan (installment) berhasil dikonfirmasi." name="WA_TEMPLATE_INSTALLMENT" value={formData.WA_TEMPLATE_INSTALLMENT} onChange={handleChange} placeholders={["name","package_name","invoice_number","amount","remaining_amount"]} badge="Otomatis" badgeColor="bg-green-100 text-green-700" />
                  <TemplateSection label="Transfer Ditolak" description="Dikirim ketika admin menolak bukti transfer yang diunggah jamaah." name="WA_TEMPLATE_PAYMENT_FAILED" value={formData.WA_TEMPLATE_PAYMENT_FAILED} onChange={handleChange} placeholders={["name","package_name","reason"]} badge="Admin" badgeColor="bg-orange-100 text-orange-700" />
                </div>
              </div>

              {/* 3. Status Jamaah */}
              <div className="border-b pb-8">
                <h3 className="text-lg font-bold text-gray-900 mb-1">Template Status Jamaah</h3>
                <p className="text-xs text-gray-500 mb-5">Pesan yang dikirim saat terjadi perubahan status atau tindakan admin pada data jamaah.</p>
                <div className="space-y-3">
                  <TemplateSection label="Pendaftaran Dibatalkan" description="Dikirim saat admin membatalkan pendaftaran jamaah secara manual." name="WA_TEMPLATE_CANCELLED" value={formData.WA_TEMPLATE_CANCELLED} onChange={handleChange} placeholders={["name","package_name","reason"]} badge="Admin" badgeColor="bg-orange-100 text-orange-700" />
                  <TemplateSection label="Pindah Paket Berhasil" description="Dikirim setelah jamaah berhasil dipindahkan ke paket keberangkatan lain." name="WA_TEMPLATE_TRANSFER" value={formData.WA_TEMPLATE_TRANSFER} onChange={handleChange} placeholders={["name","old_package_name","new_package_name","new_departure_date","bus_number","seat_number","total_amount","remaining_amount"]} badge="Admin" badgeColor="bg-orange-100 text-orange-700" />
                  <TemplateSection label="Refund Disetujui" description="Dikirim ketika admin menyetujui permintaan refund jamaah." name="WA_TEMPLATE_REFUND_APPROVED" value={formData.WA_TEMPLATE_REFUND_APPROVED} onChange={handleChange} placeholders={["name","invoice_number","amount"]} badge="Admin" badgeColor="bg-orange-100 text-orange-700" />
                  <TemplateSection label="Refund Ditolak" description="Dikirim ketika admin menolak permintaan refund jamaah." name="WA_TEMPLATE_REFUND_REJECTED" value={formData.WA_TEMPLATE_REFUND_REJECTED} onChange={handleChange} placeholders={["name","invoice_number","amount","reason","company_wa"]} badge="Admin" badgeColor="bg-orange-100 text-orange-700" />
                </div>
              </div>

              {/* 4. Pengingat Visa */}
              <div className="border-b pb-8">
                <h3 className="text-lg font-bold text-gray-900 mb-1">Template Pengingat Visa</h3>
                <p className="text-xs text-gray-500 mb-5 flex items-center flex-wrap gap-1 font-medium">
                  <span>Dikirim otomatis oleh sistem ketika sisa masa aktif visa jamaah mencapai batas yang dikonfigurasi di tab</span>
                  <button type="button" onClick={() => setActiveTab("system")} className="text-[#8B1E3F] hover:text-rose-900 underline font-black bg-transparent border-none p-0 cursor-pointer">
                    Pengaturan Sistem &amp; Visa
                  </button>
                  .
                </p>
                <div className="space-y-3">
                  <TemplateSection label="Peringatan Awal Visa" description={`Dikirim saat sisa masa aktif visa ≤ ${formData.VISA_REMINDER_DAYS_LEVEL_1} hari.`} name="WA_TEMPLATE_VISA_AWAL" value={formData.WA_TEMPLATE_VISA_AWAL} onChange={handleChange} placeholders={["name","days_remaining","visa_expiry_date"]} badge="Celery" badgeColor="bg-sky-100 text-sky-700" />
                  <TemplateSection label="Peringatan Sedang Visa" description={`Dikirim saat sisa masa aktif visa ≤ ${formData.VISA_REMINDER_DAYS_LEVEL_2} hari.`} name="WA_TEMPLATE_VISA_SEDANG" value={formData.WA_TEMPLATE_VISA_SEDANG} onChange={handleChange} placeholders={["name","days_remaining","visa_expiry_date"]} badge="Celery" badgeColor="bg-yellow-100 text-yellow-700" />
                  <TemplateSection label="Peringatan Keras Visa" description={`Dikirim saat sisa masa aktif visa ≤ ${formData.VISA_REMINDER_DAYS_LEVEL_3} hari.`} name="WA_TEMPLATE_VISA_KERAS" value={formData.WA_TEMPLATE_VISA_KERAS} onChange={handleChange} placeholders={["name","days_remaining","visa_expiry_date"]} badge="Celery" badgeColor="bg-red-100 text-red-700" />
                </div>
              </div>

              {/* 5. Otomatisasi Keberangkatan Full Package */}
              <div className="border-b pb-8">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-[#8B1E3F]" />
                    Template Otomatisasi Keberangkatan Full Package
                  </h3>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md bg-[#8B1E3F]/10 text-[#8B1E3F]">
                    Global Template
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-5">
                  Template pesan bersama yang dikirim otomatis oleh scheduler server mengikuti jadwal dan zona waktu masing-masing paket. Rincian itinerary diisi staff per paket.
                </p>
                <div className="space-y-3">
                  <TemplateSection
                    label="Pengingat Pembuatan Visa (H-7)"
                    description="Dikirim otomatis H-7 sebelum tanggal keberangkatan paket sebagai pengingat dokumen visa."
                    name="WA_TEMPLATE_DEPARTURE_VISA_REMINDER"
                    value={formData.WA_TEMPLATE_DEPARTURE_VISA_REMINDER}
                    onChange={handleChange}
                    placeholders={["name", "package_name", "departure_date"]}
                    badge="Jadwal H-7"
                    badgeColor="bg-sky-100 text-sky-800"
                    rows={8}
                  />
                  <TemplateSection
                    label="Checklist / Verifikasi Hayya (H-2)"
                    description="Dikirim otomatis H-2 sebelum keberangkatan untuk mengingatkan checklist kesiapan Hayya dan dokumen."
                    name="WA_TEMPLATE_DEPARTURE_HAYYA"
                    value={formData.WA_TEMPLATE_DEPARTURE_HAYYA}
                    onChange={handleChange}
                    placeholders={["name", "package_name", "departure_date"]}
                    badge="Jadwal H-2"
                    badgeColor="bg-amber-100 text-amber-800"
                    rows={8}
                  />
                  <TemplateSection
                    label="Info Titik Kumpul (H-1)"
                    description="Dikirim otomatis H-1 sebelum keberangkatan berisi lokasi titik kumpul dan arahan tim pendamping."
                    name="WA_TEMPLATE_DEPARTURE_MEETING_POINT"
                    value={formData.WA_TEMPLATE_DEPARTURE_MEETING_POINT}
                    onChange={handleChange}
                    placeholders={["name", "package_name", "departure_date"]}
                    badge="Jadwal H-1"
                    badgeColor="bg-blue-100 text-blue-800"
                    rows={8}
                  />
                  <TemplateSection
                    label="Info Itinerary Perjalanan (Hari H)"
                    description="Dikirim otomatis pada hari H keberangkatan. Wajib memuat token {{itinerary}} yang akan diisi rincian perjalanan aktual paket."
                    name="WA_TEMPLATE_DEPARTURE_ITINERARY"
                    value={formData.WA_TEMPLATE_DEPARTURE_ITINERARY}
                    onChange={handleChange}
                    placeholders={["name", "package_name", "departure_date", "itinerary"]}
                    badge="Jadwal Hari H"
                    badgeColor="bg-emerald-100 text-emerald-800"
                    rows={12}
                  />
                  <TemplateSection
                    label="Ucapan Perjalanan Selesai (Manual)"
                    description="Dikirim sekali ke jamaah saat staff/admin menandai Selesai secara manual. Undangan Pesan & Kesan mengikuti alur feedback 24 jam kemudian."
                    name="WA_TEMPLATE_STAGE_JOURNEY_COMPLETED"
                    value={formData.WA_TEMPLATE_STAGE_JOURNEY_COMPLETED}
                    onChange={handleChange}
                    placeholders={["name", "package_name"]}
                    badge="Selesai Manual"
                    badgeColor="bg-purple-100 text-purple-800"
                    rows={7}
                  />
                </div>
              </div>

              {/* 6. Tahapan Status Paket */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Template Tahapan Status Paket</h3>
                <p className="text-xs text-gray-500 mb-5">Pesan tahapan paket perjalanan ke jamaah. Khusus Tahap 1: Persiapan dikirimkan secara manual per paket.</p>
                <div className="space-y-3">
                  <TemplateSection
                    label="Tahap 1: Persiapan"
                    description="Pesan manual yang dikirim ke jamaah per paket. Gunakan tombol di samping untuk mencari paket dan mengirimkan notifikasi."
                    name="WA_TEMPLATE_STAGE_PREPARATION"
                    value={formData.WA_TEMPLATE_STAGE_PREPARATION}
                    onChange={handleChange}
                    placeholders={["name","package_name"]}
                    badge="Manual"
                    badgeColor="bg-amber-100 text-amber-800"
                    actionButton={
                      <button
                        type="button"
                        onClick={() => setIsPreparationModalOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl !bg-[#8B1E3F] hover:!bg-[#6e1531] !text-white text-xs font-extrabold shadow-md transition-all cursor-pointer border border-[#6e1531] select-none"
                      >
                        <Send className="w-3.5 h-3.5 text-white" />
                        <span className="text-white">Kirim Notifikasi per Paket</span>
                      </button>
                    }
                  />
                  <TemplateSection label="Tahap 2: Verifikasi Data" description="Dikirim ke jamaah saat tahapan paket diubah ke Verifikasi Data." name="WA_TEMPLATE_STAGE_DATA_VERIFICATION" value={formData.WA_TEMPLATE_STAGE_DATA_VERIFICATION} onChange={handleChange} placeholders={["name","package_name"]} badge="Otomatis" badgeColor="bg-[#8B1E3F]/10 text-[#8B1E3F]" />
                  <TemplateSection label="Tahap 3: Persiapan Keberangkatan" description="Dikirim otomatis ke jamaah saat tahapan paket diubah ke Persiapan Keberangkatan." name="WA_TEMPLATE_STAGE_DEPARTURE_PREPARATION" value={formData.WA_TEMPLATE_STAGE_DEPARTURE_PREPARATION} onChange={handleChange} placeholders={["name","package_name"]} badge="Otomatis" badgeColor="bg-[#8B1E3F]/10 text-[#8B1E3F]" rows={8} />
                  <TemplateSection label="Tahap 4: Dalam Perjalanan (Departed)" description="Dikirim ke jamaah saat tahapan paket diubah ke Dalam Perjalanan." name="WA_TEMPLATE_STAGE_IN_JOURNEY" value={formData.WA_TEMPLATE_STAGE_IN_JOURNEY} onChange={handleChange} placeholders={["name","package_name"]} badge="Otomatis" badgeColor="bg-green-100 text-green-700" />
                  <TemplateSection label="Tahap 5: Perjalanan Selesai (Returned)" description="Dikirim ke jamaah saat tahapan paket diubah ke Selesai." name="WA_TEMPLATE_STAGE_JOURNEY_COMPLETED" value={formData.WA_TEMPLATE_STAGE_JOURNEY_COMPLETED} onChange={handleChange} placeholders={["name","package_name"]} badge="Otomatis" badgeColor="bg-green-100 text-green-700" />
                  <TemplateSection label="Tahap Visa: Hitung Masa Aktif Visa" description="Dikirim ke jamaah visa-only saat tahapan paket diubah ke Hitung Masa Aktif Visa." name="WA_TEMPLATE_STAGE_VISA_COUNTING" value={formData.WA_TEMPLATE_STAGE_VISA_COUNTING} onChange={handleChange} placeholders={["name","package_name"]} badge="Otomatis" badgeColor="bg-sky-100 text-sky-700" />
                </div>
              </div>

            </div>
          )}


          {activeTab === "password" && (
            <div className="max-w-xl mx-auto py-4">
              <div className="bg-gradient-to-br from-slate-50 to-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs">
                <div className="flex items-center gap-3.5 pb-5 mb-6 border-b border-slate-100">
                  <div className="w-12 h-12 rounded-2xl bg-[#8B1E3F]/10 flex items-center justify-center text-[#8B1E3F] shrink-0 shadow-xs">
                    <KeyRound className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">Ubah Password Akun</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Perbarui kata sandi untuk mengamankan akses akun Anda ke dashboard Exit to Qatar.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Password Lama <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showOldPassword ? "text" : "password"}
                        value={passwordForm.old_password}
                        onChange={(e) => setPasswordForm({ ...passwordForm, old_password: e.target.value })}
                        className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/15 transition-all shadow-xs"
                        placeholder="Masukkan password saat ini..."
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowOldPassword(!showOldPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                        tabIndex={-1}
                      >
                        {showOldPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Password Baru <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={passwordForm.new_password}
                        onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                        className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/15 transition-all shadow-xs"
                        placeholder="Minimal 8 karakter..."
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                        tabIndex={-1}
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Konfirmasi Password Baru <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={passwordForm.confirm_password}
                        onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                        className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-[#8B1E3F] focus:ring-2 focus:ring-[#8B1E3F]/15 transition-all shadow-xs"
                        placeholder="Ulangi password baru..."
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                        tabIndex={-1}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/60 text-xs text-amber-800 space-y-1">
                    <p className="font-semibold flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-700" /> Tips Keamanan:
                    </p>
                    <ul className="list-disc list-inside space-y-0.5 text-amber-700/90 pl-1">
                      <li>Gunakan minimal 8 karakter dengan kombinasi angka dan huruf.</li>
                      <li>Hindari menggunakan tanggal lahir atau kata yang mudah ditebak.</li>
                    </ul>
                  </div>

                  <div className="pt-3">
                    <button
                      type="submit"
                      disabled={isChangingPassword}
                      className="w-full py-2.5 px-4 bg-[#8B1E3F] hover:bg-rose-900 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {isChangingPassword ? (
                        <>
                          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Menyimpan Password...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          <span>Perbarui Password</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {activeTab !== "password" && (
            <div className="mt-8 pt-6 border-t flex justify-end">
              <Button onClick={handleSave} disabled={isLoading} className="bg-[#8B1E3F] hover:bg-rose-900 text-white rounded-xl px-6 py-2.5 font-bold flex items-center gap-2">
                {isLoading ? <span className="animate-spin text-lg">↻</span> : <Save size={18} />}
                Simpan Pengaturan
              </Button>
            </div>
          )}
        </div>
      </div>

      <SendPreparationBroadcastModal
        open={isPreparationModalOpen}
        onOpenChange={setIsPreparationModalOpen}
        templateMessage={formData.WA_TEMPLATE_STAGE_PREPARATION}
      />
    </AdminLayout>
  );
};

export default SettingsPage;

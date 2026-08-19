import React, { useEffect, useState } from "react";
import { Settings, Save, MessageSquare, AlertCircle, Info } from "lucide-react";
import { useSettingsStore } from "../../../../stores/settingsStore";
import { Button } from "../../../../components/ui/button";
import AdminLayout from "../../../../layouts/AdminLayout";

const DEFAULT_WA_REGISTRATION = `Assalamualaikum, {{name}} 🕌

✅ PENDAFTARAN BERHASIL!

📋 DETAIL PENDAFTARAN
* Paket: {{package_name}}
* No. Invoice: {{invoice_number}}

💳 TAGIHAN PEMBAYARAN
* Total: {{total_amount}}
* Down Payment: {{dp_amount}}

📌 CARA PEMBAYARAN
1. Transfer sesuai nominal ke rekening di atas.
2. Simpan bukti transfer.
3. Upload bukti transfer melalui website untuk proses konfirmasi.

💵 PEMBAYARAN DI TEMPAT
Jika memilih pembayaran di tempat, mohon menyiapkan uang pas sesuai nominal pembayaran agar proses pembayaran lebih cepat dan tidak perlu menunggu kembalian.

⚠️ Segera lakukan pembayaran agar pendaftaran dan kursi Anda dapat segera dikonfirmasi.

Jazakumullahu khairan 🙏

EXIT BY MISYKAT
Exit Hemat, Perjalanan Hebat.`;

const DEFAULT_WA_PROOF_UPLOADED = `Assalamualaikum, {{name}}! 🙏

📋 BUKTI TRANSFER TELAH DITERIMA 📄

* Invoice: {{invoice_number}}
* Nominal: {{amount}}
* Status: ⏳ Menunggu Verifikasi

Terima kasih telah mengirimkan bukti transfer. 🙏

📌 Selanjutnya:
Tim Exit By Misykat akan segera melakukan verifikasi pembayaran. Setelah pembayaran berhasil diverifikasi, Anda akan menerima notifikasi konfirmasi.

Jika membutuhkan bantuan, silakan hubungi:

👤 Alya Fathiah Lestari
💬 https://wa.me/6282148578305

Terima kasih atas perhatian dan kerja samanya.🙏😇

🇶🇦 EXIT QATAR BY MISYKAT
🚌 Exit Hemat, Perjalanan Hebat`;

const DEFAULT_WA_PENDING_REMINDER = `Assalamu'alaikum, *{{name}}*.

📋 Invoice Anda *{{invoice_number}}* masih pending.
⏰ Sudah {{days_ago}} hari sejak pendaftaran.

Segera lakukan pembayaran untuk mengamankan kursi Anda.
Jika tidak ada konfirmasi dalam {{days_left}} hari, pendaftaran akan dibatalkan.

📞 Hubungi kami: {{company_wa}}
EXIT BY MISYKAT
Exit Hemat, Perjalanan Hebat.`;

const DEFAULT_WA_PENDING_CANCEL = `Assalamu'alaikum, *{{name}}*.

❌ Mohon maaf, pendaftaran Anda telah dibatalkan.
📋 Invoice: *{{invoice_number}}*
Alasan: Tidak ada konfirmasi pembayaran dalam {{days_pending}} hari.

Anda dapat mendaftar kembali kapan saja.
📞 Hubungi kami: {{company_wa}}
EXIT BY MISYKAT
Exit Hemat, Perjalanan Hebat.`;

const SettingsPage = () => {
  const { settings, fetchSettings, updateSettings, isLoading } = useSettingsStore();
  const [activeTab, setActiveTab] = useState<"system" | "whatsapp">("system");

  const [formData, setFormData] = useState({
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
    WA_TEMPLATE_PENDING_REMINDER: DEFAULT_WA_PENDING_REMINDER,
    WA_TEMPLATE_PENDING_CANCEL: DEFAULT_WA_PENDING_CANCEL,
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    if (Object.keys(settings).length > 0) {
      setFormData({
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
        WA_TEMPLATE_PENDING_REMINDER: settings.WA_TEMPLATE_PENDING_REMINDER || DEFAULT_WA_PENDING_REMINDER,
        WA_TEMPLATE_PENDING_CANCEL: settings.WA_TEMPLATE_PENDING_CANCEL || DEFAULT_WA_PENDING_CANCEL,
      });
    }
  }, [settings]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    await updateSettings(formData);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
              <Settings className="w-8 h-8 text-[#8B1E3F]" />
              Pengaturan Aplikasi
            </h2>
            <p className="text-sm font-medium text-gray-500 mt-1">Konfigurasi nilai default, batas waktu, dan template notifikasi.</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-gray-200">
          <div
            role="button"
            onClick={() => setActiveTab("system")}
            className={`flex items-center gap-2 py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer bg-transparent ${
              activeTab === "system"
                ? "border-[#8B1E3F] text-[#8B1E3F]"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <Settings size={18} />
            Pengaturan Sistem & Visa
          </div>
          <div
            role="button"
            onClick={() => setActiveTab("whatsapp")}
            className={`flex items-center gap-2 py-3 px-6 font-bold text-sm border-b-2 transition-all cursor-pointer bg-transparent ${
              activeTab === "whatsapp"
                ? "border-[#8B1E3F] text-[#8B1E3F]"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <MessageSquare size={18} />
            Template WhatsApp
          </div>
        </div>

        <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm w-full">
          {activeTab === "system" && (
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6 border-b pb-4">Pengaturan Visa</h3>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Default Masa Aktif Visa (Hari)</label>
                  <p className="text-xs text-gray-500 mb-2">Angka ini digunakan sebagai batas default masa aktif visa setelah keberangkatan.</p>
                  <input
                    type="number"
                    name="DEFAULT_VISA_DAYS"
                    value={formData.DEFAULT_VISA_DAYS}
                    onChange={handleChange}
                    className="w-full sm:w-1/2 p-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 focus:border-[#8B1E3F] transition-all bg-gray-50/50"
                  />
                </div>

                <div className="pt-4 border-t border-dashed">
                  <label className="block text-sm font-bold text-gray-700 mb-1">Pengingat Masa Aktif Visa (Hari)</label>
                  <p className="text-xs text-gray-500 mb-3">Notifikasi WhatsApp otomatis akan dikirim ke jamaah ketika sisa masa aktif visa mencapai angka-angka di bawah ini.</p>
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="w-32 text-sm font-medium text-gray-600">Peringatan Awal</span>
                      <input
                        type="number"
                        name="VISA_REMINDER_DAYS_LEVEL_1"
                        value={formData.VISA_REMINDER_DAYS_LEVEL_1}
                        onChange={handleChange}
                        className="w-24 p-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 focus:border-[#8B1E3F] text-center"
                      />
                      <span className="text-sm text-gray-500">Hari</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <span className="w-32 text-sm font-medium text-gray-600">Peringatan Sedang</span>
                      <input
                        type="number"
                        name="VISA_REMINDER_DAYS_LEVEL_2"
                        value={formData.VISA_REMINDER_DAYS_LEVEL_2}
                        onChange={handleChange}
                        className="w-24 p-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 text-center"
                      />
                      <span className="text-sm text-gray-500">Hari</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="w-32 text-sm font-medium text-gray-600">Peringatan Keras</span>
                      <input
                        type="number"
                        name="VISA_REMINDER_DAYS_LEVEL_3"
                        value={formData.VISA_REMINDER_DAYS_LEVEL_3}
                        onChange={handleChange}
                        className="w-24 p-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-center"
                      />
                      <span className="text-sm text-gray-500">Hari</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "whatsapp" && (
            <div className="space-y-8">
              {/* Auto Cancel Section */}
              <div className="border-b pb-6">
                <h3 className="text-lg font-bold text-gray-900 mb-2">Sistem Auto-Cancel & Reminder Pembayaran</h3>
                <p className="text-xs text-gray-500 mb-6">Konfigurasi batas waktu dan pesan peringatan/pembatalan otomatis untuk tagihan pending.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Reminder Config */}
                  <div className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                      <label className="text-sm font-bold text-gray-700">Pengingat Pembayaran Pending</label>
                      <select
                        name="ENABLE_PENDING_REMINDER"
                        value={formData.ENABLE_PENDING_REMINDER}
                        onChange={handleChange}
                        className="p-1.5 rounded-lg border border-gray-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20"
                      >
                        <option value="false">Nonaktif</option>
                        <option value="true">Aktif</option>
                      </select>
                    </div>
                    <div className="mb-4">
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Kirim Pengingat Setelah (Hari)</label>
                      <input
                        type="number"
                        name="PENDING_REMINDER_DAYS"
                        value={formData.PENDING_REMINDER_DAYS}
                        onChange={handleChange}
                        className="w-full p-2 rounded-xl border border-gray-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Template WhatsApp Pengingat</label>
                      <textarea
                        name="WA_TEMPLATE_PENDING_REMINDER"
                        value={formData.WA_TEMPLATE_PENDING_REMINDER}
                        onChange={handleChange}
                        rows={6}
                        className="w-full p-3 rounded-xl border border-gray-200 text-xs font-mono"
                      />
                      <div className="flex gap-1.5 items-start mt-2 text-[10px] text-gray-500 bg-white p-2 rounded-lg border border-gray-100">
                        <Info size={14} className="shrink-0 text-sky-500 mt-0.5" />
                        <span>Placeholders: <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{name}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{invoice_number}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{days_ago}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{days_left}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{company_wa}}"}</code></span>
                      </div>
                    </div>
                  </div>

                  {/* Auto Cancel Config */}
                  <div className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                      <label className="text-sm font-bold text-gray-700">Pembatalan Otomatis (Auto-Cancel)</label>
                      <select
                        name="ENABLE_AUTO_CANCEL"
                        value={formData.ENABLE_AUTO_CANCEL}
                        onChange={handleChange}
                        className="p-1.5 rounded-lg border border-gray-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20"
                      >
                        <option value="false">Nonaktif</option>
                        <option value="true">Aktif</option>
                      </select>
                    </div>
                     <div className="mb-4">
                      <label className="block text-xs font-bold text-gray-700 mb-1">Batalkan Otomatis Setelah Lewat Tanggal Keberangkatan</label>
                      <p className="text-[10px] text-gray-500 mb-2">Tagihan pending akan otomatis dibatalkan ketika hari ini melewati tanggal keberangkatan paket.</p>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Fallback Batas Hari (Jika Tanggal Keberangkatan Kosong)</label>
                      <input
                        type="number"
                        name="AUTO_CANCEL_DAYS"
                        value={formData.AUTO_CANCEL_DAYS}
                        onChange={handleChange}
                        className="w-full p-2 rounded-xl border border-gray-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Template WhatsApp Pembatalan</label>
                      <textarea
                        name="WA_TEMPLATE_PENDING_CANCEL"
                        value={formData.WA_TEMPLATE_PENDING_CANCEL}
                        onChange={handleChange}
                        rows={6}
                        className="w-full p-3 rounded-xl border border-gray-200 text-xs font-mono"
                      />
                      <div className="flex gap-1.5 items-start mt-2 text-[10px] text-gray-500 bg-white p-2 rounded-lg border border-gray-100">
                        <Info size={14} className="shrink-0 text-sky-500 mt-0.5" />
                        <span>Placeholders: <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{name}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{invoice_number}}"}</code>, <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{days_pending}}"}</code> (berisi tanggal keberangkatan/batas hari), <code className="bg-gray-50 px-1 py-0.5 font-bold">{"{{company_wa}}"}</code></span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* General WhatsApp Templates */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Template Pesan Sistem Lainnya</h3>
                <p className="text-xs text-gray-500 mb-6">Pesan otomatis yang dipicu oleh tindakan pengguna (pendaftaran atau verifikasi transfer).</p>

                <div className="space-y-6">
                  {/* Registration Success */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Notifikasi Pendaftaran Berhasil</label>
                    <p className="text-xs text-gray-500 mb-2">Dikirimkan langsung setelah jamaah melakukan pengisian form pendaftaran.</p>
                    <textarea
                      name="WA_TEMPLATE_REGISTRATION"
                      value={formData.WA_TEMPLATE_REGISTRATION}
                      onChange={handleChange}
                      rows={8}
                      className="w-full p-3 rounded-xl border border-gray-200 text-xs font-mono"
                    />
                    <div className="flex gap-1.5 items-start mt-2 text-[10px] text-gray-500 bg-gray-50 p-2 rounded-lg">
                      <Info size={14} className="shrink-0 text-sky-500 mt-0.5" />
                      <span>Placeholders: <code className="bg-white px-1 py-0.5">{"{{name}}"}</code>, <code className="bg-white px-1 py-0.5">{"{{package_name}}"}</code>, <code className="bg-white px-1 py-0.5">{"{{invoice_number}}"}</code>, <code className="bg-white px-1 py-0.5">{"{{total_amount}}"}</code>, <code className="bg-white px-1 py-0.5">{"{{dp_amount}}"}</code>, <code className="bg-white px-1 py-0.5">{"{{bank_info}}"}</code></span>
                    </div>
                  </div>

                  {/* Proof Uploaded */}
                  <div className="pt-6 border-t border-dashed">
                    <label className="block text-sm font-bold text-gray-700 mb-1">Notifikasi Bukti Transfer Diterima</label>
                    <p className="text-xs text-gray-500 mb-2">Dikirimkan setelah jamaah mengunggah bukti pembayaran via website dan sedang menunggu verifikasi admin.</p>
                    <textarea
                      name="WA_TEMPLATE_PROOF_UPLOADED"
                      value={formData.WA_TEMPLATE_PROOF_UPLOADED}
                      onChange={handleChange}
                      rows={8}
                      className="w-full p-3 rounded-xl border border-gray-200 text-xs font-mono"
                    />
                    <div className="flex gap-1.5 items-start mt-2 text-[10px] text-gray-500 bg-gray-50 p-2 rounded-lg">
                      <Info size={14} className="shrink-0 text-sky-500 mt-0.5" />
                      <span>Placeholders: <code className="bg-white px-1 py-0.5">{"{{name}}"}</code>, <code className="bg-white px-1 py-0.5">{"{{invoice_number}}"}</code>, <code className="bg-white px-1 py-0.5">{"{{amount}}"}</code></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 pt-6 border-t flex justify-end">
            <Button onClick={handleSave} disabled={isLoading} className="bg-[#8B1E3F] hover:bg-rose-900 text-white rounded-xl px-6 py-2.5 font-bold flex items-center gap-2">
              {isLoading ? <span className="animate-spin text-lg">↻</span> : <Save size={18} />}
              Simpan Pengaturan
            </Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default SettingsPage;

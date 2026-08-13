import React, { useEffect, useState } from "react";
import { Settings, Save, AlertCircle } from "lucide-react";
import { useSettingsStore } from "../../../../stores/settingsStore";
import { Button } from "../../../../components/ui/button";
import AdminLayout from "../../../../layouts/AdminLayout";

const SettingsPage = () => {
  const { settings, fetchSettings, updateSettings, isLoading } = useSettingsStore();

  const [formData, setFormData] = useState({
    DEFAULT_VISA_DAYS: "85",
    VISA_REMINDER_DAYS_LEVEL_1: "30",
    VISA_REMINDER_DAYS_LEVEL_2: "20",
    VISA_REMINDER_DAYS_LEVEL_3: "5",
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
      });
    }
  }, [settings]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
              Pengaturan Sistem
            </h2>
            <p className="text-sm font-medium text-gray-500 mt-1">Konfigurasi nilai default dan notifikasi.</p>
          </div>
        </div>

        <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm max-w-2xl">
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

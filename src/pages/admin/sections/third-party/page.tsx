import React, { useEffect, useState } from "react";
import AdminLayout from "../../../../layouts/AdminLayout";
import { Button } from "../../../../components/ui/button";
import { Link2, Save, RefreshCw, AlertTriangle, CheckCircle2 } from "lucide-react";
import api from "../../../../services/axios";
import { toast } from "react-toastify";

export default function AdminThirdParty() {
  const [apiKey, setApiKey] = useState("");
  const [numberId, setNumberId] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res = await api.get("/v1/accounts/third-party-config/");
      setApiKey(res.data.balesotomatis_api_key || "");
      setNumberId(res.data.balesotomatis_number_id || "");
      if (res.data.updated_at) {
        const dateObj = new Date(res.data.updated_at);
        setUpdatedAt(dateObj.toLocaleString("id-ID", {
          day: "2-digit",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }));
      } else {
        setUpdatedAt("-");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal mengambil data konfigurasi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put("/v1/accounts/third-party-config/", {
        balesotomatis_api_key: apiKey,
        balesotomatis_number_id: numberId,
      });
      toast.success("Konfigurasi WhatsApp Gateway berhasil diperbarui!");
      if (res.data.updated_at) {
        const dateObj = new Date(res.data.updated_at);
        setUpdatedAt(dateObj.toLocaleString("id-ID", {
          day: "2-digit",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }));
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Gagal memperbarui konfigurasi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col h-full bg-slate-50/50 min-h-screen">
        <div className="p-6 max-w-4xl mx-auto w-full">
          {/* Header */}
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Link2 className="text-[var(--primary)]" />
                Integrasi Pihak Ketiga
              </h1>
              <p className="text-gray-500 text-sm mt-1">
                Kelola konfigurasi layanan pihak ketiga, seperti WhatsApp Gateway BalesOtomatis.
              </p>
            </div>
            <button
              onClick={fetchConfig}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 transition-colors disabled:opacity-50"
              title="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {/* Announcement Reconnect Alert */}
          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl shadow-sm mb-8">
            <div className="flex gap-3">
              <AlertTriangle className="text-amber-600 shrink-0 w-5 h-5 mt-0.5" />
              <div>
                <h3 className="font-semibold text-amber-900 text-sm">Penting: Reconnect Berkala</h3>
                <p className="text-amber-800 text-xs mt-1 leading-relaxed">
                  Agar pengiriman notifikasi WhatsApp ke Jamaah berjalan dengan lancar tanpa hambatan sesi kedaluwarsa, 
                  pastikan Anda melakukan <strong>koneksi ulang (Reconnect/Link Device)</strong> nomor WhatsApp Anda melalui 
                  dashboard <strong>BalesOtomatis</strong> setiap <strong>1 sampai 2 hari sekali</strong>.
                </p>
              </div>
            </div>
          </div>

          {/* Config Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden mb-8">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h2 className="font-semibold text-slate-800 text-base">WhatsApp Gateway (BalesOtomatis)</h2>
                <p className="text-xs text-slate-400 mt-0.5">Konfigurasi token API dan ID Device pengirim.</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 size={13} />
                Aktif (Database)
              </span>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-6">
              <div className="grid grid-cols-1 gap-6">
                {/* API Key */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    BalesOtomatis API Key
                  </label>
                  <input
                    type="password"
                    placeholder="Masukkan API Key dari Dashboard BalesOtomatis"
                    className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:bg-white transition-all"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                  <p className="text-xs text-slate-400 mt-1.5">
                    API Key rahasia Anda. Kosongkan jika ingin tetap menggunakan nilai default dari file environment (.env).
                  </p>
                </div>

                {/* Number ID / Device ID */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    BalesOtomatis Number ID / Device ID
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: BO-R5wCnDCoFkPyHXWB"
                    className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:bg-white transition-all"
                    value={numberId}
                    onChange={(e) => setNumberId(e.target.value)}
                  />
                  <p className="text-xs text-slate-400 mt-1.5">
                    ID unik untuk device WhatsApp yang terhubung dengan akun BalesOtomatis Anda.
                  </p>
                </div>
              </div>

              {/* Status info */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <span className="text-xs text-slate-400">
                  Terakhir diperbarui: <strong className="text-slate-600">{updatedAt || "-"}</strong>
                </span>
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-[var(--primary)] text-white hover:bg-[#651818] inline-flex items-center gap-2 px-5 py-2 rounded-xl"
                >
                  <Save size={16} />
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

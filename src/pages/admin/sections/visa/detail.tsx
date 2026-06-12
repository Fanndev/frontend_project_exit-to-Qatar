import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import AdminLayout from "../../../../layouts/AdminLayout";
import { Button } from "../../../../components/ui/button";
import { ArrowLeft, User, Phone, CheckCircle2, MapPin, PlaneTakeoff, CreditCard, Building } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../../../services/axios";
import type { VisaPackage } from "../../../../types/visa";

export default function AdminVisaDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<VisaPackage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await api.get(`/v1/visa/${id}/`);
        setData(res.data?.data ?? res.data);
      } catch {
        toast.error("Gagal memuat detail visa.");
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[500px]">
          <div className="w-8 h-8 border-4 border-[#7a1f1f] border-t-transparent rounded-full animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  if (!data) {
    return (
      <AdminLayout>
        <div className="container mx-auto py-10 text-center">
          <p className="text-gray-500 mb-4">Data visa tidak ditemukan.</p>
          <Button onClick={() => navigate("/admin/visas")} variant="outline">
            Kembali ke Daftar Visa
          </Button>
        </div>
      </AdminLayout>
    );
  }

  const formatCurrency = (val: string | number) => {
    if (!val) return "Rp 0";
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(val));
  };

  return (
    <AdminLayout>
      <div className="container mx-auto py-10 max-w-5xl">
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/admin/visas")}
            className="hover:bg-slate-100"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Detail Visa: {data.full_name}
            </h1>
            <p className="text-sm text-slate-500">ID Aplikasi: #{data.id}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            {/* Personal Info */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h2 className="font-semibold flex items-center gap-2 text-slate-800">
                  <User className="w-4 h-4 text-[#7a1f1f]" /> Informasi Personal
                </h2>
              </div>
              <div className="p-6 grid grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Nama Lengkap</label>
                  <p className="font-medium text-slate-900">{data.full_name}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">No. Paspor</label>
                  <p className="font-medium text-slate-900">{data.passport_number}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">No. WhatsApp</label>
                  <p className="font-medium flex items-center gap-2">
                    {data.contact_phone}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Kontak Darurat</label>
                  <p className="font-medium flex items-center gap-2">
                    {data.emergency_phone}
                  </p>
                </div>
              </div>
            </div>

            {/* Travel Info */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h2 className="font-semibold flex items-center gap-2 text-slate-800">
                  <PlaneTakeoff className="w-4 h-4 text-[#7a1f1f]" /> Informasi Perjalanan & Akomodasi
                </h2>
              </div>
              <div className="p-6 grid grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Keberangkatan Dari</label>
                  <p className="font-medium text-slate-900">{data.departure_from || "-"}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Tipe Akomodasi</label>
                  <p className="font-medium uppercase inline-block px-2.5 py-0.5 rounded text-xs bg-slate-100 border border-slate-200">
                    {data.accommodation_type || "-"}
                  </p>
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Alamat Saudi</label>
                  <p className="font-medium text-slate-900">{data.saudi_address || "-"}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Status Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-[#7a1f1f]"></div>
              <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#7a1f1f]" /> Status Aplikasi
              </h3>
              
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Status Visa</p>
                  <div className="inline-block px-3 py-1 rounded-md text-sm font-semibold uppercase border bg-slate-50 text-slate-700">
                    {data.status || "PENDING"}
                  </div>
                </div>

                {data.visa_number && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Nomor Visa</p>
                    <p className="font-medium">{data.visa_number}</p>
                  </div>
                )}
                
                {data.visa_expiry_date && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Berlaku Sampai</p>
                    <p className="font-medium">{data.visa_expiry_date}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Info */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-semibold flex items-center gap-2 text-slate-800">
                  <CreditCard className="w-4 h-4 text-[#7a1f1f]" /> Pembayaran
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-500">Status</span>
                  <span className="font-semibold uppercase text-sm">
                    {data.payment_status}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-500">Metode</span>
                  <span className="font-medium text-sm">{data.payment_method?.replace("_", " ").toUpperCase() || "-"}</span>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-slate-500">Total Biaya Visa</span>
                    <span className="font-semibold">{formatCurrency(data.visa_price)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">Sudah Dibayar</span>
                    <span className="font-semibold text-emerald-600">{formatCurrency(data.amount_paid)}</span>
                  </div>
                </div>

                {data.payment_proof && (
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 mb-2">BUKTI PEMBAYARAN</p>
                    <a href={data.payment_proof} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-slate-200 group">
                      <img src={data.payment_proof} alt="Payment Proof" className="w-full h-32 object-cover group-hover:opacity-90 transition-opacity" />
                    </a>
                  </div>
                )}
              </div>
            </div>
            
            {/* Passport Photo */}
            {data.passport_photo && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                  <h3 className="font-semibold text-slate-800">Foto Paspor</h3>
                </div>
                <div className="p-4">
                  <a href={data.passport_photo} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-slate-200">
                    <img src={data.passport_photo} alt="Paspor" className="w-full h-auto object-cover" />
                  </a>
                </div>
              </div>
            )}
            
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

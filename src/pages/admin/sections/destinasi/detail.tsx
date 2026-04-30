import AdminLayout from "../../../../layouts/AdminLayout";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../../../../services/axios";
import { Button } from "../../../../components/ui/button";
import {
  ArrowLeft,
  Pencil,
  MapPin,
  ExternalLink,
  BadgeCheck,
  BadgeX,
  Image as ImageIcon,
  FileText,
} from "lucide-react";

// ─── Sub-components ──────────────────────────────────────────────────────────

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
      <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">{children}</h2>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function DestinasiDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [destination, setDestination] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/v1/destination/${id}/`)
      .then((res) => setDestination(res.data))
      .catch(() => setDestination(null))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <AdminLayout>
      <div className="container mx-auto py-8 max-w-4xl">

        {/* ── Back + Actions header ── */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate("/admin/destinasi")}
            className="flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-[#7a1f1f] transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>

          <Button
            size="sm"
            className="gap-2 bg-[#7a1f1f] hover:bg-[#651818] text-white px-6 rounded-xl shadow-lg shadow-rose-900/10"
            onClick={() => navigate(`/admin/destinasi/form?id=${id}`)}
          >
            <Pencil className="w-4 h-4" />
            Edit Destinasi
          </Button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400">
             <div className="animate-spin mb-4">🌀</div>
             <p className="text-sm font-bold uppercase tracking-widest">Memuat data...</p>
          </div>
        ) : !destination ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400 bg-white rounded-3xl border border-dashed border-gray-200">
             <p className="text-sm font-bold uppercase tracking-widest">Data tidak ditemukan</p>
          </div>
        ) : (
          <div className="space-y-8">

            {/* ── Main Display Card ── */}
            <div className="bg-white rounded-[40px] border border-gray-100 shadow-2xl shadow-gray-200/50 overflow-hidden">
              {/* Header with Image */}
              <div className="relative h-80 bg-gray-100">
                 {destination.image ? (
                   <img 
                     src={destination.image} 
                     alt={destination.name} 
                     className="w-full h-full object-cover"
                   />
                 ) : (
                   <div className="w-full h-full flex flex-col items-center justify-center text-gray-300">
                      <ImageIcon size={64} strokeWidth={1} />
                      <p className="text-xs font-black uppercase tracking-widest mt-2">No Preview Image</p>
                   </div>
                 )}
                 <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                 
                 <div className="absolute bottom-8 left-8 right-8">
                    <div className="flex items-center gap-3 mb-3">
                       {destination.is_active ? (
                         <span className="px-3 py-1 bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-lg">
                           Aktif
                         </span>
                       ) : (
                         <span className="px-3 py-1 bg-rose-500 text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-lg">
                           Tidak Aktif
                         </span>
                       )}
                    </div>
                    <h1 className="text-4xl font-black text-white leading-tight drop-shadow-md">
                       {destination.name}
                    </h1>
                 </div>
              </div>

              {/* Quick Info Bar */}
              <div className="px-8 py-6 flex items-center justify-between border-b border-gray-50">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-[#7a1f1f]">
                       <MapPin size={24} />
                    </div>
                    <div>
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Negara / Wilayah</p>
                       <p className="text-lg font-black text-gray-900">Qatar</p>
                    </div>
                 </div>
                 
                 {destination.gmaps_url && (
                   <a 
                     href={destination.gmaps_url} 
                     target="_blank" 
                     rel="noopener noreferrer"
                     className="flex items-center gap-2 px-5 py-3 bg-blue-50 text-blue-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-100 transition-all"
                   >
                     Google Maps <ExternalLink size={14} />
                   </a>
                 )}
              </div>

              {/* Description Content */}
              <div className="p-8 lg:p-12">
                 <SectionTitle>Deskripsi & Sejarah</SectionTitle>
                 <div className="prose prose-slate max-w-none">
                    <p className="text-gray-600 leading-relaxed text-base font-medium whitespace-pre-line">
                       {destination.text}
                    </p>
                 </div>
              </div>
            </div>

            {/* ── Metadata Info ── */}
            <div className="bg-gray-50 rounded-[32px] p-8 border border-gray-100 flex flex-wrap gap-8">
               <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Dibuat Pada</p>
                  <p className="text-sm font-bold text-gray-700">{new Date(destination.created_at).toLocaleString('id-ID')}</p>
               </div>
               <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Terakhir Diperbarui</p>
                  <p className="text-sm font-bold text-gray-700">{new Date(destination.updated_at).toLocaleString('id-ID')}</p>
               </div>
            </div>

            {/* ── Footer action ── */}
            <div className="flex gap-4 pt-4">
              <Button
                variant="outline"
                className="flex-1 rounded-2xl h-14 font-black uppercase tracking-widest text-xs"
                onClick={() => navigate("/admin/destinasi")}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Daftar Destinasi
              </Button>
              <Button
                className="flex-1 rounded-2xl h-14 bg-[#7a1f1f] hover:bg-[#651818] text-white font-black uppercase tracking-widest text-xs shadow-xl shadow-rose-900/20"
                onClick={() => navigate(`/admin/destinasi/form?id=${id}`)}
              >
                <Pencil className="w-4 h-4 mr-2" />
                Ubah Data
              </Button>
            </div>

          </div>
        )}
      </div>
    </AdminLayout>
  );
}

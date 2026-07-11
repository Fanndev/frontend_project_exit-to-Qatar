import { useEffect, useMemo } from "react";
import AdminLayout from "../../../layouts/AdminLayout";
import useCustomerStore from "../../../stores/customerStore";
import useServiceStore from "../../../stores/serviceStore";
import useInvoiceStore from "../../../stores/invoiceStore";
import useStaffStore from "../../../stores/staffStore";
import { formatRupiah } from "../../../utils/formatRupiah";
import {
   Users,
   Package,
   CreditCard,
   ShieldCheck,
   QrCode,
   UserPlus,
   Bus,
   ReceiptText,
   ChevronRight,
   MapPin,
   Star,
   Clock,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export default function DashboardAdminPage() {
   const navigate = useNavigate();
   const { customers, getAllData: getCustomers } = useCustomerStore() as any;
   const { services, getAllData: getServices } = useServiceStore() as any;
   const { invoices, getAllData: getInvoices } = useInvoiceStore() as any;
   const { staffs, getAllData: getStaffs } = useStaffStore() as any;

   useEffect(() => {
      getCustomers();
      getServices();
      getInvoices();
      getStaffs();
   }, []);

   const totalJamaah = customers?.length || 0;
   const pendingApprovalCount =
      customers?.filter((c: any) => c.status === "pending_approval")?.length || 0;
   const aktifPaket =
      services?.filter((s: any) => s.is_active || s.is_active === "true")?.length || 0;
   const totalStaff =
      staffs?.filter((s: any) => s.is_active || s.is_active === "true")?.length || 0;
   const totalPendapatan = useMemo(() => {
      return invoices?.reduce((sum: number, inv: any) => sum + (inv.total_amount || 0), 0) || 0;
   }, [invoices]);

   const currentDate = new Date().toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
   });

   const revenueDisplay = formatRupiah(totalPendapatan).replace("Rp", "").trim();

   const destinations = [
      { emoji: "🕌", name: "Makkah Al-Mukarramah" },
      { emoji: "🌙", name: "Madinah Al-Munawwarah" },
      { emoji: "🌐", name: "Doha, Qatar" },
      { emoji: "✈️", name: "Jeddah" },
   ];

   const quickActions = [
      {
         label: "Daftar\nBaru",
         icon: <UserPlus size={26} />,
         onClick: () => navigate("/admin/customers/form"),
         featured: false,
      },
      {
         label: "Kelola\nAbsensi",
         icon: <QrCode size={26} />,
         onClick: () => navigate("/admin"),
         featured: true,
      },
      {
         label: "Kelola\nBus",
         icon: <Bus size={26} />,
         onClick: () => navigate("/admin"),
         featured: false,
      },
      {
         label: "Cek\nTagihan",
         icon: <ReceiptText size={26} />,
         onClick: () => navigate("/admin/invoices"),
         featured: false,
      },
   ];

   return (
      <AdminLayout>
         <div className="min-h-screen bg-gradient-to-b from-amber-50 to-stone-50 pb-24 md:pb-10">
            <div className="max-w-3xl mx-auto px-3 sm:px-4 py-5 sm:py-8 flex flex-col gap-5 sm:gap-7">

               {/* ── Hero Banner ── */}
               <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-br from-rose-950 via-rose-800 to-rose-700 p-5 sm:p-7 text-white shadow-xl shadow-rose-900/30">
                  {/* Geometric Islamic pattern SVG */}
                  <svg
                     className="absolute top-0 right-0 w-48 h-48 opacity-[0.07] pointer-events-none"
                     viewBox="0 0 200 200"
                     fill="none"
                     xmlns="http://www.w3.org/2000/svg"
                  >
                     <polygon points="100,10 190,55 190,145 100,190 10,145 10,55" stroke="white" strokeWidth="2" fill="none" />
                     <polygon points="100,35 165,68 165,132 100,165 35,132 35,68" stroke="white" strokeWidth="1.5" fill="none" />
                     <polygon points="100,60 140,80 140,120 100,140 60,120 60,80" stroke="white" strokeWidth="1" fill="none" />
                     <circle cx="100" cy="100" r="7" fill="white" opacity=".5" />
                  </svg>

                  {/* Crescent moon decoration */}
                  <div className="absolute bottom-3 right-6 text-4xl opacity-[0.06] pointer-events-none select-none">☪</div>

                  <p className="absolute top-6 right-6 text-[10px] font-medium text-rose-200/50 uppercase tracking-widest text-right hidden sm:block">
                     {currentDate}
                  </p>

                  <div className="inline-flex items-center gap-1.5 bg-yellow-400/20 border border-yellow-400/40 rounded-full px-3 py-1 mb-3">
                     <Star size={10} className="text-yellow-400" />
                     <span className="text-[10px] font-semibold text-yellow-300 uppercase tracking-widest">
                        Biro Travel Haji & Umrah
                     </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">Marhaban, Admin 🕌</h1>
                  <p className="text-sm text-rose-100/70 leading-relaxed max-w-xs">
                     Kelola seluruh operasional perjalanan suci dengan presisi dan kemudahan.
                  </p>
                  <p className="mt-3 text-xs text-rose-200/50 sm:hidden">{currentDate}</p>
               </div>

               {/* ── Stat Cards ── */}
               <div>
                  <SectionLabel text="Ringkasan Operasional" />
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                     <StatCard
                        colorBar="from-blue-400 to-indigo-500"
                        iconBg="bg-blue-50"
                        iconColor="text-blue-500"
                        icon={<Users size={20} />}
                        value={totalJamaah}
                        label="Total Jamaah"
                     />
                     <StatCard
                        colorBar="from-orange-500 to-amber-500"
                        iconBg="bg-orange-50"
                        iconColor="text-orange-600"
                        icon={<Clock size={20} />}
                        value={pendingApprovalCount}
                        label="Butuh Approval"
                     />
                     <StatCard
                        colorBar="from-rose-700 to-rose-400"
                        iconBg="bg-rose-50"
                        iconColor="text-rose-700"
                        icon={<Package size={20} />}
                        value={aktifPaket}
                        label="Paket Aktif"
                     />
                     <StatCard
                        colorBar="from-emerald-500 to-teal-400"
                        iconBg="bg-emerald-50"
                        iconColor="text-emerald-600"
                        icon={<ShieldCheck size={20} />}
                        value={totalStaff}
                        label="Staff Aktif"
                     />
                     <StatCard
                        colorBar="from-yellow-400 to-amber-500"
                        iconBg="bg-amber-50"
                        iconColor="text-amber-600"
                        icon={<CreditCard size={20} />}
                        value={revenueDisplay || "0"}
                        label="Nilai Transaksi"
                        smallValue={revenueDisplay.length > 7}
                     />
                  </div>
               </div>

               {/* ── Destination Chips ── */}
               <div>
                  <SectionLabel text="Destinasi Pilihan" />
                  <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}>
                     {destinations.map((d, i) => (
                        <div
                           key={i}
                           className="flex-shrink-0 flex items-center gap-1.5 bg-white border border-rose-100 rounded-full px-3 py-2 text-xs font-medium text-rose-950 shadow-sm whitespace-nowrap"
                        >
                           <MapPin size={10} className="text-rose-700 shrink-0" />
                           <span>{d.emoji}</span>
                           {d.name}
                        </div>
                     ))}
                  </div>
               </div>

               {/* ── Quick Actions ── */}
               <div>
                  <SectionLabel text="Jalan Pintas" />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                     {quickActions.map((action, i) => (
                        <button
                           key={i}
                           onClick={action.onClick}
                           className={`rounded-2xl p-4 flex flex-col items-center justify-center gap-3 active:scale-[0.97] transition-all border
                              ${action.featured
                                 ? "bg-gradient-to-br from-rose-800 to-rose-950 text-white border-transparent shadow-lg shadow-rose-800/30 ring-1 ring-yellow-400/20"
                                 : "bg-white text-rose-800 border-rose-100 shadow-sm hover:shadow-md hover:border-rose-200"
                              }`}
                        >
                           <div
                              className={`w-12 h-12 rounded-xl flex items-center justify-center
                                 ${action.featured
                                    ? "bg-white/15"
                                    : "bg-rose-50"
                                 }`}
                           >
                              {action.icon}
                           </div>
                           <span
                              className={`text-xs font-semibold text-center leading-snug
                                 ${action.featured ? "text-white/90" : "text-stone-600"}`}
                           >
                              {action.label.replace("\n", " ")}
                           </span>
                        </button>
                     ))}
                  </div>
               </div>

               {/* ── Recent Activity ── */}
               <div>
                  <div className="flex items-center justify-between mb-3">
                     <h2 className="text-lg font-bold text-rose-950">Aktivitas Terkini</h2>
                     <Link
                        to="/admin/customers"
                        className="text-xs font-semibold text-rose-700 flex items-center gap-0.5 hover:underline"
                     >
                        Lihat Semua <ChevronRight size={14} />
                     </Link>
                  </div>

                  <div className="flex flex-col gap-2.5">
                     {customers?.slice(0, 4).map((c: any, idx: number) => (
                        <div
                           key={idx}
                           className="bg-white rounded-2xl px-4 py-3.5 flex items-center justify-between border border-rose-100 shadow-sm hover:translate-x-1 transition-transform"
                        >
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 flex items-center justify-center text-rose-800 font-bold text-lg border border-yellow-300/40 shrink-0">
                                 {c.full_name?.charAt(0) || "U"}
                              </div>
                              <div>
                                 <p className="text-sm font-semibold text-rose-950 line-clamp-1">{c.full_name}</p>
                                 <p className="text-xs text-stone-400 flex items-center gap-1 mt-0.5">
                                    <MapPin size={9} />
                                    {c.package_name || "Paket Standar"}
                                 </p>
                              </div>
                           </div>
                           <span className="text-[10px] font-semibold text-rose-700 bg-amber-50 border border-yellow-300/50 px-3 py-1 rounded-full whitespace-nowrap">
                              Jamaah ✓
                           </span>
                        </div>
                     ))}

                     {(!customers || customers.length === 0) && (
                        <div className="text-center py-8 text-sm text-stone-400 bg-white rounded-2xl border border-dashed border-rose-200 italic">
                           Belum ada pendaftaran jamaah.
                        </div>
                     )}
                  </div>
               </div>

            </div>
         </div>
      </AdminLayout>
   );
}

/* ── Helper Components ── */

function SectionLabel({ text }: { text: string }) {
   return (
      <div className="flex items-center gap-2 mb-3">
         <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-[0.12em] whitespace-nowrap">
            {text}
         </span>
         <div className="flex-1 h-px bg-gradient-to-r from-rose-200 to-transparent" />
      </div>
   );
}

function StatCard({
   colorBar,
   iconBg,
   iconColor,
   icon,
   value,
   label,
   smallValue = false,
}: {
   colorBar: string;
   iconBg: string;
   iconColor: string;
   icon: React.ReactNode;
   value: string | number;
   label: string;
   smallValue?: boolean;
}) {
   return (
      <div className="bg-white rounded-2xl p-4 flex flex-col items-center gap-1.5 shadow-sm border border-rose-100 relative overflow-hidden hover:-translate-y-1 transition-transform">
         <div className={`absolute top-0 left-0 right-0 h-[3px] rounded-t-2xl bg-gradient-to-r ${colorBar}`} />
         <div className={`w-10 h-10 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center mt-1`}>
            {icon}
         </div>
         <span className={`font-bold text-rose-950 ${smallValue ? "text-xl" : "text-3xl"}`}>
            {value}
         </span>
         <span className="text-[11px] font-medium text-stone-400 text-center">{label}</span>
      </div>
   );
}
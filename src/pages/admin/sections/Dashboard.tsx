import { useEffect, useState, useMemo, useCallback } from "react";
import AdminLayout from "../../../layouts/AdminLayout";
import useCustomerStore from "../../../stores/customerStore";
import useServiceStore from "../../../stores/serviceStore";
import useInvoiceStore from "../../../stores/invoiceStore";
import useStaffStore from "../../../stores/staffStore";
import api from "../../../services/axios";
import {
  dashboardAmount, dashboardChartRows, dashboardPaymentRows, formatDashboardMoney,
  type DashboardCurrency, type PaymentDistribution,
} from "./dashboardFinance";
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
  TrendingUp,
  Download,
  FileText,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Undo2,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Plane,
  RefreshCw,
  MessageSquare
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../../components/ui/dialog";

// ─── Interfaces ───

interface DashboardData {
  kpi: {
    total_revenue: { value: number; trend?: number; trend_label?: string };
    revenue_this_month: { value: number; trend?: number; trend_label?: string };
    total_jamaah: { value: number; trend?: number; trend_label?: string };
    total_departures: { value: number };
    refund_rate: { value: number; trend?: number; trend_label?: string };
  };
  payment_distribution?: PaymentDistribution;
  operational_today: { active_buses: number; total_checkin: number; pending_checkin: number; boarding_packages: number };
  activity_logs: { id: string | number; time: string; message: string; type: string }[];
  last_updated: string;
}

interface RevenueData {
  period: string;
  chart_data: { label: string; value: number | null; by_currency?: Partial<Record<DashboardCurrency, { value: string | number | null }>> }[];
  summary: { highest_peak: number | null; average: number | null; total_period: number | null };
}

interface PackagePerformance {
  package_id: string;
  name: string;
  jamaah_count: number;
  revenue: number | null;
  by_currency?: Partial<Record<DashboardCurrency, { value: string | number | null }>>;
  cancels: number;
}

const METHOD_COLORS: Record<string, string> = {
  "Bank Transfer": "#10b981",
  "QRIS": "#3b82f6",
  "Refund / Lainnya": "#f43f5e",
  "cash": "#f59e0b",
  "midtrans_va": "#8b5cf6",
};

const LOG_ICONS: Record<string, React.ReactNode> = {
  ops: <Plane className="w-3 h-3" />,
  finance: <CheckCircle2 className="w-3 h-3" />,
  revenue: <TrendingUp className="w-3 h-3" />,
  jamaah: <Users className="w-3 h-3" />,
  system: <FileText className="w-3 h-3" />,
};

// ─── Main Component ───

export default function DashboardAdminPage() {
  const navigate = useNavigate();

  // Stores
  const { customers, totalCount, getAllData: getCustomers } = useCustomerStore() as any;
  const { services, getAllData: getServices } = useServiceStore() as any;
  const { invoices, getAllData: getInvoices } = useInvoiceStore() as any;
  const { staffs, getAllData: getStaffs } = useStaffStore() as any;

  // Local report states
  const [revenueTab, setRevenueTab] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [selectedCurrency, setSelectedCurrency] = useState<DashboardCurrency>("IDR");
  const [refreshing, setRefreshing] = useState(false);
  const [directPendingCount, setDirectPendingCount] = useState<number | null>(null);

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [revenueData, setRevenueData] = useState<RevenueData | null>(null);
  const [packagesData, setPackagesData] = useState<PackagePerformance[]>([]);
  const [packageFilter, setPackageFilter] = useState<"all" | "full_package" | "visa_only">("all");
  const [packagePage, setPackagePage] = useState(1);
  const itemsPerPage = 5;

  // Reset page when filter changes
  useEffect(() => {
    setPackagePage(1);
  }, [packageFilter]);

  const paginatedPackages = useMemo(() => {
    const start = (packagePage - 1) * itemsPerPage;
    return packagesData.slice(start, start + itemsPerPage);
  }, [packagesData, packagePage]);

  const totalPackagePages = Math.ceil(packagesData.length / itemsPerPage);

  // Fetch report APIs
  const fetchDashboard = async () => {
    try {
      const res = await api.get("/v1/admin/reports/dashboard");
      if (res.data.status === "success") setDashboardData(res.data.data);
    } catch (err) { console.error(err); }
  };

  const fetchRevenue = async (period: string) => {
    try {
      const res = await api.get(`/v1/admin/reports/revenue?period=${period}`);
      if (res.data.status === "success") setRevenueData(res.data.data);
    } catch (err) { console.error(err); }
  };

  const fetchPackages = async (filterType: string = "all") => {
    try {
      const url = filterType === "all" 
        ? "/v1/admin/reports/packages/performance" 
        : `/v1/admin/reports/packages/performance?service_type=${filterType}`;
      const res = await api.get(url);
      if (res.data.status === "success") setPackagesData(Array.isArray(res.data.data) ? res.data.data : []);
    } catch (err) { console.error(err); }
  };

  const fetchPendingApprovals = async () => {
    try {
      const res = await api.get("/v1/jamaah/?status=pending_approval&page_size=1");
      const count = res.data?.pagination?.count ?? res.data?.count;
      if (typeof count === "number") {
        setDirectPendingCount(count);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAll = async () => {
    setRefreshing(true);
    await Promise.all([
      getCustomers(),
      getServices(),
      getInvoices(),
      getStaffs(),
      fetchDashboard(),
      fetchRevenue(revenueTab),
      fetchPackages(packageFilter),
      fetchPendingApprovals(),
    ]);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    fetchRevenue(revenueTab);
  }, [revenueTab]);

  useEffect(() => {
    fetchPackages(packageFilter);
  }, [packageFilter]);

  const handleRefresh = () => {
    fetchAll();
  };

  const kpi = dashboardData?.kpi as any;
  const paymentDist = dashboardPaymentRows(dashboardData?.payment_distribution, selectedCurrency);
  const revenueChartRows = dashboardChartRows(revenueData?.chart_data, selectedCurrency);
  const ops = dashboardData?.operational_today;
  const logs = dashboardData?.activity_logs || [];

  const totalJamaahFromPackages = useMemo(() => {
    return packagesData.reduce((acc, p) => acc + (p.jamaah_count || 0), 0);
  }, [packagesData]);

  // Robust total jamaah calculation
  const totalJamaah = useMemo(() => {
    // 1. Total all jamaah from backend KPI if present (> 0)
    if (kpi?.total_all_jamaah?.value !== undefined && kpi?.total_all_jamaah?.value !== null && kpi.total_all_jamaah.value > 0) {
      return kpi.total_all_jamaah.value;
    }
    // 2. Pagination total count from customer store
    if (typeof totalCount === "number" && totalCount > 0) {
      return totalCount;
    }
    // 3. Customer store array length
    if (customers && customers.length > 0) {
      return customers.length;
    }
    // 4. Sum of all package performance pax
    if (totalJamaahFromPackages > 0) {
      return totalJamaahFromPackages;
    }
    // 5. Backend KPI total_jamaah (or 0)
    return kpi?.total_jamaah?.value ?? 0;
  }, [kpi, totalCount, customers, totalJamaahFromPackages]);

  const pendingApprovalCount = useMemo(() => {
    if (directPendingCount !== null) {
      return directPendingCount;
    }
    if (kpi?.pending_approval?.value !== undefined && kpi?.pending_approval?.value !== null) {
      return kpi.pending_approval.value;
    }
    return customers?.filter((c: any) => c.status === "pending_approval")?.length || 0;
  }, [directPendingCount, kpi, customers]);

  const aktifPaket =
    kpi?.active_packages?.value ??
    (services?.filter((s: any) => s.is_active || s.is_active === "true")?.length || 0);

  const totalStaff =
    kpi?.active_staff?.value ??
    (staffs?.filter((s: any) => s.is_active || s.is_active === "true")?.length || 0);

  const totalPendapatan = dashboardAmount(kpi?.total_revenue, selectedCurrency);
  const revenueDisplay = formatDashboardMoney(totalPendapatan, selectedCurrency);

  const currentDate = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const destinations = [
    { emoji: "🕌", name: "Makkah Al-Mukarramah" },
    { emoji: "🌙", name: "Madinah Al-Munawwarah" },
    { emoji: "🌐", name: "Doha, Qatar" },
    { emoji: "✈️", name: "Jeddah" },
  ];

  const quickActions = [
    {
      label: "Daftar Baru",
      icon: <UserPlus size={22} />,
      onClick: () => navigate("/admin/customers/form"),
      featured: false,
    },
    {
      label: "Jadwal Keberangkatan",
      icon: <Plane size={22} />,
      onClick: () => navigate("/admin/departures"),
      featured: true,
    },
    {
      label: "Kelola Bus",
      icon: <Bus size={22} />,
      onClick: () => navigate("/admin/buses"),
      featured: false,
    },
    {
      label: "Cek Tagihan",
      icon: <ReceiptText size={22} />,
      onClick: () => navigate("/admin/invoices"),
      featured: false,
    },
  ];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-slate-100 p-3 shadow-xl rounded-xl ring-1 ring-slate-950/5">
          <p className="text-xs font-bold text-slate-500 mb-1">{label}</p>
          <p className="text-sm font-bold text-rose-950">
            {formatDashboardMoney(payload[0].value, selectedCurrency)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gradient-to-b from-slate-50/50 to-slate-100/50 pb-24 md:pb-12">
        <div className="max-w-5xl mx-auto px-4 py-6 sm:py-10 flex flex-col gap-6 sm:gap-8">

          {/* ── Header ── */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Pusat Informasi & Analitik</h1>
                <div className="flex items-center gap-1 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-wider">Live View</span>
                </div>
              </div>
              <p className="text-slate-600 text-xs font-semibold">{currentDate}</p>
            </div>
            <div
              role="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 transition-colors border border-slate-250 rounded-xl cursor-pointer self-start md:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Segarkan Data
            </div>
          </div>

          {/* ── Hero Banner ── */}
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-rose-950 via-rose-900 to-rose-800 p-6 sm:p-8 text-white shadow-xl shadow-rose-950/20">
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

            <div className="inline-flex items-center gap-1.5 bg-yellow-400 border border-yellow-350 rounded-full px-3 py-1 mb-4">
              <Star size={10} className="text-rose-950 fill-rose-950" />
              <span className="text-[9px] font-extrabold text-rose-950 uppercase tracking-wider">
                Biro Travel Haji & Umrah
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2 text-white">Marhaban, Admin 🕌</h1>
            <p className="text-sm text-rose-50 leading-relaxed max-w-sm">
              Kelola dan pantau seluruh data jamaah, bus keberangkatan, laporan keuangan, serta evaluasi paket dalam satu dasbor terpadu.
            </p>
          </div>

          {/* ── Stat Cards Grid ── */}
          <div>
            <SectionLabel text="Ringkasan Operasional" />
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <StatCard
                colorBar="from-blue-400 to-indigo-500"
                iconBg="bg-blue-50"
                iconColor="text-blue-600"
                icon={<Users size={18} />}
                value={totalJamaah}
                label="Total Jamaah"
              />
              <StatCard
                colorBar="from-orange-500 to-amber-500"
                iconBg="bg-orange-50"
                iconColor="text-orange-700"
                icon={<Clock size={18} />}
                value={pendingApprovalCount}
                label="Butuh Approval"
              />
              <StatCard
                colorBar="from-rose-700 to-rose-400"
                iconBg="bg-rose-50"
                iconColor="text-rose-800"
                icon={<Package size={18} />}
                value={aktifPaket}
                label="Paket Aktif"
              />
              <StatCard
                colorBar="from-emerald-500 to-teal-400"
                iconBg="bg-emerald-50"
                iconColor="text-emerald-700"
                icon={<ShieldCheck size={18} />}
                value={totalStaff}
                label="Staff Aktif"
              />
              <StatCard
                colorBar="from-yellow-400 to-amber-500"
                iconBg="bg-amber-50"
                iconColor="text-amber-700"
                icon={<CreditCard size={18} />}
                value={revenueDisplay || "0"}
                label={`Nilai Transaksi ${selectedCurrency}`}
                smallValue={revenueDisplay.length > 7}
              />
            </div>
          </div>

          {/* ── Quick Actions Grid ── */}
          <div className="w-full">
            <SectionLabel text="Aksi Cepat" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {quickActions.map((action, i) => (
                <div
                  key={i}
                  role="button"
                  onClick={action.onClick}
                  className="bg-white text-stone-700 border-slate-200/80 shadow-sm hover:border-slate-300 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 cursor-pointer hover:shadow-md transition-all border"
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-50/50 text-[#7a1f1f]">
                    {action.icon}
                  </div>
                  <span className="text-xs font-bold tracking-tight text-center">
                    {action.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Analytics Charts Section (Revenue & Payments) ── */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-600">Analitik keuangan berdasarkan mata uang</span>
            <div className="flex rounded-xl border border-slate-200 bg-white p-1" role="group" aria-label="Mata uang analitik">
              {(["IDR", "SAR"] as const).map((option) => (
                <button key={option} type="button" aria-pressed={selectedCurrency === option}
                  onClick={() => setSelectedCurrency(option)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${selectedCurrency === option ? "bg-[#7a1f1f] text-white shadow-sm" : "bg-slate-50 text-slate-700 hover:bg-slate-100"}`}>{option}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Revenue Trend Chart */}
            <div className="md:col-span-8 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Tren Pendapatan Keuangan</h3>
                  <p className="text-[11px] text-gray-650 font-semibold mt-0.5">Grafik perputaran nilai invoice masuk</p>
                </div>
                <div className="flex bg-slate-50 border border-slate-200 rounded-xl p-1 self-start sm:self-auto gap-0.5">
                  {(["daily", "weekly", "monthly"] as const).map((tab) => (
                    <div
                      key={tab}
                      role="button"
                      onClick={() => setRevenueTab(tab)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                        revenueTab === tab
                          ? "bg-[#7a1f1f] text-white shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {tab === "daily" ? "Hari" : tab === "weekly" ? "Minggu" : "Bulan"}
                    </div>
                  ))}
                </div>
              </div>

              <div className="h-64 w-full">
                {revenueChartRows.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueChartRows} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#7a1f1f" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#7a1f1f" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="label" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="value" stroke="#7a1f1f" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500 italic">
                    Memuat data grafik analitik...
                  </div>
                )}
              </div>
            </div>

            {/* Payment Distribution Chart */}
            <div className="md:col-span-4 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Metode Pembayaran</h3>
                <p className="text-[11px] text-gray-650 font-semibold mt-0.5">Persentase kanal dana masuk ({selectedCurrency})</p>
              </div>

              <div className="h-44 w-full relative flex items-center justify-center">
                {paymentDist.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentDist}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="percentage"
                        nameKey="method"
                      >
                        {paymentDist.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={METHOD_COLORS[entry.method] || "#94a3b8"} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `${value}%`} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-xs text-slate-400 italic">Belum ada data pembayaran</div>
                )}
              </div>

              {/* Chart Legend */}
              <div className="space-y-2 border-t border-slate-100 pt-3">
                {paymentDist.map((d, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: METHOD_COLORS[d.method] || "#94a3b8" }} />
                      <span className="font-semibold text-slate-600">{d.method}</span>
                    </div>
                    <span className="font-bold text-slate-800">{d.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Package Performance Section ── */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Kinerja Paket Perjalanan</h3>
                <p className="text-[11px] text-gray-400 font-semibold mt-0.5">Pantau jumlah pendaftar, pendapatan kotor, dan pembatalan untuk paket tertentu.</p>
              </div>
              <div className="flex bg-slate-50 border border-slate-200 rounded-xl p-1 self-start sm:self-auto gap-0.5">
                {(["all", "full_package", "visa_only"] as const).map((tab) => (
                  <div
                    key={tab}
                    role="button"
                    onClick={() => setPackageFilter(tab)}
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                      packageFilter === tab
                        ? "bg-[#7a1f1f] text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab === "all" ? "Semua" : tab === "full_package" ? "Exit to Qatar" : "Visa Only"}
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-650 font-extrabold uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 pb-2">Nama Paket</th>
                    <th className="py-2.5 pb-2 text-center">Jemaah</th>
                    <th className="py-2.5 pb-2 text-right">Pendapatan ({selectedCurrency})</th>
                    <th className="py-2.5 pb-2 text-center">Batal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-semibold text-slate-700">
                  {paginatedPackages.map((pkg, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 font-bold text-gray-900 truncate max-w-[200px]">{pkg.name}</td>
                      <td className="py-3 text-center">{pkg.jamaah_count} Pax</td>
                      <td className="py-3 text-right font-bold text-emerald-650">{formatDashboardMoney(dashboardAmount(pkg.by_currency ? pkg : pkg.revenue, selectedCurrency), selectedCurrency)}</td>
                      <td className="py-3 text-center text-rose-700">{pkg.cancels} Pax</td>
                    </tr>
                  ))}
                  {packagesData.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-550 italic">Tidak ada data paket tersedia.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPackagePages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-2">
                <span className="text-xs text-slate-500 font-medium">
                  Halaman {packagePage} dari {totalPackagePages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPackagePage(p => Math.max(1, p - 1))}
                    disabled={packagePage === 1}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                      packagePage === 1
                        ? "text-slate-300 bg-slate-50 cursor-not-allowed"
                        : "text-slate-600 bg-slate-100 hover:bg-slate-200"
                    }`}
                  >
                    Sebelumnya
                  </button>
                  <button
                    onClick={() => setPackagePage(p => Math.min(totalPackagePages, p + 1))}
                    disabled={packagePage === totalPackagePages}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                      packagePage === totalPackagePages
                        ? "text-slate-300 bg-slate-50 cursor-not-allowed"
                        : "text-slate-600 bg-slate-100 hover:bg-slate-200"
                    }`}
                  >
                    Selanjutnya
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ── Activity Logs ── */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Aktivitas & Log Logistik Terbaru</h3>
              <p className="text-[11px] text-gray-600 font-semibold mt-0.5">Log peristiwa sistem, keuangan, check-in absensi, dan data operasional hari ini.</p>
            </div>

            <div className="space-y-3">
              {logs.map((log) => (
                <div key={log.id} className="flex gap-3 text-xs">
                  <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-600 mt-0.5">
                    {LOG_ICONS[log.type] || <FileText className="w-3 h-3" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-700 leading-tight">{log.message}</p>
                    <span className="text-[10px] text-slate-550 font-bold block mt-0.5">{log.time}</span>
                  </div>
                </div>
              ))}
              {logs.length === 0 && (
                <div className="py-8 text-center text-slate-550 italic">Belum ada rekaman log logistik hari ini.</div>
              )}
            </div>
          </div>

        </div>
      </div>
    </AdminLayout>
  );
}

/* ── UI Helpers ── */

function SectionLabel({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest whitespace-nowrap">
        {text}
      </span>
      <div className="flex-1 h-px bg-gradient-to-r from-slate-200 to-transparent" />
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
    <div className="bg-white rounded-2xl p-4 flex flex-col items-center gap-1.5 shadow-sm border border-slate-200/80 relative overflow-hidden hover:-translate-y-0.5 transition-transform">
      <div className={`absolute top-0 left-0 right-0 h-[3px] rounded-t-2xl bg-gradient-to-r ${colorBar}`} />
      <div className={`w-9 h-9 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center mt-1`}>
        {icon}
      </div>
      <span className={`font-bold text-gray-900 tracking-tight ${smallValue ? "text-lg" : "text-2xl"}`}>
        {value}
      </span>
      <span className="text-[10px] font-bold text-slate-600 text-center uppercase tracking-wider">{label}</span>
    </div>
  );
}

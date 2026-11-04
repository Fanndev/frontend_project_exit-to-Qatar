import { useState, useEffect, useMemo } from "react";
import AdminLayout from "../../../../layouts/AdminLayout";
import api from "../../../../services/axios";
import {
  AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import {
  TrendingUp, Users,
  CreditCard, Banknote, RefreshCw,
  Download, FileText, CheckCircle2,
  PlayCircle, Plane, ArrowUpRight,
  ArrowDownRight,
  PieChart as PieChartIcon,
  BarChart3,
  Layers,
  ChevronRight,
  MessageSquare
} from "lucide-react";
import { Button } from "../../../../components/ui/button";
import {
  dashboardAmount, dashboardChartRows, dashboardPaymentRows, dashboardSummaryAmount, formatDashboardMoney,
  type DashboardCurrency, type PaymentDistribution,
} from "../dashboardFinance";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../../../components/ui/dialog";
import { toast } from "react-toastify";

// ─── Types & Constants ────────────────────────────────────────────────────────

interface DashboardData {
  kpi: {
    total_revenue: { value: number | null; by_currency?: Partial<Record<DashboardCurrency, { value: string | number | null }>>; trend?: number | null; trend_label?: string };
    revenue_this_month: { value: number | null; by_currency?: Partial<Record<DashboardCurrency, { value: string | number | null }>>; trend?: number | null; trend_label?: string };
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
  summary: {
    highest_peak: number | null; average: number | null; total_period: number | null;
    by_currency?: Partial<Record<DashboardCurrency, {
      highest_peak: string | number | null; average: string | number | null; total_period: string | number | null;
    }>>;
  };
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

// ─── Sub-components ───────────────────────────────────────────────────────────

function EvaluationDialog({
  packageId,
  packageName,
  open,
  onOpenChange,
}: {
  packageId: string;
  packageName: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!note.trim()) return;
    try {
      setLoading(true);
      await api.post(`/v1/admin/packages/${packageId}/evaluations/`, { note });
      toast.success("Evaluasi disimpan!");
      onOpenChange(false);
      setNote("");
    } catch (err) {
      console.error(err);
      toast.error("Gagal menyimpan evaluasi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Evaluasi Paket</DialogTitle>
          <DialogDescription>
            Catat hasil evaluasi dan kekurangan untuk paket <strong>{packageName}</strong> agar tim dapat melakukan perbaikan.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4">
          <textarea
            className="w-full min-h-[120px] p-3 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f] resize-y"
            placeholder="Tuliskan evaluasi, feedback jamaah, atau kendala operasional di sini..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={loading}>
            Batal
          </Button>
          <Button 
            disabled={loading || !note.trim()}
            className="bg-[#7a1f1f] hover:bg-[#651818] text-white"
            onClick={handleSubmit}
          >
            {loading ? "Menyimpan..." : "Simpan Evaluasi"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StatCard({
  label,
  value,
  trend,
  trendLabel,
  icon,
  color
}: {
  label: string;
  value: string | number;
  trend?: number;
  trendLabel?: string;
  icon: React.ReactNode;
  color: string;
}) {
  const isPositive = (trend ?? 0) >= 0;

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm shadow-slate-200/50 hover:shadow-md transition-all group overflow-hidden relative">
      <div className={`absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 rounded-full opacity-[0.03] transition-transform group-hover:scale-110 ${color.replace('text-', 'bg-')}`} />

      <div className="flex justify-between items-start mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color.replace('text-', 'bg-').replace('700', '50').replace('600', '50')} ${color}`}>
          {icon}
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg ${isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
            {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>

      <div>
        <h3 className="text-2xl font-bold text-slate-900 tracking-tight">{value}</h3>
        <p className="text-xs font-medium text-slate-400 uppercase tracking-widest mt-1">{label}</p>
        {trendLabel && (
          <p className="text-[10px] text-slate-400 mt-2 font-medium">
            {trendLabel}
          </p>
        )}
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label, currency }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-100 p-3 shadow-xl rounded-xl ring-1 ring-slate-950/5">
        <p className="text-xs font-bold text-slate-500 mb-1">{label}</p>
        <p className="text-sm font-bold text-rose-950">
          {formatDashboardMoney(Number(payload[0].value), currency)}
        </p>
      </div>
    );
  }
  return null;
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminReportsPage() {
  const [revenueTab, setRevenueTab] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [selectedCurrency, setSelectedCurrency] = useState<DashboardCurrency>("IDR");
  const [refreshing, setRefreshing] = useState(false);
  const [evaluationOpen, setEvaluationOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState({ id: "", name: "" });

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [revenueData, setRevenueData] = useState<RevenueData | null>(null);
  const [packagesData, setPackagesData] = useState<PackagePerformance[]>([]);
  const [packageFilter, setPackageFilter] = useState<string>("all");
  const [packagePage, setPackagePage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    setPackagePage(1);
  }, [packageFilter]);

  const paginatedPackages = useMemo(() => {
    const start = (packagePage - 1) * itemsPerPage;
    return packagesData.slice(start, start + itemsPerPage);
  }, [packagesData, packagePage]);

  const totalPackagePages = Math.ceil(packagesData.length / itemsPerPage);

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
      const typeParam = filterType !== "all" ? `&service_type=${filterType}` : "";
      const res = await api.get(`/v1/admin/reports/packages/performance?limit=100${typeParam}`);
      if (res.data.status === "success") setPackagesData(Array.isArray(res.data.data) ? res.data.data : []);
    } catch (err) { console.error(err); }
  };

  const fetchAll = async () => {
    setRefreshing(true);
    await Promise.all([fetchDashboard(), fetchRevenue(revenueTab), fetchPackages(packageFilter)]);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchPackages(packageFilter);
  }, [packageFilter]);

  useEffect(() => {
    fetchRevenue(revenueTab);
  }, [revenueTab]);

  const handleExport = async () => {
    try {
      toast.info("Sedang meng-generate laporan...");
      const res = await api.get(`/v1/admin/reports/export?format=excel`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Laporan_ExitToQatar_${new Date().toISOString().split("T")[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Laporan berhasil diunduh");
    } catch (err) {
      toast.error("Gagal mengunduh laporan");
      console.error(err);
    }
  };

  const handleRefresh = () => {
    fetchAll();
  };

  // Safely use data
  const kpi = dashboardData?.kpi;
  const paymentDist = dashboardPaymentRows(dashboardData?.payment_distribution, selectedCurrency);
  const revenueChart = dashboardChartRows(revenueData?.chart_data, selectedCurrency);
  const ops = dashboardData?.operational_today;
  const logs = Array.isArray(dashboardData?.activity_logs) ? dashboardData.activity_logs : [];
  const lastUpdated = dashboardData?.last_updated ? new Date(dashboardData.last_updated).toLocaleString("id-ID", {
    day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit"
  }) : "-";

  return (
    <AdminLayout>
      <div className="container mx-auto py-10 px-4 md:px-0">

        {/* ── Header Section ── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Laporan & Analytics</h1>
              <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-100 rounded-full px-2.5 py-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Live View</span>
              </div>
            </div>
            <p className="text-slate-500 text-sm font-medium">
              Pantau performa bisnis, pemasukan, jamaah, dan operasional secara komprehensif.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-xl border border-slate-200 bg-white p-1" role="group" aria-label="Mata uang laporan">
              {(["IDR", "SAR"] as const).map((currency) => (
                <button
                  key={currency}
                  type="button"
                  aria-pressed={selectedCurrency === currency}
                  onClick={() => setSelectedCurrency(currency)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${selectedCurrency === currency ? "bg-[#7a1f1f] text-white shadow-sm" : "bg-slate-50 text-slate-700 hover:bg-slate-100"}`}
                >
                  {currency}
                </button>
              ))}
            </div>
            <div className="text-right mr-2 hidden md:block">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">Terakhir Diupdate</p>
              <p className="text-xs text-slate-600 font-bold mt-1">{lastUpdated}</p>
            </div>

            <Button onClick={handleExport} variant="outline" size="sm" className="bg-white border-slate-200 text-slate-700 font-bold gap-2">
              <Download className="w-4 h-4" /> Export
            </Button>

            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              size="sm"
              className="bg-rose-900 hover:bg-rose-950 text-white font-bold gap-2 shadow-lg shadow-rose-900/20 transition-all active:scale-95"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </div>
        </div>

        {/* ── KPI Summary Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
          <StatCard
            label={`Total Revenue (${selectedCurrency})`}
            value={kpi ? formatDashboardMoney(dashboardAmount(kpi.total_revenue, selectedCurrency), selectedCurrency) : "-"}
            trend={kpi?.total_revenue.trend ?? undefined}
            trendLabel={kpi?.total_revenue.trend_label}
            icon={<Banknote className="w-5 h-5" />}
            color="text-emerald-600"
          />
          <StatCard
            label={`Revenue Bulan Ini (${selectedCurrency})`}
            value={kpi ? formatDashboardMoney(dashboardAmount(kpi.revenue_this_month, selectedCurrency), selectedCurrency) : "-"}
            trend={kpi?.revenue_this_month.trend ?? undefined}
            trendLabel={kpi?.revenue_this_month.trend_label}
            icon={<CreditCard className="w-5 h-5" />}
            color="text-blue-600"
          />
          <StatCard
            label="Total Jamaah"
            value={kpi?.total_jamaah.value.toString() || "-"}
            trend={kpi?.total_jamaah.trend}
            trendLabel={kpi?.total_jamaah.trend_label}
            icon={<Users className="w-5 h-5" />}
            color="text-indigo-600"
          />
          <StatCard
            label="Keberangkatan"
            value={kpi?.total_departures.value.toString() || "-"}
            icon={<Plane className="w-5 h-5" />}
            color="text-amber-600"
          />
          <StatCard
            label="Refund Rate"
            value={kpi ? `${kpi.refund_rate.value}%` : "-"}
            trend={kpi?.refund_rate.trend}
            trendLabel={kpi?.refund_rate.trend_label}
            icon={<RotateCcw className="w-5 h-5" />}
            color="text-rose-600"
          />
        </div>

        {/* ── Main Analytics Grid ── */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">

          {/* Revenue Analytics (2/3 width) */}
          <div className="xl:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm p-6 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-500" />
                  Analisis Pendapatan
                </h2>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Laporan finansial berkala · {selectedCurrency}</p>
              </div>

              <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100">
                {(["daily", "weekly", "monthly"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setRevenueTab(tab)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${revenueTab === tab
                        ? "bg-white text-rose-900 shadow-sm shadow-rose-900/10 ring-1 ring-slate-200"
                        : "bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 shadow-none"
                      }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueChart}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                    tickFormatter={(val) => selectedCurrency === "IDR" ? `Rp${(Number(val) / 1000000).toFixed(0)} jt` : `SAR ${(Number(val) / 1000).toFixed(0)} rb`}
                  />
                  <Tooltip content={<CustomTooltip currency={selectedCurrency} />} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#10b981"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorValue)"
                    animationDuration={1500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 pt-8 border-t border-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <ArrowUpRight className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Puncak Tertinggi</p>
                  <p className="text-sm font-bold text-slate-800">{revenueData?.summary ? formatDashboardMoney(dashboardSummaryAmount(revenueData.summary, "highest_peak", selectedCurrency), selectedCurrency) : "-"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Rata-rata</p>
                  <p className="text-sm font-bold text-slate-800">{revenueData?.summary ? formatDashboardMoney(dashboardSummaryAmount(revenueData.summary, "average", selectedCurrency), selectedCurrency) : "-"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Total Periode</p>
                  <p className="text-sm font-bold text-slate-800">{revenueData?.summary ? formatDashboardMoney(dashboardSummaryAmount(revenueData.summary, "total_period", selectedCurrency), selectedCurrency) : "-"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Method Distribution (1/3 width) */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 flex flex-col">
            <div className="mb-6">
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <PieChartIcon className="w-5 h-5 text-rose-800" />
                Metode Pembayaran
              </h2>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1">Distribusi transaksi · {selectedCurrency}</p>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center min-h-[300px]">
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentDist}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={90}
                      paddingAngle={8}
                      dataKey="percentage"
                      animationDuration={1500}
                    >
                      {paymentDist.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={METHOD_COLORS[entry.method] || "#94a3b8"} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="w-full space-y-3 mt-4">
                {paymentDist.map((item, index) => (
                  <div key={index} className="flex items-center justify-between group cursor-default">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: METHOD_COLORS[item.method] || "#94a3b8" }} />
                      <span className="text-xs font-bold text-slate-600 transition-colors group-hover:text-slate-900">{item.method}</span>
                    </div>
                    <span className="text-xs font-extrabold text-slate-400 group-hover:text-slate-700">{item.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Secondary Analytics Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">

          {/* Top Packages Table */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Performa Paket</h2>
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1">Top sales & pembatalan</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex bg-slate-50 border border-slate-200 rounded-xl p-1 gap-0.5">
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
                <Button variant="ghost" size="sm" className="bg-transparent text-rose-800 font-bold gap-1 p-0 hover:bg-transparent hover:text-rose-950 shadow-none">
                  Detail <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-transparent">
                  <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="text-left pb-3 pt-2 font-bold min-w-[120px] text-slate-400">Paket</th>
                    <th className="text-center pb-3 pt-2 font-bold text-slate-400">Jamaah</th>
                    <th className="text-right pb-3 pt-2 font-bold text-slate-400">Revenue ({selectedCurrency})</th>
                    <th className="text-center pb-3 pt-2 font-bold text-slate-400">Status</th>
                    <th className="text-right pb-3 pt-2 font-bold text-slate-400">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {paginatedPackages.map((pkg, i) => (
                    <tr key={i} className="group hover:bg-slate-50/50 transition-colors">
                      <td className="py-4">
                        <p className="text-sm font-bold text-slate-800">{pkg.name}</p>
                      </td>
                      <td className="py-4 text-center">
                        <span className="text-sm font-bold text-slate-600">{pkg.jamaah_count}</span>
                      </td>
                      <td className="py-4 text-right">
                        <span className="text-sm font-bold text-slate-800">{formatDashboardMoney(dashboardAmount(pkg, selectedCurrency), selectedCurrency)}</span>
                      </td>
                      <td className="py-4 text-center">
                        <div className="flex flex-col items-center">
                          <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${pkg.cancels > 5 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                            {pkg.cancels} Batal
                          </div>
                        </div>
                      </td>
                      <td className="py-4 text-right">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-50 px-3 transition-colors border-slate-200 bg-white"
                          onClick={() => {
                            setSelectedPackage({ id: pkg.package_id, name: pkg.name });
                            setEvaluationOpen(true);
                          }}
                        >
                          <MessageSquare className="w-3.5 h-3.5 mr-1.5" />
                          Evaluasi
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {packagesData.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 italic font-medium">
                        Tidak ada data performa paket.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPackagePages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-4">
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

          {/* Operational & Activity */}
          <div className="grid grid-cols-1 gap-6">

            {/* Operational Metrics */}
            <div className="bg-rose-900 rounded-3xl p-6 text-white relative overflow-hidden shadow-xl shadow-rose-900/20 group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-500">
                <Plane className="w-40 h-40" />
              </div>

              <h2 className="text-lg font-extrabold mb-6 flex items-center gap-2 text-white">
                <PlayCircle className="w-5 h-5 text-rose-100" />
                Operasional Hari Ini
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-md border border-white/20">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-rose-100">Bus Aktif</p>
                  <p className="text-2xl font-black mt-1 text-white">{ops?.active_buses || 0}</p>
                </div>
                <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-md border border-white/20">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-rose-100">Total Check-in</p>
                  <p className="text-2xl font-black mt-1 text-white">{ops?.total_checkin || 0}</p>
                </div>
                <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-md border border-white/20">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-rose-100">Belum Check-in</p>
                  <p className="text-2xl font-black mt-1 text-yellow-400">{ops?.pending_checkin || 0}</p>
                </div>
                <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-md border border-white/20">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-rose-100">Boarding</p>
                  <p className="text-2xl font-black mt-1 text-white">{ops?.boarding_packages || 0} Paket</p>
                </div>
              </div>
            </div>

            {/* Recent Logs */}
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 overflow-hidden">
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight mb-6">Logs Aktivitas</h2>
              <div className="space-y-4">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-start gap-4 group">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-transform group-hover:scale-110 ${log.type === 'revenue' ? 'bg-emerald-50 text-emerald-600' :
                        log.type === 'finance' ? 'bg-blue-50 text-blue-600' :
                          log.type === 'jamaah' ? 'bg-indigo-50 text-indigo-600' :
                            log.type === 'ops' ? 'bg-amber-50 text-amber-600' :
                              'bg-slate-50 text-slate-500'
                      }`}>
                      {LOG_ICONS[log.type] || <FileText className="w-3 h-3" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-700 leading-tight">{log.message}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-1">{log.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

      </div>
      <EvaluationDialog 
        open={evaluationOpen} 
        onOpenChange={setEvaluationOpen} 
        packageId={selectedPackage.id}
        packageName={selectedPackage.name} 
      />
    </AdminLayout>
  );
}

function RotateCcw(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  )
}

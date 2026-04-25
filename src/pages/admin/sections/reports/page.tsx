import { useState } from "react";
import AdminLayout from "../../../../layouts/AdminLayout";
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
  ChevronRight
} from "lucide-react";
import { Button } from "../../../../components/ui/button";
import { formatRupiah } from "../../../../utils/formatRupiah";

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_REVENUE_DATA = {
  daily: [
    { name: "Sen", value: 12000000 },
    { name: "Sel", value: 15000000 },
    { name: "Rab", value: 10000000 },
    { name: "Kam", value: 18000000 },
    { name: "Jum", value: 25000000 },
    { name: "Sab", value: 30000000 },
    { name: "Min", value: 22000000 },
  ],
  weekly: [
    { name: "Minggu 1", value: 85000000 },
    { name: "Minggu 2", value: 120000000 },
    { name: "Minggu 3", value: 95000000 },
    { name: "Minggu 4", value: 150000000 },
  ],
  monthly: [
    { name: "Jan", value: 450000000 },
    { name: "Feb", value: 520000000 },
    { name: "Mar", value: 480000000 },
    { name: "Apr", value: 610000000 },
    { name: "Mei", value: 750000000 },
    { name: "Jun", value: 680000000 },
  ],
};

const MOCK_PAYMENT_DIST = [
  { name: "Bank Transfer", value: 65, color: "#10b981" },
  { name: "QRIS", value: 25, color: "#3b82f6" },
  { name: "Refund / Lainnya", value: 10, color: "#f43f5e" },
];

const MOCK_PACKAGE_STATS = [
  { name: "VIP Qatar 2026", count: 145, revenue: 2900000000, cancels: 2 },
  { name: "Reguler Mei 2026", count: 98, revenue: 1470000000, cancels: 5 },
  { name: "Premium Juni 2026", count: 76, revenue: 1368000000, cancels: 1 },
  { name: "Ekonomi April 2026", count: 112, revenue: 1344000000, cancels: 8 },
  { name: "Keluarga Maret 2026", count: 42, revenue: 588000000, cancels: 0 },
];

const MOCK_ACTIVITY_LOGS = [
  { id: 1, time: "10:00", text: "Bus 1 boarding dibuka untuk VIP Qatar", type: "ops", icon: <Plane className="w-3 h-3" /> },
  { id: 2, time: "09:45", text: "Refund #REF-992 selesai diproses finance", type: "finance", icon: <CheckCircle2 className="w-3 h-3" /> },
  { id: 3, time: "09:30", text: "Revenue update +Rp20.000.000", type: "revenue", icon: <TrendingUp className="w-3 h-3" /> },
  { id: 4, time: "08:15", text: "5 jamaah baru terdaftar di Paket Reguler", type: "jamaah", icon: <Users className="w-3 h-3" /> },
  { id: 5, time: "Dunia", text: "Laporan harian otomatis digenerate", type: "system", icon: <FileText className="w-3 h-3" /> },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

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

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-100 p-3 shadow-xl rounded-xl ring-1 ring-slate-950/5">
        <p className="text-xs font-bold text-slate-500 mb-1">{label}</p>
        <p className="text-sm font-bold text-rose-950">
          {formatRupiah(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminReportsPage() {
  const [revenueTab, setRevenueTab] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const revenueData = MOCK_REVENUE_DATA[revenueTab];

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
            <div className="text-right mr-2 hidden md:block">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">Terakhir Diupdate</p>
              <p className="text-xs text-slate-600 font-bold mt-1">25 April 2026, 08:54</p>
            </div>

            <Button variant="outline" size="sm" className="bg-white border-slate-200 text-slate-700 font-bold gap-2">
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
          <StatCard
            label="Total Revenue"
            value="Rp7.4B"
            trend={12.5}
            trendLabel="↑ dari bulan lalu"
            icon={<Banknote className="w-5 h-5" />}
            color="text-emerald-600"
          />
          <StatCard
            label="Revenue Bulan Ini"
            value="Rp680M"
            trend={-4.2}
            trendLabel="↓ dibanding target"
            icon={<CreditCard className="w-5 h-5" />}
            color="text-blue-600"
          />
          <StatCard
            label="Total Jamaah"
            value="1,240"
            trend={8.1}
            trendLabel="↑ pendaftaran baru"
            icon={<Users className="w-5 h-5" />}
            color="text-indigo-600"
          />
          <StatCard
            label="Keberangkatan"
            value="38"
            icon={<Plane className="w-5 h-5" />}
            color="text-amber-600"
          />
          <StatCard
            label="Refund Rate"
            value="1.4%"
            trend={-0.5}
            trendLabel="↓ tren menurun"
            icon={<RotateCcw className="w-5 h-5" />}
            color="text-rose-600"
          />
          <StatCard
            label="Conv. Rate"
            value="18.5%"
            trend={2.3}
            trendLabel="↑ dari leads"
            icon={<PlayCircle className="w-5 h-5" />}
            color="text-violet-600"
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
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Laporan finansial berkala</p>
              </div>

              <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100">
                {(["daily", "weekly", "monthly"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setRevenueTab(tab)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${revenueTab === tab
                        ? "bg-white text-rose-900 shadow-sm shadow-rose-900/10 ring-1 ring-slate-200"
                        : "text-slate-400 hover:text-slate-600"
                      }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                    tickFormatter={(val) => `Rp${val / 1000000}M`}
                  />
                  <Tooltip content={<CustomTooltip />} />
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
                  <p className="text-sm font-bold text-slate-800">{formatRupiah(Math.max(...revenueData.map(d => d.value)))}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Rata-rata</p>
                  <p className="text-sm font-bold text-slate-800">{formatRupiah(Math.round(revenueData.reduce((a, b) => a + b.value, 0) / revenueData.length))}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Total Periode</p>
                  <p className="text-sm font-bold text-slate-800">{formatRupiah(revenueData.reduce((a, b) => a + b.value, 0))}</p>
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
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1">Distribusi transaksi</p>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center min-h-[300px]">
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={MOCK_PAYMENT_DIST}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={90}
                      paddingAngle={8}
                      dataKey="value"
                      animationDuration={1500}
                    >
                      {MOCK_PAYMENT_DIST.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="w-full space-y-3 mt-4">
                {MOCK_PAYMENT_DIST.map((item, index) => (
                  <div key={index} className="flex items-center justify-between group cursor-default">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-xs font-bold text-slate-600 transition-colors group-hover:text-slate-900">{item.name}</span>
                    </div>
                    <span className="text-xs font-extrabold text-slate-400 group-hover:text-slate-700">{item.value}%</span>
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
              <Button variant="ghost" size="sm" className="text-rose-800 font-bold gap-1 p-0 hover:bg-transparent">
                Detail <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-50">
                    <th className="text-left pb-3 font-bold">Paket</th>
                    <th className="text-center pb-3 font-bold">Jamaah</th>
                    <th className="text-right pb-3 font-bold">Revenue</th>
                    <th className="text-center pb-3 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {MOCK_PACKAGE_STATS.map((pkg, i) => (
                    <tr key={i} className="group hover:bg-slate-50/50 transition-colors">
                      <td className="py-4">
                        <p className="text-sm font-bold text-slate-800">{pkg.name}</p>
                      </td>
                      <td className="py-4 text-center">
                        <span className="text-sm font-bold text-slate-600">{pkg.count}</span>
                      </td>
                      <td className="py-4 text-right">
                        <span className="text-sm font-bold text-slate-800">Rp{(pkg.revenue / 1000000000).toFixed(1)}M</span>
                      </td>
                      <td className="py-4 text-center">
                        <div className="flex flex-col items-center">
                          <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${pkg.cancels > 5 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                            {pkg.cancels} Batal
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Operational & Activity */}
          <div className="grid grid-cols-1 gap-6">

            {/* Operational Metrics */}
            <div className="bg-rose-900 rounded-3xl p-6 text-white relative overflow-hidden shadow-xl shadow-rose-900/20 group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-500">
                <Plane className="w-40 h-40" />
              </div>

              <h2 className="text-lg font-bold mb-6 flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-rose-200" />
                Operasional Hari Ini
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-rose-200">Bus Aktif</p>
                  <p className="text-2xl font-black mt-1">12</p>
                </div>
                <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-rose-200">Total Check-in</p>
                  <p className="text-2xl font-black mt-1">142</p>
                </div>
                <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-rose-200">Belum Check-in</p>
                  <p className="text-2xl font-black mt-1 text-yellow-300">18</p>
                </div>
                <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-rose-200">Boarding</p>
                  <p className="text-2xl font-black mt-1">4 Paket</p>
                </div>
              </div>
            </div>

            {/* Recent Logs */}
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 overflow-hidden">
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight mb-6">Logs Aktivitas</h2>
              <div className="space-y-4">
                {MOCK_ACTIVITY_LOGS.map((log) => (
                  <div key={log.id} className="flex items-start gap-4 group">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-transform group-hover:scale-110 ${log.type === 'revenue' ? 'bg-emerald-50 text-emerald-600' :
                        log.type === 'finance' ? 'bg-blue-50 text-blue-600' :
                          log.type === 'jamaah' ? 'bg-indigo-50 text-indigo-600' :
                            log.type === 'ops' ? 'bg-amber-50 text-amber-600' :
                              'bg-slate-50 text-slate-500'
                      }`}>
                      {log.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-700 leading-tight">{log.text}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-1">{log.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

      </div>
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

import { useState } from "react";
import { Hourglass, Layers3 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { DashboardSection } from "./OperationalDashboard";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { DashboardMonitoringData } from "./dashboardPreview";
import { stayFilterHref } from "./stayFilter";

const stayBands = [
  { label: "0–20 hari", color: "#f8e8ea" },
  { label: "21–30 hari", color: "#f2d4d9" },
  { label: "31–60 hari", color: "#eeb2ba" },
  { label: "61–80 hari", color: "#d95a67" },
  { label: "81–90 hari", color: "#a43546" },
  { label: "91 hari atau lebih", color: "#79243b" },
];
const services = ["Exit Qatar", "Visa Only", "Reactivation Visa", "Paket LA"];

// These aggregates and Staff tasks are not in the current backend contract.
// Keep the unavailable state explicit; never estimate from a paginated list.
export function DashboardMonitoring({ data = null }: { data?: DashboardMonitoringData | null }) {
  const [selectedService, setSelectedService] = useState(services[0]);
  const navigate = useNavigate();
  const stayTotal = data?.stayCounts.reduce((total, value) => total + value, 0) ?? 0;
  const serviceData = data?.services.find(service => service.name === selectedService);
  const chart = stayBands.map((band, index) => ({ ...band, value: data?.stayCounts[index] ?? 0 }));
  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <DashboardSection title="Monitoring Masa Tinggal di Saudi" description="Lama tinggal dihitung sejak keberangkatan. Countdown visa ditampilkan terpisah.">
        <div className="grid min-w-0 items-center gap-5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]">
          {data && stayTotal > 0 ? <div className="relative mx-auto h-52 w-full max-w-52" aria-label={`Total ${stayTotal} jamaah berada di Saudi; rincian kelompok hari tersedia di legenda`}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart><Pie data={chart} dataKey="value" nameKey="label" innerRadius={66} outerRadius={96} paddingAngle={2} isAnimationActive={false} onClick={(_sector, index) => navigate(stayFilterHref(index))} className="cursor-pointer">
                {chart.map(band => <Cell key={band.label} fill={band.color} />)}
              </Pie><Tooltip formatter={value => `${value} jamaah`} /></PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-semibold tabular-nums">{stayTotal.toLocaleString("id-ID")}</span><span className="mt-1 text-xs text-muted-foreground">Jamaah di Saudi</span></div>
          </div> : <div className="mx-auto flex aspect-square w-full max-w-52 flex-col items-center justify-center rounded-full border-[18px] border-muted text-center">
            <Hourglass size={23} className="text-muted-foreground" aria-hidden="true" />
            <span className="mt-2 max-w-28 text-xs font-medium text-muted-foreground">{data ? "Belum ada jamaah di Saudi" : "Data monitoring belum tersedia"}</span>
          </div>}
          <ul className="space-y-2" aria-label="Kelompok lama tinggal">
            {stayBands.map((band, index) => (
              <li key={band.label} data-testid="stay-duration-band" className="rounded-lg bg-muted/60 text-xs">
                {data ? <Link to={stayFilterHref(index)} aria-label={`Lihat jamaah ${band.label}`} className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"><span className="flex items-center gap-2.5"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: band.color }} />{band.label}</span><span className="font-medium tabular-nums text-muted-foreground">{data.stayCounts[index].toLocaleString("id-ID")}</span></Link> : <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                <span className="flex items-center gap-2.5"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: band.color }} />{band.label}</span>
                <span className="font-medium tabular-nums text-muted-foreground" aria-label="Jumlah belum tersedia">—</span>
                </div>}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-5 flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">{data ? "Countdown Masa Berlaku Visa" : "Countdown visa belum tersedia"}</p>
            <p className="mt-1 text-xs text-muted-foreground">{data ? "Sisa hari berdasarkan tanggal akhir visa, bukan lama tinggal." : "Menunggu data agregat masa tinggal dan tanggal berakhir visa dari backend."}</p>
          </div>
          <Link to="/admin/visas" className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-xs font-semibold text-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">Kelola data visa</Link>
        </div>
        {data && <ul className="mt-3 divide-y divide-border" aria-label="Countdown visa jamaah">
          {data.visaCountdown.map(jamaah => <li key={jamaah.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0"><p className="text-xs font-semibold">{jamaah.name}</p><p className="mt-1 text-[0.7rem] text-muted-foreground">{jamaah.packageName} · Berakhir {new Date(jamaah.expiresOn + "T12:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</p></div>
            <span className={`rounded-full px-2.5 py-1 text-[0.7rem] font-medium ${jamaah.remainingDays < 0 ? "bg-rose-50 text-rose-800" : jamaah.remainingDays <= 5 ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>{jamaah.remainingDays < 0 ? `Lewat ${Math.abs(jamaah.remainingDays)} hari` : jamaah.remainingDays === 0 ? "Berakhir hari ini" : `Sisa ${jamaah.remainingDays} hari`}</span>
          </li>)}
          {!data.visaCountdown.length && <li className="py-4 text-xs text-muted-foreground">Belum ada data countdown visa.</li>}
        </ul>}
      </DashboardSection>
      <DashboardSection title="Monitoring Jamaah per Layanan" description="Pantau jamaah berdasarkan kategori paket perjalanan.">
        <div className="flex flex-wrap gap-2" aria-label="Kategori layanan">
          {services.map(service => (
            <button key={service} type="button" aria-pressed={selectedService === service} onClick={() => setSelectedService(service)} className={`min-h-11 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${selectedService === service ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white text-foreground hover:bg-accent"}`}>{service}</button>
          ))}
        </div>
        {serviceData ? <div className="mt-5" role="status">
          <div className="rounded-xl bg-accent/60 p-4"><p className="text-xs text-muted-foreground">Total jamaah {selectedService}</p><p className="mt-2 text-3xl font-semibold tabular-nums">{serviceData.jamaahCount.toLocaleString("id-ID")}</p></div>
          <ul className="mt-4 divide-y divide-border">
            {serviceData.packages.map(item => <li key={item.name} className="flex min-w-0 items-start justify-between gap-3 py-4"><div className="min-w-0"><p className="text-sm font-semibold [overflow-wrap:anywhere]">{item.name}</p><p className="mt-1 text-xs text-muted-foreground">{item.status}</p></div><span className="shrink-0 text-xs tabular-nums">{item.jamaahCount.toLocaleString("id-ID")} jamaah</span></li>)}
          </ul>
        </div> : <div className="mt-5 rounded-xl border border-dashed border-input px-5 py-8 text-center" role="status">
          <span className="admin-priority-icon mx-auto"><Layers3 size={19} aria-hidden="true" /></span>
          <p className="mt-3 text-sm font-medium">Data {selectedService} belum terhubung</p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Jumlah jamaah per kategori akan mengikuti agregat backend, bukan perkiraan dari daftar paket.</p>
        </div>}
      </DashboardSection>
    </div>
  );
}

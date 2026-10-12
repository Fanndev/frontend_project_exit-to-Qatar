import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "../../layouts/AdminLayout";
import { getDashboardPreview } from "./dashboardPreview";
import { readStayFilter } from "./stayFilter";

export function DemoJamaahPage() {
  const [params, setParams] = useSearchParams();
  return <AdminLayout><DemoJamaahContent key={params.toString()} params={params} setParams={setParams} /></AdminLayout>;
}
function DemoJamaahContent({ params, setParams }: { params: URLSearchParams; setParams: ReturnType<typeof useSearchParams>[1] }) {
  const filter = readStayFilter(params.toString());
  const [search, setSearch] = useState(params.get("search") || "");
  const residents = getDashboardPreview()?.residents ?? [];
  const rows = filter.valid ? residents.filter(row => (!filter.active || (row.stayDays >= filter.min && (filter.max === null || row.stayDays <= filter.max))) && row.name.toLowerCase().includes((params.get("search") || "").toLowerCase())) : [];
  const pages = Math.max(1, Math.ceil(rows.length / 20));
  const requestedPage = Number(params.get("page") || 1);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, pages) : 1;
  const changePage = (next: number) => { const changed = new URLSearchParams(params); changed.set("page", String(next)); setParams(changed); };
  return <div className="space-y-5">
    <header><p className="text-xs text-muted-foreground">Operasional / Jamaah</p><h1 className="mt-1">Data Jamaah</h1><p className="mt-2 text-sm text-muted-foreground">Daftar jamaah demo yang berada di Saudi. Masa stay dihitung sejak keberangkatan.</p></header>
    {filter.active && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-accent px-4 py-3"><span className="text-sm font-medium">{filter.label}</span><button type="button" className="min-h-11 rounded-lg bg-white px-3 text-xs font-semibold text-primary" aria-label="Hapus filter masa stay" onClick={() => { const next = new URLSearchParams(params); for (const key of ["in_saudi", "stay_min", "stay_max", "page"]) next.delete(key); setParams(next); }}>Hapus filter</button></div>}
    {!filter.valid && <div role="alert" className="rounded-lg border border-destructive/30 bg-card p-4 text-sm">Filter masa stay tidak valid.</div>}
    <form className="flex flex-wrap gap-3" onSubmit={event => { event.preventDefault(); const next = new URLSearchParams(params); if (search.trim()) next.set("search", search.trim()); else next.delete("search"); next.delete("page"); setParams(next); }}><input aria-label="Cari jamaah demo" value={search} onChange={event => setSearch(event.target.value)} placeholder="Cari nama jamaah..." className="min-h-11 max-w-lg flex-1 rounded-lg border border-input bg-white px-3" /><button className="min-h-11 rounded-lg bg-primary px-4 text-white" type="submit">Cari</button></form>
    <div className="admin-panel overflow-hidden"><div className="border-b border-border px-5 py-4"><p data-testid="jamaah-filtered-total" className="text-sm font-semibold">{rows.length} jamaah</p></div><div className="overflow-x-auto"><table className="min-w-[560px] text-sm"><thead><tr><th>Nama Jamaah</th><th>Paket</th><th>Tanggal Berangkat</th><th>Masa Stay</th></tr></thead><tbody>{rows.slice((page - 1) * 20, page * 20).map(row => <tr key={row.id} data-jamaah-id={row.id} data-stay-days={row.stayDays}><td className="font-medium">{row.name}</td><td>{row.packageName}</td><td>{new Date(row.departureDate + "T12:00:00").toLocaleDateString("id-ID")}</td><td className="tabular-nums">{row.stayDays} hari</td></tr>)}</tbody></table></div>{!rows.length && filter.valid && <p className="px-5 py-8 text-sm text-muted-foreground">Tidak ada jamaah yang sesuai filter.</p>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4 text-xs"><span>Halaman {page} dari {pages}</span><div className="flex gap-2"><button type="button" className="min-h-11 rounded-lg bg-muted px-3 disabled:opacity-50" disabled={page <= 1} onClick={() => changePage(page - 1)}>Sebelumnya</button><button type="button" className="min-h-11 rounded-lg bg-muted px-3 disabled:opacity-50" disabled={page >= pages} onClick={() => changePage(page + 1)}>Selanjutnya</button></div></div></div>
  </div>;
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Tabs } from 'radix-ui';
import MyTable from '../../components/MyTable';
import MyPagination from '../../components/MyPagination';
import type { ColumnConfig } from '../../types/table';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { useAuthStore } from '../../stores/authStore';
import { teamTime } from '../team-notes/teamData';
import { createFeedbackInternalApi, feedbackInternalError, type FeedbackInternalApi } from './feedbackInternalApi';
import { deliveryLabels, type FeedbackFilters, type FeedbackTab, type FeedbackPage, type FeedbackSummary, type Invitation, type FeedbackResponse, type PackageChoice } from './feedbackInternalData';
import { FeedbackDetail, type FeedbackSelection } from './FeedbackDetail';
import { trimFeedbackText } from './feedbackPublicData';

const emptyFilters: FeedbackFilters = { search: '', service_type: '', package_id: '', date_from: '', date_to: '', reviewed: '', delivery_status: '' };
export function FeedbackInbox() {
  const token = useAuthStore(state => state.accessToken), role = useAuthStore(state => state.role);
  if (!token || (role !== 'staff' && role !== 'admin')) return <p role="alert">Akses pengelolaan feedback ditolak.</p>;
  return <InboxContent key={`${token}:${role}`} token={token} role={role} />;
}
function InboxContent({ token, role }: { token: string; role: 'admin' | 'staff' }) {
  const api = useMemo(() => createFeedbackInternalApi(token, role), [token, role]);
  const originFocus = useRef<HTMLElement | null>(null), mainRef = useRef<HTMLElement | null>(null);
  const restoreFocus = () => {
    const session = useAuthStore.getState();
    if (session.accessToken !== token || session.role !== role || document.querySelector('[role="dialog"]')) return;
    const target = originFocus.current?.isConnected ? originFocus.current : mainRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    target?.focus();
  };
  const [tab, setTab] = useState<FeedbackTab>('invitations'), [draft, setDraft] = useState(emptyFilters), [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1), [version, setVersion] = useState(0), [selected, setSelected] = useState<FeedbackSelection | null>(null);
  const [packages, setPackages] = useState<PackageChoice[] | null>(null), [packageError, setPackageError] = useState(''), [packageRetry, setPackageRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void api.packages(controller.signal).then(items => { if (api.active(controller.signal)) setPackages(items); }).catch(error => { if (api.active(controller.signal)) setPackageError(feedbackInternalError(error)); });
    return () => controller.abort();
  }, [api, packageRetry]);
  const switchTab = (value: string) => {
    const next = value as FeedbackTab; setTab(next); setPage(1); setSelected(null);
    if (next === 'responses') { setDraft(current => ({ ...current, delivery_status: '' })); setFilters(current => ({ ...current, delivery_status: '' })); }
  };
  const choose = (name: keyof FeedbackFilters, value: string) => {
    setDraft(current => ({ ...current, [name]: value }));
    setFilters(current => ({ ...current, [name]: value })); setPage(1); setSelected(null);
  };
  const option = (name: keyof FeedbackFilters, label: string, options: [string, string][], disabled = false) => <div className="space-y-2"><Label htmlFor={`filter-${name}`}>{label}</Label><Select value={draft[name] || 'all'} disabled={disabled} onValueChange={value => choose(name, value === 'all' ? '' : value)}><SelectTrigger id={`filter-${name}`} className="min-h-11 w-full"><SelectValue /></SelectTrigger><SelectContent>{options.map(([value, text]) => <SelectItem key={value} value={value}>{text}</SelectItem>)}</SelectContent></Select></div>;
  return <main ref={mainRef} aria-labelledby="feedback-page-title" className="space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><h1 id="feedback-page-title">Pesan dan Kesan</h1><p className="mt-2 text-sm text-muted-foreground">Pantau undangan, baca masukan jamaah, dan catat tindak lanjut internal.</p></div><Button type="button" variant="outline" className="min-h-11" onClick={() => { setSelected(null); setVersion(value => value + 1); }}>Segarkan Data</Button></header>
    <section className="admin-panel space-y-4 p-5" aria-label="Filter feedback"><form onSubmit={event => { event.preventDefault(); setFilters({ ...draft, search: trimFeedbackText(draft.search ?? '') }); setPage(1); setSelected(null); }} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="space-y-2"><Label htmlFor="feedback-search">Cari undangan atau respons</Label><Input id="feedback-search" type="search" value={draft.search} onChange={event => setDraft(current => ({ ...current, search: event.target.value }))} className="min-h-11" placeholder="Nama, paket, atau teks respons" /></div>
      {option('service_type', 'Layanan', [['all', 'Semua layanan'], ['full_package', 'Full Package'], ['visa_only', 'Visa Only']])}
      {option('package_id', 'Paket/perjalanan', [['all', packages ? 'Semua paket' : packageError ? 'Pilihan paket belum tersedia' : 'Memuat paket…'], ...(packages ?? []).map(item => [String(item.id), item.name + (item.group ? ' · ' + item.group : '')] as [string, string])], !packages)}
      <div className="space-y-2"><Label htmlFor="feedback-date-from">Tanggal mulai</Label><Input id="feedback-date-from" type="date" value={draft.date_from} onChange={event => setDraft(current => ({ ...current, date_from: event.target.value }))} className="min-h-11" /></div>
      <div className="space-y-2"><Label htmlFor="feedback-date-to">Tanggal akhir</Label><Input id="feedback-date-to" type="date" value={draft.date_to} onChange={event => setDraft(current => ({ ...current, date_to: event.target.value }))} className="min-h-11" /></div>
      {option('reviewed', 'Status peninjauan', [['all', 'Semua status peninjauan'], ['false', 'Belum ditinjau'], ['true', 'Sudah ditinjau']])}
      {tab === 'invitations' && option('delivery_status', 'Status pengiriman', [['all', 'Semua status pengiriman'], ...Object.entries(deliveryLabels)])}
      <div className="flex flex-wrap items-end gap-2"><Button type="submit" className="min-h-11">Terapkan Filter</Button><Button type="button" variant="outline" className="min-h-11" onClick={() => { setDraft(emptyFilters); setFilters(emptyFilters); setPage(1); setSelected(null); }}>Reset Filter</Button></div>
    </form>{packageError && <div role="alert" className="space-y-2 text-sm"><p>Pilihan paket belum tersedia: {packageError}</p><Button type="button" variant="outline" className="min-h-11" onClick={() => { setPackageError(''); setPackages(null); setPackageRetry(value => value + 1); }}>Muat Ulang Paket</Button></div>}
      <p className="text-xs text-muted-foreground">Tanggal Undangan mengikuti waktu dibuat; tanggal Respons mengikuti waktu pengisian. Filter peninjauan hanya mencakup undangan yang sudah memiliki respons.</p>
    </section>
    <Summary key={JSON.stringify(filters) + tab + version} api={api} filters={filters} tab={tab} />
    <Tabs.Root value={tab} onValueChange={switchTab}><Tabs.List aria-label="Pengelolaan feedback" className="mb-4 flex gap-2"><Tabs.Trigger value="invitations" asChild><Button type="button" variant="outline" className="min-h-11 data-[state=active]:bg-primary data-[state=active]:text-white">Undangan</Button></Tabs.Trigger><Tabs.Trigger value="responses" asChild><Button type="button" variant="outline" className="min-h-11 data-[state=active]:bg-primary data-[state=active]:text-white">Respons</Button></Tabs.Trigger></Tabs.List>
      <Tabs.Content value={tab}><FeedbackList key={JSON.stringify(filters) + tab + page + version} api={api} tab={tab} filters={filters} page={page} onPage={value => { setPage(value); setSelected(null); }} onOpen={id => { originFocus.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null; setSelected({ tab, id }); }} /></Tabs.Content>
    </Tabs.Root>
    {selected && <FeedbackDetail key={`${selected.tab}:${selected.id}`} selection={selected} api={api} onClose={() => setSelected(null)} onRestoreFocus={restoreFocus} onUpdated={() => { setPage(1); setVersion(value => value + 1); }} onResponse={id => { switchTab('responses'); setSelected({ tab: 'responses', id }); }} />}
  </main>;
}

function Summary({ api, filters, tab }: { api: FeedbackInternalApi; filters: FeedbackFilters; tab: FeedbackTab }) {
  const [data, setData] = useState<FeedbackSummary | null>(null), [error, setError] = useState(''), [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void api.summary(filters, tab, controller.signal).then(value => { if (api.active(controller.signal)) setData(value); }).catch(failure => { if (api.active(controller.signal)) setError(feedbackInternalError(failure)); });
    return () => controller.abort();
  }, [api, filters, tab, retry]);
  return <section aria-label="Ringkasan feedback" className="space-y-3"><div className="grid gap-3 sm:grid-cols-3">{[['Undangan', data?.invitations_count], ['Respons masuk', data?.responses_count], ['Belum ditinjau', data?.unreviewed_count]].map(([label, value]) => <section key={label} aria-label={'Ringkasan ' + label} className="admin-panel p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{value ?? '—'}</p></section>)}</div>
    {!data && !error && <p role="status" className="text-sm">Memuat ringkasan…</p>}
    {error && <div role="alert" className="space-y-2 text-sm"><p>{error}</p><Button type="button" variant="outline" className="min-h-11" onClick={() => { setError(''); setData(null); setRetry(value => value + 1); }}>Muat Ulang Ringkasan</Button></div>}
    <p className="text-xs text-muted-foreground">Ringkasan mengikuti kelompok undangan dan tanggal undangan. Pencarian ringkasan memakai nama jamaah/paket.</p>
  </section>;
}

function FeedbackList({ api, tab, filters, page, onPage, onOpen }: { api: FeedbackInternalApi; tab: FeedbackTab; filters: FeedbackFilters; page: number; onPage: (page: number) => void; onOpen: (id: string) => void }) {
  const [data, setData] = useState<FeedbackPage<Invitation | FeedbackResponse> | null>(null), [error, setError] = useState(''), [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const promise = tab === 'invitations' ? api.invitations(filters, page, controller.signal) : api.responses(filters, page, controller.signal);
    void promise.then(value => { if (api.active(controller.signal)) setData(value); }).catch(failure => { if (api.active(controller.signal)) setError(feedbackInternalError(failure)); });
    return () => controller.abort();
  }, [api, tab, filters, page, retry]);
  if (error) return <div role="alert" className="admin-panel space-y-3 p-5"><p>{error}</p><Button type="button" variant="outline" className="min-h-11" onClick={() => { setError(''); setData(null); setRetry(value => value + 1); }}>Coba Lagi</Button></div>;
  if (!data) return <p role="status" className="admin-panel p-5">{tab === 'invitations' ? 'Memuat undangan…' : 'Memuat respons…'}</p>;
  if (!data.items.length) return <section className="admin-panel space-y-2 p-8 text-center"><h2>{Object.values(filters).some(Boolean) ? 'Tidak ada hasil sesuai filter' : tab === 'invitations' ? 'Belum ada undangan' : 'Belum ada respons'}</h2><p className="text-sm text-muted-foreground">{Object.values(filters).some(Boolean) ? 'Ubah atau reset filter untuk melihat data lainnya.' : 'Data akan tampil setelah layanan selesai dan proses undangan berjalan.'}</p></section>;
  const rows = data.items.map(item => ({
    id: item.id, jamaah_name: item.jamaah_name,
    package_name: `${item.service_type === 'visa_only' ? 'Visa Only' : 'Full Package'} · ${item.package_name || 'Tanpa paket'}${item.package_group ? ' · ' + item.package_group : ''}`,
    display_time: 'delivery_status' in item ? item.created_at : item.submitted_at,
    display_status: 'delivery_status' in item ? deliveryLabels[item.delivery_status] : item.reviewed_at ? 'Sudah ditinjau' : 'Belum ditinjau',
    result: 'delivery_status' in item ? item.response_id || item.consumed_at ? 'Sudah mengisi' : 'Belum mengisi' : `Keseluruhan ${item.overall_rating}/5 · Tim ${item.staff_rating}/5`,
  }));
  const columns: ColumnConfig<typeof rows[number]>[] = [
    { key: 'jamaah_name', label: 'Penerima', render: item => <span className="wrap-anywhere">{item.jamaah_name}</span> },
    { key: 'package_name', label: 'Layanan/perjalanan', render: item => <span className="whitespace-normal wrap-anywhere">{item.package_name}</span> },
    { key: 'display_time', label: tab === 'invitations' ? 'Waktu undangan' : 'Waktu pengisian', render: item => <time dateTime={item.display_time}>{teamTime(item.display_time)}</time> },
    { key: 'display_status', label: tab === 'invitations' ? 'Status pengiriman' : 'Status peninjauan' },
    { key: 'result', label: tab === 'invitations' ? 'Pengisian' : 'Penilaian' },
    { key: 'actions', label: 'Detail', render: item => <Button type="button" variant="outline" className="min-h-11" aria-label={`Buka detail ${tab === 'invitations' ? 'undangan' : 'respons'} ${item.jamaah_name}`} onClick={() => onOpen(item.id)}>Buka Detail</Button> },
  ];
  return <section className="space-y-4"><p className="text-sm text-muted-foreground">{data.count} {tab === 'invitations' ? 'undangan' : 'respons'} · Halaman {page} dari {data.pages}</p>
    <MyTable columns={columns} data={rows} showAddButton={false} showSelection={false} onRowClick={item => onOpen(item.id)} />
    <MyPagination prevUrl={data.previous} nextUrl={data.next} currentPage={page} totalPages={data.pages} onNavigate={direction => onPage(typeof direction === 'number' ? direction : page + (direction === 'next' ? 1 : -1))} />
  </section>;
}

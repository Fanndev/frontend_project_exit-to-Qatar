import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, MessageCircleHeart, RefreshCw, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import type { Feedback } from './feedbackData';
import { feedbackFormUrl, feedbackPreviewEnabled, feedbackTransport } from './feedbackTransport';
import { FeedbackDetail } from './FeedbackDetail';

const control = 'mt-2 min-h-11 w-full rounded-lg border border-input bg-white px-3 text-sm focus:outline-2 focus:outline-primary';
export function FeedbackInbox() {
  const role = useAuthStore(state => state.role);
  return <InboxContent key={role} canCurate={role === 'admin'} />;
}
function InboxContent({ canCurate }: { canCurate: boolean }) {
  const enabled = feedbackPreviewEnabled();
  const [items, setItems] = useState<Feedback[] | null>(null), [loading, setLoading] = useState(enabled), [error, setError] = useState('');
  const [search, setSearch] = useState(''), [packageName, setPackageName] = useState(''), [rating, setRating] = useState(''), [status, setStatus] = useState('');
  const [selected, setSelected] = useState<Feedback | null>(null);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    if (!enabled) return;
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setLoading(true); setError(''); setItems(null);
    try { const result = await feedbackTransport.list(controller.signal); if (!controller.signal.aborted) setItems(result); }
    catch (failure) { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Masukan gagal dimuat.'); }
    finally { if (!controller.signal.aborted) setLoading(false); }
  }, [enabled]);
  useEffect(() => { void refresh(); return () => request.current?.abort(); }, [refresh]);
  const filtered = useMemo(() => items?.filter(item =>
    (!packageName || item.packageName === packageName) && (!rating || item.rating === Number(rating)) &&
    (!status || (status === 'published' ? item.published : status === 'pending' ? !item.reviewed : item.reviewed)) &&
    `${item.jamaahName} ${item.comment} ${item.packageName}`.toLowerCase().includes(search.toLowerCase())) || [], [items, search, packageName, rating, status]);
  const summaries = [
    { label: 'Masukan diterima', value: items?.length, icon: MessageCircleHeart },
    { label: 'Menunggu tinjauan', value: items?.filter(item => !item.reviewed).length, icon: RefreshCw },
    { label: 'Testimoni terpilih', value: items?.filter(item => item.published).length, icon: Star },
  ];
  return <main className="space-y-6" aria-labelledby="feedback-page-title">
    <header className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs text-muted-foreground">Utama / Pengalaman Jamaah</p><h1 id="feedback-page-title" className="mt-1">Pesan & Kesan</h1><p className="mt-2 text-sm text-muted-foreground">Dengarkan cerita jamaah, pelajari masukan, dan pilih testimoni terbaik.</p></div><div className="flex flex-wrap gap-2"><Link to={feedbackFormUrl()} target="_blank" rel="noopener noreferrer" className="flex! min-h-11! items-center gap-2 rounded-lg border border-border bg-white px-4 text-xs font-semibold"><ExternalLink aria-hidden="true" size={15} />Lihat Form Jamaah</Link><button type="button" disabled={!enabled || loading} onClick={() => void refresh()} className="flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-white disabled:opacity-50"><RefreshCw aria-hidden="true" size={15} />Segarkan Masukan</button></div></header>
    {enabled ? <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">DATA DEMO — seluruh komentar contoh. Kurasi hanya mengubah preview; database dan website produksi tidak berubah.</p> : <p role="status" className="admin-panel p-5 text-sm">Layanan pesan dan kesan belum terhubung ke backend. Form, verifikasi WhatsApp, dan publikasi nyata belum aktif.</p>}
    <div className="grid gap-4 sm:grid-cols-3">{summaries.map(({ label, value, icon: Icon }) => <section key={label} className="admin-panel flex items-center gap-4 p-5"><div className="admin-priority-icon"><Icon aria-hidden="true" size={20} /></div><div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{value ?? '—'}</p></div></section>)}</div>
    <section className="admin-panel p-5"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><label className="text-xs font-semibold">Cari pesan dan kesan<input type="search" value={search} onChange={event => setSearch(event.target.value)} className={control} placeholder="Nama, paket, atau komentar…" /></label><label className="text-xs font-semibold">Filter paket<select aria-label="Filter paket" value={packageName} onChange={event => setPackageName(event.target.value)} className={control}><option value="">Semua paket</option>{[...new Set(items?.map(item => item.packageName))].map(name => <option key={name}>{name}</option>)}</select></label><label className="text-xs font-semibold">Filter rating<select aria-label="Filter rating" value={rating} onChange={event => setRating(event.target.value)} className={control}><option value="">Semua rating</option>{[5, 4, 3, 2, 1].map(value => <option key={value} value={value}>{value} bintang</option>)}</select></label><label className="text-xs font-semibold">Filter status<select aria-label="Filter status" value={status} onChange={event => setStatus(event.target.value)} className={control}><option value="">Semua masukan</option><option value="pending">Menunggu tinjauan</option><option value="reviewed">Sudah ditinjau</option><option value="published">Tampil di website</option></select></label></div><p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">Komentar tidak diterbitkan otomatis. Masukan tanpa persetujuan tetap tersedia untuk evaluasi internal.</p></section>
    {loading && <p role="status" className="admin-panel p-6 text-sm text-muted-foreground">Memuat masukan jamaah…</p>}
    {error && <div role="alert" className="admin-panel p-5"><p>{error}</p><button type="button" onClick={() => void refresh()} className="mt-3 min-h-11 rounded-lg bg-accent px-4 font-semibold text-primary">Coba Lagi</button></div>}
    {items && !filtered.length && <div className="admin-panel p-8 text-center"><MessageCircleHeart aria-hidden="true" className="mx-auto mb-3 size-8 text-primary" /><h2>{items.length ? 'Tidak ada masukan sesuai filter' : 'Belum ada cerita jamaah'}</h2><p className="mt-2 text-sm text-muted-foreground">{items.length ? 'Ubah pencarian atau filter untuk melihat masukan lainnya.' : 'Masukan akan muncul setelah jamaah selesai perjalanan dan mengisi form.'}</p></div>}
    <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">{filtered.map(item => <article key={item.id} data-testid="feedback-card" className="admin-panel flex min-w-0 flex-col p-5"><div className="flex flex-wrap items-center justify-between gap-2"><p className="flex items-center gap-1.5 font-semibold text-primary"><Star aria-hidden="true" size={16} fill="currentColor" />{item.rating}<span className="text-xs font-normal text-muted-foreground">/5</span></p><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{item.published ? 'Tampil di website' : item.reviewed ? 'Sudah ditinjau' : 'Menunggu tinjauan'}</span></div><h2 className="mt-4 wrap-anywhere">{item.jamaahName}</h2><p className="mt-1 text-xs text-muted-foreground">{item.packageName} · {new Date(item.createdAt).toLocaleDateString('id-ID')}</p><p className="my-4 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed wrap-anywhere">{item.comment}</p><div className="mt-auto border-t border-border pt-3"><p className="text-xs text-muted-foreground">{item.consent ? 'Izin testimoni diberikan' : 'Hanya untuk evaluasi internal'}</p><button type="button" onClick={() => setSelected(item)} className="mt-3 min-h-11 rounded-lg bg-accent px-4 text-xs font-semibold text-primary">Buka masukan</button></div></article>)}</div>
    {selected && <FeedbackDetail key={selected.id} feedback={selected} canCurate={canCurate} onClose={() => setSelected(null)} onUpdated={next => { setItems(current => current?.map(item => item.id === next.id ? next : item) || null); setSelected(next); }} />}
  </main>;
}

import { useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import type { Feedback } from './feedbackData';
import { feedbackTransport } from './feedbackTransport';

export function FeedbackDetail({ feedback, canCurate, onClose, onUpdated }: { feedback: Feedback; canCurate: boolean; onClose: () => void; onUpdated: (item: Feedback) => void }) {
  const [item, setItem] = useState<Feedback | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const [confirm, setConfirm] = useState<boolean | null>(null), [pending, setPending] = useState(false), [notice, setNotice] = useState('');
  const active = useRef(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    active.current = true; const controller = new AbortController(); setLoading(true); setError('');
    feedbackTransport.detail(feedback.id, controller.signal).then(value => { if (!controller.signal.aborted) setItem(value); }).catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Detail gagal dimuat.'); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => { active.current = false; controller.abort(); };
  }, [feedback.id, retry]);
  const update = async (patch: { reviewed?: boolean; published?: boolean }) => {
    if (!canCurate || pending || !item) return;
    setPending(true); setError(''); setNotice('');
    try { const result = await feedbackTransport.update(item.id, patch); if (active.current) { setItem(result); onUpdated(result); setConfirm(null); setNotice('Pilihan demo berhasil diperbarui.'); } }
    catch (failure) { if (active.current) setError(failure instanceof Error ? failure.message : 'Kurasi gagal. Coba lagi.'); }
    finally { if (active.current) setPending(false); }
  };
  return <Dialog open onOpenChange={open => { if (!open && !pending) onClose(); }}><DialogContent showCloseButton={false} className="admin-theme max-h-[85dvh] overflow-y-auto p-6 sm:max-w-xl"><DialogHeader><DialogTitle>{confirm === null ? 'Detail Pesan & Kesan' : confirm ? 'Tampilkan sebagai testimoni?' : 'Hapus dari tampilan website?'}</DialogTitle><DialogDescription>{confirm === null ? 'Masukan asli jamaah untuk evaluasi dan kurasi.' : 'Konfirmasi hanya mengubah pilihan testimoni; masukan internal tidak dihapus.'}</DialogDescription></DialogHeader>
    {loading && <p role="status">Memuat detail masukan…</p>}
    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}{!item && <button type="button" className="ml-2 min-h-11 underline" onClick={() => setRetry(value => value + 1)}>Coba Lagi Detail</button>}</div>}
    {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
    {item && <div className="space-y-4"><div><h2>{confirm === null ? item.jamaahName : item.publicName}</h2><p className="mt-1 text-sm text-muted-foreground">{confirm === null ? item.packageName : item.serviceLabel}</p><p className="mt-3 flex items-center gap-2 text-sm font-semibold text-primary"><Star aria-hidden="true" size={16} fill="currentColor" />{item.rating}/5 bintang</p></div><blockquote className="rounded-xl bg-muted p-4 text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">{item.comment}</blockquote><p className="text-xs text-muted-foreground">{item.consent ? 'Jamaah mengizinkan cerita ditampilkan sebagai testimoni.' : 'Tidak ada persetujuan publikasi. Masukan hanya untuk evaluasi internal.'}</p>
      {confirm !== null && <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Periksa isi komentar sebelum menerbitkan. Jangan tampilkan nomor telepon, invoice, atau informasi pribadi yang tertulis dalam komentar.</p>}
      {canCurate && confirm === null && <div className="flex flex-wrap gap-2">{!item.reviewed && <button type="button" disabled={pending} onClick={() => void update({ reviewed: true })} className="min-h-11 rounded-lg border border-border bg-white px-4 text-sm font-semibold disabled:opacity-50">Tandai Ditinjau</button>}<button type="button" disabled={pending || (!item.published && !item.consent)} onClick={() => { setConfirm(!item.published); setError(''); setNotice(''); }} className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{item.published ? 'Hapus dari Website' : 'Pilih untuk Website'}</button></div>}
      {canCurate && confirm !== null && <div className="flex flex-wrap gap-2"><button type="button" disabled={pending} onClick={() => void update({ published: confirm, ...(confirm ? { reviewed: true } : {}) })} className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50">{pending ? 'Menyimpan…' : 'Konfirmasi Pilihan'}</button><button type="button" disabled={pending} onClick={() => { setConfirm(null); setError(''); }} className="min-h-11 rounded-lg border border-border px-4 text-sm">Batal</button></div>}
    </div>}
    <footer className="border-t border-border pt-3"><button type="button" disabled={pending} onClick={onClose} className="min-h-11 text-sm font-semibold text-muted-foreground disabled:opacity-50">Tutup detail</button></footer>
  </DialogContent></Dialog>;
}

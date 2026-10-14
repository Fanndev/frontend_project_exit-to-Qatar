import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { teamTime } from '../team-notes/teamData';
import { trimFeedbackText } from './feedbackPublicData';
import { deliveryLabels, feedbackNoteInput, retryCandidate, type FeedbackTab, type InvitationDetail, type ResponseDetail } from './feedbackInternalData';
import { feedbackInternalError, type FeedbackInternalApi } from './feedbackInternalApi';

export type FeedbackSelection = { tab: FeedbackTab; id: string };
export function FeedbackDetail({ selection, api, onClose, onRestoreFocus, onUpdated, onResponse }: { selection: FeedbackSelection; api: FeedbackInternalApi; onClose: () => void; onRestoreFocus: () => void; onUpdated: () => void; onResponse: (id: string) => void }) {
  const [item, setItem] = useState<InvitationDetail | ResponseDetail | null>(null), [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [body, setBody] = useState(''), [confirmRetry, setConfirmRetry] = useState(false), [needsRefresh, setNeedsRefresh] = useState(false);
  const [clock, setClock] = useState(Date.now), [errorFocus, setErrorFocus] = useState(0);
  const lifetime = useRef<AbortController | null>(null), locked = useRef(false), errorRef = useRef<HTMLDivElement>(null);
  const readServer = useCallback(async (signal: AbortSignal) => {
    const next = selection.tab === 'invitations' ? await api.invitation(selection.id, signal) : await api.response(selection.id, signal);
    if (api.active(signal)) { setItem(next); setNeedsRefresh(false); }
  }, [api, selection.id, selection.tab]);
  useEffect(() => {
    const controller = new AbortController(); lifetime.current = controller;
    void readServer(controller.signal).catch(failure => { if (api.active(controller.signal)) { setError(feedbackInternalError(failure)); setErrorFocus(value => value + 1); } })
      .finally(() => { if (api.active(controller.signal)) setLoading(false); });
    return () => controller.abort();
  }, [api, readServer]);
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => { if (errorFocus) errorRef.current?.focus(); }, [errorFocus]);
  const invitation = item && 'delivery_attempts' in item ? item : null;
  const response = item && 'notes' in item ? item : null;
  const canRetry = invitation && !needsRefresh && retryCandidate(invitation, clock);

  const reload = async () => {
    const signal = lifetime.current?.signal;
    if (!signal || !api.active(signal) || locked.current) return;
    locked.current = true; setLoading(true); setError('');
    try { await readServer(signal); }
    catch (failure) { if (api.active(signal)) { setError(feedbackInternalError(failure)); setErrorFocus(value => value + 1); } }
    finally { locked.current = false; if (api.active(signal)) setLoading(false); }
  };
  const mutate = async (action: 'review' | 'note' | 'retry') => {
    const signal = lifetime.current?.signal;
    if (!signal || !api.active(signal) || locked.current || needsRefresh || !item) return;
    try {
      if (action === 'note') feedbackNoteInput(body);
      if (action === 'retry' && (!invitation || !retryCandidate(invitation, Date.now()))) throw new Error('Undangan ini tidak memenuhi syarat pengiriman ulang. Muat ulang detail.');
    } catch (failure) { setError(feedbackInternalError(failure)); setErrorFocus(value => value + 1); return; }
    locked.current = true; setPending(true); setError(''); setNotice('');
    let saved = false;
    try {
      if (action === 'review') {
        const next = await api.review(selection.id, signal);
        if (!api.active(signal)) return;
        setItem(next); setNotice('Respons sudah ditinjau.');
      } else if (action === 'note' && response) {
        const note = await api.note(selection.id, body, signal);
        if (!api.active(signal)) return;
        saved = true; setItem({ ...response, notes: [...response.notes, note] }); setBody(''); setNeedsRefresh(true); setNotice('Catatan sudah tersimpan.');
        await readServer(signal);
      } else if (action === 'retry') {
        await api.retry(selection.id, signal);
        if (!api.active(signal)) return;
        saved = true; setConfirmRetry(false); setNeedsRefresh(true); setNotice('Undangan menunggu giliran pengiriman.');
        await readServer(signal);
      }
      if (api.active(signal)) onUpdated();
    } catch (failure) {
      if (api.active(signal)) {
        setError(saved ? 'Perubahan sudah tersimpan, tetapi detail gagal dimuat ulang. Muat ulang detail sebelum aksi berikutnya.' : feedbackInternalError(failure));
        setErrorFocus(value => value + 1);
        if (saved) onUpdated();
      }
    } finally { locked.current = false; if (api.active(signal)) setPending(false); }
  };

  return <Dialog open onOpenChange={open => { if (!open && !locked.current) onClose(); }}>
    <DialogContent showCloseButton={false} onCloseAutoFocus={event => { event.preventDefault(); onRestoreFocus(); }} className="admin-theme max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader><DialogTitle>{selection.tab === 'invitations' ? 'Detail Undangan Feedback' : 'Detail Respons Feedback'}</DialogTitle><DialogDescription>{selection.tab === 'invitations' ? 'Status undangan dan riwayat pengiriman dari server.' : 'Jawaban asli jamaah bersifat tetap. Peninjauan dan catatan internal dicatat terpisah.'}</DialogDescription></DialogHeader>
      {loading && <p role="status">Memuat detail feedback…</p>}
      {error && <div ref={errorRef} tabIndex={-1} role="alert" className="rounded-xl border border-destructive/30 p-3 text-sm text-red-800 wrap-anywhere"><p>{error}</p>{(!item || needsRefresh) && <Button type="button" variant="outline" disabled={loading || pending} className="mt-2 min-h-11" onClick={() => void reload()}>Muat Ulang Detail</Button>}</div>}
      {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
      {item && <div className="space-y-2 border-b border-border pb-4"><h2 className="text-base font-semibold wrap-anywhere">{item.jamaah_name}</h2><p className="text-sm wrap-anywhere">{item.service_type === 'visa_only' ? 'Visa Only' : 'Full Package'} · {item.package_name || 'Tanpa paket'}</p>{item.package_group && <p className="text-sm text-muted-foreground wrap-anywhere">{item.package_group}</p>}</div>}
      {invitation && <>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Status pengiriman</dt><dd className="font-medium">{deliveryLabels[invitation.delivery_status]}</dd></div>
          <div><dt className="text-muted-foreground">Pengisian feedback</dt><dd>{invitation.response_id || invitation.consumed_at ? 'Sudah mengisi' : 'Belum mengisi'}</dd></div>
          {[['Dibuat', invitation.created_at], ['Layanan selesai', invitation.completed_at], ['Jadwal kirim', invitation.send_after], ['Berlaku sampai', invitation.expires_at]].map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd><time dateTime={value}>{teamTime(value)}</time></dd></div>)}
        </dl>
        <p className="text-sm text-muted-foreground">Diterima provider berarti permintaan diterima layanan pengiriman; belum membuktikan pesan diterima atau dibaca jamaah.</p>
        <section className="space-y-3" aria-label="Riwayat pengiriman"><h3 className="font-semibold">Riwayat pengiriman</h3>{!invitation.delivery_attempts.length && <p className="text-sm">Belum ada upaya pengiriman.</p>}{invitation.delivery_attempts.map(attempt => <div key={attempt.attempt_number} className="space-y-1 rounded-xl border border-border p-3 text-sm">
          <p>Upaya {attempt.attempt_number} · <span>{deliveryLabels[attempt.status]}</span></p>
          <p>Mulai: <time dateTime={attempt.started_at}>{teamTime(attempt.started_at)}</time></p>
          {attempt.finished_at && <p>Selesai: <time dateTime={attempt.finished_at}>{teamTime(attempt.finished_at)}</time></p>}
          {attempt.failure_code && <p className="wrap-anywhere">Kode kegagalan: {attempt.failure_code}</p>}
          {attempt.provider_reference && <p className="wrap-anywhere">Referensi provider: {attempt.provider_reference}</p>}
        </div>)}</section>
        {invitation.response_id && <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={() => onResponse(invitation.response_id!)}>Lihat Respons</Button>}
        {canRetry && !confirmRetry && <Button type="button" className="min-h-11" disabled={pending || loading} onClick={() => { setConfirmRetry(true); setError(''); setNotice(''); }}>Coba Ulang Pengiriman</Button>}
        {confirmRetry && <section className="space-y-3 rounded-xl border border-border p-4"><h3 className="font-semibold">Jadwalkan ulang undangan yang gagal?</h3><p className="text-sm">Menggunakan undangan dan masa berlaku yang sama. Kelayakan diperiksa kembali saat penjadwalan.</p><div className="flex flex-wrap gap-2"><Button type="button" disabled={pending || !canRetry} className="min-h-11" onClick={() => void mutate('retry')}>{pending ? 'Menjadwalkan…' : 'Jadwalkan Ulang'}</Button><Button type="button" variant="outline" disabled={pending} className="min-h-11" onClick={() => { setConfirmRetry(false); setError(''); }}>Batal</Button></div></section>}
      </>}
      {response && <>
        <section aria-label="Jawaban asli" className="space-y-4"><h3 className="font-semibold">Jawaban asli</h3>{response.form.fields.map(field => <div key={field.name}><p className="text-sm font-medium">{field.label}</p><p className="mt-1 whitespace-pre-wrap text-sm wrap-anywhere">{typeof response[field.name] === 'boolean' ? response.allow_follow_up ? 'Bersedia dihubungi' : 'Tidak bersedia dihubungi' : typeof response[field.name] === 'number' ? `${response[field.name]}/5` : response[field.name] || 'Tidak ada saran'}</p></div>)}<p className="text-sm text-muted-foreground">Diisi: <time dateTime={response.submitted_at}>{teamTime(response.submitted_at)}</time></p></section>
        <section className="space-y-2 border-t border-border pt-4"><h3 className="font-semibold">Peninjauan</h3>{response.reviewed_at ? <div className="text-sm"><p>Ditinjau oleh <span>{response.reviewed_by_name || 'Petugas tidak tersedia'}</span></p><time dateTime={response.reviewed_at}>{teamTime(response.reviewed_at)}</time></div> : <><p className="text-sm">Belum ditinjau</p><Button type="button" disabled={pending || loading || needsRefresh} className="min-h-11" onClick={() => void mutate('review')}>{pending ? 'Memproses…' : 'Tandai Ditinjau'}</Button></>}</section>
        <section aria-label="Catatan internal" className="space-y-3 border-t border-border pt-4"><h3 className="font-semibold">Catatan internal</h3>{!response.notes.length && <p className="text-sm text-muted-foreground">Belum ada catatan internal.</p>}{response.notes.map(note => <article key={note.id} className="space-y-2 rounded-xl border border-border p-3"><p className="whitespace-pre-wrap text-sm wrap-anywhere">{note.body}</p><p className="text-xs text-muted-foreground"><span>{note.author_name}</span> · <time dateTime={note.created_at}>{teamTime(note.created_at)}</time></p></article>)}</section>
        <form onSubmit={event => { event.preventDefault(); void mutate('note'); }} className="space-y-3">
          <Label htmlFor="feedback-note">Catatan tindak lanjut</Label><Textarea id="feedback-note" value={body} onChange={event => setBody(event.target.value)} disabled={pending || needsRefresh} rows={4} aria-describedby="feedback-note-help" className="text-base! wrap-anywhere" />
          <p id="feedback-note-help" className="text-xs text-muted-foreground">{Array.from(trimFeedbackText(body)).length}/1000 karakter. Catatan ini tidak mengubah jawaban jamaah atau menghubungi jamaah secara otomatis.</p>
          <Button type="submit" disabled={pending || loading || needsRefresh} className="min-h-11">{pending ? 'Memproses…' : 'Simpan Catatan'}</Button>
        </form>
      </>}
      <DialogFooter><Button type="button" variant="outline" disabled={pending} className="min-h-11" onClick={onClose}>Tutup Detail</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}

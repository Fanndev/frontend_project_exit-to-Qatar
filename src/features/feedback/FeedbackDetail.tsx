import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { teamTime } from '../team-notes/teamData';
import { trimFeedbackText } from './feedbackPublicData';
import { deliveryLabels, feedbackNoteInput, retryCandidate, type FeedbackTab, type InvitationDetail, type ResponseDetail } from './feedbackInternalData';
import { feedbackInternalError, type FeedbackInternalApi } from './feedbackInternalApi';
import {
  Send,
  MessageSquare,
  CheckCircle2,
  Clock,
  Star,
  RefreshCw,
  AlertCircle,
  RotateCcw,
  User,
  ShieldCheck,
  FileText,
  X,
  MessageCircle,
} from 'lucide-react';

export type FeedbackSelection = { tab: FeedbackTab; id: string };

export function FeedbackDetail({
  selection,
  api,
  onClose,
  onRestoreFocus,
  onUpdated,
  onResponse,
}: {
  selection: FeedbackSelection;
  api: FeedbackInternalApi;
  onClose: () => void;
  onRestoreFocus: () => void;
  onUpdated: () => void;
  onResponse: (id: string) => void;
}) {
  const [item, setItem] = useState<InvitationDetail | ResponseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [body, setBody] = useState('');
  const [confirmRetry, setConfirmRetry] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [clock, setClock] = useState(Date.now);
  const [errorFocus, setErrorFocus] = useState(0);

  const lifetime = useRef<AbortController | null>(null);
  const locked = useRef(false);
  const errorRef = useRef<HTMLDivElement>(null);

  const readServer = useCallback(
    async (signal: AbortSignal) => {
      const next =
        selection.tab === 'invitations'
          ? await api.invitation(selection.id, signal)
          : await api.response(selection.id, signal);
      if (api.active(signal)) {
        setItem(next);
        setNeedsRefresh(false);
      }
    },
    [api, selection.id, selection.tab]
  );

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    void readServer(controller.signal)
      .catch(failure => {
        if (api.active(controller.signal)) {
          setError(feedbackInternalError(failure));
          setErrorFocus(value => value + 1);
        }
      })
      .finally(() => {
        if (api.active(controller.signal)) setLoading(false);
      });
    return () => controller.abort();
  }, [api, readServer]);

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (errorFocus) errorRef.current?.focus();
  }, [errorFocus]);

  const invitation = item && 'delivery_attempts' in item ? item : null;
  const response = item && 'notes' in item ? item : null;
  const canRetry = invitation && !needsRefresh && retryCandidate(invitation, clock);

  const reload = async () => {
    const signal = lifetime.current?.signal;
    if (!signal || !api.active(signal) || locked.current) return;
    locked.current = true;
    setLoading(true);
    setError('');
    try {
      await readServer(signal);
    } catch (failure) {
      if (api.active(signal)) {
        setError(feedbackInternalError(failure));
        setErrorFocus(value => value + 1);
      }
    } finally {
      locked.current = false;
      if (api.active(signal)) setLoading(false);
    }
  };

  const mutate = async (action: 'review' | 'note' | 'retry') => {
    const signal = lifetime.current?.signal;
    if (!signal || !api.active(signal) || locked.current || needsRefresh || !item) return;
    try {
      if (action === 'note') feedbackNoteInput(body);
      if (action === 'retry' && (!invitation || !retryCandidate(invitation, Date.now()))) {
        throw new Error('Undangan ini tidak memenuhi syarat pengiriman ulang. Muat ulang detail.');
      }
    } catch (failure) {
      setError(feedbackInternalError(failure));
      setErrorFocus(value => value + 1);
      return;
    }
    locked.current = true;
    setPending(true);
    setError('');
    setNotice('');
    let saved = false;
    try {
      if (action === 'review') {
        const next = await api.review(selection.id, signal);
        if (!api.active(signal)) return;
        setItem(next);
        setNotice('Respons telah ditandai ditinjau.');
      } else if (action === 'note' && response) {
        const note = await api.note(selection.id, body, signal);
        if (!api.active(signal)) return;
        saved = true;
        setItem({ ...response, notes: [...response.notes, note] });
        setBody('');
        setNeedsRefresh(true);
        setNotice('Catatan evaluasi internal berhasil disimpan.');
        await readServer(signal);
      } else if (action === 'retry') {
        await api.retry(selection.id, signal);
        if (!api.active(signal)) return;
        saved = true;
        setConfirmRetry(false);
        setNeedsRefresh(true);
        setNotice('Undangan berhasil dijadwalkan ulang untuk pengiriman.');
        await readServer(signal);
      }
      if (api.active(signal)) onUpdated();
    } catch (failure) {
      if (api.active(signal)) {
        setError(
          saved
            ? 'Perubahan sudah tersimpan, tetapi detail gagal dimuat ulang. Muat ulang detail sebelum aksi berikutnya.'
            : feedbackInternalError(failure)
        );
        setErrorFocus(value => value + 1);
        if (saved) onUpdated();
      }
    } finally {
      locked.current = false;
      if (api.active(signal)) setPending(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !locked.current) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        onCloseAutoFocus={event => {
          event.preventDefault();
          onRestoreFocus();
        }}
        className="admin-theme max-h-[88dvh] overflow-y-auto sm:max-w-2xl bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-2xl space-y-6"
      >
        {/* Header Dialog */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[10px] font-bold uppercase tracking-wider">
              {selection.tab === 'invitations' ? <Send size={11} /> : <MessageSquare size={11} />}
              <span>{selection.tab === 'invitations' ? 'Detail Undangan' : 'Detail Respons Masukan'}</span>
            </div>
            <DialogTitle className="font-serif text-xl sm:text-2xl font-bold text-slate-900">
              {selection.tab === 'invitations' ? 'Undangan Feedback Jamaah' : 'Ulasan & Masukan Jamaah'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 font-normal">
              {selection.tab === 'invitations'
                ? 'Status pengiriman pesan undangan survei dan catatan riwayat gateway.'
                : 'Jawaban langsung jamaah bersifat permanen. Peninjauan dan catatan evaluasi dicatat terpisah.'}
            </DialogDescription>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* State Loading & Alert */}
        {loading && (
          <div className="py-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <RefreshCw size={16} className="animate-spin text-brand-primary" />
            <span>Memuat rincian feedback...</span>
          </div>
        )}

        {error && (
          <div
            ref={errorRef}
            tabIndex={-1}
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4 text-xs text-rose-800 space-y-2"
          >
            <p className="font-medium">{error}</p>
            {(!item || needsRefresh) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading || pending}
                className="min-h-9 rounded-xl border-rose-200 text-rose-900 bg-white"
                onClick={() => void reload()}
              >
                Muat Ulang Detail
              </Button>
            )}
          </div>
        )}

        {notice && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Jamaah Identity Card */}
        {item && (
          <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 text-brand-primary font-bold text-base flex items-center justify-center shrink-0">
                {item.jamaah_name.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-0.5">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">{item.jamaah_name}</h3>
                <p className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {item.service_type === 'visa_only' ? 'Visa Only' : 'Full Package'}
                  </span>{' '}
                  · {item.package_name || 'Tanpa paket'}
                  {item.package_group && ` · ${item.package_group}`}
                </p>
              </div>
            </div>
            {item.departure_date && (
              <div className="text-right shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Keberangkatan</span>
                <span className="text-xs font-bold text-slate-700 font-mono">{item.departure_date}</span>
              </div>
            )}
          </div>
        )}

        {/* ── DETAIL INVITATION TAB ── */}
        {invitation && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 bg-white rounded-2xl p-4 border border-slate-100">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Status Pengiriman</span>
                <span className="text-xs font-bold text-slate-800">{deliveryLabels[invitation.delivery_status]}</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Pengisian Feedback</span>
                <span className={`text-xs font-bold ${invitation.response_id || invitation.consumed_at ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {invitation.response_id || invitation.consumed_at ? 'Sudah Mengisi' : 'Belum Mengisi'}
                </span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Dibuat Pada</span>
                <span className="text-xs text-slate-600 font-medium">{teamTime(invitation.created_at)}</span>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Berlaku Sampai</span>
                <span className="text-xs text-slate-600 font-medium">{teamTime(invitation.expires_at)}</span>
              </div>
            </div>

            {/* Riwayat Pengiriman */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Riwayat Percobaan Pengiriman</h4>
              {!invitation.delivery_attempts.length ? (
                <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-slate-100">
                  Belum ada log percobaan pengiriman.
                </p>
              ) : (
                <div className="space-y-2">
                  {invitation.delivery_attempts.map(attempt => (
                    <div
                      key={attempt.attempt_number}
                      className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/60 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-800">
                        <span>Percobaan Ke-{attempt.attempt_number}</span>
                        <span className="text-brand-primary">{deliveryLabels[attempt.status]}</span>
                      </div>
                      <p className="text-slate-500">Mulai: {teamTime(attempt.started_at)}</p>
                      {attempt.finished_at && <p className="text-slate-500">Selesai: {teamTime(attempt.finished_at)}</p>}
                      {attempt.failure_code && (
                        <p className="text-rose-700 font-mono text-[11px]">Kode Kegagalan: {attempt.failure_code}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tombol Aksi Undangan */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              {invitation.response_id && (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 rounded-xl text-xs font-bold text-brand-primary border-brand-primary/30 hover:bg-brand-primary/5"
                  disabled={pending}
                  onClick={() => onResponse(invitation.response_id!)}
                >
                  <MessageSquare size={14} className="mr-1.5" />
                  <span>Lihat Jawaban Respons</span>
                </Button>
              )}

              {canRetry && !confirmRetry && (
                <Button
                  type="button"
                  className="min-h-11 rounded-xl bg-brand-primary hover:bg-[#730031] text-white text-xs font-bold"
                  disabled={pending || loading}
                  onClick={() => {
                    setConfirmRetry(true);
                    setError('');
                    setNotice('');
                  }}
                >
                  <RotateCcw size={14} className="mr-1.5" />
                  <span>Jadwalkan Ulang Pengiriman</span>
                </Button>
              )}
            </div>

            {confirmRetry && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs space-y-2">
                <h5 className="font-bold text-amber-900">Konfirmasi Kirim Ulang Undangan</h5>
                <p className="text-amber-800">
                  Undangan survei akan dijadwalkan ulang kembali ke nomor WhatsApp jamaah bersangkutan.
                </p>
                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    disabled={pending || !canRetry}
                    className="min-h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                    onClick={() => void mutate('retry')}
                  >
                    {pending ? 'Menjadwalkan...' : 'Ya, Kirim Ulang'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending}
                    className="min-h-9 px-4 rounded-xl text-xs"
                    onClick={() => {
                      setConfirmRetry(false);
                      setError('');
                    }}
                  >
                    Batal
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── DETAIL RESPONS TAB ── */}
        {response && (
          <div className="space-y-6">
            {/* Jawaban Jamaah */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Ulasan Asli Jamaah</h4>
                <span className="text-[11px] text-slate-400">Diisi: {teamTime(response.submitted_at)}</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {/* Rating Box */}
                <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">Rating Kepuasan</span>
                  <div className="flex items-center gap-1.5 text-base font-bold text-amber-900">
                    <Star size={16} className="fill-amber-400 text-amber-400" />
                    <span>{response.overall_rating} / 5</span>
                    <span className="text-xs font-normal text-amber-700 ml-1">· Layanan Umum</span>
                  </div>
                  <div className="text-xs text-amber-800 font-medium pt-0.5">
                    Pelayanan Staf: <strong>{response.staff_rating} / 5</strong>
                  </div>
                </div>

                {/* Status Follow-up */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Izin Dihubungi</span>
                  <div className="text-xs font-bold text-slate-800 pt-1">
                    {response.allow_follow_up ? (
                      <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 size={13} />
                        Bersedia dihubungi tindak lanjut
                      </span>
                    ) : (
                      <span className="text-slate-500 font-normal">Tidak bersedia dihubungi</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Komentar & Masukan */}
              {response.message && (
                <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Pesan &amp; Kesan</span>
                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-normal whitespace-pre-wrap">
                    "{response.message}"
                  </p>
                </div>
              )}

              {response.suggestion && (
                <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Saran Perbaikan</span>
                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-normal whitespace-pre-wrap">
                    "{response.suggestion}"
                  </p>
                </div>
              )}
            </div>

            {/* Status Peninjauan */}
            <div className="bg-slate-50/60 rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Status Peninjauan</span>
                <p className="text-xs font-bold text-slate-800 mt-0.5">
                  {response.reviewed_at ? (
                    <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 size={14} />
                      Telah ditinjau oleh {response.reviewed_by_name || 'Petugas'} ({teamTime(response.reviewed_at)})
                    </span>
                  ) : (
                    <span className="text-amber-700 font-semibold inline-flex items-center gap-1">
                      <Clock size={14} />
                      Belum ditinjau staf
                    </span>
                  )}
                </p>
              </div>

              {!response.reviewed_at && (
                <Button
                  type="button"
                  disabled={pending || loading || needsRefresh}
                  className="min-h-9 px-4 rounded-xl bg-brand-primary hover:bg-[#730031] text-white text-xs font-bold shadow-2xs"
                  onClick={() => void mutate('review')}
                >
                  {pending ? 'Menandai...' : 'Tandai Sudah Ditinjau'}
                </Button>
              )}
            </div>

            {/* Catatan Internal Tim */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Catatan Evaluasi Internal</h4>
              {!response.notes.length ? (
                <p className="text-xs text-slate-400 italic bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  Belum ada catatan evaluasi internal untuk masukan ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {response.notes.map(note => (
                    <div
                      key={note.id}
                      className="p-3.5 rounded-xl border border-slate-200/80 bg-white shadow-2xs space-y-1 text-xs"
                    >
                      <p className="text-slate-800 leading-relaxed font-medium whitespace-pre-wrap">{note.body}</p>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                        <span className="font-bold text-slate-600">{note.author_name}</span>
                        <span>{teamTime(note.created_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Form Tambah Catatan */}
              <form
                onSubmit={event => {
                  event.preventDefault();
                  void mutate('note');
                }}
                className="space-y-2.5 pt-2"
              >
                <Label htmlFor="feedback-note" className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Tambah Catatan Tindak Lanjut
                </Label>
                <Textarea
                  id="feedback-note"
                  value={body}
                  onChange={event => setBody(event.target.value)}
                  disabled={pending || needsRefresh}
                  rows={3}
                  placeholder="Tuliskan catatan evaluasi atau tindakan perbaikan operasional..."
                  className="bg-slate-50/70 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:border-brand-primary"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {Array.from(trimFeedbackText(body)).length}/1000 karakter
                  </span>
                  <Button
                    type="submit"
                    disabled={pending || loading || needsRefresh || !body.trim()}
                    className="min-h-9 px-4 rounded-xl bg-brand-primary hover:bg-[#730031] text-white text-xs font-bold shadow-2xs disabled:opacity-50"
                  >
                    {pending ? 'Menyimpan...' : 'Simpan Catatan'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Footer */}
        <DialogFooter className="border-t border-slate-100 pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            className="min-h-11 px-5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold"
            onClick={onClose}
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

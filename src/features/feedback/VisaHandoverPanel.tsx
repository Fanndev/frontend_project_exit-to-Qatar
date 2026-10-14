import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import api from '../../services/axios';
import { useAuthStore } from '../../stores/authStore';

type Jamaah = { id: number; service_type: string; visa_status?: string; visa_document?: string | null };
type Handover = { jamaah_id: number; is_confirmed: boolean; confirmed_at: string | null; confirmed_by: number | null; confirmed_by_name: string | null };

function readStatus(value: unknown, jamaahId: number): Handover {
  const item = value as Partial<Handover> | null;
  if (!item || item.jamaah_id !== jamaahId || typeof item.is_confirmed !== 'boolean' ||
      (item.is_confirmed
        ? typeof item.confirmed_at !== 'string' || !Number.isFinite(Date.parse(item.confirmed_at)) ||
          typeof item.confirmed_by_name !== 'string' || !item.confirmed_by_name.trim() ||
          (item.confirmed_by !== null && (!Number.isSafeInteger(item.confirmed_by) || (item.confirmed_by ?? 0) <= 0))
        : item.confirmed_at !== null || item.confirmed_by !== null || item.confirmed_by_name !== null)) {
    throw new Error('Respons status penyerahan tidak valid. Muat ulang status sebelum melanjutkan.');
  }
  return item as Handover;
}

function errorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 403) return 'Akses penyerahan visa ditolak.';
    const detail = error.response?.data?.detail;
    return typeof detail === 'string' ? detail : 'Permintaan penyerahan belum berhasil. Silakan coba lagi.';
  }
  return error instanceof Error ? error.message : 'Status penyerahan belum dapat dimuat.';
}

export function VisaHandoverPanel({ jamaah }: { jamaah: Jamaah }) {
  const token = useAuthStore(state => state.accessToken);
  const role = useAuthStore(state => state.role);
  if (jamaah.service_type !== 'visa_only' || !token || (role !== 'admin' && role !== 'staff')) return null;
  return <HandoverContent key={`${jamaah.id}:${token}:${role}`} jamaah={jamaah} token={token} role={role} />;
}

function HandoverContent({ jamaah, token, role }: { jamaah: Jamaah; token: string; role: 'admin' | 'staff' }) {
  const [status, setStatus] = useState<Handover | null>(null);
  const [loading, setLoading] = useState(true), [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const lifetime = useRef<AbortController | null>(null), locked = useRef(false), errorRef = useRef<HTMLParagraphElement>(null);
  const confirmedStatusRef = useRef<HTMLParagraphElement>(null);
  const endpoint = `/v1/jamaah/${jamaah.id}/visa-handover/`;
  const active = useCallback((signal: AbortSignal) => !signal.aborted &&
    useAuthStore.getState().accessToken === token && useAuthStore.getState().role === role, [token, role]);
  const readServer = useCallback(async (signal: AbortSignal) => {
    const result = await api.get(endpoint, { signal, headers: { Authorization: `Bearer ${token}` } });
    if (!active(signal)) return;
    const next = readStatus(result.data, jamaah.id);
    setStatus(next);
  }, [active, endpoint, jamaah.id, token]);

  useEffect(() => {
    const controller = new AbortController(); lifetime.current = controller;
    void readServer(controller.signal)
      .catch(failure => { if (active(controller.signal)) setError(errorMessage(failure)); })
      .finally(() => { if (active(controller.signal)) setLoading(false); });
    return () => controller.abort();
  }, [active, readServer]);
  useEffect(() => { if (open && error) errorRef.current?.focus(); }, [open, error]);

  const reload = async () => {
    const signal = lifetime.current?.signal;
    if (!signal || !active(signal) || locked.current) return;
    locked.current = true; setLoading(true); setError(''); setNotice('');
    try { await readServer(signal); }
    catch (failure) { if (active(signal)) setError(errorMessage(failure)); }
    finally { locked.current = false; if (active(signal)) setLoading(false); }
  };
  // shortcut: detail provides initial readiness only; server POST checks actual storage until an eligibility field exists.
  const ready = jamaah.visa_status === 'visa_issued' && !!jamaah.visa_document;
  const canConfirm = ready && status?.is_confirmed === false && !loading && !pending && (!error || open);
  const confirm = async () => {
    const signal = lifetime.current?.signal;
    if (!signal || !active(signal) || locked.current || !canConfirm) return;
    locked.current = true; setPending(true); setError(''); setNotice('');
    let saved = false;
    try {
      const result = await api.post(endpoint, {}, { signal, headers: { Authorization: `Bearer ${token}` } });
      if (!active(signal)) return;
      const next = readStatus(result.data, jamaah.id);
      if (!next.is_confirmed) throw new Error('Server belum mengonfirmasi pencatatan penyerahan. Muat ulang status.');
      saved = true; setStatus(next); setOpen(false); setNotice('Penyerahan visa sudah tercatat.');
      await readServer(signal);
    } catch (failure) {
      if (active(signal)) setError(saved
        ? 'Penyerahan sudah tercatat, tetapi pemuatan ulang status gagal. Muat ulang status.'
        : errorMessage(failure));
    } finally { locked.current = false; if (active(signal)) setPending(false); }
  };

  return <section aria-label="Penyerahan Visa Only" className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">Penyerahan Visa Only</h2>
    {loading && <p role="status" className="text-sm">Memuat status penyerahan…</p>}
    {status && <>
      <p ref={status.is_confirmed ? confirmedStatusRef : null} tabIndex={status.is_confirmed ? -1 : undefined} className="text-sm font-semibold">{status.is_confirmed ? 'Sudah dikonfirmasi' : 'Belum dikonfirmasi'}</p>
      {status.is_confirmed && <dl className="space-y-2 text-sm">
        <div><dt className="text-slate-500">Waktu penyerahan</dt><dd><time dateTime={status.confirmed_at!}>{new Date(status.confirmed_at!).toLocaleString('id-ID')}</time></dd></div>
        <div><dt className="text-slate-500">Petugas</dt><dd className="wrap-anywhere">{status.confirmed_by_name}</dd></div>
      </dl>}
    </>}
    {!status?.is_confirmed && <p className="text-sm text-slate-600">{ready
      ? 'Visa terbit dan dokumen tercatat. Ketersediaan dokumen diperiksa saat konfirmasi.'
      : 'Konfirmasi tersedia setelah visa terbit dan dokumen visa tercatat.'} Penerbitan, unggah, atau unduh visa tidak mencatat penyerahan.</p>}
    {error && !open && <p role="alert" className="text-sm text-red-800 wrap-anywhere">{error}</p>}
    {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
    {error && !open && <Button type="button" variant="outline" disabled={loading || pending} className="min-h-11" onClick={() => void reload()}>Muat Ulang Status</Button>}
    {!status?.is_confirmed && <Dialog open={open} onOpenChange={value => { if (!locked.current) { setOpen(value); setError(''); } }}>
      <DialogTrigger asChild><Button type="button" disabled={!canConfirm} className="min-h-11 w-full whitespace-normal">Konfirmasi Visa Sudah Diserahkan</Button></DialogTrigger>
      <DialogContent showCloseButton={false} onCloseAutoFocus={event => {
        const signal = lifetime.current?.signal;
        if (!signal || !active(signal)) { event.preventDefault(); return; }
        if (confirmedStatusRef.current) { event.preventDefault(); confirmedStatusRef.current.focus(); }
      }} className="admin-theme sm:max-w-md">
        <DialogHeader><DialogTitle>Konfirmasi Penyerahan Visa</DialogTitle><DialogDescription>Pastikan visa benar-benar sudah diserahkan kepada jamaah. Waktu dan petugas dicatat otomatis. Undangan feedback diproses sesuai jadwal.</DialogDescription></DialogHeader>
        {error && <p ref={errorRef} tabIndex={-1} role="alert" className="text-sm text-red-800 wrap-anywhere">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={pending} className="min-h-11" onClick={() => { setOpen(false); setError(''); }}>Batal</Button>
          <Button type="button" disabled={pending} className="min-h-11" onClick={() => void confirm()}>{pending ? 'Mencatat…' : 'Catat Penyerahan'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>}
  </section>;
}

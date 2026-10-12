import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, ShieldCheck, Star } from 'lucide-react';
import { validateFeedback } from './feedbackData';
import { feedbackPreviewEnabled, feedbackTransport } from './feedbackTransport';

const field = 'mt-2 w-full rounded-xl border border-input bg-white px-3 py-3 text-base text-foreground focus:outline-2 focus:outline-primary focus:outline-offset-2';
const primary = 'min-h-11 rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50';
type Context = { sessionToken: string; jamaahName: string; packageName: string };

export function GuestFeedbackForm() {
  const enabled = feedbackPreviewEnabled();
  const [step, setStep] = useState<'identify' | 'verify' | 'review' | 'done'>('identify');
  const [invoice, setInvoice] = useState(''), [code, setCode] = useState('');
  const [challenge, setChallenge] = useState<{ challengeId: string; retryAt: string } | null>(null);
  const [context, setContext] = useState<Context | null>(null);
  const [rating, setRating] = useState(0), [comment, setComment] = useState(''), [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false), [error, setError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [clock, setClock] = useState(Date.now());
  const previousErrors = useRef(0);
  const clearFieldError = (key: string) => setErrors(current => { const next = { ...current }; delete next[key]; return next; });
  const request = useRef<AbortController | null>(null), generation = useRef(0), errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const interval = setInterval(() => setClock(Date.now()), 1000); return () => { clearInterval(interval); request.current?.abort(); }; }, []);
  useEffect(() => { const count = Object.keys(errors).length; if (error || count > previousErrors.current) errorRef.current?.focus(); previousErrors.current = count; }, [error, errors]);
  const remaining = challenge ? Math.max(0, Math.ceil((Date.parse(challenge.retryAt) - clock) / 1000)) : 0;
  const back = () => {
    generation.current++; request.current?.abort(); setPending(false); setContext(null); setChallenge(null); setCode(''); setRating(0); setComment(''); setConsent(false); setError(''); setErrors({}); setStep('identify');
  };
  const run = async (action: (signal: AbortSignal) => Promise<void>) => {
    if (pending) return;
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    const current = generation.current;
    setPending(true); setError(''); setErrors({});
    try { await action(controller.signal); }
    catch (failure) { if (!controller.signal.aborted && current === generation.current) setError(failure instanceof Error ? failure.message : 'Permintaan gagal. Silakan coba lagi.'); }
    finally { if (!controller.signal.aborted && current === generation.current) setPending(false); }
  };
  const requestCode = () => run(async signal => {
    if (!invoice.trim()) { setErrors({ invoice: 'Isi nomor invoice perjalanan Anda.' }); return; }
    const result = await feedbackTransport.requestCode(invoice.trim(), signal);
    if (!signal.aborted) { setChallenge(result); setCode(''); setClock(Date.now()); setStep('verify'); }
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (step === 'identify') { void requestCode(); return; }
    if (step === 'verify') {
      void run(async signal => {
        if (!/^\d{6}$/.test(code)) { setErrors({ code: 'Isi kode verifikasi 6 digit.' }); return; }
        if (!challenge) return;
        const result = await feedbackTransport.verifyCode(challenge.challengeId, code, signal);
        if (!signal.aborted) { setContext(result); setStep('review'); }
      }); return;
    }
    if (step === 'review') {
      const validation = validateFeedback({ rating, comment, consent });
      if (Object.keys(validation).length) { setErrors(validation); return; }
      void run(async signal => {
        if (!context) throw new Error('Verifikasi kembali sebelum mengirim.');
        await feedbackTransport.submit(context.sessionToken, { rating, comment: comment.trim(), consent });
        if (!signal.aborted) { setContext(null); setStep('done'); }
      });
    }
  };

  if (step === 'done') return <div className="space-y-4 py-8 text-center" role="status"><CheckCircle2 aria-hidden="true" className="mx-auto size-12 text-primary" /><h2 className="text-2xl!">Terima kasih atas ceritanya</h2><p>Masukan Anda sudah diterima dalam preview demo. Cerita tidak otomatis ditampilkan di website.</p><p className="text-sm text-muted-foreground">Masukan membantu kami memberikan perjalanan yang lebih baik.</p></div>;
  return <form onSubmit={submit} noValidate className="space-y-6">
    <ol aria-label="Langkah pengisian" className="flex gap-3 text-xs text-muted-foreground">
      {['Identifikasi', 'Verifikasi', 'Cerita Anda'].map((label, index) => <li key={label} aria-current={index === ['identify', 'verify', 'review'].indexOf(step) ? 'step' : undefined} className={index === ['identify', 'verify', 'review'].indexOf(step) ? 'font-semibold text-primary' : ''}>{index + 1}. {label}</li>)}
    </ol>
    {!enabled && <div role="status" className="rounded-xl border border-border bg-muted p-4">Form belum tersedia. Verifikasi WhatsApp dan pengiriman masukan menunggu integrasi backend.</div>}
    {(error || Object.keys(errors).length > 0) && <div ref={errorRef} tabIndex={-1} role="alert" className="rounded-xl border border-destructive/30 bg-red-50 p-4 text-red-800"><p>{error || 'Periksa isian berikut sebelum melanjutkan.'}</p>{Object.entries(errors).map(([key, text]) => <a key={key} href={'#feedback-' + key} className="mt-1 block! underline">{text}</a>)}</div>}
    {step === 'identify' && <div><label htmlFor="feedback-invoice" className="font-semibold">Nomor invoice</label><input id="feedback-invoice" autoComplete="off" maxLength={80} value={invoice} disabled={!enabled || pending} onChange={event => { setInvoice(event.target.value); clearFieldError('invoice'); }} aria-invalid={!!errors.invoice} aria-describedby={errors.invoice ? "invoice-help invoice-error" : "invoice-help"} className={field} placeholder="Contoh: DEMO-SELESAI-001" /><p id="invoice-help" className="mt-2 text-sm text-muted-foreground">Gunakan invoice perjalanan yang sudah selesai. Tidak perlu membuat akun.</p>{errors.invoice && <p id="invoice-error" className="mt-2 text-sm text-red-800">{errors.invoice}</p>}</div>}
    {step === 'verify' && <div className="space-y-4"><div className="flex gap-3 rounded-xl bg-muted p-4"><ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-primary" /><p className="text-sm">Preview tidak mengirim WhatsApp. Gunakan kode contoh <strong>123456</strong>. Pada layanan nyata, kode dikirim ke WhatsApp terdaftar.</p></div><div><label htmlFor="feedback-code" className="font-semibold">Kode verifikasi</label><input id="feedback-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} disabled={pending} onChange={event => { setCode(event.target.value.replace(/\D/g, '')); clearFieldError('code'); }} aria-invalid={!!errors.code} aria-describedby={errors.code ? "code-help code-error" : "code-help"} className={field} /><p id="code-help" className="mt-2 text-sm text-muted-foreground">Kode berlaku 5 menit. Identitas ditampilkan setelah verifikasi.</p>{errors.code && <p id="code-error" className="mt-2 text-sm text-red-800">{errors.code}</p>}</div><button type="button" disabled={pending || remaining > 0} onClick={() => void requestCode()} className="min-h-11 text-sm font-semibold text-primary disabled:opacity-50">{remaining > 0 ? `Kirim ulang dalam ${remaining} detik` : 'Minta ulang kode demo'}</button></div>}
    {step === 'review' && context && <>
      <div className="rounded-xl bg-muted p-4"><p className="font-semibold">{context.jamaahName}</p><p className="mt-1 text-sm text-muted-foreground">{context.packageName}</p></div>
      <fieldset id="feedback-rating" aria-describedby={errors.rating ? 'rating-error' : undefined}><legend className="mb-3 font-semibold">Bagaimana pengalaman perjalanan Anda?</legend><div className="flex flex-wrap gap-2">{[1, 2, 3, 4, 5].map(value => <label key={value} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 ${rating === value ? 'border-primary bg-accent text-primary' : 'border-border'}`}><input type="radio" name="rating" value={value} aria-label={`${value} bintang`} checked={rating === value} disabled={pending} onChange={() => { setRating(value); clearFieldError('rating'); }} className="accent-primary" /><Star aria-hidden="true" className="size-4" fill={rating === value ? 'currentColor' : 'none'} /><span>{value}</span></label>)}</div>{errors.rating && <p id="rating-error" className="mt-2 text-sm text-red-800">{errors.rating}</p>}</fieldset>
      <div><label htmlFor="feedback-comment" className="font-semibold">Pesan dan kesan</label><textarea id="feedback-comment" rows={5} maxLength={2000} value={comment} disabled={pending} onChange={event => { setComment(event.target.value); clearFieldError('comment'); }} className={field + ' resize-y wrap-anywhere'} aria-invalid={!!errors.comment} aria-describedby={errors.comment ? "comment-help comment-error" : "comment-help"} placeholder="Ceritakan hal yang berkesan dan apa yang bisa kami tingkatkan…" /><p id="comment-help" className="mt-2 text-sm text-muted-foreground">{comment.trim().length}/2000 karakter · minimal 10. Hindari nomor telepon atau data pribadi.</p>{errors.comment && <p id="comment-error" className="mt-2 text-sm text-red-800">{errors.comment}</p>}</div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4"><input type="checkbox" checked={consent} disabled={pending} onChange={event => setConsent(event.target.checked)} className="mt-1 size-5 shrink-0 accent-primary" /><span><span className="font-semibold">Saya mengizinkan cerita ini ditampilkan sebagai testimoni.</span><span className="mt-1 block text-sm text-muted-foreground">Opsional. Nama ditampilkan terbatas; tanpa persetujuan, masukan tetap diterima untuk evaluasi internal.</span></span></label>
    </>}
    <div className="flex flex-wrap items-center gap-4 border-t border-border pt-5"><button type="submit" disabled={!enabled || pending} className={primary}>{pending ? 'Memproses…' : step === 'identify' ? 'Minta Kode Demo' : step === 'verify' ? 'Verifikasi' : 'Kirim Pesan dan Kesan'}</button>{step !== 'identify' && <button type="button" disabled={pending && step === 'review'} onClick={back} className="min-h-11 text-sm font-semibold text-muted-foreground">Ubah invoice</button>}</div>
  </form>;
}

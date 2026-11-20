import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { feedbackPublicApi, FeedbackPublicError } from './feedbackPublicApi';
import { prepareFeedbackAnswers, readFeedbackToken, trimFeedbackText, type FeedbackDraft, type FeedbackErrors, type PublicFeedbackForm, type AnswerField } from './feedbackPublicData';

type View = 'loading' | 'ready' | 'done' | 'error' | 'invalid_token' | 'expired_token' | 'used_token';
const emptyAnswers: FeedbackDraft = { overall_rating: null, staff_rating: null, message: '', suggestion: '', allow_follow_up: null };
const terminal = {
  invalid_token: { title: 'Undangan tidak tersedia', message: 'Gunakan link undangan lengkap yang Anda terima. Anda tidak perlu membuat akun atau memasukkan data pribadi.' },
  expired_token: { title: 'Undangan sudah kedaluwarsa', message: 'Masa berlaku undangan ini sudah berakhir. Silakan hubungi tim melalui kanal layanan yang biasa Anda gunakan.' },
  used_token: { title: 'Undangan sudah digunakan', message: 'Masukan untuk undangan ini sudah tersimpan. Jawaban sebelumnya tidak ditampilkan dan tidak dapat diganti melalui halaman ini.' },
};
function terminalView(code: string): View | null {
  return code === 'invalid_token' || code === 'expired_token' || code === 'used_token' ? code : null;
}

export function GuestFeedbackForm() {
  const location = useLocation();
  const token = readFeedbackToken(location.hash);
  return <InvitationForm key={token ?? 'invalid'} token={token} />;
}

function InvitationForm({ token }: { token: string | null }) {
  const [view, setView] = useState<View>(token ? 'loading' : 'invalid_token');
  const [form, setForm] = useState<PublicFeedbackForm | null>(null);
  const [answers, setAnswers] = useState<FeedbackDraft>(emptyAnswers);
  const [pending, setPending] = useState(false), [error, setError] = useState('');
  const [errors, setErrors] = useState<FeedbackErrors>({}), [retry, setRetry] = useState(0), [cooldown, setCooldown] = useState(0);
  const [errorFocus, setErrorFocus] = useState(0);
  const request = useRef<AbortController | null>(null), submitting = useRef(false), errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController(); request.current = controller;
    void feedbackPublicApi.resolve(token, controller.signal).then(result => {
      if (!controller.signal.aborted) { setForm(result); setView('ready'); }
    }).catch(failure => {
      if (controller.signal.aborted) return;
      const reason = failure as FeedbackPublicError;
      setView(terminalView(reason.code) ?? 'error'); setError(reason.message);
      setCooldown(reason.retryAfter || 0); setErrorFocus(value => value + 1);
    });
    return () => controller.abort();
  }, [token, retry]);
  useEffect(() => { if (errorFocus) errorRef.current?.focus(); }, [errorFocus]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(value => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const change = (name: AnswerField, value: string | number | boolean) => {
    setAnswers(current => ({ ...current, [name]: value }));
    setErrors(current => { const next = { ...current }; delete next[name]; return next; });
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const signal = request.current?.signal;
    if (!token || !form || !signal || signal.aborted || submitting.current || cooldown || view !== 'ready') return;
    const input = prepareFeedbackAnswers(answers, form);
    if (!input.data) {
      setErrors(input.errors); setError('Periksa isian berikut sebelum mengirim.'); setErrorFocus(value => value + 1); return;
    }
    submitting.current = true; setPending(true); setError(''); setErrors({});
    try {
      await feedbackPublicApi.submit(token, input.data, signal);
      if (!signal.aborted) { setAnswers(emptyAnswers); setForm(null); setView('done'); }
    } catch (failure) {
      if (signal.aborted) return;
      const reason = failure as FeedbackPublicError, finalView = terminalView(reason.code);
      if (finalView) { setAnswers(emptyAnswers); setForm(null); setView(finalView); }
      else { setError(reason.message); setErrors(reason.fieldErrors); setCooldown(reason.retryAfter); setErrorFocus(value => value + 1); }
    } finally { submitting.current = false; if (!signal.aborted) setPending(false); }
  };

  if (view === 'loading') return <p role="status" className="py-5 text-sm">Memuat undangan…</p>;
  if (view === 'invalid_token' || view === 'expired_token' || view === 'used_token') return <section className="space-y-3 py-5"><h2 className="text-xl font-semibold">{terminal[view].title}</h2><p className="text-sm text-muted-foreground">{terminal[view].message}</p></section>;
  if (view === 'done') return <section role="status" className="space-y-3 py-5"><h2 className="text-xl font-semibold">Masukan Anda sudah tersimpan</h2><p>Terima kasih atas masukan Anda. Tim kami akan menggunakannya untuk meningkatkan pelayanan.</p><p className="text-sm text-muted-foreground">Masukan bersifat internal dan tidak dipublikasikan sebagai testimoni.</p></section>;
  if (view === 'error') return <div ref={errorRef} tabIndex={-1} role="alert" className="space-y-3 rounded-xl border border-destructive/30 p-4"><h2>Formulir belum dapat dimuat</h2><p className="text-sm wrap-anywhere">{error}</p><Button type="button" disabled={cooldown > 0} className="min-h-11" onClick={() => { setView('loading'); setError(''); setRetry(value => value + 1); }}>{cooldown ? `Coba lagi dalam ${cooldown} detik` : 'Coba Lagi'}</Button></div>;
  if (!form) return null;

  const disabled = pending || cooldown > 0;
  return <form onSubmit={event => void submit(event)} noValidate className="space-y-6" aria-label="Form feedback jamaah">
    <div className="space-y-1 rounded-xl bg-muted p-4 text-sm">
      <p className="font-semibold">{form.service_type === 'visa_only' ? 'Visa Only' : 'Full Package'}</p>
      {form.context.package_name && <p className="wrap-anywhere">{form.context.package_name}</p>}
      {form.context.package_group && <p className="wrap-anywhere">{form.context.package_group}</p>}
      {form.context.departure_date && <p>Keberangkatan: <time dateTime={form.context.departure_date}>{new Date(form.context.departure_date + 'T00:00:00').toLocaleDateString('id-ID')}</time></p>}
    </div>
    <p className="text-sm text-muted-foreground">Dua penilaian, pesan dan kesan, serta pilihan izin dihubungi wajib diisi. Saran perbaikan opsional.</p>
    {(error || Object.keys(errors).length > 0) && <div ref={errorRef} tabIndex={-1} role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-red-800">
      <p className="wrap-anywhere">{error}</p>
      {Object.entries(errors).map(([name, message]) => name === 'non_field_errors' ? <p key={name}>{message}</p> : <Button key={name} type="button" variant="link" className="min-h-11 h-auto w-full justify-start whitespace-normal p-0 text-left text-red-800" onClick={() => document.getElementById('feedback-' + name)?.focus()}>{form.form.fields.find(field => field.name === name)?.label}: {message}</Button>)}
    </div>}
    {form.form.fields.map(field => {
      const id = 'feedback-' + field.name, errorId = id + '-error';
      if (field.type === 'integer') return <fieldset key={field.name} id={id} tabIndex={-1} aria-invalid={!!errors[field.name]} aria-describedby={errors[field.name] ? errorId : undefined}>
        <legend className="mb-3 text-base font-medium wrap-anywhere">{field.label}</legend>
        <div className="flex flex-wrap gap-2">{[1, 2, 3, 4, 5].map(value => <Label key={value} className={`min-h-11 min-w-11 cursor-pointer rounded-xl border px-3 py-2 ${answers[field.name] === value ? 'border-primary bg-accent' : 'border-border'}`}>
          <Input type="radio" name={field.name} value={value} aria-label={`${value} dari 5`} checked={answers[field.name] === value} disabled={disabled} onChange={() => change(field.name, value)} className="size-4 shrink-0 p-0 accent-primary" /><span>{value}</span>
        </Label>)}</div>
        {errors[field.name] && <p id={errorId} className="mt-2 text-sm text-red-800">{errors[field.name]}</p>}
      </fieldset>;
      if (field.type === 'text') return <div key={field.name}>
        <Label htmlFor={id} className="mb-2 text-base">{field.label}</Label>
        <Textarea id={id} rows={field.name === 'message' ? 5 : 3} value={answers[field.name]} disabled={disabled} onChange={event => change(field.name, event.target.value)} aria-required={field.required} aria-invalid={!!errors[field.name]} aria-describedby={`${id}-help${errors[field.name] ? ' ' + errorId : ''}`} className="resize-y text-base! wrap-anywhere" />
        <p id={`${id}-help`} className="mt-2 text-sm text-muted-foreground">{Array.from(trimFeedbackText(answers[field.name])).length}/{field.max_length} karakter. Hindari menulis data pribadi.</p>
        {errors[field.name] && <p id={errorId} className="mt-2 text-sm text-red-800">{errors[field.name]}</p>}
      </div>;
      return <fieldset key={field.name} id={id} tabIndex={-1} aria-invalid={!!errors.allow_follow_up} aria-describedby={`${id}-help${errors.allow_follow_up ? ' ' + errorId : ''}`}>
        <legend className="mb-3 text-base font-medium wrap-anywhere">{field.label}</legend>
        <div className="space-y-2">{[{ value: true, label: 'Ya, boleh dihubungi' }, { value: false, label: 'Tidak, saya tidak bersedia' }].map(option => <Label key={String(option.value)} className="min-h-11 cursor-pointer rounded-xl border border-border p-3">
          <Input type="radio" name={field.name} value={String(option.value)} checked={answers.allow_follow_up === option.value} disabled={disabled} onChange={() => change('allow_follow_up', option.value)} className="size-4 shrink-0 p-0 accent-primary" /><span className="leading-relaxed">{option.label}</span>
        </Label>)}</div>
        <p id={`${id}-help`} className="mt-2 text-sm text-muted-foreground">Pilihan ini hanya memberi izin membahas masukan Anda, bukan izin publikasi.</p>
        {errors.allow_follow_up && <p id={errorId} className="mt-2 text-sm text-red-800">{errors.allow_follow_up}</p>}
      </fieldset>;
    })}
    <Button type="submit" disabled={disabled} className="min-h-11 w-full whitespace-normal">{pending ? 'Menyimpan…' : cooldown ? `Coba lagi dalam ${cooldown} detik` : 'Kirim Pesan dan Kesan'}</Button>
  </form>;
}

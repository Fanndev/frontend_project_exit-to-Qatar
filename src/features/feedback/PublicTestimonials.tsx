import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { feedbackTransport } from './feedbackTransport';
import type { PublicTestimonial } from './feedbackData';
import '../admin-ui/admin-theme.css';

export function PublicTestimonials() {
  const [items, setItems] = useState<PublicTestimonial[] | null>(null), [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const refresh = () => { setError(''); setItems(null); setAttempt(value => value + 1); };
  useEffect(() => {
    const controller = new AbortController();
    feedbackTransport.publicList(controller.signal).then(result => { if (!controller.signal.aborted) setItems(result); }).catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Cerita belum dapat dimuat.'); });
    return () => controller.abort();
  }, [attempt]);
  return <section className="admin-theme bg-background px-6 py-16"><div className="mx-auto max-w-6xl"><p className="text-xs font-semibold uppercase tracking-widest text-primary">Testimoni · Preview Demo</p><h2 className="mt-2 mb-6 text-3xl!">Cerita Perjalanan Mereka</h2>
    {!items && !error && <p role="status">Memuat cerita jamaah…</p>}
    {error && <div role="alert"><p>{error}</p><button type="button" className="mt-3 min-h-11 rounded-lg bg-primary px-4 font-semibold text-white" onClick={() => void refresh()}>Coba Lagi Testimoni</button></div>}
    {items && !items.length && <p>Belum ada cerita yang dipilih untuk ditampilkan.</p>}
    <div className="grid gap-5 md:grid-cols-3">{items?.map(item => <article data-testid="public-testimonial" key={item.id} className="admin-panel min-w-0 p-6"><div aria-label={`${item.rating} dari 5 bintang`} className="mb-4 flex gap-1 text-primary">{[1, 2, 3, 4, 5].map(value => <Star key={value} aria-hidden="true" size={16} fill={value <= item.rating ? 'currentColor' : 'none'} />)}</div><p className="whitespace-pre-wrap text-sm leading-relaxed wrap-anywhere">“{item.comment}”</p><h3 className="mt-5 font-semibold">{item.publicName}</h3><p className="mt-1 text-xs text-muted-foreground">{item.serviceLabel}</p></article>)}</div>
  </div></section>;
}

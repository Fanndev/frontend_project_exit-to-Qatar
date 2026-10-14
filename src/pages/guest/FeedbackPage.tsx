import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { MessageCircleHeart } from 'lucide-react';
import { GuestFeedbackForm } from '../../features/feedback/GuestFeedbackForm';
import '../../features/admin-ui/admin-theme.css';

export default function FeedbackPage() {
  useEffect(() => {
    const referrer = document.createElement('meta');
    referrer.name = 'referrer'; referrer.content = 'no-referrer'; document.head.append(referrer);
    return () => referrer.remove();
  }, []);
  return <div lang="id" className="admin-theme min-h-dvh bg-background px-4 py-6 text-foreground sm:py-10"><main className="mx-auto max-w-xl">
    <Link to="/" className="mb-8 flex! items-center justify-center gap-3"><img src="/images/logo_exit_by_misykat.png" alt="" className="size-10 object-contain" /><span className="font-serif text-xl font-semibold text-primary">Exit By Misykat</span></Link>
    <section className="admin-panel p-5 sm:p-8"><header className="mb-7 space-y-3"><div className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary"><MessageCircleHeart aria-hidden="true" className="size-6" /></div><h1>Bagikan Pesan & Kesan</h1><p className="text-base text-muted-foreground">Bagikan pengalaman layanan Anda agar kami dapat meningkatkan pelayanan. Form ini hanya tersedia melalui undangan khusus.</p></header><GuestFeedbackForm /></section>
    <p className="mt-5 text-center text-sm text-muted-foreground">Masukan digunakan untuk evaluasi internal. Link undangan memberi akses pengisian dan bukan verifikasi identitas.</p>
  </main></div>;
}

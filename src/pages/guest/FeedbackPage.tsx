import { Link } from 'react-router-dom';
import { MessageCircleHeart } from 'lucide-react';
import { GuestFeedbackForm } from '../../features/feedback/GuestFeedbackForm';
import { feedbackPreviewEnabled } from '../../features/feedback/feedbackTransport';
import Footer from '../../components/guest/Footer';
import '../../features/admin-ui/admin-theme.css';

export default function FeedbackPage() {
  return (
    <div className="admin-theme min-h-dvh bg-background text-foreground flex flex-col justify-between">
      <main className="mx-auto max-w-xl px-4 py-6 sm:py-10 w-full flex-1">
        <Link to="/" className="mb-8 flex! items-center justify-center gap-3">
          <img src="/images/logo_exit_by_misykat.png" alt="" className="size-10 object-contain" />
          <span className="font-serif text-xl font-semibold text-primary">Exit By Misykat</span>
        </Link>
        {feedbackPreviewEnabled() && (
          <p className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            DATA DEMO — form contoh; WhatsApp tidak dikirim dan database tidak diubah. Invoice: DEMO-SELESAI-001.
          </p>
        )}
        <section className="admin-panel p-5 sm:p-8">
          <header className="mb-7 space-y-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
              <MessageCircleHeart aria-hidden="true" className="size-6" />
            </div>
            <h1>Bagikan Pesan &amp; Kesan</h1>
            <p className="text-base text-muted-foreground">
              Setiap perjalanan punya cerita. Bagikan pengalaman Anda agar kami dapat terus meningkatkan pelayanan.
            </p>
          </header>
          <GuestFeedbackForm />
        </section>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          Masukan jujur Anda sangat berarti. Testimoni hanya ditampilkan setelah dipilih dan mendapat persetujuan Anda.
        </p>
      </main>
      <Footer className="mt-12" />
    </div>
  );
}

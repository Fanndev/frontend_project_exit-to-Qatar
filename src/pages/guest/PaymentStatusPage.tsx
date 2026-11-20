import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  ArrowRight,
  MessageCircle,
  Home,
  QrCode,
  RefreshCw,
  AlertCircle,
  WifiOff,
  Users,
} from "lucide-react";
import usePaymentStore from "../../stores/paymentStore";
import { useBookingStore } from "../../stores/bookingStore";
import { useSettingsStore } from "../../stores/settingsStore";
import Footer from "../../components/guest/Footer";
import Navbar from "../../components/guest/Navbar";
import { formatMoney } from '../../utils/currency';
import { publicApi } from '../../services/axios';

// ─── Polling Config ───────────────────────────────────────────────────────────
const POLL_INTERVAL_MS = 5_000;  // 5 detik
const MAX_POLL_ATTEMPTS = 36;    // 36 × 5s = 3 menit maksimal

const PaymentStatusPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedPaket, currentInvoice, registrationToken, bookingVersion, resetBooking } = useBookingStore();
  const { getQRISStatus } = usePaymentStore();
  const { settings, fetchSettings } = useSettingsStore();

  const phId = searchParams.get("ph_id");
  const method = searchParams.get("method"); // "transfer" | "cash" | "bayar_di_tempat"
  const invoiceNumber = searchParams.get("invoice");
  const [cashProof, setCashProof] = useState<File | null>(null);
  const [cashProofSending, setCashProofSending] = useState(false);
  const [cashProofSent, setCashProofSent] = useState(false);
  const [cashProofError, setCashProofError] = useState("");
  const [cashPassport, setCashPassport] = useState("");
  const [cashBirthDate, setCashBirthDate] = useState("");
  const hasInvoiceToken = Boolean(registrationToken && currentInvoice?.invoice_number === invoiceNumber);

  const submitCashProof = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!cashProof || !invoiceNumber || cashProofSending) return;
    if (!hasInvoiceToken && (!cashPassport.trim() || !cashBirthDate)) {
      setCashProofError("Isi nomor paspor dan tanggal lahir sesuai pendaftaran.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(cashProof.type) || cashProof.size > 2 * 1024 * 1024) {
      setCashProofError("Bukti harus berupa JPG, PNG, atau WEBP maksimal 2 MB.");
      return;
    }
    setCashProofSending(true);
    setCashProofError("");
    try {
      const body = new FormData();
      body.set("invoice_number", invoiceNumber);
      body.set("photo", cashProof);
      if (!hasInvoiceToken) {
        body.set("passport_number", cashPassport.trim().toUpperCase());
        body.set("date_of_birth", cashBirthDate);
      }
      await publicApi.post("/v1/payment/cash-proof/", body,
        hasInvoiceToken ? { headers: { "X-Registration-Token": registrationToken! } } : undefined);
      setCashProofSent(true);
    } catch {
      setCashProofError("Bukti belum terkirim. Coba lagi atau hubungi admin dengan nomor invoice Anda.");
    } finally { setCashProofSending(false); }
  };

  const [status, setStatus] = useState<"pending" | "success" | "failed" | "expired">("pending");
  const [pollingExhausted, setPollingExhausted] = useState(false);
  const [isManualChecking, setIsManualChecking] = useState(false);
  const [pollCount, setPollCount] = useState(0);
  const [waGroupUrl, setWaGroupUrl] = useState<string>(selectedPaket?.whatsapp_group || "");

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (selectedPaket?.whatsapp_group) {
      setWaGroupUrl(selectedPaket.whatsapp_group);
    }
  }, [selectedPaket]);

  const effectiveWaGroupUrl = waGroupUrl || settings?.WA_GROUP_URL || settings?.DEFAULT_WA_GROUP || "";
  const adminWaNumber = (settings?.COMPANY_WA || settings?.ADMIN_WA || "6287824111114").replace(/\D/g, "");

  // ─── Refs for cleanup ─────────────────────────────────────────────────────
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const attemptsRef = useRef(0);
  const isActiveRef = useRef(true); // Guard untuk komponen sudah unmount
  useEffect(() => { setStatus('pending'); }, [invoiceNumber, phId, bookingVersion]);

  // ─── Core Poll Function ───────────────────────────────────────────────────
  const doPoll = useCallback(async () => {
    if (!isActiveRef.current || !phId) return;

    // Buat AbortController baru untuk request ini
    abortRef.current = new AbortController();

    try {
      const response = await getQRISStatus(Number(phId));

      if (!isActiveRef.current) return; // Komponen sudah unmount saat request jalan

      if (response) {
        const newStatus = response.status;
        setStatus(newStatus);
        attemptsRef.current += 1;
        setPollCount(attemptsRef.current);

        // Hentikan polling jika status sudah final
        if (newStatus === "success" || newStatus === "failed" || newStatus === "expired") {
          return;
        }
      }
    } catch (err: any) {
      if (!isActiveRef.current) return;
      // Jika error karena abort, tidak perlu rekursif lagi
      if (err?.name === "AbortError") return;
      console.error("Status check error", err);
    }

    // Cek apakah sudah mencapai limit
    attemptsRef.current += 1;
    setPollCount(attemptsRef.current);

    if (attemptsRef.current >= MAX_POLL_ATTEMPTS) {
      setPollingExhausted(true);
      return; // ✅ STOP — tidak rekursif lagi
    }

    // Jadwalkan poll berikutnya
    if (isActiveRef.current) {
      timeoutRef.current = setTimeout(doPoll, POLL_INTERVAL_MS);
    }
  }, [phId, getQRISStatus]);

  // ─── Kick-off Polling ─────────────────────────────────────────────────────
  useEffect(() => {
    if (method === "transfer" || method === "cash" || method === "bayar_di_tempat") {
      setStatus("pending");
      return;
    }
    if (!phId) {
      navigate("/jadwal-bus");
      return;
    }

    isActiveRef.current = true;
    attemptsRef.current = 0;
    setPollingExhausted(false);

    // Kick off dengan delay kecil agar DOM mount stabil
    timeoutRef.current = setTimeout(doPoll, 1000);

    return () => {
      // ✅ Cleanup: batalkan timeout dan in-flight request
      isActiveRef.current = false;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [phId, method, navigate, doPoll]);

  // ─── Manual Re-check ──────────────────────────────────────────────────────
  const handleManualCheck = async () => {
    if (!phId || isManualChecking) return;
    setIsManualChecking(true);
    setPollingExhausted(false);
    attemptsRef.current = 0;
    try {
      const response = await getQRISStatus(Number(phId));
      if (response) setStatus(response.status);
    } catch (err) {
      console.error("Manual status check error", err);
    } finally {
      setIsManualChecking(false);
      // Jika masih pending, restart polling dari awal
      if (status === "pending") {
        timeoutRef.current = setTimeout(doPoll, POLL_INTERVAL_MS);
      }
    }
  };

  const handleFinish = () => {
    resetBooking();
    navigate("/");
  };

  // ─── Progress Bar (visual indicator polling) ──────────────────────────────
  const pollProgress = Math.min((pollCount / MAX_POLL_ATTEMPTS) * 100, 100);

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden bg-brand-bg font-sans text-slate-800">
      <Navbar activeKey="jadwal-bus" />
      <header className="bg-brand-primary px-4 pb-16 pt-28 text-center text-white sm:pb-20 sm:pt-32">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Exit By Misykat</p>
        <h1 className="font-serif text-3xl font-bold text-white sm:text-4xl">Status Pendaftaran & Pembayaran</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/80">Pantau pembayaran dan simpan nomor invoice untuk tindak lanjut dengan admin.</p>
      </header>
      <main className="relative z-10 mx-auto -mt-8 w-full max-w-2xl flex-1 px-4 pb-16 text-center sm:px-6">
      {invoiceNumber && <div className="mb-4 rounded-2xl border border-brand-primary/10 bg-white px-5 py-4 text-left shadow-sm">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Nomor invoice</p>
        <p className="mt-1 break-all font-mono text-base font-bold text-brand-primary">{invoiceNumber}</p>
        {hasInvoiceToken && <p className="mt-1 text-xs text-slate-600">Sisa tagihan: {formatMoney(currentInvoice!.remaining_amount, currentInvoice!.currency)}</p>}
      </div>}

      {/* ── PENDING STATE ── */}
      {status === "pending" && (
        <div className="w-full space-y-6 rounded-3xl border border-brand-primary/10 bg-white p-6 shadow-lg sm:p-9">
          <div className="w-24 h-24 rounded-[32px] flex items-center justify-center mx-auto">
            {method === "cash" || method === "bayar_di_tempat" ? (
              <div className="w-24 h-24 rounded-[32px] bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 size={48} />
              </div>
            ) : method === "transfer" ? (
              <div className="w-24 h-24 rounded-[32px] bg-orange-50 text-orange-500 flex items-center justify-center">
                <Clock size={48} />
              </div>
            ) : (
              <div className="w-24 h-24 rounded-[32px] bg-orange-50 text-orange-500 flex items-center justify-center">
                <Loader2 size={48} className="animate-spin" />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="font-serif text-2xl font-bold text-brand-primary">
              {method === "cash" || method === "bayar_di_tempat"
                ? "Pendaftaran Berhasil"
                : method === "transfer"
                ? "Pendaftaran Berhasil"
                : "Menunggu Pembayaran"}
            </h2>
            <p className="text-gray-500 max-w-xs mx-auto text-sm leading-relaxed">
              {method === "cash" || method === "bayar_di_tempat"
                ? `Pilihan tunai dicatat; invoice belum dinyatakan lunas. Silakan bayar ${method === 'cash' ? 'di kantor' : 'di tempat keberangkatan'} dengan menunjukkan nomor invoice.`
                : method === "transfer"
                ? "Bukti transfer Anda telah berhasil dikirim dan sedang diverifikasi oleh admin. Kami akan memberitahu Anda via WhatsApp setelah diverifikasi."
                : "Silakan selesaikan pembayaran di aplikasi mobile banking Anda."}
            </p>
          </div>

          {method === "bayar_di_tempat" && invoiceNumber &&
            <form onSubmit={submitCashProof} className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 text-left text-sm">
              <h3 className="font-bold text-slate-900">Bukti bayar di tempat</h3>
              <p className="text-xs leading-relaxed text-slate-600">Unggah foto bukti hanya setelah membayar kepada petugas. Bukti tetap menunggu verifikasi admin.</p>
              {cashProofSent ? <p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-800">Bukti diterima. Menunggu verifikasi admin.</p> : <>
                {!hasInvoiceToken && <div className="grid gap-3">
                  <label className="grid gap-1 font-semibold">Nomor paspor sesuai pendaftaran
                    <input type="text" autoComplete="off" value={cashPassport} onChange={(event) => setCashPassport(event.target.value)} required className="min-h-11 rounded-xl border border-gray-300 px-3 font-normal" />
                  </label>
                  <label className="grid gap-1 font-semibold">Tanggal lahir
                    <input type="date" value={cashBirthDate} onChange={(event) => setCashBirthDate(event.target.value)} required className="min-h-11 rounded-xl border border-gray-300 px-3 font-normal" />
                  </label>
                </div>}
                <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Foto bukti bayar di tempat" onChange={(event) => setCashProof(event.target.files?.[0] || null)} className="block w-full text-xs" />
                {cashProofError && <p role="alert" className="text-xs text-red-700">{cashProofError}</p>}
                <button type="submit" disabled={!cashProof || cashProofSending} className="min-h-11 w-full rounded-xl bg-[#8B1E3F] px-4 font-bold text-white disabled:opacity-50">{cashProofSending ? "Mengirim…" : "Kirim Foto Bukti"}</button>
              </>}
            </form>}

          {/* Action buttons for manual transfer and cash */}
          {(method === "transfer" || method === "cash" || method === "bayar_di_tempat") && (
            <div className="pt-2 space-y-3 w-full">
              {/* WhatsApp Group Link Button */}
              {effectiveWaGroupUrl && (
                <a
                  href={effectiveWaGroupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-3 w-full bg-[#25D366] hover:bg-[#1fb85e] text-white p-4 rounded-2xl font-bold shadow-lg shadow-green-600/20 active:scale-[0.98] transition-all text-sm group"
                >
                  <Users className="w-5 h-5 text-white shrink-0" />
                  <span className="flex-1 text-center font-extrabold tracking-wide">Gabung Grup WhatsApp</span>
                  <ArrowRight className="w-4 h-4 text-white/80 group-hover:translate-x-1 transition-transform" />
                </a>
              )}

              {/* Konfirmasi via WhatsApp Admin */}
              <a
                href={`https://wa.me/${adminWaNumber}?text=${encodeURIComponent(
                  `Halo Admin, saya sudah menyelesaikan pendaftaran paket dengan nomor invoice ${invoiceNumber || ""}. Mohon bantuan konfirmasinya.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-center gap-2.5 w-full p-4 rounded-2xl font-bold transition-all text-sm ${
                  effectiveWaGroupUrl
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 active:scale-[0.98]"
                    : "bg-[#25D366] text-white shadow-md shadow-green-900/10 hover:bg-[#1fb85e] active:scale-[0.98]"
                }`}
              >
                <MessageCircle size={18} />
                Konfirmasi via WhatsApp
              </a>

              {/* Kembali ke Beranda */}
              <button
                onClick={handleFinish}
                className="flex items-center justify-center gap-2 w-full bg-[#8B1E3F] hover:bg-[#731934] text-white font-bold p-4 rounded-2xl shadow-md shadow-rose-950/10 transition-colors text-sm active:scale-[0.98]"
              >
                <Home size={18} />
                Kembali ke Beranda
              </button>
            </div>
          )}

          {/* Polling progress indicator for QRIS / Gateway */}
          {method !== "transfer" && method !== "cash" && method !== "bayar_di_tempat" && !pollingExhausted && (
            <div className="space-y-2">
              <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-1.5 bg-orange-400 rounded-full transition-all duration-500"
                  style={{ width: `${pollProgress}%` }}
                />
              </div>
              <p className="text-[10px] text-gray-400 font-bold">
                Memeriksa status... ({pollCount}/{MAX_POLL_ATTEMPTS})
              </p>
            </div>
          )}

          {/* ✅ Polling Exhausted — Render Manual Check Button */}
          {pollingExhausted && (
            <div className="bg-amber-50 border border-amber-100 rounded-[24px] p-5 space-y-4 animate-in fade-in duration-300">
              <div className="flex items-center justify-center gap-2 text-amber-600">
                <WifiOff size={18} />
                <p className="text-sm font-bold">Batas pemeriksaan otomatis tercapai</p>
              </div>
              <p className="text-xs text-amber-700/80 leading-relaxed">
                Status pembayaran belum dikonfirmasi setelah 3 menit. Klik tombol di bawah untuk memperbarui secara manual.
              </p>
              <button
                onClick={handleManualCheck}
                disabled={isManualChecking}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                {isManualChecking ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <>
                    <RefreshCw size={18} />
                    Cek Status Pembayaran
                  </>
                )}
              </button>
            </div>
          )}

          {/* Contact Admin fallback for gateway */}
          {method !== "transfer" && method !== "cash" && method !== "bayar_di_tempat" && (
            <a
              href={`https://wa.me/${adminWaNumber}?text=${encodeURIComponent(`Halo Admin, saya ingin menanyakan status pembayaran invoice ${invoiceNumber || ""}.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 text-sm text-gray-400 font-bold hover:text-[#25D366] transition-colors"
            >
              <MessageCircle size={16} />
              Sudah bayar tapi status belum berubah?
            </a>
          )}
        </div>
      )}

      {/* ── SUCCESS STATE ── */}
      {status === "success" && (
        <div className="w-full space-y-6 rounded-3xl border border-brand-primary/10 bg-white p-6 shadow-lg sm:p-9">
          <div className="w-24 h-24 rounded-[32px] bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto">
            <CheckCircle2 size={48} />
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-2xl font-bold text-brand-primary">Pembayaran Berhasil!</h2>
            <p className="text-gray-500 max-w-xs mx-auto text-sm">
              Selamat! Pembayaran Anda telah kami terima. Detail keberangkatan dan tiket QR telah dikirim ke WhatsApp Anda.
            </p>
          </div>

          <div className="pt-4 space-y-3 w-full">
            {/* WhatsApp Group Link */}
            {effectiveWaGroupUrl && (
              <a
                href={effectiveWaGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 w-full bg-[#25D366] hover:bg-[#1fb85e] text-white p-4 rounded-2xl font-bold shadow-lg shadow-green-600/20 active:scale-[0.98] transition-all text-sm group"
              >
                <Users className="w-5 h-5 text-white shrink-0" />
                <span className="flex-1 text-center font-extrabold tracking-wide">Gabung Grup WhatsApp</span>
                <ArrowRight className="w-4 h-4 text-white/80 group-hover:translate-x-1 transition-transform" />
              </a>
            )}

            {/* QR check-in hanya aktif jika sudah fully paid — diarahkan ke CheckInPage  */}
            <Link
              to="/check-in"
              className="flex items-center justify-between w-full bg-[#8B1E3F] text-white p-4 rounded-2xl font-bold shadow-xl shadow-rose-900/10 transition-all hover:bg-[#7a1835] active:scale-[0.98]"
            >
              <div className="flex items-center gap-3">
                <QrCode size={20} />
                <span>Lihat Tiket QR</span>
              </div>
              <ArrowRight size={20} />
            </Link>

            <button
              onClick={handleFinish}
              className="flex items-center justify-center gap-2 w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold p-4 rounded-2xl transition-colors text-sm"
            >
              <Home size={18} />
              Kembali ke Beranda
            </button>
          </div>
        </div>
      )}

      {/* ── FAILED STATE ── */}
      {status === "failed" && (
        <div className="w-full space-y-6 rounded-3xl border border-brand-primary/10 bg-white p-6 shadow-lg sm:p-9">
          <div className="w-24 h-24 rounded-[32px] bg-red-50 text-red-500 flex items-center justify-center mx-auto">
            <XCircle size={48} />
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-2xl font-bold text-brand-primary">Pembayaran Gagal</h2>
            <p className="text-gray-500 max-w-xs mx-auto text-sm">
              Maaf, terjadi kendala saat memproses pembayaran Anda. Silakan hubungi admin kami.
            </p>
          </div>
          <div className="pt-2 space-y-3 w-full">
            <a
              href={`https://wa.me/${adminWaNumber}?text=${encodeURIComponent(`Halo Admin, pembayaran invoice ${invoiceNumber || ""} saya mengalami kegagalan. Mohon bantuannya.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 w-full bg-[#25D366] text-white p-5 rounded-[28px] font-bold shadow-xl shadow-green-900/10 transition-all hover:bg-[#1fb85e] active:scale-[0.98]"
            >
              <MessageCircle size={20} />
              Hubungi WhatsApp Admin
            </a>
            <button
              onClick={() => navigate("/jadwal-bus")}
              className="flex items-center justify-center gap-2 w-full text-gray-400 font-bold py-4 hover:text-[#111] transition-colors"
            >
              <Home size={18} />
              Kembali ke Jadwal Bus
            </button>
          </div>
        </div>
      )}

      {/* ── EXPIRED STATE ── */}
      {status === "expired" && (
        <div className="w-full space-y-6 rounded-3xl border border-brand-primary/10 bg-white p-6 shadow-lg sm:p-9">
          <div className="w-24 h-24 rounded-[32px] bg-gray-50 text-gray-400 flex items-center justify-center mx-auto">
            <AlertCircle size={48} />
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-2xl font-bold text-brand-primary">Sesi Pembayaran Kedaluwarsa</h2>
            <p className="text-gray-500 max-w-xs mx-auto text-sm">
              Waktu pembayaran habis. Silakan mulai ulang proses pembayaran dengan menggunakan nomor invoice yang sama.
            </p>
          </div>
          <div className="pt-2 space-y-3 w-full">
            <a
              href={`https://wa.me/${adminWaNumber}?text=${encodeURIComponent(`Halo Admin, sesi pembayaran invoice ${invoiceNumber || ""} saya kedaluwarsa. Mohon bantuannya.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 w-full bg-[#25D366] text-white p-5 rounded-[28px] font-bold shadow-xl shadow-green-900/10"
            >
              <MessageCircle size={20} />
              Hubungi WhatsApp Admin
            </a>
            <button
              onClick={() => navigate("/")}
              className="flex items-center justify-center gap-2 w-full text-gray-400 font-bold py-4 hover:text-[#111] transition-colors"
            >
              <Home size={18} />
              Kembali ke Beranda
            </button>
          </div>
        </div>
      )}

      </main>
      <Footer />
    </div>
  );
};

export default PaymentStatusPage;

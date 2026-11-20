import { useEffect, useState } from "react";
import { useAuthStore } from "../../../stores/authStore";
import { useShallow } from "zustand/shallow";
import { useNavigate, Link } from "react-router-dom";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  Bus,
  FileCheck2,
  ArrowLeft,
  HelpCircle,
} from "lucide-react";
import "../../../features/admin-ui/admin-theme.css";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();

  const { login, isLoading } = useAuthStore(
    useShallow((state) => ({
      login: state.login,
      isLoading: state.isLoading,
    })),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;
    await login({ username: username.trim(), password }).then((res) => {
      if (res) navigate("/admin/dashboard");
    });
  };

  const { checkCredential } = useAuthStore(
    useShallow((state) => ({
      checkCredential: state.checkCredential,
    })),
  );

  useEffect(() => {
    checkCredential().then(() => {
      if (!useAuthStore.getState().isError) navigate("/admin/dashboard");
    });
  }, [checkCredential, navigate]);

  return (
    <div className="admin-theme min-h-screen flex flex-col lg:flex-row bg-[#FAF8F5] selection:bg-brand-primary selection:text-white">
      {/* ═════════════════════════════════════════════════════════════════
          LEFT PANEL: Executive Showcase & Brand Atmosphere (Desktop)
      ═════════════════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex lg:w-[48%] xl:w-[52%] relative overflow-hidden flex-col justify-between p-10 xl:p-14 text-white bg-gradient-to-br from-[#38081a] via-[#4D0021] to-[#730031]">
        {/* Ambient Qatar Backdrop */}
        <img
          src="/images/qatar_city.webp"
          alt="Doha Qatar Skyline"
          className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-25 select-none pointer-events-none"
        />
        {/* Subtle Decorative Glows */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#D4AF37]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-brand-primary/40 rounded-full blur-3xl pointer-events-none" />

        {/* Top Branding */}
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-3 transition-opacity hover:opacity-90">
            <img
              src="/images/Logo_Website-ExitByMisykat-Light.png"
              alt="Exit By Misykat"
              className="h-9 w-auto object-contain"
            />
          </Link>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 text-amber-200 border border-white/15 backdrop-blur-md shadow-xs">
            Portal Petugas
          </span>
        </div>

        {/* Center Content */}
        <div className="relative z-10 my-auto py-10 space-y-7 max-w-xl">
          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300/90 block">
              Admin &amp; Operational Workspace
            </span>
            <h1 className="font-serif text-3xl xl:text-4xl font-bold leading-tight text-white tracking-tight">
              Sistem Manajemen Perjalanan &amp; Kendali Jamaah
            </h1>
            <p className="text-sm xl:text-base text-white/80 leading-relaxed font-normal">
              Akses internal untuk mengelola verifikasi berkas paspor, penjadwalan bus keberangkatan,
              alokasi kursi, serta rekonsiliasi pembayaran jemaah Exit to Qatar secara tersentralisasi.
            </p>
          </div>

          {/* Feature Highlights Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-1.5 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-amber-400/20 text-amber-300 flex items-center justify-center">
                <Bus size={18} />
              </div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Logistik &amp; Armada Bus
              </h4>
              <p className="text-xs text-white/70 leading-relaxed">
                Kapasitas kursi otomatis, pembuatan manifest, dan pelacakan keberangkatan bus.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-1.5 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-emerald-400/20 text-emerald-300 flex items-center justify-center">
                <FileCheck2 size={18} />
              </div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Verifikasi Dokumen &amp; Visa
              </h4>
              <p className="text-xs text-white/70 leading-relaxed">
                Persetujuan dokumen paspor, izin exit, dan countdown izin tinggal 90 hari.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Trust & Security Banner */}
        <div className="relative z-10 pt-6 border-t border-white/15 flex items-center justify-between text-xs text-white/70">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-amber-300" />
            <span>Koneksi Aman TLS 1.3 · Akses Terotorisasi</span>
          </div>
          <span className="font-mono text-[11px] text-white/50">v1.2 Secure Edition</span>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════
          RIGHT PANEL: Login Form
      ═════════════════════════════════════════════════════════════════ */}
      <div className="w-full lg:w-[52%] xl:w-[48%] flex flex-col justify-between items-center p-6 sm:p-10 md:p-14 lg:p-12 xl:p-16 relative">
        {/* Mobile Header (Hanya tampil di layar kecil) */}
        <div className="w-full max-w-md lg:hidden flex items-center justify-between pb-6 mb-2 border-b border-slate-200">
          <Link to="/" className="inline-flex items-center gap-2">
            <img
              src="/images/logo_exit_by_misykat.png"
              alt="Exit By Misykat"
              className="h-8 w-auto object-contain"
            />
            <span className="font-serif font-bold text-slate-900 text-sm">Exit By Misykat</span>
          </Link>
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-primary bg-brand-primary/10 px-2.5 py-1 rounded-full border border-brand-primary/20">
            Admin Portal
          </span>
        </div>

        {/* Center Container */}
        <div className="w-full max-w-md my-auto space-y-7">
          {/* Card Form */}
          <div className="bg-white rounded-3xl p-7 sm:p-9 border border-slate-200/90 shadow-[0_16px_40px_rgba(77,0,33,0.06)] space-y-6">
            {/* Header Form */}
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-[10px] font-bold uppercase tracking-widest">
                <Lock size={12} />
                <span>Portal Masuk Petugas</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Selamat Datang Kembali
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed font-normal">
                Silakan masukkan kredensial resmi Anda untuk mengakses dashboard manajemen jemaah.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="username"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                >
                  Username Akun
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400 pointer-events-none">
                    <User size={18} />
                  </span>
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username petugas"
                    required
                    autoComplete="username"
                    className="w-full pl-11 pr-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:bg-white focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                  >
                    Kata Sandi
                  </label>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400 pointer-events-none">
                    <Lock size={18} />
                  </span>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    required
                    autoComplete="current-password"
                    className="w-full pl-11 pr-12 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:bg-white focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-brand-primary transition-colors cursor-pointer bg-transparent border-0"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-3.5 px-4 bg-gradient-to-r from-brand-primary via-[#730031] to-[#4D0021] hover:brightness-110 active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-xs hover:shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 size={16} className="animate-spin text-amber-200" />
                    <span>Memverifikasi Kredensial...</span>
                  </span>
                ) : (
                  <>
                    <span>Masuk ke Dashboard</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Hint Security */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-500" />
                Sesi aman terdaftar
              </span>
              <span>Hak akses: Staff &amp; Admin</span>
            </div>
          </div>

          {/* Navigation Links di bawah Card */}
          <div className="flex items-center justify-between text-xs text-slate-500 px-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-brand-primary font-medium transition-colors"
            >
              <ArrowLeft size={14} />
              <span>Kembali ke Beranda</span>
            </Link>
            <span className="text-slate-400">
              Lupa sandi? Hubungi Super Admin
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="w-full max-w-md pt-6 text-center text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} Exit By Misykat. Seluruh hak cipta dilindungi.</p>
        </div>
      </div>
    </div>
  );
}

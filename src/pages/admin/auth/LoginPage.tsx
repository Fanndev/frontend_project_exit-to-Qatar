import { useState } from "react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Tambahkan logika autentikasi di sini
    await new Promise((r) => setTimeout(r, 1500));
    setIsLoading(false);
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12 bg-cover bg-center bg-[url('/images/qatar_city.webp')]">
      {/* Overlay */}
      <div className="absolute inset-0 bg-[#252525]/75" />

      {/* Card */}
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl px-8 py-10">
        {/* Brand */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-xl bg-[#F5EFE6] border border-[#C9A84C]/30 flex items-center justify-center mb-4">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <path
                d="M14 2L2 8v12l12 6 12-6V8L14 2z"
                fill="#8D1B3D"
                stroke="#C9A84C"
                strokeWidth="1.5"
              />
              <path
                d="M14 2v24M2 8l12 6 12-6"
                stroke="#C9A84C"
                strokeWidth="1"
                opacity="0.7"
              />
            </svg>
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#5C0F26] tracking-tight">
            Login Admin
          </h1>
          <p className="text-sm text-[#7A5A62] mt-1">Selamat datang kembali</p>
        </div>

        {/* Divider */}
        <div
          className="h-px mb-8 opacity-40"
          style={{
            background:
              "linear-gradient(to right, transparent, #C9A84C, #8D1B3D, #C9A84C, transparent)",
          }}
        />

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Username */}
          <div className="space-y-1.5">
            <label
              htmlFor="username"
              className="block text-xs font-semibold text-[#5C0F26] uppercase tracking-widest"
            >
              Username
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center text-[#8D1B3D]/60 pointer-events-none">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </span>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username"
                required
                autoComplete="username"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FDFAF7] border border-[#E8DDD0] rounded-lg text-sm text-[#2B1014] placeholder-[#A08090] outline-none transition focus:border-[#8D1B3D] focus:ring-2 focus:ring-[#8D1B3D]/15"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-[#5C0F26] uppercase tracking-widest"
            >
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center text-[#8D1B3D]/60 pointer-events-none">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                required
                autoComplete="current-password"
                className="w-full pl-10 pr-11 py-2.5 bg-[#FDFAF7] border border-[#E8DDD0] rounded-lg text-sm text-[#2B1014] placeholder-[#A08090] outline-none transition focus:border-[#8D1B3D] focus:ring-2 focus:ring-[#8D1B3D]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                className="absolute inset-y-0 right-3 flex items-center text-[#8D1B3D] hover:text-[#5C0F26] transitio bg-transparent shadow-none "
              >
                {showPassword ? (
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22" />
                  </svg>
                ) : (
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Forgot Password */}
          <div className="flex justify-end">
            <a
              href="#"
              className="text-xs font-medium text-[#8D1B3D] hover:text-[#C9A84C] transition"
            >
              Lupa password?
            </a>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-[#8D1B3D] hover:bg-[#5C0F26] disabled:opacity-70 disabled:cursor-not-allowed text-white text-sm font-bold tracking-widest uppercase rounded-lg transition hover:-translate-y-px active:translate-y-0 shadow-lg shadow-[#8D1B3D]/30"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg
                  className="animate-spin w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="3"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z"
                  />
                </svg>
                Memproses...
              </span>
            ) : (
              "Masuk"
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-xs text-[#A08090] mt-8">
          &copy; {new Date().getFullYear()} Exit To Qatar. Hak cipta dilindungi.
        </p>
      </div>
    </div>
  );
}

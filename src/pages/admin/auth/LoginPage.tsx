import { useEffect, useState } from "react";
import { useAuthStore } from "../../../stores/authStore";
import { useShallow } from "zustand/shallow";
import { useNavigate } from "react-router-dom";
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
    await login({ username, password }).then((res) => {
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
  }, []);

  return (
    <div className="admin-theme admin-login min-h-dvh flex items-center justify-center px-5 py-10">
      {/* Card */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-[0_12px_48px_#5110290a] px-6 py-9 sm:px-9 border border-border">
        {/* Brand */}
        <div className="flex flex-col items-center mb-8 text-center">
          <img src="/images/logo_exit_by_misykat.png" width="64" height="64" alt="Exit By Misykat" className="size-16 object-contain mb-4" />
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-primary mb-2">Admin Workspace</p>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            Selamat datang kembali
          </h1>
          <p className="text-sm text-muted-foreground mt-2">Masuk untuk mengelola perjalanan jamaah.</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Username */}
          <div className="space-y-2">
            <label
              htmlFor="username"
              className="block text-xs font-medium text-foreground"
            >
              Username
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-4 flex items-center text-gray-400 pointer-events-none">
                <svg
                  width="18"
                  height="18"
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
                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 outline-none transition-all focus:border-[#8D1B3D] focus:ring-4 focus:ring-[#8D1B3D]/10 focus:bg-white font-medium"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label
              htmlFor="password"
              className="block text-xs font-medium text-foreground"
            >
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-4 flex items-center text-gray-400 pointer-events-none">
                <svg
                  width="18"
                  height="18"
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
                className="w-full pl-11 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 outline-none transition-all focus:border-[#8D1B3D] focus:ring-4 focus:ring-[#8D1B3D]/10 focus:bg-white font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                className="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center rounded-xl text-muted-foreground hover:text-primary transition-colors bg-transparent hover:bg-transparent shadow-none border-none"
              >
                {showPassword ? (
                  <svg
                    width="18"
                    height="18"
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
                    width="18"
                    height="18"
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

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-11 mt-2 py-3 bg-primary hover:bg-[#6b1530] disabled:opacity-70 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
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
              "Masuk ke Dashboard"
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-8">
          &copy; {new Date().getFullYear()} Exit By Misykat
        </p>
      </div>
    </div>
  );
}

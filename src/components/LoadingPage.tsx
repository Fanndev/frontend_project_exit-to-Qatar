export default function LoadingPage() {
  return (
    <div className="min-h-screen bg-[#5C0F26] flex flex-col items-center justify-center gap-6">
      {/* Logo */}
      <img
        src="/images/qatar_flag.webp"
        className="h-15 border-gray-400 border"
      />

      {/* Spinner */}
      <svg
        className="animate-spin w-8 h-8 text-[#C9A84C]"
        viewBox="0 0 24 24"
        fill="none"
      >
        <circle
          className="opacity-20"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          className="opacity-90"
          fill="currentColor"
          d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4z"
        />
      </svg>

      {/* Text */}
      <p className="text-[#F5EFE6]/60 text-sm tracking-widest uppercase">
        Memuat...
      </p>
    </div>
  );
}

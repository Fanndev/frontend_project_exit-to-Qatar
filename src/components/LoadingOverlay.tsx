import { useLoadingStore } from "../stores/loadingStore";

export default function LoadingOverlay() {
  const isGlobalLoading = useLoadingStore((state) => state.isGlobalLoading);

  if (!isGlobalLoading) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#5C0F26]/60 backdrop-blur-[2px] transition-all duration-300">
      <div className="bg-white/10 p-8 rounded-3xl border border-white/20 shadow-2xl flex flex-col items-center gap-6">
        {/* Animated Gold Spinner */}
        <div className="relative">
          <svg
            className="animate-spin w-16 h-16 text-[#C9A84C]"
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
          {/* Static center dot */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-2 h-2 bg-[#C9A84C] rounded-full animate-pulse" />
          </div>
        </div>

        <div className="text-center">
          <p className="text-white font-bold text-lg tracking-wider uppercase mb-1">
            Sedang Memproses
          </p>
          <div className="flex justify-center gap-1">
            <span className="w-1.5 h-1.5 bg-[#C9A84C] rounded-full animate-bounce [animation-delay:-0.3s]" />
            <span className="w-1.5 h-1.5 bg-[#C9A84C] rounded-full animate-bounce [animation-delay:-0.15s]" />
            <span className="w-1.5 h-1.5 bg-[#C9A84C] rounded-full animate-bounce" />
          </div>
        </div>
      </div>
    </div>
  );
}

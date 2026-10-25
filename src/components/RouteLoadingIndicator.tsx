import React from "react";

export default function RouteLoadingIndicator() {
  return (
    <div className="fixed inset-0 z-[99999] pointer-events-none flex flex-col">
      {/* Sleek Top Loading Bar */}
      <div className="h-[3px] w-full bg-transparent overflow-hidden">
        <div className="h-full w-full bg-gradient-to-r from-brand-gradient-top via-brand-gold to-brand-primary animate-pulse origin-left duration-700" />
      </div>

      {/* Subtle, Non-blocking Glass Spinner for longer transitions */}
      <div className="flex-1 flex items-center justify-center bg-white/40 backdrop-blur-[2px] transition-opacity duration-200">
        <div className="bg-white/95 px-5 py-3 rounded-2xl shadow-xl border border-gray-200/80 flex items-center gap-3">
          <div className="w-5 h-5 rounded-full border-2 border-brand-primary/20 border-t-brand-primary animate-spin" />
          <span className="text-xs font-semibold text-brand-primary tracking-wide">
            Memuat halaman...
          </span>
        </div>
      </div>
    </div>
  );
}

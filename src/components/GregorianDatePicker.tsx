import React, { useRef } from "react";
import { CalendarDays, ChevronDown, X } from "lucide-react";
import { formatDate } from "../utils/formatDate";

interface GregorianDatePickerProps {
  value: string; // Format: YYYY-MM-DD
  onChange: (val: string) => void;
  className?: string;
  borderColorClass?: string;
  placeholder?: string;
}

export default function GregorianDatePicker({
  value,
  onChange,
  className = "",
  borderColorClass,
  placeholder = "Pilih tanggal keberangkatan...",
}: GregorianDatePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleOpenPicker = () => {
    const el = inputRef.current;
    if (el) {
      try {
        if (typeof el.showPicker === "function") {
          el.showPicker();
          return;
        }
      } catch {
        // Fallback to focus if showPicker fails
      }
      try {
        el.focus();
      } catch {}
    }
  };

  const formattedLabel = React.useMemo(() => {
    if (!value) return "";
    try {
      return formatDate(value, "long");
    } catch {
      return value;
    }
  }, [value]);

  const borderStyles =
    borderColorClass ||
    "border-slate-200 hover:border-slate-300 focus-within:border-[#8A1538] focus-within:ring-2 focus-within:ring-[#8A1538]/10";

  return (
    <div
      onClick={handleOpenPicker}
      className={`relative flex items-center w-full h-10 bg-white border rounded-xl shadow-xs transition-all group select-none cursor-pointer ${borderStyles} ${className}`}
    >
      {/* Calendar Icon on the left */}
      <div
        className="pl-3.5 pr-2.5 text-slate-400 group-hover:text-[#8A1538] transition-colors shrink-0 flex items-center justify-center pointer-events-none"
        aria-hidden="true"
      >
        <CalendarDays className="w-4 h-4 text-slate-400 group-hover:text-[#8A1538] transition-colors" />
      </div>

      {/* Formatted Date Display or Placeholder */}
      <div className="flex-1 min-w-0 pr-2 pointer-events-none">
        {value ? (
          <span className="text-sm font-semibold text-slate-800 truncate block">
            {formattedLabel}
          </span>
        ) : (
          <span className="text-sm font-normal text-slate-400 truncate block">
            {placeholder}
          </span>
        )}
      </div>

      {/* Clear Button (z-10 to sit above input) OR Chevron indicator */}
      <div className="pr-3 flex items-center gap-1.5 shrink-0 z-10">
        {value ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Hapus tanggal"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors pointer-events-none" />
        )}
      </div>

      {/* Transparent Native Date Input overlaying the container */}
      <input
        ref={inputRef}
        type="date"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          e.stopPropagation();
          handleOpenPicker();
        }}
        aria-label={placeholder}
        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-0"
      />
    </div>
  );
}

import React, { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";

interface TemplateSectionProps {
  label: string;
  description: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  placeholders: string[];
  rows?: number;
  badge?: string;
  badgeColor?: string;
  actionButton?: React.ReactNode;
}

export const TemplateSection: React.FC<TemplateSectionProps> = ({
  label,
  description,
  name,
  value,
  onChange,
  placeholders,
  rows = 7,
  badge,
  badgeColor = "bg-blue-100 text-blue-700",
  actionButton,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-sm bg-white hover:border-[#8B1E3F]/40 transition-all duration-200">
      <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between px-6 py-4 bg-gray-50/50 hover:bg-gray-100/70 transition-colors gap-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex-1 flex items-center justify-between text-left font-sans cursor-pointer bg-transparent border-0 p-0"
        >
          <div className="flex items-center gap-3">
            {badge && (
              <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider shrink-0 ${badgeColor}`}>
                {badge}
              </span>
            )}
            <div>
              <p className="text-sm font-black text-gray-800 tracking-tight">{label}</p>
              <p className="text-xs text-gray-500 font-medium mt-0.5">{description}</p>
            </div>
          </div>
          {open ? (
            <ChevronUp size={18} className="text-gray-500 shrink-0 ml-2" />
          ) : (
            <ChevronDown size={18} className="text-gray-500 shrink-0 ml-2" />
          )}
        </button>
        {actionButton && (
          <div className="shrink-0 flex items-center" onClick={(e) => e.stopPropagation()}>
            {actionButton}
          </div>
        )}
      </div>

      {open && (
        <div className="px-6 pb-6 pt-4 bg-white border-t border-gray-100 font-sans">
          <textarea
            name={name}
            value={value}
            onChange={onChange}
            rows={rows}
            className="w-full p-4 rounded-xl border border-gray-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 focus:border-[#8B1E3F] transition-all bg-gray-50/20 text-gray-800 leading-relaxed resize-y"
          />
          <div className="flex gap-2 items-start mt-3 text-[10px] text-gray-500 bg-gray-50 p-3 rounded-xl border border-gray-100">
            <Info size={14} className="shrink-0 text-[#8B1E3F] mt-0.5" />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-gray-600">Salin placeholder berikut ke dalam template jika dibutuhkan:</span>
              {placeholders.map((p) => (
                <code
                  key={p}
                  className="bg-white px-2 py-0.5 rounded border border-gray-200 text-gray-700 font-black text-[10px]"
                >
                  {`{{${p}}}`}
                </code>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

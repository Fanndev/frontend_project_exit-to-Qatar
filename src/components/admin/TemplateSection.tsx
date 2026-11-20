import React, { useRef, useState } from "react";
import { ChevronDown, ChevronUp, Info, Eye, EyeOff, AlertTriangle, Plus, Sparkles } from "lucide-react";
import { company } from "../../config/company";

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
  isGlobalInfo?: boolean;
}

const PLACEHOLDER_LABELS: Record<string, string> = {
  name: "Nama Jamaah",
  package_name: "Nama Paket",
  departure_date: "Tanggal Keberangkatan",
  itinerary: "Rincian Itinerary",
  invoice_number: "No. Invoice",
  total_amount: "Total Tagihan",
  dp_amount: "Nominal DP",
  remaining_amount: "Sisa Tagihan",
  amount: "Nominal Bayar",
  bus_name: "Nama Bus",
  seat_number: "No. Kursi",
  whatsapp_group: "Link WA Grup",
  visa_expiry_date: "Kedaluwarsa Visa",
  days_remaining: "Sisa Hari Visa",
  company_wa: "WA Admin",
  reason: "Alasan",
};

const SAMPLE_DATA: Record<string, string> = {
  name: "Ahmad",
  package_name: "Exit Jumat, 11 September 2026",
  departure_date: "11-09-2026",
  itinerary: "Hari 1: Kumpul di Bandara\nHari 2: Tiba di Jeddah & City Tour",
  invoice_number: "INV-2026-001",
  total_amount: "Rp 15.000.000",
  dp_amount: "Rp 5.000.000",
  remaining_amount: "Rp 10.000.000",
  amount: "Rp 5.000.000",
  bus_name: "Bus 1",
  seat_number: "12",
  whatsapp_group: "https://chat.whatsapp.com/sample",
  visa_expiry_date: "31-12-2026",
  days_remaining: "30",
  company_wa: company.whatsappNumber,
  reason: "Dokumen belum lengkap",
};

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
  isGlobalInfo = true,
}) => {
  const [open, setOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const textLength = value ? value.length : 0;
  const isOverLimit = textLength > 1000;

  // Find unknown placeholders in {{...}}
  const foundPlaceholders = Array.from(value.matchAll(/\{\{([^}]+)\}\}/g)).map((m) => m[1]);
  const unknownPlaceholders = foundPlaceholders.filter((p) => !placeholders.includes(p));

  // Required itinerary validation for departure itinerary template
  const isItineraryMissing =
    name === "WA_TEMPLATE_DEPARTURE_ITINERARY" && !value.includes("{{itinerary}}");

  const handleInsertPlaceholder = (token: string) => {
    const textarea = textareaRef.current;
    const insertion = `{{${token}}}`;
    if (!textarea) {
      const syntheticEvent = {
        target: { name, value: (value || "") + insertion },
      } as React.ChangeEvent<HTMLTextAreaElement>;
      onChange(syntheticEvent);
      return;
    }
    const start = textarea.selectionStart ?? value.length;
    const end = textarea.selectionEnd ?? value.length;
    const nextValue = value.substring(0, start) + insertion + value.substring(end);
    const syntheticEvent = {
      target: { name, value: nextValue },
    } as React.ChangeEvent<HTMLTextAreaElement>;
    onChange(syntheticEvent);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + insertion.length, start + insertion.length);
    }, 0);
  };

  const renderPreviewText = () => {
    if (!value) return "Belum ada template...";
    let text = value;
    for (const [key, sample] of Object.entries(SAMPLE_DATA)) {
      text = text.replaceAll(`{{${key}}}`, sample);
      text = text.replaceAll(`{${key}}`, sample);
    }
    return text;
  };

  return (
    <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-xs bg-white hover:border-[#8B1E3F]/40 transition-all duration-200">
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
              <p className="text-sm font-bold text-gray-800 tracking-tight">{label}</p>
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
        <div className="px-6 pb-6 pt-4 bg-white border-t border-gray-100 font-sans space-y-3.5">
          {/* Header notice: Global Template vs Package Itinerary */}
          {isGlobalInfo && (
            <div className="flex gap-2 items-start text-[11px] text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
              <Info size={14} className="shrink-0 text-[#8B1E3F] mt-0.5" />
              <div>
                <span className="font-semibold text-slate-800">
                  Data otomatis akan diganti sistem dengan data jamaah atau paket saat pesan dikirim.
                </span>
                <p className="mt-0.5 text-slate-500">
                  Template ini bersifat <strong>GLOBAL</strong> dan memengaruhi seluruh paket yang menggunakan pesan ini. Rincian itinerary diisi khusus untuk masing-masing paket.
                </p>
              </div>
            </div>
          )}

          {/* Validation alerts */}
          {isOverLimit && (
            <div role="alert" className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              <AlertTriangle size={14} className="shrink-0" />
              Template melebihi batas maksimal 1000 karakter ({textLength}/1000).
            </div>
          )}

          {unknownPlaceholders.length > 0 && (
            <div role="alert" className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
              <AlertTriangle size={14} className="shrink-0" />
              Placeholder tidak didukung server: {unknownPlaceholders.map((u) => `{{${u}}}`).join(", ")}. Gunakan tombol sisipkan resmi di bawah.
            </div>
          )}

          {isItineraryMissing && (
            <div role="alert" className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
              <AlertTriangle size={14} className="shrink-0" />
              Template itinerary wajib memuat <code className="bg-white px-1.5 py-0.5 rounded border border-amber-300 font-bold font-mono">{"{{itinerary}}"}</code>.
            </div>
          )}

          {/* Textarea */}
          <div className="relative">
            <textarea
              ref={textareaRef}
              name={name}
              value={value}
              onChange={onChange}
              rows={rows}
              className={`w-full p-4 rounded-xl border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 focus:border-[#8B1E3F] transition-all bg-gray-50/20 text-gray-800 leading-relaxed resize-y ${
                isOverLimit ? "border-red-400 bg-red-50/10" : "border-gray-200"
              }`}
            />
            <div className="flex items-center justify-between mt-1 px-1">
              <span className="text-[10px] text-gray-400">
                Maksimal 1000 karakter per template.
              </span>
              <span className={`text-[11px] font-bold ${isOverLimit ? "text-red-600" : "text-gray-500"}`}>
                {textLength} / 1000 karakter
              </span>
            </div>
          </div>

          {/* Token Insertion Toolbar (No manual typing of braces required) */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-bold text-gray-700 block">
              Klik tombol untuk menyisipkan data otomatis ke posisi kursor:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {placeholders.map((p) => {
                const friendlyLabel = PLACEHOLDER_LABELS[p] || p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleInsertPlaceholder(p)}
                    className="inline-flex items-center gap-1 bg-white hover:bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 text-[11px] font-medium transition-all shadow-2xs hover:border-[#8B1E3F]/40 cursor-pointer active:scale-95"
                    title={`Sisipkan {{${p}}}`}
                  >
                    <Plus size={12} className="text-[#8B1E3F]" />
                    <span>{friendlyLabel}</span>
                    <code className="text-[10px] text-slate-400 font-mono">({`{{${p}}}`})</code>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preview Toggle & Card */}
          <div className="pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B1E3F] hover:underline cursor-pointer"
            >
              {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
              {showPreview ? "Sembunyikan Pratinjau Contoh" : "Lihat Pratinjau dengan Data Contoh"}
            </button>

            {showPreview && (
              <div className="mt-2.5 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 animate-in fade-in duration-150">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1">
                    <Sparkles size={12} className="text-amber-500" />
                    Contoh Pratinjau Pesan
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                    Contoh
                  </span>
                </div>
                <div className="p-3.5 bg-white rounded-lg border border-slate-200/80 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed shadow-2xs">
                  {renderPreviewText()}
                </div>
                <p className="text-[10px] text-slate-400 italic">
                  * Pratinjau berlabel <strong>Contoh</strong> ini menggunakan data simulasi. Panjang pesan aktual saat pengiriman tergantung pada panjang nama dan rincian jamaah sebenarnya.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

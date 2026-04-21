import React from "react";
import {
  ArrowLeft,
  Calendar,
  Info,
  FileText,
  Image as ImageIcon,
  Tag,
  CheckCircle2,
  ChevronLeft,
} from "lucide-react";

// --- Types (Tetap Sama) ---
export type DetailFieldType =
  | "string"
  | "text"
  | "date"
  | "image"
  | "status"
  | "boolean"
  | "richtext"
  | "custom";
export type StatusVariant = "active" | "pending" | "inactive";

export interface DetailConfig {
  key: string;
  label: string;
  type: DetailFieldType;
  icon?: React.ReactNode;
  render?: (value: any, data: Record<string, any>) => any;
  renderCustom?: (value: any, data: Record<string, any>) => React.ReactNode;
  statusVariant?: (value: string) => StatusVariant;
  fullWidth?: boolean;
}

interface DynamicDetailProps {
  data: Record<string, any>;
  config: DetailConfig[];
  title?: string;
  subtitle?: string;
  imageKey?: string;
  onBack?: () => void;
}

// --- Style Helpers (Qatar Accent: #8A1538) ---
const STATUS_STYLES: Record<StatusVariant, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  inactive: "bg-slate-50 text-slate-500 ring-1 ring-slate-200",
};

const DEFAULT_ICON: Record<DetailFieldType, React.ReactNode> = {
  string: <Info size={16} />,
  text: <FileText size={16} />,
  richtext: <FileText size={16} />,
  date: <Calendar size={16} />,
  image: <ImageIcon size={16} />,
  status: <Tag size={16} />,
  boolean: <CheckCircle2 size={16} />,
  custom: <Info size={16} />,
};

// --- Sub-Components ---
const FieldValue = ({
  field,
  value,
  data,
}: {
  field: DetailConfig;
  value: any;
  data: any;
}) => {
  const display = field.render ? field.render(value, data) : value;
  if (display == null || display === "")
    return (
      <span className="text-muted-foreground italic text-sm">
        Tidak ada data
      </span>
    );

  switch (field.type) {
    case "status":
      const variant = field.statusVariant?.(String(display)) ?? "inactive";
      return (
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${STATUS_STYLES[variant]}`}
        >
          {display}
        </span>
      );
    case "date":
      return (
        <span className="text-sm font-medium text-slate-900">
          {new Date(display).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </span>
      );
    case "image":
      return (
        <img
          src={display}
          alt={field.label}
          className="w-full aspect-video object-cover rounded-lg border border-slate-100"
        />
      );
    case "richtext":
      return (
        <div
          className="prose prose-sm max-w-none text-slate-600"
          dangerouslySetInnerHTML={{ __html: display }}
        />
      );
    case "boolean":
      return (
        <div
          className={`flex items-center gap-2 text-sm font-medium ${display ? "text-emerald-600" : "text-slate-400"}`}
        >
          <div
            className={`w-2 h-2 rounded-full ${display ? "bg-emerald-500" : "bg-slate-300"}`}
          />
          {display ? "Aktif" : "Non-Aktif"}
        </div>
      );
    default:
      return (
        <span className="text-sm text-slate-700 leading-relaxed font-medium">
          {display}
        </span>
      );
  }
};

// --- Main Component ---
const DynamicDetailPage: React.FC<DynamicDetailProps> = ({
  data,
  config,
  title,
  subtitle,
  imageKey,
  onBack,
}) => {
  const heroImage = imageKey ? data[imageKey] : null;

  return (
    <div className="min-h-screen bg-slate-50/50 pb-10">
      {/* Navbar / Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center gap-4">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 -ml-2 rounded-full hover:bg-slate-100 text-[#8A1538] transition-all active:scale-95"
            >
              <ChevronLeft size={24} strokeWidth={2.5} />
            </button>
          )}
          <div className="flex-1 overflow-hidden">
            <h1 className="font-bold text-slate-900 truncate">
              {title || data["name"] || "Detail Informasi"}
            </h1>
            {subtitle && (
              <p className="text-xs text-muted-foreground truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        {/* Hero Section */}
        {heroImage && (
          <div className="mb-8 relative group">
            <img
              src={heroImage}
              className="w-full h-64 object-cover rounded-2xl shadow-sm border border-white"
              alt="Hero"
            />
            <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/5" />
          </div>
        )}

        {/* Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {config.map((field) => {
            const isFullWidth =
              field.fullWidth ||
              ["image", "text", "richtext"].includes(field.type);
            const value = data[field.key];

            return (
              <div
                key={field.key}
                className={`bg-white p-5 rounded-2xl border border-slate-200 shadow-sm transition-hover hover:border-[#8A1538]/30 ${isFullWidth ? "md:col-span-2" : ""}`}
              >
                <div className="flex items-center gap-2 mb-3 text-[#8A1538]">
                  {field.icon ?? DEFAULT_ICON[field.type]}
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">
                    {field.label}
                  </span>
                </div>
                <FieldValue field={field} value={value} data={data} />
              </div>
            );
          })}
        </div>

        {/* Footer Back Button (Convenience) */}
        {onBack && (
          <button
            onClick={onBack}
            className="mt-8 w-full py-4 flex items-center justify-center gap-2 rounded-2xl bg-white border border-slate-200 text-[#8A1538] font-semibold text-sm hover:bg-[#8A1538] hover:text-white transition-all shadow-sm"
          >
            <ArrowLeft size={18} />
            Kembali ke Daftar
          </button>
        )}
      </main>
    </div>
  );
};

export default DynamicDetailPage;

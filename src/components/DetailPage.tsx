import React from "react";
import {
  Calendar,
  Info,
  CheckCircle2,
  XCircle,
  FileText,
  Image as ImageIcon,
  Tag,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

export type DetailFieldType =
  | "string"
  | "text"
  | "date"
  | "image"
  | "status"
  | "boolean"
  | "custom";

export interface DetailConfig {
  key: string;
  label: string;
  type: DetailFieldType;
  icon?: React.ReactNode;
  render?: (value: any, data: Record<string, any>) => any;
  renderCustom?: (value: any, data: Record<string, any>) => React.ReactNode;
  statusVariant?: (value: string) => "available" | "pending" | "inactive";
  /** Opsional: paksa kolom penuh di desktop (misal untuk deskripsi panjang) */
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

// ─── Status styles ────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<
  "available" | "pending" | "inactive",
  { container: string; dot: string }
> = {
  available: {
    container: "bg-emerald-50 text-emerald-700 border-emerald-100",
    dot: "bg-emerald-500",
  },
  pending: {
    container: "bg-amber-50 text-amber-700 border-amber-100",
    dot: "bg-amber-500",
  },
  inactive: {
    container: "bg-slate-50 text-slate-600 border-slate-100",
    dot: "bg-slate-400",
  },
};

// ─── Field value renderer ─────────────────────────────────────────────────────

const FieldValue: React.FC<{
  field: DetailConfig;
  value: any;
  data: Record<string, any>;
}> = ({ field, value, data }) => {
  const displayValue = field.render ? field.render(value, data) : value;

  switch (field.type) {
    case "boolean":
      return displayValue ? (
        <div className="flex items-center gap-2 text-emerald-600 font-bold bg-emerald-50/80 px-3 py-1.5 rounded-full w-fit border border-emerald-100 shadow-sm">
          <CheckCircle2 size={14} strokeWidth={3} />
          <span className="text-xs uppercase">Tersedia</span>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-slate-400 font-medium bg-slate-50 px-3 py-1.5 rounded-full w-fit border border-slate-100">
          <XCircle size={14} />
          <span className="text-xs uppercase">N/A</span>
        </div>
      );

    case "date":
      return (
        <span className="text-slate-800 font-semibold text-[15px]">
          {displayValue
            ? new Date(displayValue).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })
            : "—"}
        </span>
      );

    case "text":
      return (
        <p className="text-sm leading-relaxed text-slate-500 bg-slate-50/50 p-4 rounded-2xl border border-slate-100 italic">
          {displayValue}
        </p>
      );

    case "status": {
      const variant =
        field.statusVariant?.(displayValue) ??
        (displayValue?.toLowerCase() === "available"
          ? "available"
          : "inactive");
      const s = STATUS_STYLES[variant] || STATUS_STYLES.inactive;
      return (
        <span
          className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-extrabold border uppercase tracking-[0.1em] shadow-sm ${s.container}`}
        >
          <span className={`w-2 h-2 rounded-full animate-pulse ${s.dot}`} />
          {displayValue}
        </span>
      );
    }

    case "image":
      return displayValue ? (
        <div className="group relative mt-2 overflow-hidden rounded-2xl border-4 border-white shadow-xl max-w-sm">
          <img
            src={displayValue}
            alt={field.label}
            className="w-full h-48 object-cover transition-transform duration-700 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="text-white text-xs font-bold uppercase tracking-widest">
              View Image
            </span>
          </div>
        </div>
      ) : null;

    case "custom":
      return field.renderCustom ? (
        <>{field.renderCustom(displayValue, data)}</>
      ) : (
        "—"
      );

    default:
      return (
        <span className="text-slate-900 font-bold text-[16px]">
          {displayValue}
        </span>
      );
  }
};

const DEFAULT_ICON: Record<DetailFieldType, React.ReactNode> = {
  string: <Info size={18} />,
  text: <FileText size={18} />,
  date: <Calendar size={18} />,
  image: <ImageIcon size={18} />,
  status: <Tag size={18} />,
  boolean: <CheckCircle2 size={18} />,
  custom: <Info size={18} />,
};

// ─── Main Component ───────────────────────────────────────────────────────────

const DynamicDetailPage: React.FC<DynamicDetailProps> = ({
  data,
  config,
  title,
  subtitle,
  imageKey,
  onBack,
}) => {
  const heroImage = imageKey ? data[imageKey] : null;
  const pageTitle = title ?? data["name"] ?? "Detail Information";

  return (
    <div className="min-h-screen bg-[#FAF9F6] font-sans antialiased">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Playfair+Display:wght@700;900&display=swap');
        :root { --brand-maroon: #8D1B3D; --brand-gold: #C49A3C; }
        .font-serif { font-family: 'Playfair Display', serif; }
        .font-sans { font-family: 'Plus Jakarta Sans', sans-serif; }
      `}</style>

      {/* ── Header Hero (Responsif) ── */}
      <div className="relative h-[40vh] md:h-[50vh] w-full bg-[#1A0A10] overflow-hidden">
        {heroImage ? (
          <>
            <img
              src={heroImage}
              alt="Hero"
              className="w-full h-full object-cover opacity-60 scale-105 transform transition-transform duration-1000"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#FAF9F6] via-black/20 to-black/60" />
          </>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[var(--brand-maroon)] to-[#4D0F21]" />
        )}

        {/* Floating Back Button */}
        {onBack && (
          <button
            onClick={onBack}
            className="absolute top-6 left-6 z-30 p-3 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl text-white hover:bg-white hover:text-black transition-all"
          >
            <ArrowLeft size={20} />
          </button>
        )}

        <div className="absolute bottom-16 left-0 w-full px-6">
          <div className="max-w-6xl mx-auto">
            <div className="space-y-4">
              {subtitle && (
                <span className="inline-block px-4 py-1.5 text-[10px] font-extrabold tracking-[0.3em] text-[var(--brand-gold)] uppercase bg-white/10 backdrop-blur-md rounded-lg border border-white/10">
                  {subtitle}
                </span>
              )}
              <h1 className="text-4xl md:text-7xl font-serif text-white leading-tight max-w-4xl drop-shadow-2xl">
                {pageTitle}
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* ── Content Card (Grid Layout) ── */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 -mt-12 relative z-20 pb-20">
        <div className="bg-white rounded-[40px] shadow-[0_32px_64px_-16px_rgba(141,27,61,0.15)] overflow-hidden border border-white">
          <div className="h-2 w-full bg-gradient-to-r from-[var(--brand-maroon)] via-[var(--brand-gold)] to-[var(--brand-maroon)] opacity-90" />

          {/* Header Internal */}
          <div className="px-8 md:px-12 pt-10 pb-6 flex items-center justify-between border-b border-slate-50">
            <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">
              Informasi Lengkap
            </h2>
            <div className="hidden md:flex gap-2">
              <div className="w-3 h-3 rounded-full bg-slate-100" />
              <div className="w-3 h-3 rounded-full bg-slate-100" />
              <div className="w-3 h-3 rounded-full bg-slate-100" />
            </div>
          </div>

          {/* Grid Container: 1 kolom di mobile, 2 kolom di desktop */}
          <div className="p-4 md:p-10 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2">
            {config.map((field, idx) => {
              const value = data[field.key];
              if (
                value == null &&
                field.type !== "image" &&
                field.type !== "custom"
              )
                return null;

              return (
                <div
                  key={field.key}
                  className={`group flex items-start gap-6 py-6 px-4 rounded-3xl transition-all duration-300 hover:bg-slate-50/80 ${
                    field.fullWidth ? "md:col-span-2" : ""
                  }`}
                >
                  {/* Icon Box */}
                  <div className="flex items-center justify-center rounded-2xl w-14 h-14 flex-shrink-0 transition-all duration-500 bg-white shadow-sm border border-slate-100 text-slate-400 group-hover:bg-[var(--brand-maroon)] group-hover:text-white group-hover:scale-110 group-hover:shadow-[0_10px_20px_rgba(141,27,61,0.2)]">
                    {field.icon
                      ? React.isValidElement(field.icon)
                        ? React.cloneElement(
                            field.icon as React.ReactElement<any>,
                            { size: 22 },
                          )
                        : field.icon
                      : DEFAULT_ICON[field.type]}
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-1.5 pt-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400 group-hover:text-[var(--brand-maroon)] transition-colors">
                        {field.label}
                      </p>
                    </div>
                    <div className="text-slate-900 transition-all">
                      <FieldValue field={field} value={value} data={data} />
                    </div>
                  </div>

                  <div className="hidden md:block opacity-0 group-hover:opacity-100 transition-opacity self-center">
                    <ChevronRight
                      size={18}
                      className="text-[var(--brand-gold)]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DynamicDetailPage;

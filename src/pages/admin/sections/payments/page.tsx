import AdminLayout from "../../../../layouts/AdminLayout";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../components/ui/dialog";
import { useShallow } from "zustand/shallow";
import { useEffect, useState, useCallback, useRef } from "react";
import type { ColumnConfig, BulkAction } from "../../../../types/table";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { MyTable } from "../../../../components/MyTable";
import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import {
  Eye,
  Search,
  ChevronDown,
  X,
  RefreshCw,
  Banknote,
  Clock,
  CheckCircle2,
  CreditCard,
  QrCode,
  ArrowDownUp,
  ImageIcon,
  ShieldCheck,
  ShieldX,
  ReceiptText,
  Undo2,
  FileCheck2,
  Download,
  SlidersHorizontal,
  RotateCcw,
  Package,
  AlertTriangle,
  Luggage,
  Users,
  UserCheck,
  ChevronRight,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { formatRupiah } from "../../../../utils/formatRupiah";
import usePaymentStore from "../../../../stores/paymentStore";
import { useSettingsStore } from "../../../../stores/settingsStore";
import { getSarRate, convertIdrToSar, formatSar, detectPaymentCurrency } from "../../../../utils/currency";
import api from "../../../../services/axios";
import debounce from "../../../../utils/debounce";

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bg: string; border: string; dot: string }
> = {
  pending: {
    label: "Menunggu",
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    dot: "bg-amber-400",
  },
  success: {
    label: "Berhasil",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  failed: {
    label: "Gagal",
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    dot: "bg-red-500",
  },
  expired: {
    label: "Kedaluwarsa",
    color: "text-gray-600",
    bg: "bg-gray-50",
    border: "border-gray-200",
    dot: "bg-gray-400",
  },
  refunded: {
    label: "Refund",
    color: "text-purple-700",
    bg: "bg-purple-50",
    border: "border-purple-200",
    dot: "bg-purple-500",
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status,
    color: "text-gray-600",
    bg: "bg-gray-50",
    border: "border-gray-200",
    dot: "bg-gray-400",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap border ${cfg.bg} ${cfg.color} ${cfg.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ─── Payment Type Badge ───────────────────────────────────────────────────────

const TYPE_CONFIG: Record<string, { label: string; cls: string }> = {
  dp: { label: "DP", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  full: { label: "Lunas", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  installment: { label: "Cicilan", cls: "bg-orange-50 text-orange-700 border-orange-200" },
  refund: { label: "Refund", cls: "bg-purple-50 text-purple-700 border-purple-200" },
};

function TypeBadge({ type }: { type: string }) {
  const cfg = TYPE_CONFIG[type] ?? { label: type, cls: "bg-gray-50 text-gray-600 border-gray-200" };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

// ─── Payment Method Badge ─────────────────────────────────────────────────────

const METHOD_CONFIG: Record<string, { label: string; icon: React.ReactNode }> = {
  xendit_qris: { label: "QRIS Xendit", icon: <QrCode className="w-3 h-3" /> },
  midtrans_qris: { label: "QRIS Midtrans", icon: <QrCode className="w-3 h-3" /> },
  manual_qris: { label: "QRIS Manual", icon: <QrCode className="w-3 h-3" /> },
  bank_transfer: { label: "Transfer Bank", icon: <CreditCard className="w-3 h-3" /> },
  manual_transfer: { label: "Transfer Manual", icon: <CreditCard className="w-3 h-3" /> },
  cash: { label: "Cash", icon: <Banknote className="w-3 h-3" /> },
  payment_gateway: { label: "Payment Gateway", icon: <CreditCard className="w-3 h-3" /> },
  midtrans_va: { label: "Virtual Account", icon: <CreditCard className="w-3 h-3" /> },
  refund: { label: "Refund", icon: <Undo2 className="w-3 h-3" /> },
};

function MethodBadge({ method }: { method: string }) {
  const cfg = METHOD_CONFIG[method] ?? { label: method, icon: null };
  return (
    <span className="inline-flex items-center gap-1 text-xs text-gray-600 font-medium">
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

// ─── Status Filter Dropdown ───────────────────────────────────────────────────

type StatusKey = "all" | "pending" | "success" | "failed" | "expired" | "refunded";

const FILTER_OPTIONS: { value: StatusKey; label: string }[] = [
  { value: "all", label: "Semua Status" },
  { value: "pending", label: "Menunggu" },
  { value: "success", label: "Berhasil" },
  { value: "failed", label: "Gagal" },
  { value: "expired", label: "Kedaluwarsa" },
  { value: "refunded", label: "Refund" },
];

function StatusFilter({
  value,
  onChange,
}: {
  value: StatusKey;
  onChange: (v: StatusKey) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isFiltered = value !== "all";
  const label = FILTER_OPTIONS.find((o) => o.value === value)?.label ?? "Semua Status";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id="payment-status-filter"
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={[
          "w-full inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all h-[40px] shadow-xs cursor-pointer",
          isFiltered
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-slate-700 border-slate-300 hover:border-slate-400",
        ].join(" ")}
      >
        <div className="flex items-center gap-2 truncate">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isFiltered ? (value === "pending" ? "bg-amber-300" : value === "success" ? "bg-emerald-300" : "bg-white") : (STATUS_CONFIG[value]?.dot ?? "bg-slate-300")
            }`}
          />
          <span className="truncate">{label}</span>
        </div>
        {isFiltered ? (
          <X
            className="w-3.5 h-3.5 shrink-0 hover:opacity-80"
            onClick={(e) => {
              e.stopPropagation();
              onChange("all");
              setOpen(false);
            }}
          />
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform text-slate-400 ${open ? "rotate-180" : ""}`}
          />
        )}
      </button>

      {open && (
        <div
          className="absolute top-[calc(100%+6px)] left-0 z-50 w-full min-w-[200px] rounded-xl shadow-2xl py-1.5 overflow-hidden"
          style={{ backgroundColor: "#ffffff", border: "1px solid #e2e8f0" }}
        >
          {FILTER_OPTIONS.map((opt) => {
            const cfg = STATUS_CONFIG[opt.value];
            const isSelected = opt.value === value;
            return (
              <div
                key={opt.value}
                role="button"
                tabIndex={0}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  width: "100%",
                  textAlign: "left",
                  padding: "9px 14px",
                  fontSize: "12px",
                  cursor: "pointer",
                  backgroundColor: isSelected ? "#fff1f2" : "#ffffff",
                  color: isSelected ? "#7a1f1f" : "#1e293b",
                  fontWeight: isSelected ? 700 : 500,
                  transition: "background-color 150ms ease",
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) (e.currentTarget as HTMLDivElement).style.backgroundColor = "#f8fafc";
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) (e.currentTarget as HTMLDivElement).style.backgroundColor = "#ffffff";
                }}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${cfg?.dot ?? "bg-slate-300"}`}
                />
                <span className="truncate">{opt.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Method Filter Dropdown ───────────────────────────────────────────────────

type MethodKey = "all" | "midtrans_qris" | "manual_qris" | "midtrans_va" | "bank_transfer" | "bayar_di_tempat";

const METHOD_FILTER_OPTIONS: { value: MethodKey; label: string }[] = [
  { value: "all", label: "Semua Metode" },
  { value: "midtrans_qris", label: "QRIS Midtrans" },
  { value: "manual_qris", label: "QRIS Manual" },
  { value: "midtrans_va", label: "Virtual Account" },
  { value: "bank_transfer", label: "Transfer Manual" },
  { value: "bayar_di_tempat", label: "Bayar di Tempat" },
];

function MethodFilter({
  value,
  onChange,
}: {
  value: MethodKey;
  onChange: (v: MethodKey) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isFiltered = value !== "all";
  const label = METHOD_FILTER_OPTIONS.find((o) => o.value === value)?.label ?? "Semua Metode";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id="payment-method-filter"
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={[
          "w-full inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all h-[40px] shadow-xs cursor-pointer",
          isFiltered
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-slate-700 border-slate-300 hover:border-slate-400",
        ].join(" ")}
      >
        <div className="flex items-center gap-2 truncate">
          <CreditCard className={`w-3.5 h-3.5 shrink-0 ${isFiltered ? "text-white" : "text-slate-500"}`} />
          <span className="truncate">{label}</span>
        </div>
        {isFiltered ? (
          <X
            className="w-3.5 h-3.5 shrink-0 hover:opacity-80"
            onClick={(e) => {
              e.stopPropagation();
              onChange("all");
              setOpen(false);
            }}
          />
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform text-slate-400 ${open ? "rotate-180" : ""}`}
          />
        )}
      </button>

      {open && (
        <div
          className="absolute top-[calc(100%+6px)] left-0 z-50 w-full min-w-[200px] rounded-xl shadow-2xl py-1.5 overflow-hidden"
          style={{ backgroundColor: "#ffffff", border: "1px solid #e2e8f0" }}
        >
          {METHOD_FILTER_OPTIONS.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <div
                key={opt.value}
                role="button"
                tabIndex={0}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  width: "100%",
                  textAlign: "left",
                  padding: "9px 14px",
                  fontSize: "12px",
                  cursor: "pointer",
                  backgroundColor: isSelected ? "#fff1f2" : "#ffffff",
                  color: isSelected ? "#7a1f1f" : "#1e293b",
                  fontWeight: isSelected ? 700 : 500,
                  transition: "background-color 150ms ease",
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) (e.currentTarget as HTMLDivElement).style.backgroundColor = "#f8fafc";
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) (e.currentTarget as HTMLDivElement).style.backgroundColor = "#ffffff";
                }}
              >
                {opt.value.includes("qris") && <QrCode className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-[#7a1f1f]" : "text-slate-400"}`} />}
                {opt.value === "midtrans_va" && <CreditCard className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-[#7a1f1f]" : "text-slate-400"}`} />}
                {opt.value === "bank_transfer" && <CreditCard className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-[#7a1f1f]" : "text-slate-400"}`} />}
                {opt.value === "bayar_di_tempat" && <Banknote className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-[#7a1f1f]" : "text-slate-400"}`} />}
                {opt.value === "all" && <ArrowDownUp className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-[#7a1f1f]" : "text-slate-400"}`} />}
                <span className="truncate">{opt.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Searchable Package Filter Dropdown ───────────────────────────────────────

function SearchablePackageFilter({
  value,
  packages,
  onChange,
}: {
  value: string;
  packages: { id: number; name: string }[];
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const isFiltered = value !== "all";

  const selectedPackage = packages.find((p) => String(p.id) === value);
  const label = selectedPackage ? selectedPackage.name : "Semua Paket";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const filteredPackages = packages.filter((pkg) =>
    pkg.name.toLowerCase().includes(search.toLowerCase().trim())
  );

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id="payment-package-filter"
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={[
          "w-full inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all h-[40px] shadow-xs cursor-pointer",
          isFiltered
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-slate-700 border-slate-300 hover:border-slate-400",
        ].join(" ")}
      >
        <div className="flex items-center gap-2 truncate">
          <Package className={`w-3.5 h-3.5 shrink-0 ${isFiltered ? "text-white" : "text-slate-500"}`} />
          <span className="truncate">{label}</span>
        </div>
        {isFiltered ? (
          <X
            className="w-3.5 h-3.5 shrink-0 hover:opacity-80"
            onClick={(e) => {
              e.stopPropagation();
              onChange("all");
              setOpen(false);
            }}
          />
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform text-slate-400 ${open ? "rotate-180" : ""}`}
          />
        )}
      </button>

      {open && (
        <div
          className="absolute top-[calc(100%+6px)] left-0 z-50 w-full min-w-[260px] rounded-xl shadow-2xl py-1.5 overflow-hidden"
          style={{ backgroundColor: "#ffffff", border: "1px solid #e2e8f0" }}
        >
          {/* Search box inside dropdown */}
          <div className="p-2 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari paket..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#7a1f1f]"
              />
            </div>
          </div>

          {/* List of packages */}
          <div className="max-h-60 overflow-y-auto py-1">
            {/* Opsi 'Semua Paket' */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                onChange("all");
                setOpen(false);
                setSearch("");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                width: "100%",
                padding: "8px 14px",
                fontSize: "12px",
                cursor: "pointer",
                backgroundColor: value === "all" ? "#fff1f2" : "#ffffff",
                color: value === "all" ? "#7a1f1f" : "#1e293b",
                fontWeight: value === "all" ? 700 : 500,
                transition: "background-color 150ms ease",
              }}
              onMouseEnter={(e) => {
                if (value !== "all") (e.currentTarget as HTMLDivElement).style.backgroundColor = "#f8fafc";
              }}
              onMouseLeave={(e) => {
                if (value !== "all") (e.currentTarget as HTMLDivElement).style.backgroundColor = "#ffffff";
              }}
            >
              <Luggage className={`w-3.5 h-3.5 shrink-0 ${value === "all" ? "text-[#7a1f1f]" : "text-slate-400"}`} />
              <span>Semua Paket</span>
            </div>

            {filteredPackages.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">
                Tidak ada paket ditemukan
              </div>
            ) : (
              filteredPackages.map((pkg) => {
                const isSelected = String(pkg.id) === value;
                return (
                  <div
                    key={pkg.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      onChange(String(pkg.id));
                      setOpen(false);
                      setSearch("");
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      width: "100%",
                      padding: "8px 14px",
                      fontSize: "12px",
                      cursor: "pointer",
                      backgroundColor: isSelected ? "#fff1f2" : "#ffffff",
                      color: isSelected ? "#7a1f1f" : "#1e293b",
                      fontWeight: isSelected ? 700 : 500,
                      transition: "background-color 150ms ease",
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) (e.currentTarget as HTMLDivElement).style.backgroundColor = "#f8fafc";
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) (e.currentTarget as HTMLDivElement).style.backgroundColor = "#ffffff";
                    }}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isSelected ? "bg-[#7a1f1f]" : "bg-slate-300"
                      }`}
                    />
                    <span className="truncate">{pkg.name}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}


// ─── Pending Jamaah Approval Panel ───────────────────────────────────────────

function PendingJamaahPanel({
  jamaahList,
  loading,
  onNavigate,
}: {
  jamaahList: any[];
  loading: boolean;
  onNavigate: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  if (loading) return null;
  if (jamaahList.length === 0) return null;

  const displayList = expanded ? jamaahList : jamaahList.slice(0, 3);

  const STATUS_LABEL: Record<string, string> = {
    pending_approval: "Menunggu Verifikasi",
    unverified: "Belum Terverifikasi",
    registered: "Terdaftar",
  };

  return (
    <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-purple-50/40 shadow-xs overflow-hidden mb-6">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-violet-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-100 border border-violet-200 flex items-center justify-center">
            <Users className="w-4.5 h-4.5 text-violet-700" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-violet-950">
                Jamaah Menunggu Persetujuan
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-violet-600 text-white">
                {jamaahList.length}
              </span>
            </div>
            <p className="text-xs text-violet-700/80 font-medium mt-0.5">
              Jamaah berikut masih membutuhkan konfirmasi admin untuk proses pendaftaran
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onNavigate}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-violet-700 bg-violet-100 hover:bg-violet-200 border border-violet-200 transition-all cursor-pointer shrink-0"
        >
          Lihat Semua
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* List */}
      <div className="divide-y divide-violet-100/60">
        {displayList.map((j: any) => (
          <div
            key={j.id}
            className="flex items-center justify-between px-5 py-3 hover:bg-violet-50/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {(j.full_name || j.name || "?").charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-semibold text-gray-900 leading-tight">
                  {j.full_name || j.name || "—"}
                </div>
                <div className="text-[11px] text-gray-500 font-medium mt-0.5 flex items-center gap-1.5">
                  {j.phone_number && <span>{j.phone_number}</span>}
                  {j.phone_number && j.package_name && <span className="text-gray-300">·</span>}
                  {j.package_name && <span className="text-violet-600 font-semibold">{j.package_name}</span>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                <Clock className="w-2.5 h-2.5" />
                {STATUS_LABEL[j.status] ?? j.status}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Expand / Collapse */}
      {jamaahList.length > 3 && (
        <div className="px-5 py-3 border-t border-violet-100 bg-violet-50/30">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-xs font-bold text-violet-700 hover:text-violet-900 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
            {expanded ? "Sembunyikan" : `Lihat ${jamaahList.length - 3} lainnya`}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Verify Bank Transfer Modal ───────────────────────────────────────────────

function VerifyModal({
  payment,
  sarRate,
  open,
  onOpenChange,
  onDone,
}: {
  payment: any;
  sarRate: number;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: (data?: any) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState("");

  const handleAction = async (action: "approve" | "reject") => {
    setLoading(true);
    try {
      const res = await api.post(`/v1/payment/bank-transfer/${payment.id}/verify/`, {
        action,
        note: note || undefined,
      });
      toast.success(
        action === "approve"
          ? `Pembayaran ${payment.invoice_number} berhasil di-approve!`
          : `Pembayaran ${payment.invoice_number} ditolak.`
      );
      onDone(res.data?.data);
      onOpenChange(false);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? "Gagal memproses verifikasi.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Build transfer proof URL
  const proofUrl = payment?.transfer_proof
    ? payment.transfer_proof.startsWith("http")
      ? payment.transfer_proof
      : `${(api.defaults.baseURL ?? "").replace(/\/api\/?$/, "")}${payment.transfer_proof.startsWith("/") ? "" : "/"}${payment.transfer_proof}`
    : null;

  const paymentCurrency = detectPaymentCurrency(payment?.payment_method);
  const amountSar = convertIdrToSar(Number(payment?.amount ?? 0), sarRate);

  // Tentukan apakah ini pembayaran tunai (tidak ada bukti transfer)
  const isCashMethod = ["cash", "bayar_di_tempat"].includes(payment?.payment_method ?? "");
  const modalTitle = isCashMethod ? "Verifikasi Pembayaran Tunai" : "Verifikasi Transfer Bank";
  const modalDesc = isCashMethod
    ? "Konfirmasi pembayaran tunai (cash/bayar di tempat) dan setujui atau tolak."
    : "Periksa bukti transfer dan setujui atau tolak pembayaran ini.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">
            {modalTitle}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            {modalDesc}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Payment info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Jamaah</div>
              <div className="text-sm font-semibold text-gray-900 mt-0.5">{payment?.jamaah_name || "—"}</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Nominal Bayar</div>
              <div className="mt-1 space-y-1">
                <div className={`flex items-center gap-1.5 ${paymentCurrency === 'SAR' ? 'opacity-40 grayscale' : 'font-bold text-emerald-950'}`}>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">RP</span>
                  <span className="text-sm font-bold text-gray-900">{formatRupiah(Number(payment?.amount ?? 0))}</span>
                </div>
                <div className={`flex items-center gap-1.5 ${paymentCurrency === 'IDR' ? 'opacity-40 grayscale' : 'font-bold text-amber-950'}`}>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">SAR</span>
                  <span className="text-xs font-semibold text-amber-900">🇸🇦 {formatSar(amountSar)} Real</span>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Tipe</div>
              <div className="mt-0.5"><TypeBadge type={payment?.payment_type ?? ""} /></div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Invoice</div>
              <div className="text-xs font-mono font-semibold text-gray-700 mt-1">{payment?.invoice_number || "—"}</div>
            </div>
          </div>

          {/* Transfer proof preview */}
          {proofUrl ? (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
                Bukti Transfer
              </label>
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                <img
                  src={proofUrl}
                  alt="Bukti Transfer"
                  className="w-full max-h-64 object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>
              <a
                href={proofUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#7a1f1f] hover:underline mt-1.5 inline-flex items-center gap-1"
              >
                <ImageIcon className="w-3 h-3" /> Buka gambar penuh
              </a>
            </div>
          ) : isCashMethod ? (
            // Pembayaran tunai — tidak ada bukti transfer, ini normal
            <div className="flex items-center gap-3 py-4 px-4 text-sm bg-amber-50 rounded-xl border border-amber-200">
              <span className="text-2xl">💵</span>
              <div>
                <p className="font-bold text-amber-800">Pembayaran Tunai</p>
                <p className="text-amber-700 text-xs mt-0.5">
                  Metode <strong>{payment?.payment_method === "bayar_di_tempat" ? "Bayar di Tempat" : "Cash"}</strong> tidak memerlukan bukti transfer.
                  Konfirmasi bahwa pembayaran tunai telah diterima.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center py-6 text-gray-400 text-sm bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <ImageIcon className="w-5 h-5 mr-2 opacity-50" />
              Tidak ada bukti transfer
            </div>
          )}

          {/* Note */}
          {payment?.note && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                Catatan dari Pengirim
              </label>
              <p className="text-sm text-gray-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                {payment.note}
              </p>
            </div>
          )}

          {/* Admin note */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
              Catatan Admin (opsional)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tulis catatan verifikasi..."
              rows={2}
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 resize-none transition-colors"
            />
          </div>
        </div>

        <DialogFooter className="pt-2 border-t border-slate-100 gap-2">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>
              Batal
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            onClick={() => handleAction("reject")}
            disabled={loading}
            className="gap-1.5"
          >
            <ShieldX className="w-4 h-4" />
            {loading ? "Memproses..." : "Tolak"}
          </Button>
          <Button
            onClick={() => handleAction("approve")}
            disabled={loading}
            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
          >
            <ShieldCheck className="w-4 h-4" />
            {loading ? "Memproses..." : "Setujui"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Payment Detail Modal ─────────────────────────────────────────────────────

function DetailModal({
  payment,
  sarRate,
  open,
  onOpenChange,
}: {
  payment: any;
  sarRate: number;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const proofUrl = payment?.transfer_proof
    ? payment.transfer_proof.startsWith("http")
      ? payment.transfer_proof
      : `${(api.defaults.baseURL ?? "").replace(/\/api\/?$/, "")}${payment.transfer_proof.startsWith("/") ? "" : "/"}${payment.transfer_proof}`
    : null;

  const paymentCurrency = detectPaymentCurrency(payment?.payment_method);
  const amountSar = convertIdrToSar(Number(payment?.amount ?? 0), sarRate);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">
            Detail Pembayaran
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Informasi lengkap transaksi pembayaran.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {/* Status & Amount Hero */}
          <div className="flex items-center justify-between bg-slate-50 rounded-xl p-4 border border-slate-100">
            <div>
              <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-1">Nominal Pembayaran</div>
              <div className="space-y-1">
                <div className={`flex items-center gap-1.5 ${paymentCurrency === 'SAR' ? 'opacity-40 grayscale' : 'font-bold text-emerald-950'}`}>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">RP</span>
                  <span className="text-lg font-bold text-gray-900">{formatRupiah(Number(payment?.amount ?? 0))}</span>
                </div>
                <div className={`flex items-center gap-1.5 ${paymentCurrency === 'IDR' ? 'opacity-40 grayscale' : 'font-bold text-amber-950'}`}>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">SAR</span>
                  <span className="text-sm font-semibold text-amber-900">🇸🇦 {formatSar(amountSar)} Real</span>
                </div>
              </div>
            </div>
            <StatusBadge status={payment?.status ?? ""} />
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Invoice", value: payment?.invoice_number || "—", mono: true },
              { label: "Jamaah", value: payment?.jamaah_name || "—" },
              { label: "Tipe Pembayaran", value: <TypeBadge type={payment?.payment_type ?? ""} /> },
              { label: "Metode", value: <MethodBadge method={payment?.payment_method ?? ""} /> },
              { label: "Referensi", value: payment?.reference || "—", mono: true },
              {
                label: "Tanggal",
                value: payment?.created_at
                  ? new Date(payment.created_at).toLocaleDateString("id-ID", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })
                  : "—",
              },
            ].map((item, i) => (
              <div key={i} className="py-2">
                <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">{item.label}</div>
                <div className={`text-sm font-semibold text-gray-800 mt-0.5 ${(item as any).mono ? "font-mono text-xs" : ""}`}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Verified at */}
          {payment?.verified_at && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>
                Diverifikasi pada{" "}
                {new Date(payment.verified_at).toLocaleDateString("id-ID", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          )}

          {/* Transfer proof */}
          {proofUrl && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1.5">
                Bukti Transfer
              </label>
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                <img
                  src={proofUrl}
                  alt="Bukti Transfer"
                  className="w-full max-h-48 object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>
            </div>
          )}

          {/* Note */}
          {payment?.note && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                Catatan
              </label>
              <p className="text-sm text-gray-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                {payment.note}
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="pt-2 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline">Tutup</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminPaymentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const invoiceParam = searchParams.get("invoice");

  const { settings, fetchSettings } = useSettingsStore();
  const sarRate = getSarRate(settings);

  // Store hanya dipakai untuk stat cards (total transaksi, pending, success, total terkonfirmasi)
  const { payments, getAllData } = usePaymentStore(
    useShallow((state) => ({
      payments: state.payments,
      getAllData: state.getAllData,
    }))
  );

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<StatusKey>("all");
  const [filterMethod, setFilterMethod] = useState<MethodKey>("all");
  const [filterPackage, setFilterPackage] = useState<string>("all");
  const [filterBus, setFilterBus] = useState<string>("all");

  const [packagesData, setPackagesData] = useState<{id: number, name: string}[]>([]);
  const [busesData, setBusesData] = useState<{id: number, bus_number: number}[]>([]);
  const [pendingJamaah, setPendingJamaah] = useState<any[]>([]);
  const [pendingJamaahLoading, setPendingJamaahLoading] = useState(false);

  // renderedData = sumber tunggal kebenaran untuk tabel (diambil langsung dari API, bukan store)
  const [renderedData, setRenderedData] = useState<any[]>([]);
  const [pageLoading, setPageLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Modal states
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  // Pagination state
  const [pagination, setPagination] = useState<{
    nextUrl: string | null;
    prevUrl: string | null;
    currentPage: number;
    totalPages: number;
    count: number;
  }>({ nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1, count: 0 });

  // ── Build query string dari filter aktif ──
  const buildQueryParams = useCallback(
    (status: StatusKey, method: MethodKey, search: string, page?: number, pkgId?: string, busId?: string) => {
      const params = new URLSearchParams();
      if (status !== "all") params.set("status", status);
      if (method !== "all") params.set("payment_method", method);
      if (pkgId && pkgId !== "all") params.set("package_id", pkgId);
      if (busId && busId !== "all") params.set("bus_id", busId);
      if (search.trim()) params.set("search", search.trim());
      if (invoiceParam) params.set("invoice", invoiceParam);
      if (page && page > 1) params.set("page", String(page));
      params.set("page_size", "25");
      return params.toString();
    },
    [invoiceParam]
  );

  // ── Fetch dari API (sumber tunggal untuk tabel) ──
  const fetchPage = useCallback(
    async (status: StatusKey, method: MethodKey, search: string, page?: number, pkgId?: string, busId?: string) => {
      setPageLoading(true);
      try {
        const qs = buildQueryParams(status, method, search, page, pkgId, busId);
        const response = await api.get(`/v1/payment/?${qs}`);
        const rawData = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);

        // Client-side filter tambahan (hanya invoiceParam)
        let data = Array.isArray(rawData) ? rawData : [];
        if (invoiceParam) {
          data = data.filter((p: any) => String(p.invoice) === invoiceParam || String(p.invoice_number) === invoiceParam);
        }

        // Deduplikasi data (satu transaksi = invoice + payment_type) agar tidak muncul double
        const uniqueData = new Map();
        const statusPriority: Record<string, number> = { success: 4, pending: 3, failed: 2, cancelled: 1, expired: 0, refunded: 0 };
        
        data.forEach((p: any) => {
          const key = `${p.invoice}_${p.payment_type}`;
          if (!uniqueData.has(key)) {
            uniqueData.set(key, p);
          } else {
            const existing = uniqueData.get(key);
            const existingPriority = statusPriority[existing.status] ?? -1;
            const currentPriority = statusPriority[p.status] ?? -1;
            
            // Prioritaskan success > pending. Jika sama, simpan yang pertama kali muncul (karena sudah diurutkan dari terbaru)
            if (currentPriority > existingPriority) {
              uniqueData.set(key, p);
            }
          }
        });
        
        data = Array.from(uniqueData.values());

        setRenderedData(data);

        const paginationData = response.data?.pagination ?? response.data;
        setPagination({
          nextUrl: paginationData?.next ?? null,
          prevUrl: paginationData?.previous ?? null,
          currentPage: paginationData?.current_page ?? page ?? 1,
          totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
          count: paginationData?.count ?? data.length,
        });
      } catch {
        toast.error("Gagal memuat data pembayaran");
      } finally {
        setPageLoading(false);
      }
    },
    [buildQueryParams, invoiceParam]
  );

  // Debounced search
  const debouncedFetch = useCallback(
    debounce((status: StatusKey, method: MethodKey, search: string, pkgId: string, busId: string) => {
      fetchPage(status, method, search, 1, pkgId, busId);
    }, 500),
    [fetchPage]
  );

  // Fetch Packages (Semua paket, tanpa pagination limit)
  useEffect(() => {
    const fetchPackages = async () => {
      try {
        // Fetch halaman pertama, lalu ambil semua halaman jika ada
        const res = await api.get('/v1/paket/?page_size=200');
        let data = res.data?.results || res.data?.data || (Array.isArray(res.data) ? res.data : []);
        
        // Jika ada pagination dan total lebih dari 200, ambil semua
        const totalCount = res.data?.count ?? res.data?.pagination?.count;
        if (totalCount && totalCount > 200) {
          const totalPages = Math.ceil(totalCount / 200);
          const extraFetches = [];
          for (let page = 2; page <= totalPages; page++) {
            extraFetches.push(api.get(`/v1/paket/?page_size=200&page=${page}`));
          }
          const extraResults = await Promise.all(extraFetches);
          extraResults.forEach(r => {
            const extra = r.data?.results || r.data?.data || [];
            data = [...data, ...extra];
          });
        }
        
        setPackagesData(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Gagal mengambil data paket", err);
      }
    };
    fetchPackages();
  }, []);

  // Fetch jamaah pending approval
  useEffect(() => {
    const fetchPendingJamaah = async () => {
      setPendingJamaahLoading(true);
      try {
        const res = await api.get('/v1/jamaah/?status=pending_approval&page_size=50');
        const data = res.data?.results || res.data?.data || (Array.isArray(res.data) ? res.data : []);
        setPendingJamaah(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Gagal mengambil data jamaah pending", err);
      } finally {
        setPendingJamaahLoading(false);
      }
    };
    fetchPendingJamaah();
  }, []);

  // Fetch Buses when package changes
  useEffect(() => {
    if (filterPackage !== "all") {
      const fetchBuses = async () => {
        try {
          const res = await api.get(`/v1/bus/?package_id=${filterPackage}`);
          const data = res.data?.results || res.data?.data || [];
          setBusesData(data);
        } catch (err) {
          console.error("Gagal mengambil data bus", err);
        }
      };
      fetchBuses();
    } else {
      setBusesData([]);
      setFilterBus("all");
    }
  }, [filterPackage]);

  // Initial load stat cards
  useEffect(() => {
    getAllData();
  }, [getAllData]);

  // React ke perubahan filter & initial load data tabel
  useEffect(() => {
    fetchPage(filterStatus, filterMethod, searchQuery, 1, filterPackage, filterBus);
  }, [fetchPage, filterStatus, filterMethod, filterPackage, filterBus, invoiceParam]);

  const handleRefresh = async () => {
    setRefreshing(true);
    const newStatus: StatusKey = "all";
    const newMethod: MethodKey = "all";
    const newSearch = "";
    setSearchQuery(newSearch);
    setFilterStatus(newStatus);
    setFilterMethod(newMethod);
    setFilterPackage("all");
    setFilterBus("all");
    await Promise.all([
      fetchPage(newStatus, newMethod, newSearch, 1, "all", "all"),
      getAllData(),
    ]);
    setRefreshing(false);
  };

  const handleSearch = (val: string) => {
    setSearchQuery(val);
    debouncedFetch(filterStatus, filterMethod, val, filterPackage, filterBus);
  };

  const isAnyFilterActive = Boolean(
    searchQuery || filterStatus !== "all" || filterMethod !== "all" || filterPackage !== "all" || filterBus !== "all" || invoiceParam
  );

  const handleResetFilters = () => {
    setSearchQuery("");
    setFilterStatus("all");
    setFilterMethod("all");
    setFilterPackage("all");
    setFilterBus("all");
    if (invoiceParam) {
      navigate("/admin/payments");
    } else {
      fetchPage("all", "all", "", 1, "all", "all");
    }
  };

  const handleDownloadProof = async (item: any) => {
    if (!item.transfer_proof) {
      toast.info("Pembayaran ini tidak memiliki file bukti transfer.");
      return;
    }
    const fullUrl = item.transfer_proof.startsWith("http")
      ? item.transfer_proof
      : `${(api.defaults.baseURL ?? "").replace(/\/api\/?$/, "")}${item.transfer_proof.startsWith("/") ? "" : "/"}${item.transfer_proof}`;
    try {
      toast.info(`Mengunduh bukti transfer ${item.jamaah_name || item.invoice_number || ""}...`);
      const res = await fetch(fullUrl);
      const blob = await res.blob();
      const href = window.URL.createObjectURL(blob);
      const ext = fullUrl.split('.').pop()?.split('?')[0] || 'jpg';
      const filename = `bukti-tf-${item.jamaah_name ? item.jamaah_name.replace(/\s+/g, '_') : 'jamaah'}-${item.invoice_number || item.id}.${ext}`;
      
      const a = Object.assign(document.createElement("a"), { href, download: filename });
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(href);
      toast.success("Bukti transfer berhasil diunduh.");
    } catch (err) {
      console.error("Gagal mengunduh bukti transfer:", err);
      // Fallback direct open
      window.open(fullUrl, "_blank");
    }
  };

  // ── Bulk Actions ──
  const myBulkActions: BulkAction<any>[] = [
    {
      label: "Download Bukti Transfer Terpilih",
      icon: <Download className="w-4 h-4 text-blue-600" />,
      onAction: async (selectedItems, clearSelection) => {
        const itemsWithProof = selectedItems.filter(item => Boolean(item.transfer_proof));
        if (itemsWithProof.length === 0) {
          toast.info("Tidak ada pembayaran terpilih yang memiliki file bukti transfer.");
          return;
        }

        toast.info(`Memproses unduhan ${itemsWithProof.length} bukti transfer...`);
        let downloadedCount = 0;
        for (const item of itemsWithProof) {
          await handleDownloadProof(item);
          downloadedCount++;
          // Delay singkat antar download agar browser tidak memblokir multiple downloads
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        toast.success(`${downloadedCount} bukti transfer berhasil diunduh.`);
        if (clearSelection) clearSelection();
      }
    },
    {
      label: "Verifikasi Terpilih",
      icon: <ShieldCheck className="w-4 h-4 text-emerald-600" />,
      onAction: async (selectedItems, clearSelection) => {
        const validIds = selectedItems
          .filter(
            (item) =>
              item.status === "pending" &&
              [
                "bank_transfer",
                "manual_qris",
                "manual_transfer",
                "cash",
                "bayar_di_tempat",
              ].includes(item.payment_method)
          )
          .map((i) => i.id);

        if (validIds.length === 0) {
          toast.info("Tidak ada pembayaran valid (menunggu verifikasi manual) yang dipilih.");
          return;
        }

        const result = await Swal.fire({
          title: "Verifikasi Massal",
          text: `Apakah Anda yakin ingin memverifikasi ${validIds.length} pembayaran terpilih?`,
          icon: "warning",
          showCancelButton: true,
          confirmButtonColor: "#7a1f1f",
          cancelButtonColor: "#64748b",
          confirmButtonText: "Ya, Verifikasi",
          cancelButtonText: "Batal",
          reverseButtons: true,
        });

        if (!result.isConfirmed) return;

        try {
          const res = await api.post("/v1/payment/bulk-verify/", {
            payment_ids: validIds,
            note: "Verifikasi massal oleh admin",
          });
          toast.success(res.data?.message || "Pembayaran berhasil diverifikasi");
          if (clearSelection) clearSelection();
          fetchPage(
            filterStatus,
            filterMethod,
            searchQuery,
            pagination.currentPage,
            filterPackage,
            filterBus
          );
          getAllData();
        } catch (err: any) {
          toast.error(
            err.response?.data?.detail || "Gagal melakukan verifikasi massal"
          );
        }
      },
    },
  ];

  // Pagination navigation — pakai fetchPage dengan page number
  const handlePagination = async (direction: "prev" | "next" | number) => {
    let targetPage = pagination.currentPage;
    if (direction === "next") targetPage = pagination.currentPage + 1;
    else if (direction === "prev") targetPage = pagination.currentPage - 1;
    else targetPage = direction as number;
    if (targetPage < 1 || targetPage > pagination.totalPages) return;
    await fetchPage(filterStatus, filterMethod, searchQuery, targetPage, filterPackage, filterBus);
  };

  // ── Stats ──
  const countByStatus = (s: string) => payments.filter((p: any) => p.status === s).length;
  const pendingTransfers = payments.filter(
    (p: any) => p.status === "pending" && p.payment_method === "bank_transfer"
  ).length;
  const totalSuccess = payments
    .filter((p: any) => p.status === "success")
    .reduce((sum: number, p: any) => sum + Number(p.amount ?? 0), 0);

  const activeFilterCount = [
    filterStatus !== "all" ? 1 : 0,
    filterMethod !== "all" ? 1 : 0,
    filterPackage !== "all" ? 1 : 0,
    filterBus !== "all" ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  // ── Columns ──
  const paymentColumns: ColumnConfig<any>[] = [
    {
      key: "invoice_number",
      label: "Invoice",
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#7a1f1f]/70 to-[#7a1f1f] flex items-center justify-center text-white text-xs font-bold uppercase shrink-0">
            {item.jamaah_name?.charAt(0) ?? "?"}
          </div>
          <div>
            <div className="font-semibold text-gray-900 text-sm">{item.jamaah_name || "—"}</div>
            <span className="font-mono text-[11px] text-gray-400">{item.invoice_number || "—"}</span>
          </div>
        </div>
      ),
    },
    {
      key: "amount",
      label: "Nominal",
      render: (item) => {
        const currency = detectPaymentCurrency(item.payment_method);
        const sarVal = convertIdrToSar(Number(item.amount ?? 0), sarRate);
        return (
          <div className="space-y-1">
            <div className={`flex items-center gap-1.5 ${currency === 'SAR' ? 'opacity-40 grayscale' : 'font-bold text-emerald-950'}`}>
              <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 leading-none">RP</span>
              <span className="font-semibold text-gray-900 text-xs sm:text-sm">
                {formatRupiah(Number(item.amount ?? 0))}
              </span>
            </div>
            <div className={`flex items-center gap-1.5 ${currency === 'IDR' ? 'opacity-40 grayscale' : 'font-bold text-amber-950'}`}>
              <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-amber-100 text-amber-800 leading-none">SAR</span>
              <span className="text-xs font-semibold text-amber-900">
                🇸🇦 {formatSar(sarVal)} Real
              </span>
            </div>
            <div className="pt-0.5">
              <TypeBadge type={item.payment_type ?? ""} />
            </div>
          </div>
        );
      },
    },
    {
      key: "payment_method",
      label: "Metode",
      render: (item) => <MethodBadge method={item.payment_method ?? ""} />,
    },
    {
      key: "status",
      label: "Status",
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: "created_at",
      label: "Tanggal",
      render: (item) =>
        item.created_at ? (
          <span className="text-sm text-gray-600">
            {new Date(item.created_at).toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>
        ) : (
          <span className="text-gray-400 text-sm">—</span>
        ),
    },
    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <div className="flex gap-1.5">
          {/* Download Proof (if available) */}
          {item.transfer_proof && (
            <Button
              id={`payment-download-${item.id}`}
              size="icon"
              variant="ghost"
              className="h-8 w-8 border border-blue-200 bg-blue-50 hover:bg-blue-100 hover:border-blue-300"
              title="Download Bukti Transfer"
              onClick={() => handleDownloadProof(item)}
            >
              <Download className="w-4 h-4 text-blue-600" />
            </Button>
          )}

          {/* Detail */}
          <Button
            id={`payment-detail-${item.id}`}
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
            title="Lihat Detail"
            onClick={() => {
              setSelectedPayment(item);
              setDetailOpen(true);
            }}
          >
            <Eye className="w-4 h-4 text-emerald-600" />
          </Button>

          {/* Navigate to invoice */}
          <Button
            id={`payment-invoice-${item.id}`}
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
            title="Lihat Invoice"
            onClick={() => navigate(`/admin/invoices/${item.invoice}`)}
          >
            <ReceiptText className="w-4 h-4 text-blue-600" />
          </Button>

          {/* Verify button - only for pending manual payments */}
          {item.status === "pending" && ["bank_transfer", "manual_qris", "manual_transfer", "cash", "bayar_di_tempat"].includes(item.payment_method) && (
            <Button
              id={`payment-verify-${item.id}`}
              size="icon"
              variant="ghost"
              className="h-8 w-8 border border-amber-200 bg-amber-50 hover:bg-amber-100 hover:border-amber-300"
              title="Verifikasi Transfer"
              onClick={() => {
                setSelectedPayment(item);
                setVerifyOpen(true);
              }}
            >
              <ShieldCheck className="w-4 h-4 text-amber-600" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-10">
          {/* ── Page Header ── */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Manajemen Pembayaran</h1>
              <p className="text-sm text-gray-500 mt-1">
                Kelola dan verifikasi semua transaksi pembayaran jamaah.
              </p>
            </div>
            <button
              id="payment-refresh-btn"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#7a1f1f] transition-colors disabled:opacity-50 mt-1"
              title="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {/* ── Jamaah Pending Approval Panel ── */}
          <PendingJamaahPanel
            jamaahList={pendingJamaah}
            loading={pendingJamaahLoading}
            onNavigate={() => navigate("/admin/customers?status=pending_approval")}
          />

          {/* ── Pending Verification & Approval Banner ── */}
          {(() => {
            // Hitung transaksi yang menunggu verifikasi admin (status pending transfer manual/qris/cash)
            const pendingList = (payments && payments.length > 0 ? payments : renderedData).filter(
              (p: any) =>
                p.status === "pending" &&
                ["bank_transfer", "manual_qris", "manual_transfer", "cash", "bayar_di_tempat"].includes(p.payment_method)
            );
            const pendingCount = pendingList.length;
            if (pendingCount <= 0) return null;

            // Hitung total nominal pending jika ada
            const totalPendingAmount = pendingList.reduce((acc: number, cur: any) => acc + (Number(cur.amount) || 0), 0);

            return (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50/60 border border-amber-300/80 shadow-xs mb-6">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="flex items-center justify-center h-11 w-11 rounded-xl bg-amber-500 text-white shadow-md shadow-amber-500/20 shrink-0">
                    <Clock className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-amber-950">
                        {pendingCount} Pembayaran Menunggu Verifikasi
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-200 text-amber-900 border border-amber-300">
                        Perlu Tindakan
                      </span>
                      {totalPendingAmount > 0 && (
                        <span className="text-xs font-semibold text-amber-800/80">
                          (Total: {formatRupiah(totalPendingAmount)})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-amber-800/90 mt-0.5">
                      Segera periksa bukti transfer dan setujui verifikasi pembayaran jamaah agar tiket dan alokasi kursi dapat segera diproses.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => {
                      setFilterStatus("pending");
                      fetchPage("pending", filterMethod, searchQuery, 1, filterPackage, filterBus);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-all cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Lihat Menunggu Verifikasi</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* ── Filter Panel Card ── */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs mb-6 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#7a1f1f]">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Filter &amp; Pencarian Pembayaran</h4>
                  <p className="text-xs text-slate-500 font-normal">Saring transaksi berdasarkan invoice, jamaah, status, metode, paket, atau armada bus</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
                {invoiceParam && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                    <span>Invoice: {invoiceParam}</span>
                    <button
                      onClick={() => navigate("/admin/payments")}
                      className="hover:text-blue-900 transition-colors"
                      title="Hapus filter invoice"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {isAnyFilterActive && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all cursor-pointer shadow-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Filter</span>
                  </button>
                )}
                <span className="text-xs text-slate-600 font-semibold whitespace-nowrap bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200/60">
                  {renderedData.length} transaksi
                </span>
              </div>
            </div>

            {/* Filter Controls Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-1">
              {/* 1. Search Box (lg: 4 cols) */}
              <div className="lg:col-span-4 relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="payment-search-input"
                  className="w-full pl-10 pr-8 py-2 border border-slate-300 rounded-xl text-xs bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-2 focus:ring-[#7a1f1f]/20 font-medium transition-all h-[40px]"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Cari invoice, jamaah, referensi..."
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      debouncedFetch(filterStatus, filterMethod, "", filterPackage, filterBus);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* 2. Status Filter (lg: 2 cols) */}
              <div className="lg:col-span-2">
                <StatusFilter
                  value={filterStatus}
                  onChange={(v) => {
                    setFilterStatus(v);
                  }}
                />
              </div>

              {/* 3. Method Filter (lg: 2 cols) */}
              <div className="lg:col-span-2">
                <MethodFilter
                  value={filterMethod}
                  onChange={(v) => {
                    setFilterMethod(v);
                  }}
                />
              </div>

              {/* 4. Package Filter (lg: 2 cols) */}
              <div className="lg:col-span-2">
                <SearchablePackageFilter
                  value={filterPackage}
                  packages={packagesData}
                  onChange={(pkgId) => {
                    setFilterPackage(pkgId);
                  }}
                />
              </div>

              {/* 5. Bus Filter (lg: 2 cols) */}
              <div className="lg:col-span-2">
                <select
                  id="payment-bus-filter"
                  className={`w-full py-2 px-3 border rounded-xl text-xs font-semibold focus:outline-none focus:border-[#7a1f1f] focus:ring-2 focus:ring-[#7a1f1f]/20 cursor-pointer shadow-xs h-[40px] truncate disabled:opacity-50 disabled:cursor-not-allowed ${
                    filterBus !== "all"
                      ? "border-[#7a1f1f] bg-rose-50/50 text-[#7a1f1f]"
                      : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                  }`}
                  value={filterBus}
                  onChange={(e) => {
                    setFilterBus(e.target.value);
                  }}
                  disabled={filterPackage === "all"}
                >
                  <option value="all">🚌 {filterPackage === "all" ? "Pilih Paket Dulu" : "Semua Bus"}</option>
                  {busesData.map((bus) => (
                    <option key={bus.id} value={bus.id}>
                      Bus {bus.bus_number}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* ── Table ── */}
          {pageLoading ? (
            <div className="flex items-center justify-center py-16 text-gray-400">
              <RefreshCw className="w-5 h-5 animate-spin mr-2" />
              <span className="text-sm">Memuat data...</span>
            </div>
          ) : (
            <MyTable
              columns={paymentColumns}
              data={renderedData}
              bulkActions={myBulkActions}
              formURL="/admin/payments/form"
              detailURL="/admin/payments"
              showAddButton={false}
            />
          )}
        </div>
        <MyPagination
          prevUrl={pagination.prevUrl}
          nextUrl={pagination.nextUrl}
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          onNavigate={handlePagination}
        />
      </AdminLayout>

      {/* ── Modals (rendered outside layout to avoid z-index issues) ── */}
      {selectedPayment && (
        <>
          <VerifyModal
            payment={selectedPayment}
            sarRate={sarRate}
            open={verifyOpen}
            onOpenChange={setVerifyOpen}
            onDone={(updated) => {
              // Patch item secara in-place di renderedData menggunakan data yang sudah dikonfirmasi API
              // TANPA re-fetch seluruh list (menghindari race condition & data double)
              if (updated) {
                setRenderedData((prev) =>
                  prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p))
                );
                // Update selectedPayment juga supaya DetailModal sinkron
                setSelectedPayment((prev: any) => prev ? { ...prev, ...updated } : prev);
              }
              // Refresh stat cards saja (background, tidak mempengaruhi renderedData)
              getAllData();
            }}
          />
          <DetailModal
            payment={selectedPayment}
            sarRate={sarRate}
            open={detailOpen}
            onOpenChange={setDetailOpen}
          />
        </>
      )}
    </>
  );
}
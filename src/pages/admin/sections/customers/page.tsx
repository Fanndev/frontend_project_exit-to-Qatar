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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../../components/ui/dropdown-menu";
import { useShallow } from "zustand/shallow";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { toast } from "react-toastify";
import MyPagination from "../../../../components/MyPagination";
import { MyTable } from "../../../../components/MyTable";
import { Button } from "../../../../components/ui/button";
import {
  Eye,
  Pencil,
  MoreVertical,
  CreditCard,
  Send,
  Ban,
  Bus,
  Search,
  ChevronDown,
  X,
  FileText,
  FileSpreadsheet,
  Check,
  ArrowRightLeft,
  ShieldCheck,
  Luggage,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import useCustomerStore from "../../../../stores/customerStore";
import type { Customer } from "../../../../types/customer";
import debounce from "../../../../utils/debounce";
import api from "../../../../services/axios";

// ─── Badge helpers ──────────────────────────────────────────────────────────

const STATUS_BADGE: Record<string, string> = {
  pending_approval: "bg-amber-100 text-amber-800 border border-amber-300",
  active: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  registered: "bg-sky-100 text-sky-800 border border-sky-300",
  departed: "bg-indigo-100 text-indigo-800 border border-indigo-300",
  returned: "bg-violet-100 text-violet-800 border border-violet-300",
  cancelled: "bg-red-100 text-red-800 border border-red-300",
  blacklist: "bg-gray-900 text-white border border-gray-700",
  switched: "bg-orange-100 text-orange-800 border border-orange-300",
  rejected: "bg-red-200 text-red-900 border border-red-400",
  "pending docs": "bg-amber-100 text-amber-800 border border-amber-300",
};

const PAYMENT_BADGE: Record<string, string> = {
  fully_paid: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  dp_paid: "bg-blue-100 text-blue-800 border border-blue-300",
  pending: "bg-amber-100 text-amber-800 border border-amber-300",
  cancelled: "bg-red-100 text-red-800 border border-red-300",
  refunded: "bg-purple-100 text-purple-800 border border-purple-300",
};

const DOC_BADGE: Record<string, string> = {
  approved: "bg-emerald-100 text-emerald-700 border border-emerald-200",
  pending: "bg-amber-100 text-amber-700 border border-amber-200",
};

function StatusBadge({ value }: { value: string }) {
  const cls = STATUS_BADGE[value?.toLowerCase()] ?? "bg-gray-100 text-gray-700 border border-gray-300";
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${cls}`}>
      {value === "pending_approval" ? "PENDING APPROVAL" : value?.toUpperCase() || "PENDING APPROVAL"}
    </span>
  );
}

function PaymentBadge({ value }: { value: string }) {
  const cls = PAYMENT_BADGE[value?.toLowerCase()] ?? "bg-gray-100 text-gray-700 border border-gray-300";
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${cls}`}>
      {value?.replace("_", " ").toUpperCase() || "PENDING"}
    </span>
  );
}

// ─── Filter Dropdown ─────────────────────────────────────────────────────────

interface FilterOption { value: string; label: string }

function FilterDropdown({
  label, value, options, onChange,
}: {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isActive = value !== "";
  const selectedLabel = options.find((o) => o.value === value)?.label ?? label;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-all select-none whitespace-nowrap",
          isActive
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50",
        ].join(" ")}
      >
        <span className="max-w-[130px] truncate">{isActive ? selectedLabel : label}</span>
        {isActive ? (
          <X
            className="w-3.5 h-3.5 shrink-0 opacity-80 hover:opacity-100"
            onClick={(e) => { e.stopPropagation(); onChange(""); setOpen(false); }}
          />
        ) : (
          <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[190px] rounded-xl shadow-xl py-1.5" style={{ background: "#ffffff", border: "1px solid #e2e8f0" }}>
          {options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                width: "100%",
                textAlign: "left",
                padding: "8px 14px",
                fontSize: "14px",
                transition: "background 150ms",
                background: opt.value === value ? "#fff1f2" : "transparent",
                color: opt.value === value ? "#7a1f1f" : "#374151",
                fontWeight: opt.value === value ? 600 : 400,
              }}
              onMouseEnter={(e) => { if (opt.value !== value) (e.currentTarget as HTMLButtonElement).style.background = "#f8fafc"; }}
              onMouseLeave={(e) => { if (opt.value !== value) (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
            >
              {opt.value === value
                ? <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#7a1f1f", flexShrink: 0, display: "inline-block" }} />
                : <span style={{ width: 6, height: 6, flexShrink: 0, display: "inline-block" }} />}
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── "Paket" SearchDropdown — fetches live list ─────────────────────────────

function PaketFilterDropdown({
  value, onChange, onNameChange,
}: {
  value: string;
  label?: string;
  onChange: (id: string, name: string) => void;
  onNameChange?: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [list, setList] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isActive = value !== "";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const fetchPaket = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/v1/paket/?search=${q}`);
      const data = res.data?.results ?? res.data?.data ?? [];
      setList(Array.isArray(data) ? data : []);
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const debouncedFetchPaket = useMemo(
    () => debounce((q: string) => fetchPaket(q), 500),
    [fetchPaket]
  );

  const handleOpen = () => {
    setOpen((v) => !v);
    if (!open) fetchPaket("");
  };

  const [displayLabel, setDisplayLabel] = useState("Paket");
  useEffect(() => {
    if (!value) setDisplayLabel("Paket");
  }, [value]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={handleOpen}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-all select-none whitespace-nowrap",
          isActive
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50",
        ].join(" ")}
      >
        <Luggage className="w-3.5 h-3.5 shrink-0" />
        <span className="max-w-[130px] truncate">{isActive ? displayLabel : "Paket"}</span>
        {isActive ? (
          <X
            className="w-3.5 h-3.5 shrink-0 opacity-80"
            onClick={(e) => { e.stopPropagation(); onChange("", "Paket"); setDisplayLabel("Paket"); setOpen(false); }}
          />
        ) : (
          <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-50 w-[260px] bg-white border border-slate-200 rounded-xl shadow-xl">
          <div className="p-2 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  const v = e.target.value;
                  setQuery(v);
                  debouncedFetchPaket(v);
                  // Also pass typed text for free-text package name search
                  if (onNameChange) onNameChange(v);
                }}
                placeholder="Cari nama paket..."
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f]"
              />
            </div>
          </div>
          <div className="max-h-52 overflow-y-auto py-1.5">
            {loading ? (
              <p className="text-xs text-gray-400 text-center py-4">Memuat...</p>
            ) : list.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-4">Tidak ada data</p>
            ) : list.map((p) => (
              <button
                key={p.id}
                onClick={() => { onChange(String(p.id), p.name); setDisplayLabel(p.name); setOpen(false); }}
                className={[
                  "flex items-center gap-2 w-full text-left px-3.5 py-2 text-sm transition-colors",
                  String(p.id) === value ? "text-[#7a1f1f] font-semibold bg-rose-50" : "text-gray-700 hover:bg-slate-50",
                ].join(" ")}
              >
                {String(p.id) === value && <span className="w-1.5 h-1.5 rounded-full bg-[#7a1f1f] shrink-0" />}
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Update Status Modal ─────────────────────────────────────────────────────

const JAMAAH_STATUSES = [
  { value: "pending_approval", label: "Pending Approval", color: "bg-amber-100 text-amber-800 border border-amber-300" },
  { value: "registered", label: "Registered", color: "bg-sky-100 text-sky-800 border border-sky-300" },
  { value: "active", label: "Active", color: "bg-emerald-100 text-emerald-800 border border-emerald-300" },
  { value: "departed", label: "Departed", color: "bg-indigo-100 text-indigo-800 border border-indigo-300" },
  { value: "returned", label: "Returned", color: "bg-violet-100 text-violet-800 border border-violet-300" },
  { value: "cancelled", label: "Cancelled", color: "bg-red-100 text-red-800 border border-red-300" },
  { value: "blacklist", label: "Blacklist", color: "bg-gray-900 text-white border border-gray-700" },
  { value: "rejected", label: "Rejected", color: "bg-red-200 text-red-900 border border-red-400" },
];

const DOC_STATUSES = [
  { value: "pending", label: "Pending", color: "bg-amber-100 text-amber-800" },
  { value: "approved", label: "Approved", color: "bg-emerald-100 text-emerald-800" },
];

// UpdateStatusModal — standalone dialog controlled from outside the DropdownMenu
// to avoid the Radix UI issue where DialogTrigger inside DropdownMenuItem closes both.
function UpdateStatusModal({
  item, open, onOpenChange, onDone,
}: {
  item: Customer;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const [newStatus, setNewStatus] = useState<string>(item.status ?? "registered");
  const [passportStatus, setPassportStatus] = useState<string>(item.passport_status ?? "pending");
  const [visaStatus, setVisaStatus] = useState<string>(item.visa_status ?? "pending");
  const [passportIssueDate, setPassportIssueDate] = useState<string>(item.passport_issue_date ?? "");
  const [passportExpiryDate, setPassportExpiryDate] = useState<string>(item.passport_expiry_date ?? "");
  const [placeOfIssue, setPlaceOfIssue] = useState<string>(item.place_of_issue ?? "");
  const [loading, setLoading] = useState(false);

  // Sync state when item changes
  useEffect(() => {
    setNewStatus(item.status ?? "registered");
    setPassportStatus(item.passport_status ?? "pending");
    setVisaStatus(item.visa_status ?? "pending");
    setPassportIssueDate(item.passport_issue_date ?? "");
    setPassportExpiryDate(item.passport_expiry_date ?? "");
    setPlaceOfIssue(item.place_of_issue ?? "");
  }, [item.id]);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload: any = {
        id: item.id,
        status: newStatus,
        passport_status: passportStatus,
        visa_status: visaStatus,
      };
      if (passportIssueDate) payload.passport_issue_date = passportIssueDate;
      if (passportExpiryDate) payload.passport_expiry_date = passportExpiryDate;
      if (placeOfIssue) payload.place_of_issue = placeOfIssue;

      await api.patch("/api/v1/jamaah/bulk-update-status/", [payload]);
      toast.success(`Status jamaah ${item.full_name} berhasil diperbarui!`);
      onDone();
      onOpenChange(false);
    } catch {
      toast.error("Gagal memperbarui status.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">Update Status Jamaah</DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Perbarui status operasional dan dokumen untuk{" "}
            <span className="font-semibold text-gray-700">{item.full_name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Status Jamaah</label>
            <div className="grid grid-cols-3 gap-2">
              {JAMAAH_STATUSES.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setNewStatus(s.value)}
                  className={[
                    "px-2 py-1.5 rounded-lg text-xs font-semibold border-2 transition-all",
                    newStatus === s.value
                      ? `${s.color} ring-2 ring-offset-1 ring-[#7a1f1f] scale-105`
                      : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                  ].join(" ")}
                >
                  {newStatus === s.value && <Check className="inline w-3 h-3 mr-1" />}
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Passport</label>
              <div className="flex gap-2">
                {DOC_STATUSES.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setPassportStatus(s.value)}
                    className={[
                      "flex-1 px-2 py-1.5 rounded-lg text-xs font-semibold border-2 transition-all",
                      passportStatus === s.value
                        ? `${s.color} border-transparent ring-2 ring-offset-1 ring-[#7a1f1f]`
                        : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                    ].join(" ")}
                  >
                    {passportStatus === s.value && <Check className="inline w-3 h-3 mr-1" />}
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Visa</label>
              <div className="flex gap-2">
                {DOC_STATUSES.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setVisaStatus(s.value)}
                    className={[
                      "flex-1 px-2 py-1.5 rounded-lg text-xs font-semibold border-2 transition-all",
                      visaStatus === s.value
                        ? `${s.color} border-transparent ring-2 ring-offset-1 ring-[#7a1f1f]`
                        : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                    ].join(" ")}
                  >
                    {visaStatus === s.value && <Check className="inline w-3 h-3 mr-1" />}
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Passport Date Fields */}
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Data Paspor</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-medium text-gray-400 block mb-1">Tanggal Terbit</label>
              <input
                type="date"
                value={passportIssueDate}
                onChange={(e) => setPassportIssueDate(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20"
              />
            </div>
            <div>
              <label className="text-[10px] font-medium text-gray-400 block mb-1">Tanggal Kedaluwarsa</label>
              <input
                type="date"
                value={passportExpiryDate}
                onChange={(e) => setPassportExpiryDate(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20"
              />
            </div>
            <div>
              <label className="text-[10px] font-medium text-gray-400 block mb-1">Tempat Penerbitan</label>
              <input
                type="text"
                placeholder="e.g. Jakarta"
                value={placeOfIssue}
                onChange={(e) => setPlaceOfIssue(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="pt-2 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>Batal</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={loading} className="bg-[#7a1f1f] hover:bg-[#651818] text-white">
            {loading ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Pindah Paket Modal ───────────────────────────────────────────────────────

// PindahPaketModal — also controlled externally to avoid Radix UI dropdown conflict
function PindahPaketModal({
  item, open, onOpenChange, onDone,
}: {
  item: Customer;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const [packages, setPackages] = useState<{ id: number; name: string; departure_date: string }[]>([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  const fetchPackages = useCallback(async (q: string) => {
    setFetching(true);
    try {
      const res = await api.get(`/v1/paket/?search=${q}`);
      const data = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setPackages(Array.isArray(data) ? data : []);
    } catch {
      setPackages([]);
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    if (open) { fetchPackages(""); setSearch(""); setSelectedId(null); }
  }, [open, fetchPackages]);

  const handleSubmit = async () => {
    if (!selectedId) { toast.warn("Pilih paket tujuan terlebih dahulu."); return; }
    setLoading(true);
    try {
      await api.patch(`/api/v1/jamaah/${item.id}/pindah-keberangkatan/`, { package: selectedId });
      toast.success(`${item.full_name} berhasil dipindahkan ke paket baru!`);
      onDone();
      onOpenChange(false);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? "Gagal memindahkan paket.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">Pindah Paket</DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Pilih paket tujuan untuk{" "}
            <span className="font-semibold text-gray-700">{item.full_name}</span>. Invoice akan dihitung ulang secara otomatis.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2 space-y-3">
          <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
            ⚠️ Hanya bisa dipindahkan jika invoice belum <strong>fully paid</strong> atau <strong>cancelled</strong>.
          </div>

          {/* Current package info */}
          <div className="flex items-center gap-2 text-sm text-gray-500 bg-slate-50 rounded-lg px-3 py-2">
            <Luggage className="w-4 h-4 text-gray-400" />
            <span>Saat ini: <span className="font-semibold text-gray-700">{item.package?.name ?? item.package_name ?? "-"}</span></span>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); fetchPackages(e.target.value); }}
              placeholder="Cari paket tujuan..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20"
            />
          </div>

          {/* Package list */}
          <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
            {fetching ? (
              <p className="text-sm text-gray-400 text-center py-6">Memuat paket...</p>
            ) : packages.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">Tidak ada paket ditemukan</p>
            ) : packages.map((p) => {
              const isCurrent = item.package?.id === p.id || item.package_id === p.id;
              const isSelected = selectedId === p.id;
              return (
                <button
                  key={p.id}
                  disabled={isCurrent}
                  onClick={() => setSelectedId(p.id)}
                  className={[
                    "flex items-center justify-between w-full text-left px-3 py-2.5 rounded-lg border text-sm transition-all",
                    isCurrent
                      ? "bg-slate-50 text-gray-400 border-slate-100 cursor-not-allowed"
                      : isSelected
                        ? "bg-[#7a1f1f]/5 text-[#7a1f1f] border-[#7a1f1f]/40 font-semibold ring-1 ring-[#7a1f1f]/30"
                        : "bg-white text-gray-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50",
                  ].join(" ")}
                >
                  <div>
                    <span className="font-medium">{p.name}</span>
                    {isCurrent && <span className="ml-2 text-xs text-gray-400">(Saat ini)</span>}
                    {p.departure_date && (
                      <div className="text-xs text-gray-400 mt-0.5">{p.departure_date}</div>
                    )}
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[#7a1f1f] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <DialogFooter className="pt-2 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>Batal</Button>
          </DialogClose>
          <Button
            onClick={handleSubmit}
            disabled={loading || !selectedId}
            className="bg-[#7a1f1f] hover:bg-[#651818] text-white"
          >
            {loading ? "Memproses..." : "Pindahkan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── ActionCell: manages per-row dropdown + dialog state ─────────────────────
// This component keeps dropdown and dialog state isolated per row,
// preventing the Radix UI conflict between DropdownMenu and Dialog.
function ActionCell({ item, onRefresh }: { item: Customer; onRefresh: () => void }) {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [updateStatusOpen, setUpdateStatusOpen] = useState(false);
  const [pindahPaketOpen, setPindahPaketOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [approveLoading, setApproveLoading] = useState(false);
  const [rejectLoading, setRejectLoading] = useState(false);

  const isPending = item.status?.toLowerCase() === "pending_approval";

  const handleApprove = async () => {
    setApproveLoading(true);
    try {
      await api.patch(`/v1/jamaah/${item.id}/approve/`);
      toast.success(`${item.full_name} berhasil di-approve! Notifikasi dikirim.`);
      onRefresh();
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? "Gagal approve jamaah.";
      toast.error(msg);
    } finally {
      setApproveLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) { toast.warn("Alasan penolakan wajib diisi."); return; }
    setRejectLoading(true);
    try {
      await api.patch(`/v1/jamaah/${item.id}/reject/`, { reason: rejectReason });
      toast.success(`${item.full_name} ditolak. Notifikasi dikirim.`);
      setRejectOpen(false);
      setRejectReason("");
      onRefresh();
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? "Gagal reject jamaah.";
      toast.error(msg);
    } finally {
      setRejectLoading(false);
    }
  };

  return (
    <>
      <div className="flex gap-1.5 items-center">
        {/* Approve / Reject quick buttons for pending items */}
        {isPending && (
          <>
            <Button
              size="sm"
              variant="outline"
              className="h-8 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800"
              disabled={approveLoading}
              onClick={handleApprove}
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 border-red-200 bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800"
              onClick={() => setRejectOpen(true)}
            >
              <XCircle className="w-4 h-4 mr-1.5" />
              Reject
            </Button>
          </>
        )}

        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
          title="Lihat Detail"
          onClick={() => navigate(`/admin/customers/${item.id}`)}
        >
          <Eye className="w-4 h-4 text-emerald-600" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
          title="Edit Data"
          onClick={() => navigate(`/admin/customers/form?id=${item.id}`)}
        >
          <Pencil className="w-4 h-4 text-blue-600" />
        </Button>

        <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50">
              <MoreVertical className="w-4 h-4 text-gray-500" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-xl border-slate-200 p-1">

            <DropdownMenuItem
              className="cursor-pointer rounded-lg"
              onClick={() => navigate(`/admin/payments?invoice=${item.invoice?.id}`)}
            >
              <CreditCard className="mr-2 h-4 w-4 text-slate-500" />
              Lihat Pembayaran
            </DropdownMenuItem>

            <DropdownMenuItem
              className="cursor-pointer rounded-lg"
              onClick={() => toast.info("Kirim Invoice — Coming Soon")}
            >
              <Send className="mr-2 h-4 w-4 text-slate-400" />
              <span className="text-gray-500 italic">Kirim Invoice (Soon)</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            {/* Open dialogs by closing dropdown first, then opening dialog */}
            <DropdownMenuItem
              className="cursor-pointer rounded-lg"
              onSelect={() => { setDropdownOpen(false); setTimeout(() => setUpdateStatusOpen(true), 80); }}
            >
              <ShieldCheck className="mr-2 h-4 w-4 text-indigo-500" />
              Update Status
            </DropdownMenuItem>

            <DropdownMenuItem
              className="cursor-pointer rounded-lg"
              onSelect={() => { setDropdownOpen(false); setTimeout(() => setPindahPaketOpen(true), 80); }}
            >
              <ArrowRightLeft className="mr-2 h-4 w-4 text-blue-500" />
              Pindah Paket
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              className="text-red-600 hover:bg-red-50 focus:bg-red-50 cursor-pointer rounded-lg"
              onSelect={() => { setDropdownOpen(false); setTimeout(() => setCancelOpen(true), 80); }}
            >
              <Ban className="mr-2 h-4 w-4" /> Batalkan Keberangkatan
            </DropdownMenuItem>

          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Dialogs rendered outside DropdownMenu */}
      <UpdateStatusModal
        item={item}
        open={updateStatusOpen}
        onOpenChange={setUpdateStatusOpen}
        onDone={onRefresh}
      />
      <PindahPaketModal
        item={item}
        open={pindahPaketOpen}
        onOpenChange={setPindahPaketOpen}
        onDone={onRefresh}
      />
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Batalkan Keberangkatan?</DialogTitle>
            <DialogDescription>
              Data keberangkatan <span className="font-semibold text-gray-700">"{item.full_name}"</span>{" "}
              akan dibatalkan permanen dan tagihan di-cancel. Tindakan ini tidak bisa dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="border-t pt-3">
            <DialogClose asChild>
              <Button variant="outline">Batal</Button>
            </DialogClose>
            <Button variant="destructive" onClick={() => { toast.success("Keberangkatan dibatalkan"); setCancelOpen(false); }}>
              Ya, Batalkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold tracking-tight">Tolak Pendaftaran</DialogTitle>
            <DialogDescription className="text-sm text-gray-500">
              Tolak pendaftaran <span className="font-semibold text-gray-700">{item.full_name}</span>.
              Jamaah akan menerima notifikasi penolakan beserta alasan.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Alasan Penolakan *</label>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: Data paspor tidak lengkap, foto tidak jelas..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 resize-none"
            />
          </div>
          <DialogFooter className="pt-2 border-t border-slate-100">
            <DialogClose asChild>
              <Button variant="outline" disabled={rejectLoading}>Batal</Button>
            </DialogClose>
            <Button
              onClick={handleReject}
              disabled={rejectLoading || !rejectReason.trim()}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {rejectLoading ? "Memproses..." : "Tolak & Kirim Notifikasi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Filter Options ──────────────────────────────────────────────────────────

const STATUS_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Status" },
  { value: "pending_approval", label: "⏳ Pending Approval" },
  { value: "registered", label: "Registered" },
  { value: "active", label: "Active" },
  { value: "departed", label: "Departed" },
  { value: "returned", label: "Returned" },
  { value: "cancelled", label: "Cancelled" },
  { value: "blacklist", label: "Blacklist" },
  { value: "switched", label: "Switched" },
  { value: "rejected", label: "❌ Rejected" },
];

const PASSPORT_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Passport" },
  { value: "approved", label: "✅ Approved" },
  { value: "pending", label: "⏳ Pending" },
];



const ORDERING_OPTIONS: FilterOption[] = [
  { value: "", label: "Default" },
  { value: "-created_at", label: "Terbaru" },
  { value: "created_at", label: "Terlama" },
  { value: "full_name", label: "Nama A-Z" },
  { value: "-full_name", label: "Nama Z-A" },
];

// ─── Departure Date Filter (fetches unique departure dates from packages) ────

function DepartureFilterDropdown({
  value, onChange,
}: {
  value: string;
  onChange: (val: string, label: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<{ id: number; name: string; departure_date: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isActive = value !== "";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const fetchDepartures = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/v1/paket/?page_size=100&ordering=departure_date`);
      const data = res.data?.results ?? res.data?.data ?? [];
      setList(Array.isArray(data) ? data : []);
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpen = () => {
    setOpen((v) => !v);
    if (!open) fetchDepartures();
  };

  const [displayLabel, setDisplayLabel] = useState("Keberangkatan");
  useEffect(() => {
    if (!value) setDisplayLabel("Keberangkatan");
  }, [value]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={handleOpen}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-all select-none whitespace-nowrap",
          isActive
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50",
        ].join(" ")}
      >
        <span className="max-w-[130px] truncate">{isActive ? displayLabel : "Keberangkatan"}</span>
        {isActive ? (
          <X
            className="w-3.5 h-3.5 shrink-0 opacity-80"
            onClick={(e) => { e.stopPropagation(); onChange("", "Keberangkatan"); setDisplayLabel("Keberangkatan"); setOpen(false); }}
          />
        ) : (
          <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[220px] max-h-60 overflow-y-auto rounded-xl shadow-xl py-1.5 bg-white border border-slate-200">
          {loading ? (
            <div className="px-4 py-2 text-sm text-gray-400">Loading...</div>
          ) : list.length === 0 ? (
            <div className="px-4 py-2 text-sm text-gray-400">Tidak ada tanggal</div>
          ) : (
            list.map((item) => {
              const isSelected = String(item.id) === value;
              const dateStr = item.departure_date ? new Date(item.departure_date).toLocaleDateString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }) : item.name;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onChange(String(item.id), dateStr);
                    setDisplayLabel(dateStr);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-sm text-left transition-colors hover:bg-slate-50"
                  style={{
                    background: isSelected ? "#fff1f2" : "transparent",
                    color: isSelected ? "#7a1f1f" : "#374151",
                    fontWeight: isSelected ? 600 : 400,
                  }}
                >
                  {dateStr}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function AdminCustomerPage() {
  const location = useLocation();

  const { customers, getAllData } = useCustomerStore(
    useShallow((state) => ({
      customers: state.customers,
      isLoading: state.isLoading,
      isError: state.isError,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    }))
  );

  const [renderedData, setRenderedData] = useState<Customer[]>(customers);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPassport, setFilterPassport] = useState("");
  const [filterVisa, setFilterVisa] = useState("");
  const [filterPayment, setFilterPayment] = useState("");
  const [filterPaketId, setFilterPaketId] = useState("");
  const [filterPaketName, setFilterPaketName] = useState("");
  const [filterCheckIn, setFilterCheckIn] = useState("");
  const [filterDepartureId, setFilterDepartureId] = useState("");
  const [filterOrdering, setFilterOrdering] = useState("");

  // Pagination state
  const [pagination, setPagination] = useState<{
    nextUrl: string | null;
    prevUrl: string | null;
    currentPage: number;
    totalPages: number;
    count: number;
  }>({ nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1, count: 0 });

  const activeFilterCount = [filterStatus, filterPassport, filterVisa, filterPayment, filterPaketId, filterPaketName, filterCheckIn, filterDepartureId].filter(Boolean).length;

  const applyFilters = useCallback(
    async (opts: {
      status?: string; passport?: string; visa?: string; payment?: string;
      paketId?: string; packageName?: string; checkIn?: string; departureId?: string;
      ordering?: string; search?: string;
    }) => {
      const { status = "", passport = "", visa = "", payment = "", paketId = "", packageName = "", checkIn = "", departureId = "", ordering = "", search = "" } = opts;
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (status) params.append("status", status);
      if (passport) params.append("passport_status", passport);
      if (visa) params.append("visa_status", visa);
      if (payment) params.append("invoice__status", payment);
      if (checkIn) params.append("is_checked_in", checkIn);
      if (ordering) params.append("ordering", ordering);
      params.append("page_size", "25");

      // Use package= or departureId (both point to a package id)
      const effectivePackage = paketId || departureId;

      try {
        // Use query params for package filtering (backend supports package_id or package_name)
        // If package_name is provided (from PaketFilterDropdown free-text search), use it
        // Otherwise if specific package ID selected, use package_id
        const pkgName = opts.packageName;
        let url;
        if (pkgName) {
          params.append("package_name", pkgName);
          url = `/v1/jamaah/by-paket/?${params.toString()}`;
        } else if (effectivePackage) {
          params.append("package_id", effectivePackage);
          url = `/v1/jamaah/by-paket/?${params.toString()}`;
        } else {
          url = `/v1/jamaah/?${params.toString()}`;
        }
        const res = await api.get(url);
        const payload = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
        setRenderedData(Array.isArray(payload) ? payload : []);
        // Capture pagination info - support both DRF and custom response formats
        const paginationData = res.data?.pagination ?? res.data;
        setPagination({
          nextUrl: paginationData?.next ?? null,
          prevUrl: paginationData?.previous ?? null,
          currentPage: paginationData?.current_page ?? 1,
          totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
          count: paginationData?.count ?? payload?.length ?? 0,
        });
      } catch {
        toast.error("Gagal mengambil data filter");
      }
    },
    []
  );

  // Helper to build current filter state
  const currentFilters = useCallback(() => ({
    status: filterStatus, passport: filterPassport, visa: filterVisa,
    payment: filterPayment, paketId: filterPaketId, packageName: filterPaketName, checkIn: filterCheckIn,
    departureId: filterDepartureId, ordering: filterOrdering, search: searchQuery,
  }), [filterStatus, filterPassport, filterVisa, filterPayment, filterPaketId, filterPaketName, filterCheckIn, filterDepartureId, filterOrdering, searchQuery]);

  const debouncedApplyFilters = useMemo(
    () => debounce((opts: Parameters<typeof applyFilters>[0]) => applyFilters(opts), 500),
    [applyFilters]
  );

  const handleResetAll = () => {
    setFilterStatus(""); setFilterPassport(""); setFilterVisa(""); setFilterPayment("");
    setFilterPaketId(""); setFilterPaketName(""); setFilterCheckIn(""); setFilterDepartureId(""); setFilterOrdering("");
    setSearchQuery("");
    setRenderedData(customers);
    setPagination({ nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1, count: 0 });
  };

  const handleRefresh = async () => {
    await applyFilters(currentFilters());
  };

  // ── Pagination navigation ──
  const handlePagination = async (direction: "prev" | "next" | number) => {
    let url = "";
    if (direction === "next") url = pagination.nextUrl || "";
    else if (direction === "prev") url = pagination.prevUrl || "";
    else {
      const base = pagination.nextUrl || pagination.prevUrl;
      if (!base) return;
      if (base.match(/[?&]page=\d+/)) {
        url = base.replace(/([?&])page=\d+/, `$1page=${direction}`);
      } else {
        const sep = base.includes("?") ? "&" : "?";
        url = `${base}${sep}page=${direction}`;
      }
    }
    if (!url) return;
    try {
      const res = await api.get(url);
      const payload = res.data?.results ?? res.data?.data ?? (Array.isArray(res.data) ? res.data : []);
      setRenderedData(Array.isArray(payload) ? payload : []);
      const paginationData = res.data?.pagination ?? res.data;
      setPagination({
        nextUrl: paginationData?.next ?? null,
        prevUrl: paginationData?.previous ?? null,
        currentPage: paginationData?.current_page ?? (direction === "next" ? pagination.currentPage + 1 : pagination.currentPage - 1),
        totalPages: paginationData?.total_pages ?? paginationData?.num_pages ?? 1,
        count: paginationData?.count ?? payload?.length ?? 0,
      });
    } catch { toast.error("Gagal memuat data halaman"); }
  };

  // ── export helpers ──
  const downloadFile = async (url: string, filename: string) => {
    try {
      const res = await api.get(url, { responseType: "blob" });
      const href = window.URL.createObjectURL(new Blob([res.data]));
      const a = Object.assign(document.createElement("a"), { href, download: filename });
      document.body.appendChild(a); a.click(); a.remove();
      toast.success(`${filename} berhasil didownload!`);
    } catch { toast.error("Gagal mengekspor file"); }
  };

  // ── bulk actions ──
  const handleBulkAction = async (items: Customer[], action: string) => {
    if (action === "tandai_lunas") { toast.info("Fitur ini membutuhkan update API khusus."); return; }
    toast.success(`${items.length} jamaah diproses: ${action}`);
  };

  const myBulkActions: BulkAction<Customer>[] = [
    {
      label: "✅ Approve Semua",
      onAction: async (items: Customer[]) => {
        const pendingIds = items.filter(i => i.status === "pending_approval").map(i => i.id);
        if (pendingIds.length === 0) { toast.warn("Tidak ada jamaah dengan status Pending Approval."); return; }
        try {
          await api.patch("/v1/jamaah/bulk-approve/", { ids: pendingIds });
          toast.success(`${pendingIds.length} jamaah berhasil di-approve!`);
          handleRefresh();
        } catch { toast.error("Gagal bulk approve."); }
      }
    },
    { label: "Assign Bus", onAction: (i: any) => handleBulkAction(i, "Assign Bus") },
    { label: "Ubah Status", onAction: (i: any) => handleBulkAction(i, "Ubah Status") },
    { label: "Kirim WhatsApp Broadcast", onAction: (i: any) => handleBulkAction(i, "Kirim WA Broadcast") },
    { label: "Tandai Lunas", onAction: (i: any) => handleBulkAction(i, "tandai_lunas") },
  ];

  // ── columns ──
  const CustomerColumn: ColumnConfig<any>[] = [
    {
      key: "full_name", label: "Nama Jamaah",
      render: (item) => (
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 min-w-[36px] rounded-full bg-gradient-to-br from-[#7a1f1f]/70 to-[#7a1f1f] flex items-center justify-center text-white text-sm font-bold uppercase shadow-sm">
            {item.full_name?.charAt(0) ?? "?"}
          </div>
          <div>
            <div className="font-semibold text-gray-900 text-sm leading-tight">{item.full_name}</div>
            <div className="text-xs text-gray-400 mt-0.5">{item.phone || "-"}</div>
          </div>
        </div>
      ),
    },
    {
      key: "package", label: "Paket",
      render: (item) => (
        <div>
          <div className="text-sm font-semibold text-gray-800">{item.package?.name ?? item.package_name ?? "-"}</div>
          <div className="text-xs text-gray-400">{item.package?.group ?? "Reguler"}</div>
        </div>
      ),
    },
    {
      key: "dokumen", label: "Dokumen",
      render: (item) => (
        <div className="flex flex-col gap-1">
          <span className={`text-[13px] px-2 py-0.5 rounded font-medium ${DOC_BADGE[item.passport_status] ?? DOC_BADGE.pending}`}>
            Paspor: {item.passport_status === "approved" ? "✓ OK" : "⏳ Pending"}
          </span>
        </div>
      ),
    },
    {
      key: "pembayaran", label: "Pembayaran",
      render: (item) => <PaymentBadge value={item.invoice?.status ?? "pending"} />,
    },
    {
      key: "keberangkatan", label: "Keberangkatan",
      render: (item) => (
        <div>
          <div className="text-sm font-medium text-gray-800">{item.package?.departure_date ?? "-"}</div>
          <div className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
            <Bus className="w-3 h-3" />
            Bus {item.bus?.bus_number ?? "TBA"}
            {item.seat_number && <span className="text-gray-300 mx-0.5">·</span>}
            {item.seat_number && <span>Kursi {item.seat_number}</span>}
          </div>
        </div>
      ),
    },
    {
      key: "status", label: "Status",
      render: (item) => {
        return <StatusBadge value={item.status ?? "pending_approval"} />;
      },
    },
    {
      key: "actions", label: "Aksi",
      render: (item) => <ActionCell item={item} onRefresh={handleRefresh} />,
    },
  ];

  useEffect(() => {
    applyFilters(currentFilters());
  }, [applyFilters]);

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-10">
          <h1>
            Data{" "}
            {location.pathname.split("/")[2].charAt(0).toUpperCase() +
              location.pathname.split("/")[2].slice(1)}
          </h1>

          {/* ─── Pending Approval Banner ─── */}
          {(() => {
            const pendingCount = renderedData.filter(c => c.status === "pending_approval").length;
            if (pendingCount <= 0) return null;
            return (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 mb-2">
                <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-amber-100 shrink-0">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-amber-800">
                    {pendingCount} Jamaah Menunggu Approval
                  </div>
                  <div className="text-xs text-amber-600">
                    Review dan approve data jamaah sebelum notifikasi dikirim.
                  </div>
                </div>
                <button
                  onClick={() => {
                    setFilterStatus("pending_approval");
                    applyFilters({ ...currentFilters(), status: "pending_approval" });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Lihat Pending
                </button>
              </div>
            );
          })()}

          {/* ─── Toolbar row ─── */}
          <div className="flex flex-col md:flex-row justify-between gap-3 py-3">
            {/* Search */}
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors"
                value={searchQuery}
                onChange={(e) => {
                  const v = e.target.value;
                  setSearchQuery(v);
                  debouncedApplyFilters({ ...currentFilters(), search: v });
                }}
                placeholder="Cari nama, no. telp, invoice..."
              />
            </div>

            {/* Export + Add */}
            <div className="flex gap-2 items-center shrink-0">
              <button
                onClick={() => {
                  const params = new URLSearchParams();
                  if (searchQuery) params.append("search", searchQuery);
                  if (filterStatus) params.append("status", filterStatus);
                  if (filterPassport) params.append("passport_status", filterPassport);
                  if (filterVisa) params.append("visa_status", filterVisa);
                  if (filterPayment) params.append("invoice__status", filterPayment);
                  if (filterCheckIn) params.append("is_checked_in", filterCheckIn);
                  if (filterOrdering) params.append("ordering", filterOrdering);
                  const effectivePackage = filterPaketId || filterDepartureId;
                  if (effectivePackage) params.append("package", effectivePackage);
                  const qs = params.toString() ? `?${params.toString()}` : "";
                  downloadFile(`/v1/jamaah/export-csv/${qs}`, "jamaah_export.csv");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-medium border border-slate-300 bg-white text-gray-700 hover:bg-slate-50 hover:border-slate-400 transition-all"
              >
                <FileText className="w-4 h-4 text-gray-500" />
                Export CSV
              </button>
              <button
                onClick={() => {
                  const params = new URLSearchParams();
                  if (searchQuery) params.append("search", searchQuery);
                  if (filterStatus) params.append("status", filterStatus);
                  if (filterPassport) params.append("passport_status", filterPassport);
                  if (filterVisa) params.append("visa_status", filterVisa);
                  if (filterPayment) params.append("invoice__status", filterPayment);
                  if (filterCheckIn) params.append("is_checked_in", filterCheckIn);
                  if (filterOrdering) params.append("ordering", filterOrdering);
                  const effectivePackage = filterPaketId || filterDepartureId;
                  if (effectivePackage) params.append("package", effectivePackage);
                  const qs = params.toString() ? `?${params.toString()}` : "";
                  downloadFile(`/v1/jamaah/export-excel/${qs}`, "jamaah_export.xlsx");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-medium border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-all"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel
              </button>

            </div>
          </div>

          {/* ─── Filter bar ─── */}
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100 mb-3">
            <FilterDropdown
              label="Status Jamaah"
              value={filterStatus}
              options={STATUS_OPTIONS}
              onChange={(v) => { setFilterStatus(v); applyFilters({ ...currentFilters(), status: v }); }}
            />
            <FilterDropdown
              label="Passport"
              value={filterPassport}
              options={PASSPORT_OPTIONS}
              onChange={(v) => { setFilterPassport(v); applyFilters({ ...currentFilters(), passport: v }); }}
            />
            <PaketFilterDropdown
              value={filterPaketId}
              onChange={(id) => {
                setFilterPaketId(id);
                setFilterPaketName(""); // clear free-text name when selecting from dropdown
                applyFilters({ ...currentFilters(), paketId: id, packageName: "" });
              }}
              onNameChange={(name) => {
                setFilterPaketName(name);
                setFilterPaketId(""); // clear ID when typing free-text
                applyFilters({ ...currentFilters(), paketId: "", packageName: name });
              }}
            />
            <DepartureFilterDropdown
              value={filterDepartureId}
              onChange={(id) => {
                setFilterDepartureId(id);
                applyFilters({ ...currentFilters(), departureId: id });
              }}
            />

            {/* Divider */}
            {activeFilterCount > 0 && <div className="w-px h-6 bg-slate-200 mx-1" />}

            <FilterDropdown
              label="Urutkan"
              value={filterOrdering}
              options={ORDERING_OPTIONS}
              onChange={(v) => { setFilterOrdering(v); applyFilters({ ...currentFilters(), ordering: v }); }}
            />

            {/* Reset indicator */}
            {activeFilterCount > 0 && (
              <div className="flex items-center gap-2 ml-1">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#7a1f1f] text-white text-[10px] font-bold shrink-0">
                  {activeFilterCount}
                </span>
                <button
                  onClick={handleResetAll}
                  className="flex items-center gap-1 text-sm text-[#7a1f1f] font-medium hover:underline"
                >
                  <X className="w-3.5 h-3.5" /> Reset semua
                </button>
              </div>
            )}
          </div>

          {/* ── Table ── */}
          <MyTable
            columns={CustomerColumn}
            data={renderedData}
            bulkActions={myBulkActions}
            formURL="/admin/customers/form"
            detailURL="/admin/customers"
          />
        </div>
        <MyPagination
          prevUrl={pagination.prevUrl}
          nextUrl={pagination.nextUrl}
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          onNavigate={handlePagination}
        />
      </AdminLayout>
    </>
  );
}
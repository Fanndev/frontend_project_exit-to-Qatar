import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, FileText, X, CheckCircle2, XCircle, Pencil } from "lucide-react";
import api from "../../../../../services/axios";
import { getMediaUrl } from "../../../../../config/env";
import type { Customer } from "../../../../../types/customer";

export interface JamaahDetailModalProps {
  item: Customer;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function JamaahDetailModal({ item, open, onOpenChange }: JamaahDetailModalProps) {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [previewImg, setPreviewImg] = useState<{ src: string; label: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.get(`/v1/jamaah/${item.id}/`)
      .then(res => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [open, item.id]);

  const d = data ?? item;
  const inv = d.invoice ?? {};
  const pkg = d.package ?? {};
  const bus = d.bus ?? {};

  const statusColor: Record<string, string> = {
    pending_approval: "bg-amber-100 text-amber-800 border-amber-300",
    registered: "bg-sky-100 text-sky-800 border-sky-300",
    active: "bg-emerald-100 text-emerald-800 border-emerald-300",
    departed: "bg-indigo-100 text-indigo-800 border-indigo-300",
    returned: "bg-violet-100 text-violet-800 border-violet-300",
    cancelled: "bg-red-100 text-red-800 border-red-300",
    rejected: "bg-rose-100 text-rose-800 border-rose-300",
    blacklist: "bg-gray-900 text-white border-gray-700",
  };
  const statusLabel: Record<string, string> = {
    pending_approval: "Menunggu Verifikasi", registered: "Terdaftar",
    active: "Aktif", departed: "Berangkat", returned: "Kembali",
    cancelled: "Dibatalkan", rejected: "Ditolak", blacklist: "Blacklist",
  };
  const invColor: Record<string, string> = {
    fully_paid: "bg-emerald-100 text-emerald-800 border-emerald-300",
    dp_paid: "bg-blue-100 text-blue-800 border-blue-300",
    pending: "bg-amber-100 text-amber-800 border-amber-300",
    cancelled: "bg-red-100 text-red-800 border-red-300",
  };
  const invLabel: Record<string, string> = { fully_paid: "Lunas", dp_paid: "DP Terbayar", pending: "Pending", cancelled: "Dibatalkan" };

  const Row = ({ label, value }: { label: string; value?: React.ReactNode }) => (
    <div className="flex justify-between items-start gap-3 py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-xs text-gray-400 shrink-0 w-[120px]">{label}</span>
      <span className="text-xs font-semibold text-gray-800 text-right flex-1">{value || "—"}</span>
    </div>
  );

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-3.5 w-1 rounded-full bg-[#7a1f1f]" />
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{title}</span>
      </div>
      {children}
    </div>
  );

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={() => onOpenChange(false)}
      />
      {/* Slide-over panel */}
      <div className="fixed right-0 top-0 h-full z-[61] w-full max-w-[520px] bg-[#fafafa] shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#7a1f1f] to-[#9b2c2c] px-5 py-4 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Detail Jamaah #{d.id}</span>
            <button
              onClick={() => onOpenChange(false)}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center text-white text-xl font-bold border-2 border-white/30 shrink-0">
              {d.full_name?.charAt(0)?.toUpperCase() ?? "?"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white font-bold text-lg leading-tight truncate">{d.full_name}</div>
              <div className="text-white/60 text-xs mt-0.5">{d.phone || d.email || "—"}</div>
            </div>
          </div>
          {/* Status pills */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {d.status && (
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusColor[d.status] ?? "bg-gray-100 text-gray-700 border-gray-200"}`}>
                {statusLabel[d.status] ?? d.status}
              </span>
            )}
            {inv.status && (
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${invColor[inv.status] ?? "bg-gray-100 text-gray-700 border-gray-200"}`}>
                {invLabel[inv.status] ?? inv.status}
              </span>
            )}
          </div>
        </div>

        {/* Body (scrollable) */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">Memuat data...</div>
          ) : (
            <>
              {/* ── Foto Dokumen ── */}
              <div className="grid grid-cols-2 gap-3">
                {[{ src: d.passport_photo, label: "Foto Paspor" }, { src: d.ktp_photo, label: "Foto KTP" }].map(({ src, label }) => {
                  const url = getMediaUrl(src);
                  return (
                    <div key={label} className="relative group">
                      {url ? (
                        <button
                          type="button"
                          onClick={() => setPreviewImg({ src: url, label })}
                          className="block w-full rounded-xl overflow-hidden border border-slate-200 shadow-sm aspect-[4/3] bg-slate-100 hover:shadow-md transition-shadow"
                        >
                          <img src={url} alt={label} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                            <Eye className="w-6 h-6 text-white drop-shadow-lg" />
                          </div>
                        </button>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1.5 h-[100px] rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 text-gray-300">
                          <FileText className="w-6 h-6 opacity-50" />
                          <span className="text-[10px]">{label} kosong</span>
                        </div>
                      )}
                      <div className="text-[10px] text-center text-gray-400 mt-1.5 font-medium">{label}</div>
                    </div>
                  );
                })}
              </div>

              {/* ── Data Pribadi ── */}
              <Section title="Data Pribadi">
                <Row label="Nama Lengkap" value={d.full_name} />
                <Row label="No. KTP" value={d.ktp_number} />
                <Row label="Jenis Kelamin" value={d.gender === "male" ? "Laki-laki" : d.gender === "female" ? "Perempuan" : d.gender} />
                <Row label="Tempat Lahir" value={d.place_of_birth} />
                <Row label="Tanggal Lahir" value={d.date_of_birth ? new Date(d.date_of_birth).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : undefined} />
                <Row label="No. HP" value={d.phone} />
                <Row label="Email" value={d.email} />
                <Row label="Domisili" value={d.domicile} />
                <Row label="Profesi (Saudi)" value={d.profession_saudi} />
              </Section>

              {/* ── Data Paspor ── */}
              <Section title="Data Paspor">
                <Row label="No. Paspor" value={d.passport_number} />
                <Row label="Tanggal Terbit" value={d.passport_issue_date ? new Date(d.passport_issue_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : undefined} />
                <Row label="Kedaluwarsa" value={d.passport_expiry_date ? new Date(d.passport_expiry_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : undefined} />
                <Row label="Tempat Terbit" value={d.place_of_issue} />
              </Section>

              {/* ── Alamat & Kontak ── */}
              <Section title="Alamat & Kontak Darurat">
                <Row label="Alamat Saudi" value={d.saudi_address} />
                <Row label="Kontak Darurat (ID)" value={d.emergency_contact_indonesia} />
                <Row label="Kontak Darurat (SA)" value={d.emergency_contact_saudi} />
              </Section>

              {/* ── Paket & Bus ── */}
              <Section title="Paket & Bus">
                <Row label="Paket" value={pkg.name ?? d.package_name} />
                <Row label="Tanggal Berangkat" value={pkg.departure_date ? new Date(pkg.departure_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : undefined} />
                <Row label="Bus" value={bus.bus_number ? `Bus ${bus.bus_number}` : undefined} />
                <Row label="Nomor Kursi" value={d.seat_number ? `Kursi ${d.seat_number}` : undefined} />
              </Section>

              {/* ── Invoice ── */}
              <Section title="Tagihan & Pembayaran">
                <Row label="No. Invoice" value={inv.invoice_number ?? d.invoice_number} />
                <Row label="Total" value={inv.total_amount ? `Rp ${Number(inv.total_amount).toLocaleString("id-ID")}` : undefined} />
                <Row label="DP" value={inv.dp_amount ? `Rp ${Number(inv.dp_amount).toLocaleString("id-ID")}` : undefined} />
                <Row label="Sisa" value={inv.remaining_amount ? `Rp ${Number(inv.remaining_amount).toLocaleString("id-ID")}` : undefined} />
              </Section>

              {/* ── Approval info ── */}
              {(d.approved_at || d.rejection_reason) && (
                <Section title="Info Verifikasi">
                  {d.status === "rejected" ? (
                    <div className="flex items-start gap-2 text-red-700 text-xs bg-red-50 rounded-lg p-3">
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div><span className="font-bold">Alasan penolakan: </span>{d.rejection_reason}</div>
                    </div>
                  ) : d.approved_at ? (
                    <div className="flex items-start gap-2 text-emerald-700 text-xs bg-emerald-50 rounded-lg p-3">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <div><span className="font-bold">Approved: </span>{d.approved_by_name || "Admin"} — {new Date(d.approved_at).toLocaleString("id-ID")}</div>
                    </div>
                  ) : null}
                </Section>
              )}
            </>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white shrink-0 flex gap-2">
          <button
            onClick={() => navigate(`/admin/customers/${d.id}`)}
            className="flex-1 py-2 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-gray-700 hover:bg-slate-50 transition-all flex items-center justify-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" /> Halaman Detail
          </button>
          <button
            onClick={() => navigate(`/admin/customers/form?id=${d.id}`)}
            className="flex-1 py-2 rounded-lg text-xs font-semibold bg-[#7a1f1f] text-white hover:bg-[#631818] transition-all flex items-center justify-center gap-1.5"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit Data
          </button>
        </div>
      </div>

      {/* Image fullscreen preview */}
      {previewImg && (
        <div
          className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center"
          onClick={() => setPreviewImg(null)}
        >
          <div className="relative flex flex-col items-center gap-3 max-w-[92vw] max-h-[92vh]" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between w-full">
              <span className="text-white/60 text-xs font-bold uppercase tracking-widest">{previewImg.label}</span>
              <button
                onClick={() => setPreviewImg(null)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-all ml-4"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewImg.src}
              alt={previewImg.label}
              className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}

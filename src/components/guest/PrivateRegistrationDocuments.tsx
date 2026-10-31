import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Lock, ShieldCheck } from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import {
  privateDocumentTypes,
  requestRegistrationDocument,
  saveDocumentBlob,
  type PrivateDocumentType,
} from "../../services/registrationDocuments";

const names: Record<PrivateDocumentType, string> = {
  passport: "Foto Paspor Pendaftaran",
  ticket: "Tiket PDF Pendaftaran",
  previous_visa: "Visa Sebelumnya (Reactivation)",
};

export default function PrivateRegistrationDocuments({
  jamaahId,
  serviceType,
}: {
  jamaahId: number;
  serviceType: string;
}) {
  const token = useBookingStore((state) => state.registrationToken);
  const version = useBookingStore((state) => state.bookingVersion);
  const [pending, setPending] = useState<PrivateDocumentType | null>(null);
  const [message, setMessage] = useState("");
  const controller = useRef<AbortController | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    busy.current = false;
    setPending(null);
    setMessage("");
    return () => controller.current?.abort();
  }, [jamaahId, token, version]);

  if (!["visa_only", "reactivation_visa"].includes(serviceType)) return null;
  const documents = privateDocumentTypes(jamaahId, serviceType);

  async function download(type: PrivateDocumentType) {
    if (busy.current) return;
    busy.current = true;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setPending(type);
    setMessage("");
    try {
      const result = await requestRegistrationDocument(
        jamaahId,
        type,
        current.signal,
      );
      if (result && !current.signal.aborted) {
        saveDocumentBlob(result.blob, result.filename);
        setMessage("Unduhan dokumen pendaftaran dimulai.");
      }
    } catch (error) {
      if (!current.signal.aborted)
        setMessage(
          error instanceof Error
            ? error.message
            : "Gagal mengunduh dokumen. Coba lagi.",
        );
    } finally {
      if (!current.signal.aborted) {
        busy.current = false;
        setPending(null);
      }
    }
  }

  return (
    <section
      className="bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xs"
      aria-label="Dokumen pendaftaran privat"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center justify-center shrink-0">
            <Lock size={18} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-amber-800/80 uppercase tracking-widest block">
              Dokumen Pendaftaran Privat
            </span>
            <h4 className="font-serif text-base font-bold text-slate-900">
              Salinan Berkas Registrasi Awal
            </h4>
          </div>
        </div>
        <span className="text-[11px] text-slate-500 font-medium self-start sm:self-center bg-slate-50 px-3 py-1 rounded-full border border-slate-200/60">
          Terenkripsi &amp; Terlindungi
        </span>
      </div>

      <p className="text-xs text-slate-500 leading-relaxed font-light">
        Salinan berkas yang Anda unggah saat pendaftaran mandiri, terpisah dari dokumen perjalanan resmi yang diterbitkan oleh admin.
      </p>

      {!documents.length ? (
        <div
          role="status"
          className="bg-amber-50/50 border border-amber-200/70 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900 leading-relaxed font-medium"
        >
          <ShieldCheck size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-amber-950 mb-0.5">Sesi Registrasi Tidak Aktif</p>
            <p className="text-amber-900/80">
              Dokumen pendaftaran privat memerlukan sesi registrasi pemilik yang sah pada perangkat ini. Silakan hubungi admin operasional jika Anda memerlukan verifikasi ulang berkas.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {documents.map((type) => (
            <button
              key={type}
              type="button"
              disabled={pending !== null}
              onClick={() => void download(type)}
              className="!min-h-0 flex items-center justify-between p-3.5 !bg-white border !border-slate-200 hover:!border-brand-primary/60 hover:!bg-amber-50/20 rounded-2xl text-xs font-bold !text-slate-700 hover:!text-brand-primary transition-all shadow-2xs disabled:opacity-50 group cursor-pointer"
            >
              <div className="flex items-center gap-2.5 truncate pr-2">
                <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-brand-primary/10 group-hover:text-brand-primary text-slate-500 flex items-center justify-center shrink-0 transition-colors">
                  {pending === type ? (
                    <Loader2 className="animate-spin shrink-0" size={15} />
                  ) : (
                    <Download className="shrink-0" size={15} />
                  )}
                </div>
                <span className="truncate">{pending === type ? "Mengunduh…" : names[type]}</span>
              </div>
              <span className="text-[10px] text-slate-400 group-hover:text-brand-primary uppercase font-bold shrink-0">
                Unduh PDF
              </span>
            </button>
          ))}
        </div>
      )}

      {message && (
        <p role="status" className="text-xs text-slate-600 font-medium bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
          {message}
        </p>
      )}
    </section>
  );
}

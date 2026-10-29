import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Lock } from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import {
  privateDocumentTypes,
  requestRegistrationDocument,
  saveDocumentBlob,
  type PrivateDocumentType,
} from "../../services/registrationDocuments";
const names: Record<PrivateDocumentType, string> = {
  passport: "Foto paspor yang diunggah saat pendaftaran",
  ticket: "Tiket PDF yang diunggah saat pendaftaran",
  previous_visa: "Visa sebelumnya untuk Reactivation",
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
      className="bg-gray-50 border border-gray-100 rounded-3xl p-5 space-y-3 shadow-sm"
      aria-label="Dokumen pendaftaran privat"
    >
      <h3 className="text-xs font-bold text-gray-700 uppercase tracking-widest flex items-center gap-2">
        <Lock size={15} />
        Dokumen Pendaftaran Privat
      </h3>
      <p className="text-xs text-gray-500">
        Salinan berkas yang Anda unggah saat pendaftaran, terpisah dari dokumen
        perjalanan yang diterbitkan admin.
      </p>
      {!documents.length ? (
        <p role="status" className="text-xs text-amber-800">
          Dokumen pendaftaran privat memerlukan sesi registrasi pemilik yang
          sah. Sesi tidak tersedia untuk jamaah ini. Hubungi operator jika Anda
          membuka kembali tracker tanpa sesi tersebut.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {documents.map((type) => (
            <button
              key={type}
              type="button"
              disabled={pending !== null}
              onClick={() => void download(type)}
              className="flex items-center justify-center gap-2 p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:border-brand-primary hover:text-brand-primary disabled:opacity-50"
            >
              {pending === type ? (
                <Loader2 className="animate-spin shrink-0" size={16} />
              ) : (
                <Download className="shrink-0" size={16} />
              )}
              <span>{pending === type ? "Mengunduh…" : names[type]}</span>
            </button>
          ))}
        </div>
      )}
      {message && (
        <p role="status" className="text-xs text-gray-700">
          {message}
        </p>
      )}
    </section>
  );
}

import { useEffect, useState } from "react";
import { CheckCircle2, Upload } from "lucide-react";

interface Props {
  label: string;
  file: File | null;
  existingUrl?: string | null;
  onSelect: (file: File) => void;
}

export default function RegistrationDocumentUpload({
  label,
  file,
  existingUrl,
  onSelect,
}: Props) {
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  useEffect(() => { setPreviewFailed(false); }, [file, existingUrl]);
  useEffect(() => {
    if (!file) { setLocalPreview(null); return; }
    const url = URL.createObjectURL(file);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const preview = localPreview || existingUrl;
  const ready = Boolean(file || existingUrl);
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
        {label} *
      </p>
      <label
        className={`relative flex min-h-[180px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-5 text-center transition-colors focus-within:ring-2 focus-within:ring-brand-primary/20 ${
          ready
            ? "border-emerald-300 bg-emerald-50"
            : "border-gray-200 bg-[#FAF8F5] hover:border-brand-primary/50"
        }`}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const selected = event.dataTransfer.files?.[0];
          if (selected) onSelect(selected);
        }}
      >
        <input
          type="file"
          aria-label={label}
          accept="image/jpeg,image/png,image/webp"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          onChange={(event) => {
            const selected = event.target.files?.[0];
            if (selected) onSelect(selected);
            event.target.value = "";
          }}
        />
        <span
          className={`flex size-12 items-center justify-center rounded-full text-white shadow-sm ${file ? "bg-emerald-600" : "bg-brand-primary"}`}
        >
          {ready ? (
            <CheckCircle2 aria-hidden="true" size={24} />
          ) : (
            <Upload aria-hidden="true" size={22} />
          )}
        </span>
        <span
          className={`max-w-full break-all text-sm font-bold ${file ? "text-emerald-800" : "text-gray-700"}`}
        >
          {ready ? (
            file?.name || "Dokumen sudah tersimpan"
          ) : (
            <>
              Tarik berkas ke sini, atau{" "}
              <span className="text-brand-primary underline">Pilih File</span>
            </>
          )}
        </span>
        <span
          role="status"
          className={`text-xs leading-relaxed ${ready ? "text-emerald-700" : "text-gray-500"}`}
        >
          {file
            ? `Berkas siap dikirim (${(file.size / 1024 / 1024).toFixed(2)} MB). Klik untuk mengganti.`
            : existingUrl
            ? "Dokumen tersimpan. Klik untuk mengubah foto."
            : "JPG, PNG, atau WEBP, maksimal 10 MB. Pastikan identitas terbaca jelas."}
        </span>
      </label>
      {preview && <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
        {previewFailed ? <p className="text-xs text-emerald-800">Dokumen sudah tersimpan, tetapi pratinjau tidak dapat dibuka. Anda tetap bisa mengganti foto di atas.</p> : <>
          <img src={preview} alt={`Pratinjau ${label.toLowerCase()}`} onError={() => setPreviewFailed(true)} className="max-h-48 w-full rounded-lg object-contain" />
          <a href={preview} target="_blank" rel="noopener noreferrer" className="inline-flex text-xs font-semibold text-emerald-800 underline underline-offset-2">Lihat foto {label.toLowerCase()} ukuran penuh</a>
        </>}
      </div>}
    </div>
  );
}

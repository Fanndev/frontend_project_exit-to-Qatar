import React, { useRef } from "react";
import { CheckCircle2, Upload, Camera, FileText } from "lucide-react";
import { FormField } from "./FormField";

export interface DocumentUploadProps {
  name: string;
  label?: string;
  file: File | null;
  disabled?: boolean;
  onFile: (file: File) => void;
  errors?: Record<string, string>;
  isPassport?: boolean;
  acceptedFormats?: string;
  maxSizeMB?: number;
}

export const DocumentUpload: React.FC<DocumentUploadProps> = ({
  name,
  label,
  file,
  disabled = false,
  onFile,
  errors = {},
  isPassport,
  acceptedFormats,
  maxSizeMB,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const passportMode = isPassport !== undefined ? isPassport : name === "passport_photo";
  const formats = acceptedFormats || (passportMode ? "image/jpeg,image/png,image/jpg,image/webp" : "application/pdf");
  const maxLimitMB = maxSizeMB || (passportMode ? 5 : 10);

  return (
    <FormField
      name={name}
      label={label}
      errors={errors}
      required
      icon={passportMode ? <Camera size={14} /> : <FileText size={14} />}
    >
      <div
        className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all ${
          file
            ? "border-emerald-300 bg-emerald-50/30"
            : errors[name]
              ? "border-rose-300 bg-rose-50/30"
              : "border-gray-200 bg-white hover:border-brand-primary/40 hover:bg-brand-primary/[0.02]"
        }`}
      >
        <div className="flex flex-col items-center justify-center space-y-2.5">
          {file ? (
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-xs">
              <CheckCircle2 size={24} />
            </div>
          ) : (
            <div className="w-12 h-12 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center shadow-xs">
              <Upload size={22} />
            </div>
          )}

          {file ? (
            <div className="space-y-0.5 w-full min-w-0 px-2">
              <p
                title={file.name}
                className="text-sm font-bold text-gray-900 truncate max-w-full"
              >
                {file.name}
              </p>
              <p className="text-xs text-emerald-700 font-semibold">
                {(file.size / 1024 / 1024).toFixed(2)} MB • Berkas Terpilih
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-bold text-gray-800">
                {label || (passportMode ? "Unggah Foto Halaman Depan Paspor" : "Unggah Tiket Pesawat (PDF)")}
              </p>
              <p className="text-[11px] text-gray-500">
                {passportMode
                  ? `Format JPG, JPEG, PNG (Maksimal ${maxLimitMB} MB)`
                  : `Format Dokumen Resmi PDF (Maksimal ${maxLimitMB} MB)`}
              </p>
            </div>
          )}

          <div className="pt-1">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-gray-300 hover:border-brand-primary hover:text-brand-primary font-bold text-xs text-gray-700 shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <Upload size={13} />
              <span>
                {file
                  ? "Ganti Berkas"
                  : passportMode
                    ? "Pilih Foto"
                    : "Pilih Dokumen PDF"}
              </span>
            </button>
            <input
              ref={inputRef}
              type="file"
              name={name}
              accept={formats}
              disabled={disabled}
              className="hidden"
              onChange={(e) => {
                const selectedFile = e.target.files?.[0];
                if (selectedFile) onFile(selectedFile);
                e.target.value = "";
              }}
            />
          </div>
        </div>
      </div>
    </FormField>
  );
};

export default DocumentUpload;

import React, { useEffect } from "react";
import { UserCheck, MessageCircle, X, ShieldAlert } from "lucide-react";
import { useSettingsStore } from "../../stores/settingsStore";
import { company } from "../../config/company";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";

interface DuplicateDataModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message?: string;
  duplicateField?: string;
  jamaahName?: string;
  adminWaNumber?: string;
}

export const DuplicateDataModal: React.FC<DuplicateDataModalProps> = ({
  open,
  onOpenChange,
  message,
  duplicateField,
  jamaahName,
  adminWaNumber: propAdminWaNumber,
}) => {
  const { settings, fetchSettings } = useSettingsStore();

  useEffect(() => { if (open) fetchSettings(); }, [open, fetchSettings]);

  const adminWaNumber = (propAdminWaNumber || settings?.ADMIN_WA || settings?.COMPANY_WA || company.whatsappNumber).replace(/\D/g, "");
  const waText = encodeURIComponent(
    `Assalamu'alaikum Admin Exit by Misykat,\n\nSaya ingin konfirmasi status pendaftaran jamaah${
      jamaahName ? ` atas nama *${jamaahName}*` : ""
    }. Pada saat mendaftar di website, muncul informasi bahwa data sudah terdaftar sebelumnya. Mohon bantuannya untuk pengecekan status invoice / pendaftaran saya. Terima kasih.`
  );
  const waUrl = `https://wa.me/${adminWaNumber}?text=${waText}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-[32px] p-6 sm:p-8 bg-white border border-gray-100 shadow-2xl overflow-hidden">
        <DialogHeader className="flex flex-col items-center text-center space-y-4">
          
          {/* Badge & Icon */}
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-amber-50 border-4 border-amber-100 flex items-center justify-center text-amber-600 shadow-inner">
              <UserCheck size={32} className="stroke-[2.5]" />
            </div>
            <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md">
              <ShieldAlert size={14} />
            </span>
          </div>

          <div className="space-y-1">
            <div className="inline-block px-3 py-1 bg-amber-100/70 text-amber-800 rounded-full text-[10px] font-black uppercase tracking-wider mb-1">
              Sistem Anti-Duplikasi
            </div>
            <DialogTitle className="text-xl font-black text-gray-900 tracking-tight">
              Data Jamaah Sudah Terdaftar
            </DialogTitle>
          </div>

          <DialogDescription className="text-xs text-gray-600 font-medium leading-relaxed px-1 text-center">
            {message ||
              "Data identitas Anda sudah tersimpan di sistem kami sebelumnya. Pendaftaran ditolak secara otomatis untuk mencegah duplikasi data."}
          </DialogDescription>
        </DialogHeader>

        {/* Informative Guidance Box */}
        <div className="mt-4 bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2.5">
          <p className="text-[11px] font-bold text-slate-700">
            ℹ️ Apa yang perlu Anda lakukan?
          </p>
          <ul className="text-[11px] text-slate-600 space-y-1.5 list-disc pl-4 font-normal">
            <li>
              Jika Anda <strong>sudah pernah mendaftar</strong>, data Anda sudah aman masuk ke database kami. Silakan hubungi admin untuk informasi invoice & pembayaran.
            </li>
            {duplicateField && (
              <li>
                Data yang terdeteksi sama: <strong className="text-slate-800">{duplicateField}</strong>.
              </li>
            )}
            <li>
              Jika ingin mendaftarkan jamaah lain, mohon periksa kembali NIK dan Nomor Paspor agar sesuai.
            </li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-700/20"
          >
            <MessageCircle size={16} /> Hubungi Admin WA
          </a>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="py-3.5 px-5 bg-gray-100 hover:bg-gray-200 active:scale-95 text-gray-700 rounded-2xl font-bold text-xs transition-all flex items-center justify-center gap-1.5"
          >
            <X size={14} /> Tutup
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DuplicateDataModal;

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import {
  DollarSign,
  Coins,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User,
  Calculator,
} from "lucide-react";
import { toast } from "react-toastify";
import api from "../../services/axios";

import { useSettingsStore } from "../../stores/settingsStore";
import { getSarRate, formatRupiah, formatSar, convertIdrToSar, convertSarToIdr } from "../../utils/currency";

interface EditDpModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: number | string | null;
  jamaahName: string;
  variantName?: string;
  busSeatInfo?: string;
  totalAmount: number; // in IDR
  initialDpAmount?: number | null; // in IDR
  currentStatus?: string;
  sarRate?: number;
  onSuccess: () => Promise<void> | void;
}

export { formatRupiah, formatSar };

export const EditDpModal: React.FC<EditDpModalProps> = ({
  open,
  onOpenChange,
  invoiceId,
  jamaahName,
  variantName,
  busSeatInfo,
  totalAmount = 0,
  initialDpAmount = null,
  sarRate: propSarRate,
  onSuccess,
}) => {
  const { settings } = useSettingsStore();
  const activeSarRate = propSarRate && propSarRate > 0 ? propSarRate : getSarRate(settings);

  const [currency, setCurrency] = useState<"IDR" | "SAR">("IDR");
  const [amountInput, setAmountInput] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initialize input value when modal opens
  useEffect(() => {
    if (open) {
      setErrorMsg(null);
      // Default: initial DP amount if available, otherwise 1.500.000 or totalAmount
      const defaultDp =
        initialDpAmount !== null && initialDpAmount !== undefined && initialDpAmount > 0
          ? initialDpAmount
          : Math.min(1500000, totalAmount > 0 ? totalAmount : 1500000);

      if (currency === "IDR") {
        setAmountInput(defaultDp.toString());
      } else {
        setAmountInput(convertIdrToSar(defaultDp, activeSarRate).toString());
      }
    }
  }, [open, initialDpAmount, totalAmount, activeSarRate]);

  // Handle currency toggle conversion
  const handleCurrencyChange = (newCurrency: "IDR" | "SAR") => {
    if (newCurrency === currency) return;
    const numericVal = parseFloat(amountInput.replace(/\D/g, "")) || 0;
    if (newCurrency === "SAR") {
      // IDR -> SAR
      const converted = convertIdrToSar(numericVal, activeSarRate);
      setAmountInput(converted > 0 ? converted.toString() : "");
    } else {
      // SAR -> IDR
      const converted = convertSarToIdr(numericVal, activeSarRate);
      setAmountInput(converted > 0 ? converted.toString() : "");
    }
    setCurrency(newCurrency);
  };

  // Compute calculated amounts in IDR
  const parsedRawNumber = parseFloat(amountInput.replace(/\D/g, "")) || 0;
  const currentDpIdr = currency === "SAR" ? convertSarToIdr(parsedRawNumber, activeSarRate) : parsedRawNumber;
  const currentDpSar = convertIdrToSar(currentDpIdr, activeSarRate);
  const totalSar = convertIdrToSar(totalAmount, activeSarRate);

  const remainingIdr = Math.max(0, totalAmount - currentDpIdr);
  const remainingSar = Math.max(0, totalSar - currentDpSar);

  const isOverpaid = currentDpIdr > totalAmount;
  const isFullyPaid = currentDpIdr >= totalAmount && totalAmount > 0;

  // Dynamic Preset chips based on active rate
  const idrPresets = [
    { label: "Rp 1.500.000 (Standar)", val: 1500000 },
    { label: "Rp 2.000.000", val: 2000000 },
    { label: "Rp 2.500.000", val: 2500000 },
    { label: "Rp 3.000.000", val: 3000000 },
    { label: "Lunas (Full)", val: totalAmount },
  ];

  const sarPresets = [
    { label: `SAR ${convertIdrToSar(1500000, activeSarRate)} (≈1.5jt)`, val: convertIdrToSar(1500000, activeSarRate) },
    { label: `SAR ${convertIdrToSar(2000000, activeSarRate)} (≈2.0jt)`, val: convertIdrToSar(2000000, activeSarRate) },
    { label: `SAR ${convertIdrToSar(2500000, activeSarRate)} (≈2.5jt)`, val: convertIdrToSar(2500000, activeSarRate) },
    { label: `SAR ${convertIdrToSar(3000000, activeSarRate)} (≈3.0jt)`, val: convertIdrToSar(3000000, activeSarRate) },
    { label: "SAR Lunas", val: totalSar },
  ];


  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!invoiceId) {
      toast.error("ID Invoice tidak valid.");
      return;
    }

    if (currentDpIdr <= 0) {
      setErrorMsg("Nominal DP harus lebih dari 0.");
      return;
    }

    if (isOverpaid) {
      setErrorMsg(`Nominal DP (${formatRupiah(currentDpIdr)}) tidak boleh melebihi total tagihan (${formatRupiah(totalAmount)}).`);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const targetStatus = isFullyPaid ? "fully_paid" : "dp_paid";
      await api.patch(`/v1/invoice/${invoiceId}/`, {
        dp_amount: currentDpIdr,
        remaining_amount: remainingIdr,
        status: targetStatus,
      });

      toast.success(
        `Berhasil menyimpan DP ${formatRupiah(currentDpIdr)} (${formatSar(currentDpSar)}) untuk ${jamaahName}.`
      );
      await onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      console.error("Failed to update DP amount:", err);
      const msg = err.response?.data?.message || err.response?.data?.detail || "Gagal memperbarui data DP invoice.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-gray-100 overflow-hidden">
        <DialogHeader className="text-left space-y-1.5 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#8B1E3F]/10 text-[#8B1E3F] flex items-center justify-center shrink-0">
              <Coins size={22} />
            </div>
            <div>
              <DialogTitle className="text-lg font-black text-gray-900 tracking-tight">
                Atur Nominal DP / Pembayaran
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-500 font-medium">
                Pilih mata uang dan isi nominal transfer DP jamaah.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Info Jamaah Card */}
        <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-100/80 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-900">
              <User size={14} className="text-[#8B1E3F]" />
              <span className="truncate max-w-[200px]">{jamaahName}</span>
            </div>
            {busSeatInfo && (
              <span className="text-[11px] font-semibold text-gray-500 bg-white px-2 py-0.5 rounded-md border border-gray-200/60">
                {busSeatInfo}
              </span>
            )}
          </div>
          {variantName && (
            <p className="text-[11px] text-gray-500 font-medium">{variantName}</p>
          )}
          <div className="pt-2 border-t border-dashed border-gray-200 flex items-center justify-between text-xs">
            <span className="text-gray-500 font-medium">Total Tagihan:</span>
            <div className="text-right">
              <span className="font-extrabold text-gray-900">{formatRupiah(totalAmount)}</span>
              <span className="text-amber-700 font-bold ml-1.5 text-[11px]">({formatSar(totalSar)})</span>
            </div>
          </div>
        </div>

        {/* Currency Switcher */}
        <div className="space-y-2 pt-1">
          <label className="text-xs font-black uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
            <DollarSign size={14} className="text-[#8B1E3F]" />
            Mata Uang Pembayaran
          </label>
          <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1.5 rounded-2xl border border-gray-200">
            <button
              type="button"
              onClick={() => handleCurrencyChange("IDR")}
              className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 border-2 ${
                currency === "IDR"
                  ? "bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-md"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <span className="text-sm">🇮🇩</span> Rupiah (IDR / Rp)
            </button>
            <button
              type="button"
              onClick={() => handleCurrencyChange("SAR")}
              className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 border-2 ${
                currency === "SAR"
                  ? "bg-amber-600 text-white border-amber-600 shadow-md"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <span className="text-sm">🇸🇦</span> Real Saudi (SAR)
            </button>
          </div>
        </div>

        {/* Amount Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black uppercase tracking-wider text-gray-700">
              Nominal DP Yang Ditransfer
            </label>
            <span className="text-xs text-gray-600 font-bold">Kurs: 1 SAR ≈ Rp 4.200</span>
          </div>
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-xs text-gray-600 select-none bg-gray-100 px-2 py-1 rounded-md border border-gray-200">
              {currency === "IDR" ? "Rp" : "SAR"}
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={
                amountInput
                  ? (parseFloat(amountInput.replace(/\D/g, "")) || 0).toLocaleString("id-ID")
                  : ""
              }
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, "");
                setAmountInput(raw);
                setErrorMsg(null);
              }}
              placeholder={currency === "IDR" ? "Contoh: 2.000.000" : "Contoh: 500"}
              className="w-full pl-16 pr-4 py-3 rounded-2xl border-2 border-gray-300 focus:border-[#8B1E3F] focus:ring-4 focus:ring-[#8B1E3F]/10 text-gray-900 font-black text-base bg-white transition-all outline-none"
            />
          </div>

          {/* Quick Preset Buttons */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(currency === "IDR" ? idrPresets : sarPresets).map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setAmountInput(preset.val.toString());
                  setErrorMsg(null);
                }}
                className={`text-xs font-extrabold px-3 py-1.5 rounded-xl border-2 transition-all ${
                  (currency === "IDR" ? currentDpIdr : currentDpSar) === preset.val
                    ? "bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-sm"
                    : "bg-white text-gray-800 border-gray-300 hover:bg-gray-50 hover:border-gray-400"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Calculation Preview Card */}
        <div className="bg-blue-50/90 rounded-2xl p-4 border-2 border-blue-200 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-black text-blue-950">
            <Calculator size={15} className="text-blue-700" />
            <span>Rincian Pembayaran Otomatis</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-gray-700 font-bold">Nominal DP Dibayar:</span>
              <div className="text-right font-black text-blue-950 text-sm">
                <span>{formatRupiah(currentDpIdr)}</span>
                <span className="text-amber-800 ml-1.5 font-bold text-xs">({formatSar(currentDpSar)})</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-blue-200">
              <span className="text-gray-700 font-bold">Sisa Yang Harus Dilunasi:</span>
              <div className="text-right font-black text-sm">
                {isFullyPaid ? (
                  <span className="text-emerald-700 font-black flex items-center justify-end gap-1">
                    <CheckCircle2 size={14} /> Lunas (Rp 0)
                  </span>
                ) : (
                  <>
                    <span className="text-rose-700 font-black">{formatRupiah(remainingIdr)}</span>
                    <span className="text-amber-800 ml-1.5 font-bold text-xs">({formatSar(remainingSar)})</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1.5 text-xs text-gray-700 font-bold">
              <span>Status Yang Disimpan:</span>
              <span
                className={`font-black uppercase px-2.5 py-1 rounded-lg border ${
                  isFullyPaid
                    ? "bg-emerald-100 text-emerald-900 border-emerald-300"
                    : "bg-blue-100 text-blue-900 border-blue-300"
                }`}
              >
                {isFullyPaid ? "✅ LUNAS (FULLY PAID)" : "💰 DP LUNAS"}
              </span>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="bg-rose-50 text-rose-700 text-xs font-bold p-3 rounded-xl flex items-start gap-2 border border-rose-200">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="flex-1 py-3 px-4 rounded-2xl bg-white hover:bg-gray-100 text-gray-800 text-xs font-black border-2 border-gray-300 transition-colors disabled:opacity-50 shadow-sm"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => handleSubmit()}
            disabled={isSubmitting || currentDpIdr <= 0 || isOverpaid}
            className="flex-1 py-3 px-4 rounded-2xl bg-[#8B1E3F] hover:bg-[#731934] text-white text-xs font-black transition-all shadow-lg shadow-rose-900/20 border-2 border-[#8B1E3F] flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={15} />
                <span>Simpan DP</span>
              </>
            )}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditDpModal;

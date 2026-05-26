import { useNavigate, useSearchParams } from "react-router-dom";
import { useShallow } from "zustand/shallow";
import { useState, useEffect } from "react";
import {
  ChevronLeft,
  Building2,
  CreditCard,
  User,
  Star,
  StickyNote,
  Landmark,
  Check,
  ChevronDown,
  Loader2,
} from "lucide-react";
import { Button } from "../../../../components/ui/button";
import useBankAccountStore from "../../../../stores/bankAccountStore";
import AdminLayout from "../../../../layouts/AdminLayout";

// ─── Bank Options ─────────────────────────────────────────────────────────────

const BANK_OPTIONS = [
  { value: "bri", label: "Bank BRI", gradient: "from-blue-600 to-blue-800" },
  { value: "bca", label: "Bank BCA", gradient: "from-sky-500 to-blue-700" },
  { value: "mandiri", label: "Bank Mandiri", gradient: "from-amber-500 to-yellow-700" },
  { value: "bni", label: "Bank BNI", gradient: "from-orange-500 to-orange-700" },
  { value: "cimb", label: "CIMB Niaga", gradient: "from-red-600 to-red-800" },
  { value: "jago", label: "Bank Jago", gradient: "from-yellow-600 to-yellow-800" },
  { value: "btpn", label: "Bank BTPN", gradient: "from-orange-600 to-yellow-400" }
];

// ─── Toggle Switch ────────────────────────────────────────────────────────────

function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50/50 transition-colors cursor-pointer group">
      <div>
        <div className="text-sm font-semibold text-gray-800">{label}</div>
        {description && <div className="text-xs text-gray-400 mt-0.5">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a1f1f]/30 focus-visible:ring-offset-2 ${checked ? "bg-[#7a1f1f]" : "bg-gray-200"
          }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ${checked ? "translate-x-5" : "translate-x-0"
            }`}
        />
      </button>
    </label>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function BankAccountForm() {
  const { isLoading, bankAccounts, createData, updateData } = useBankAccountStore(
    useShallow((state) => ({
      isLoading: state.isLoading,
      bankAccounts: state.bankAccounts,
      createData: state.createData,
      updateData: state.updateData,
    })),
  );

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const id = searchParams.get("id");

  const existingAccount: any = bankAccounts.find((item) => String(item.id) === id);

  // Form state
  const [bankName, setBankName] = useState("");
  const [customBank, setCustomBank] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [holderName, setHolderName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [notes, setNotes] = useState("");
  const [bankDropdownOpen, setBankDropdownOpen] = useState(false);

  // Populate on edit
  useEffect(() => {
    if (existingAccount && id) {
      const matchedBank = BANK_OPTIONS.find(
        (b) => b.value.toLowerCase() === existingAccount.bank_name?.toLowerCase(),
      );
      if (matchedBank) {
        setBankName(matchedBank.value);
      } else if (existingAccount.bank_name === "other") {
        setBankName("other");
        setCustomBank(existingAccount.custom_bank_name || "");
      } else {
        setBankName("other");
        setCustomBank(existingAccount.bank_name || "");
      }
      setAccountNumber(existingAccount.account_number || "");
      setHolderName(existingAccount.account_holder_name || "");
      setIsActive(existingAccount.is_active ?? true);
      setIsDefault(existingAccount.is_default ?? false);
      setNotes(existingAccount.notes || "");
    }
  }, [existingAccount, id]);

  const resolvedBankName = bankName === "other" ? customBank : bankName;
  const selectedBankOption = BANK_OPTIONS.find((b) => b.value === bankName);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = {
      bank_name: bankName, // Send 'other' as bank_name when custom
      account_number: accountNumber.replace(/\s/g, ""),
      account_holder_name: holderName,
      is_active: isActive,
      is_default: isDefault,
      notes: notes || undefined,
    };

    // If bank_name is "other", include custom_bank_name
    if (bankName === "other") {
      payload.custom_bank_name = customBank;
    }

    if (id) {
      await updateData({ ...payload, id });
    } else {
      await createData(payload);
    }
    navigate("/admin/bank-accounts");
  };

  const isFormValid = resolvedBankName && accountNumber.replace(/\s/g, "").length >= 5 && holderName;

  return (
    <AdminLayout>
      <div className="py-6 sm:py-10">
        <div className="max-w-2xl mx-auto">
          {/* ── Header ── */}
          <div className="flex items-center gap-3 mb-6">
            <Button
              onClick={() => navigate("/admin/bank-accounts")}
              size="icon"
              className="h-9 w-9 shrink-0 border-slate-200"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {id ? "Edit Rekening Bank" : "Tambah Rekening Bank Baru"}
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {id
                  ? "Perbarui informasi rekening bank perusahaan."
                  : "Daftarkan rekening bank baru untuk menerima pembayaran manual."}
              </p>
            </div>
          </div>

          {/* ── Form Card ── */}
          <form onSubmit={handleSubmit}>
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              {/* Preview header */}
              <div
                className={`h-24 bg-gradient-to-r ${selectedBankOption?.gradient ?? "from-slate-400 to-slate-600"
                  } flex items-end px-6 pb-0 transition-all duration-500 relative overflow-hidden`}
              >
                {/* Decorative */}
                <div className="absolute top-3 right-6 w-16 h-16 rounded-full bg-white/10" />
                <div className="absolute top-8 right-14 w-8 h-8 rounded-full bg-white/5" />

                <div className="relative -mb-6 flex items-center justify-center w-14 h-14 rounded-xl bg-white shadow-lg border border-slate-100">
                  <Landmark
                    className={`w-7 h-7 ${selectedBankOption
                      ? "text-gray-700"
                      : "text-slate-400"
                      }`}
                  />
                </div>
              </div>

              <div className="px-6 pt-10 pb-6 space-y-5">
                {/* Bank Name Selection */}
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 mb-2">
                    <Building2 className="w-4 h-4 text-gray-400" />
                    Pilih Bank <span className="text-red-500">*</span>
                  </label>

                  {/* Bank grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                    {BANK_OPTIONS.map((bank) => (
                      <button
                        type="button"
                        key={bank.value}
                        onClick={() => {
                          setBankName(bank.value);
                          setBankDropdownOpen(false);
                        }}
                        className={`relative flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${bankName === bank.value
                          ? "border-[#7a1f1f] bg-[#7a1f1f]/5 text-[#7a1f1f] ring-1 ring-[#7a1f1f]/20"
                          : "border-slate-200 bg-white text-gray-700 hover:bg-slate-50 hover:border-slate-300"
                          }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-lg bg-gradient-to-br ${bank.gradient} flex items-center justify-center shrink-0`}
                        >
                          <Landmark className="w-3 h-3 text-white" />
                        </div>
                        <span className="truncate text-xs">{bank.label}</span>
                        {bankName === bank.value && (
                          <Check className="w-3.5 h-3.5 absolute top-1.5 right-1.5 text-[#7a1f1f]" />
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Other bank option */}
                  <button
                    type="button"
                    onClick={() => setBankName("other")}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all ${bankName === "other"
                      ? "border-[#7a1f1f] bg-[#7a1f1f]/5 text-[#7a1f1f] ring-1 ring-[#7a1f1f]/20"
                      : "border-slate-200 bg-white text-gray-700 hover:bg-slate-50"
                      }`}
                  >
                    <div className="w-6 h-6 rounded-lg bg-slate-200 flex items-center justify-center shrink-0">
                      <Building2 className="w-3 h-3 text-slate-500" />
                    </div>
                    Bank Lainnya
                    {bankName === "other" && (
                      <Check className="w-3.5 h-3.5 ml-auto text-[#7a1f1f]" />
                    )}
                  </button>

                  {bankName === "other" && (
                    <input
                      type="text"
                      value={customBank}
                      onChange={(e) => setCustomBank(e.target.value)}
                      placeholder="Ketik nama bank..."
                      className="mt-2 w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors"
                    />
                  )}
                </div>

                {/* Account Number */}
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 mb-2">
                    <CreditCard className="w-4 h-4 text-gray-400" />
                    Nomor Rekening <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => {
                      // Allow only digits and spaces
                      const val = e.target.value.replace(/[^\d\s]/g, "");
                      setAccountNumber(val);
                    }}
                    placeholder="Contoh: 1062 0102 0596 501"
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm font-mono tracking-wider bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors placeholder:text-slate-300 placeholder:tracking-wider"
                  />
                </div>

                {/* Account Holder Name */}
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 mb-2">
                    <User className="w-4 h-4 text-gray-400" />
                    Nama Pemilik Rekening <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={holderName}
                    onChange={(e) => setHolderName(e.target.value)}
                    placeholder="Contoh: PT Exit to Qatar"
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors"
                  />
                </div>

                {/* Toggles */}
                <div className="space-y-2.5">
                  <ToggleSwitch
                    checked={isActive}
                    onChange={setIsActive}
                    label="Rekening Aktif"
                    description="Rekening aktif akan ditampilkan ke jamaah"
                  />
                  <ToggleSwitch
                    checked={isDefault}
                    onChange={setIsDefault}
                    label="Jadikan Rekening Utama"
                    description="Rekening utama tampil pertama saat pembayaran"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 mb-2">
                    <StickyNote className="w-4 h-4 text-gray-400" />
                    Catatan
                    <span className="text-xs text-gray-400 font-normal ml-1">(opsional)</span>
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    placeholder="Tulis catatan untuk rekening ini..."
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors resize-none"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
                <Button
                  type="button"
                  onClick={() => navigate("/admin/bank-accounts")}
                  className="border-slate-200"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={!isFormValid || isLoading}
                  className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white min-w-[160px]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      {id ? "Simpan Perubahan" : "Tambah Rekening"}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
}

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
import { useEffect, useState } from "react";
import {
  Check,
  Edit,
  Trash2,
  Plus,
  Building2,
  Star,
  MoreVertical,
  CreditCard,
  Shield,
  BadgeCheck,
  Landmark,
} from "lucide-react";
import useBankAccountStore from "../../../../stores/bankAccountStore";
import { useShallow } from "zustand/shallow";
import { Button } from "../../../../components/ui/button";
import { useNavigate } from "react-router-dom";

// ─── Bank Logo / Color Config ─────────────────────────────────────────────────

const BANK_CONFIG: Record<
  string,
  { gradient: string; textColor: string; abbr: string; accent: string }
> = {
  bri: {
    gradient: "from-blue-600 to-blue-800",
    textColor: "text-blue-700",
    abbr: "BRI",
    accent: "border-blue-200 bg-blue-50",
  },
  bca: {
    gradient: "from-sky-500 to-blue-700",
    textColor: "text-sky-700",
    abbr: "BCA",
    accent: "border-sky-200 bg-sky-50",
  },
  mandiri: {
    gradient: "from-amber-500 to-yellow-700",
    textColor: "text-amber-700",
    abbr: "MDR",
    accent: "border-amber-200 bg-amber-50",
  },
  bni: {
    gradient: "from-orange-500 to-orange-700",
    textColor: "text-orange-700",
    abbr: "BNI",
    accent: "border-orange-200 bg-orange-50",
  },
  cimb: {
    gradient: "from-red-600 to-red-800",
    textColor: "text-red-700",
    abbr: "CIMB",
    accent: "border-red-200 bg-red-50",
  },
  Jago: {
    gradient: "from-green-600 to-green-800",
    textColor: "text-green-700",
    abbr: "JAGO",
    accent: "border-yellow-200 bg-yellow-50",
  },
  Btpn: {
    gradient: "from-orange-600 to-yellow-400",
    textColor: "text-green-700",
    abbr: "BTPN",
    accent: "border-orange-200 bg-yellow-50",
  },
};

function getBankConfig(bankName: string) {
  const key = bankName.toLowerCase().trim();
  for (const [k, v] of Object.entries(BANK_CONFIG)) {
    if (key.includes(k)) return v;
  }
  return {
    gradient: "from-slate-500 to-slate-700",
    textColor: "text-slate-700",
    abbr: bankName.substring(0, 3).toUpperCase(),
    accent: "border-slate-200 bg-slate-50",
  };
}

// ─── Bank Card ────────────────────────────────────────────────────────────────

function BankCard({
  item,
  onEdit,
  onDelete,
}: {
  item: any;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  // Use display_bank_name if available (backend resolves custom names), fallback to bank_name
  const displayName = item.display_bank_name || (item.bank_name === "other" ? item.custom_bank_name : item.bank_name) || item.bank_name;
  const cfg = getBankConfig(displayName);

  return (
    <div
      className={`group relative bg-white rounded-2xl border transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 overflow-hidden ${item.is_default
        ? "border-[#7a1f1f]/30 ring-1 ring-[#7a1f1f]/10 shadow-md"
        : "border-slate-200 shadow-sm"
        }`}
    >
      {/* Default ribbon */}
      {item.is_default && (
        <div className="absolute top-0 right-0">
          <div className="bg-[#7a1f1f] text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-bl-xl flex items-center gap-1">
            <Star className="w-3 h-3 fill-current" />
            Utama
          </div>
        </div>
      )}

      {/* Card header with bank brand */}
      <div className={`relative h-20 bg-gradient-to-r ${cfg.gradient} px-5 flex items-end pb-0`}>
        {/* Decorative circles */}
        <div className="absolute top-3 right-4 w-14 h-14 rounded-full bg-white/10" />
        <div className="absolute top-6 right-10 w-8 h-8 rounded-full bg-white/5" />

        {/* Bank icon */}
        <div className="relative -mb-5 flex items-center justify-center w-12 h-12 rounded-xl bg-white shadow-md border border-slate-100">
          <Landmark className={`w-6 h-6 ${cfg.textColor}`} />
        </div>
      </div>

      {/* Content */}
      <div className="px-5 pt-7 pb-5">
        {/* Bank name + Status */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h3 className="font-bold text-gray-900 text-base leading-tight">
              {displayName}
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">{item.account_holder_name}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {item.is_active ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <BadgeCheck className="w-3 h-3" />
                Aktif
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-500 border border-gray-200">
                Nonaktif
              </span>
            )}
          </div>
        </div>

        {/* Account number */}
        <div className={`rounded-xl px-4 py-3 border ${cfg.accent} mb-3`}>
          <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-1 flex items-center gap-1">
            <CreditCard className="w-3 h-3" />
            Nomor Rekening
          </div>
          <div className="font-mono text-sm font-bold text-gray-800 tracking-wider">
            {item.account_number?.replace(/(\d{4})(?=\d)/g, "$1 ")}
          </div>
        </div>

        {/* Notes */}
        {item.notes && (
          <p className="text-xs text-gray-500 leading-relaxed mb-3 line-clamp-2">
            {item.notes}
          </p>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Shield className="w-3 h-3" />
            <span>Rekening Terverifikasi</span>
          </div>

          {/* Menu */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <MoreVertical className="w-4 h-4 text-gray-400" />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 bottom-full mb-1 z-50 w-40 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 overflow-hidden">
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit();
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-sm text-gray-700 hover:bg-slate-50 transition-colors bg-white"
                  >
                    <Edit className="w-3.5 h-3.5 text-blue-500" />
                    Edit Rekening
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete();
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors bg-white"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Rekening
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminBankAccountPage() {
  const navigate = useNavigate();
  const { isLoading, bankAccounts, getAllData, deleteData } = useBankAccountStore(
    useShallow((state) => ({
      isLoading: state.isLoading,
      bankAccounts: state.bankAccounts,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    })),
  );

  useEffect(() => {
    getAllData();
  }, [getAllData]);

  // Delete confirmation state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string | number; name: string } | null>(null);

  const handleDeleteClick = (id: string | number, name: string) => {
    setDeleteTarget({ id, name });
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    await deleteData(deleteTarget.id);
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
  };

  // Sort: default first, then active, then by name
  const sortedAccounts = [...bankAccounts].sort((a, b) => {
    if (a.is_default && !b.is_default) return -1;
    if (!a.is_default && b.is_default) return 1;
    if (a.is_active && !b.is_active) return -1;
    if (!a.is_active && b.is_active) return 1;
    return a.bank_name.localeCompare(b.bank_name);
  });

  return (
    <AdminLayout>
      <div className="py-6 sm:py-10">
        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7a1f1f]/80 to-[#7a1f1f] flex items-center justify-center text-white">
                <Building2 className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                Rekening Bank Kantor
              </h1>
            </div>
            <p className="text-sm text-gray-500 ml-[47px]">
              Kelola rekening bank perusahaan untuk pembayaran manual jamaah.
            </p>
          </div>

          <Button
            onClick={() => navigate("/admin/bank-accounts/form")}
            className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tambah Rekening
          </Button>
        </div>

        {/* ── Stats summary ── */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-sm text-gray-600">
              <span className="font-bold text-gray-900">
                {bankAccounts.filter((a) => a.is_active).length}
              </span>{" "}
              Aktif
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white shadow-sm">
            <Star className="w-3.5 h-3.5 text-[#7a1f1f]" />
            <span className="text-sm text-gray-600">
              <span className="font-bold text-gray-900">
                {bankAccounts.filter((a) => a.is_default).length}
              </span>{" "}
              Default
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white shadow-sm">
            <CreditCard className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-sm text-gray-600">
              <span className="font-bold text-gray-900">{bankAccounts.length}</span> Total
              Rekening
            </span>
          </div>
        </div>

        {/* ── Cards Grid ── */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-3 border-[#7a1f1f]/20 border-t-[#7a1f1f] rounded-full animate-spin" />
              <p className="text-sm text-gray-400 font-medium">Memuat data rekening...</p>
            </div>
          </div>
        ) : sortedAccounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white border border-dashed border-slate-300 rounded-2xl">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
              <Building2 className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-base font-semibold text-gray-700 mb-1">
              Belum Ada Rekening Terdaftar
            </h3>
            <p className="text-sm text-gray-400 mb-5 text-center max-w-sm">
              Tambahkan rekening bank perusahaan seperti BRI, BCA, Mandiri agar jamaah
              bisa melakukan pembayaran manual.
            </p>
            <Button
              onClick={() => navigate("/admin/bank-accounts/form")}
              className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white"
            >
              <Plus className="w-4 h-4" />
              Tambah Rekening Pertama
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {sortedAccounts.map((item) => (
              <BankCard
                key={item.id}
                item={item}
                onEdit={() => navigate(`/admin/bank-accounts/form?id=${item.id}`)}
                onDelete={() => handleDeleteClick(item.id, item.display_bank_name || item.custom_bank_name || item.bank_name)}
              />
            ))}

            {/* Add new card */}
            <button
              onClick={() => navigate("/admin/bank-accounts/form")}
              className="flex flex-col items-center justify-center gap-3 min-h-[220px] rounded-2xl border-2 border-dashed border-slate-200 bg-white/60 hover:bg-slate-50 hover:border-[#7a1f1f]/30 transition-all duration-300 group cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-100 group-hover:bg-[#7a1f1f]/10 flex items-center justify-center transition-colors">
                <Plus className="w-6 h-6 text-slate-400 group-hover:text-[#7a1f1f] transition-colors" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-gray-600 group-hover:text-[#7a1f1f] transition-colors">
                  Tambah Rekening Baru
                </p>
                <p className="text-xs text-gray-400 mt-0.5">BRI, BCA, Mandiri, dll</p>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Hapus Rekening Bank?</DialogTitle>
            <DialogDescription>
              Rekening <span className="font-semibold text-gray-700">"{deleteTarget?.name}"</span>{" "}
              akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="border-t pt-3">
            <DialogClose asChild>
              <Button variant="outline">Batal</Button>
            </DialogClose>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Ya, Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

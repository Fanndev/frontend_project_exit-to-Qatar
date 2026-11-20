import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bus,
  Ellipsis,
  ListChecks,
  MessageSquare,
  Pencil,
  Power,
  Trash2,
  Archive,
  ArchiveRestore,
  Eye,
  MoreVertical,
} from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "react-toastify";
import api from "../../services/axios";
import { useAuthStore } from "../../stores/authStore";
import { Button } from "../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { packageServiceType, stageOptions, type CatalogPackage } from "./packageCatalog";

function errorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (typeof data === "string" && data.trim()) return data;
    if (data && typeof data === "object") {
      const messages = Object.values(data)
        .flat()
        .filter(
          (value): value is string =>
            typeof value === "string" && !!value.trim(),
        );
      if (messages.length) return messages.join(" ");
    }
  }
  return "Perubahan belum berhasil. Periksa koneksi lalu coba lagi.";
}

export function PackageStatusBadges({ item }: { item: CatalogPackage }) {
  const sType = packageServiceType(item);
  const stage = stageOptions(sType).find(
    (option) => option.value === item.package_stage,
  )?.label;
  return (
    <div
      className="flex min-w-[95px] max-w-[140px] flex-col items-start gap-1"
      data-package-badges
    >
      {item.is_archived && (
        <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold leading-normal text-slate-700 whitespace-nowrap">
          Diarsipkan
        </span>
      )}
      <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium leading-normal text-slate-800 whitespace-nowrap">
        {stage || item.package_stage || "Tahapan belum tersedia"}
      </span>
      {sType === "full_package" && item.departure_information_stage_display && (
        <span
          className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold leading-normal text-sky-800 whitespace-nowrap"
          title="Tahapan Informasi Keberangkatan (Read-only dari server)"
        >
          Info: {item.departure_information_stage_display}
        </span>
      )}
      <span
        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold leading-normal whitespace-nowrap ${
          item.is_active
            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
            : "border-slate-200 bg-slate-100 text-slate-500"
        }`}
      >
        {item.is_active ? "Aktif" : "Tidak Aktif"}
      </span>
    </div>
  );
}

type ActionDialog = "stage" | "active" | "delete" | "archive" | "unarchive";

export function PackageRowActions({
  item,
  onEdit,
  onWhatsApp,
  onChanged,
}: {
  item: CatalogPackage;
  onEdit: (item: CatalogPackage) => void;
  onWhatsApp: (item: CatalogPackage) => void;
  onChanged: () => Promise<void>;
}) {
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.role);
  const token = useAuthStore((state) => state.accessToken);
  // Match TravelPackageViewSet's IsAdminOrStaff permissions.
  const canManage = !!token && (role === "admin" || role === "staff") && packageServiceType(item) !== "paket_la";
  const [dialog, setDialog] = useState<ActionDialog | null>(null);
  const [stage, setStage] = useState(item.package_stage || "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const archiveCompleted = useRef(false);
  const sType = packageServiceType(item);
  const stages = stageOptions(sType);
  const isBusRequired = sType === "full_package";
  const activationBlocked =
    !!item.is_archived || (!item.is_active && isBusRequired && !item.bus_count);
  const isCurrentSession = () =>
    canManage &&
    useAuthStore.getState().accessToken === token &&
    useAuthStore.getState().role === role;
  const openDialog = (action: ActionDialog) => {
    if (!isCurrentSession()) return;
    archiveCompleted.current = false;
    setStage(item.package_stage || "");
    setError("");
    setDialog(action);
  };
  const confirm = async () => {
    if (!dialog || pending || !isCurrentSession()) return;
    if (dialog === "active" && activationBlocked) return;
    if (
      dialog === "stage" &&
      (!stages.some((option) => option.value === stage) ||
        stage === item.package_stage)
    )
      return;
    setPending(true);
    setError("");
    try {
      const path = `/v1/paket/${encodeURIComponent(String(item.id))}/`;
      const config = { headers: { Authorization: `Bearer ${token}` } };
      if (dialog === "delete") await api.delete(path, config);
      else if (dialog === "archive" || dialog === "unarchive")
        await api.post(`${path}${dialog}/`, {}, config);
      else
        await api.patch(
          path,
          dialog === "stage"
            ? { package_stage: stage }
            : { is_active: !item.is_active },
          config,
        );
      if (!isCurrentSession()) return;
      archiveCompleted.current = dialog === "archive" || dialog === "unarchive";
      setDialog(null);
      toast.success(
        dialog === "archive"
          ? "Paket berhasil diarsipkan."
          : dialog === "unarchive"
            ? "Paket berhasil dipulihkan."
            : dialog === "delete"
              ? "Paket berhasil dihapus."
              : dialog === "stage"
                ? "Tahapan paket berhasil diperbarui."
                : "Status keaktifan paket berhasil diperbarui.",
      );
      await onChanged();
    } catch (failure) {
      if (isCurrentSession()) setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  };
  const title =
    dialog === "archive"
      ? "Arsipkan Paket?"
      : dialog === "unarchive"
        ? "Pulihkan Paket?"
        : dialog === "delete"
          ? "Hapus Paket?"
          : dialog === "stage"
            ? "Ubah Tahapan Paket"
            : item.is_active
              ? "Nonaktifkan Paket?"
              : "Aktifkan Paket?";
  return (
    <>
      <div
        className="inline-flex flex-nowrap items-center gap-2"
        data-package-actions
        onClick={(event) => event.stopPropagation()}
      >
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 rounded-lg shadow-xs"
          aria-label={`Detail ${item.name}`}
          title={`Lihat Detail ${item.name}`}
          onClick={() =>
            navigate(`/admin/services/${encodeURIComponent(String(item.id))}`)
          }
        >
          <Eye className="w-4 h-4 text-emerald-600" />
        </Button>

        {canManage && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 rounded-lg shadow-xs"
            aria-label={`Edit ${item.name}`}
            title={`Edit ${item.name}`}
            disabled={pending}
            onClick={() => {
              if (isCurrentSession()) onEdit(item);
            }}
          >
            <Pencil className="w-4 h-4 text-blue-600" />
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 rounded-lg shadow-xs"
              aria-label={`Aksi lainnya ${item.name}`}
              title="Aksi lainnya"
              disabled={!canManage || pending}
            >
              <MoreVertical aria-hidden="true" className="w-4 h-4 text-gray-500" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="admin-theme w-64 max-w-[calc(100vw-2rem)] motion-reduce:!animate-none"
            onCloseAutoFocus={(event) => {
              if (dialog) event.preventDefault();
            }}
          >
            {canManage && (
              <>
                <DropdownMenuItem
                  className="min-h-11 cursor-pointer"
                  onSelect={() => {
                    if (isCurrentSession()) onEdit(item);
                  }}
                >
                  <Pencil aria-hidden="true" />
                  Edit Paket
                </DropdownMenuItem>
                {isBusRequired && (
                  <DropdownMenuItem
                    className="min-h-11 cursor-pointer"
                    onSelect={() => {
                      if (isCurrentSession())
                        navigate(
                          `/admin/buses?${new URLSearchParams({ package: String(item.id), packageName: item.name })}`,
                        );
                    }}
                  >
                    <Bus aria-hidden="true" />
                    Lihat Bus
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  className="min-h-11 cursor-pointer"
                  onSelect={() => {
                    if (isCurrentSession()) onWhatsApp(item);
                  }}
                >
                  <MessageSquare aria-hidden="true" />
                  Kirim Pesan WhatsApp
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="min-h-11 cursor-pointer"
                  onSelect={() => openDialog("stage")}
                >
                  <ListChecks aria-hidden="true" />
                  Ubah Tahapan
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="min-h-11 cursor-pointer"
                  disabled={activationBlocked}
                  onSelect={() => openDialog("active")}
                >
                  <Power aria-hidden="true" />
                  <span>
                    {item.is_active ? "Nonaktifkan" : "Aktifkan"}
                    {activationBlocked && (
                      <span className="block text-xs leading-4">
                        {item.is_archived ? "Pulihkan paket terlebih dahulu" : "Tambahkan bus aktif terlebih dahulu"}
                      </span>
                    )}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="min-h-11 cursor-pointer"
                  onSelect={() => openDialog(item.is_archived ? "unarchive" : "archive")}
                >
                  {item.is_archived ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />}
                  {item.is_archived ? "Pulihkan Paket" : "Arsipkan Paket"}
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  className="min-h-11 cursor-pointer"
                  onSelect={() => openDialog("delete")}
                >
                  <Trash2 aria-hidden="true" />
                  Hapus Paket
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Dialog
        open={dialog !== null && canManage}
        onOpenChange={(open) => {
          if (!open && !pending) setDialog(null);
        }}
      >
        <DialogContent
          className="admin-theme sm:max-w-md motion-reduce:!animate-none"
          showCloseButton={!pending}
          onCloseAutoFocus={(event) => {
            if (archiveCompleted.current) {
              event.preventDefault();
              document.getElementById("package-catalog-heading")?.focus();
              archiveCompleted.current = false;
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              <span className="block font-semibold text-foreground break-words">
                {item.name}
              </span>
              {dialog === "archive"
                ? "Mengarsipkan paket akan menyembunyikannya dari operasional aktif dan halaman publik. Arsip tidak menghapus jamaah maupun transaksi. Paket dapat dipulihkan kembali."
                : dialog === "unarchive"
                  ? "Paket akan aktif kembali dan masuk ke daftar operasional. Paket dapat tampil kembali di halaman publik sesuai aturan pendaftaran. Riwayat jamaah dan transaksi tetap tersimpan."
                  : dialog === "delete"
                    ? "Paket akan dihapus permanen. Tindakan ini tidak bisa dibatalkan; paket dengan riwayat operasional tetap mengikuti perlindungan server."
                    : dialog === "stage"
                      ? stage === "journey_completed"
                        ? "Menandai Perjalanan Selesai akan mencatat waktu penyelesaian operasional dan memulai hitungan duration of stay 90 hari di server. Ucapan selesai diantrekan satu kali oleh server; tanggal visa resmi tidak diubah."
                        : "Perubahan tahapan mengikuti validasi server dan memperbarui status jamaah terkait."
                      : item.is_active
                        ? "Jamaah tidak bisa mendaftar ke paket yang tidak aktif."
                        : "Paket akan diaktifkan kembali sesuai validasi server."}
            </DialogDescription>
          </DialogHeader>
          {dialog === "stage" && (
            <div className="space-y-2">
              <label
                htmlFor={`package-stage-${item.id}`}
                className="text-sm font-medium"
              >
                Tahapan baru
              </label>
              <select
                id={`package-stage-${item.id}`}
                value={stage}
                onChange={(event) => {
                  setStage(event.target.value);
                  setError("");
                }}
                disabled={pending}
                className="min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              >
                {!stages.some((option) => option.value === stage) && (
                  <option value="" disabled>
                    Pilih tahapan
                  </option>
                )}
                {stages.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {stage === "journey_completed" && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900 space-y-1 animate-in fade-in duration-150">
                  <p className="font-bold text-amber-950">Konfirmasi Perjalanan Selesai</p>
                  <p>
                    Hitungan operasional duration of stay adalah 90 hari sejak staff menandai Selesai. Tanggal visa resmi jamaah tidak akan diubah.
                  </p>
                </div>
              )}
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              className="min-h-11"
              onClick={() => setDialog(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant={dialog === "delete" ? "destructive" : "default"}
              disabled={
                pending ||
                !canManage ||
                (dialog === "stage" &&
                  (stage === item.package_stage ||
                    !stages.some((option) => option.value === stage)))
              }
              className="min-h-11"
              onClick={() => void confirm()}
            >
              {pending
                ? "Memproses…"
                : dialog === "archive"
                  ? "Ya, Arsipkan"
                  : dialog === "unarchive"
                    ? "Ya, Pulihkan"
                    : dialog === "delete"
                      ? "Ya, Hapus"
                      : dialog === "stage"
                        ? "Simpan Tahapan"
                        : item.is_active
                          ? "Ya, Nonaktifkan"
                          : "Ya, Aktifkan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

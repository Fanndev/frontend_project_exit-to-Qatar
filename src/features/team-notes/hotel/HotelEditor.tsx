import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Save } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { useStaffNotes } from "../staffNotesContext";
import { ReportMessageView } from "../ReportMessageView";
import { ReportExportMenu } from "../ReportExportMenu";
import { formatReportMessage } from "../reportMessage";
import { teamTime, type TeamReport } from "../teamData";
import { EditorInput, type Confirm } from "../report-editor/EditorFields";
import { fieldErrors, type Errors } from "../report-editor/editorData";
import {
  beginEditorSave,
  consumeEditorSave,
  pendingEditorSave,
} from "../report-editor/editorDraft";
import type { useReportIdentity } from "../report-editor/useReportIdentity";
import type { ReportIdentity } from "../../../utils/reportFormats";
import {
  hotelInput,
  hotelRoomHasInput,
  newHotelDraft,
  newHotelRoom,
} from "./hotelData";
import {
  hotelRequestId,
  hotelSession,
  rememberHotelDraft,
  rememberHotelSave,
} from "./hotelSession";
import { HotelRoomFields } from "./HotelRoomFields";

type Account = ReturnType<typeof useReportIdentity> & {
  identity: ReportIdentity;
};
export function HotelEditor({
  account,
  onClose,
  onSaved,
}: {
  account: Account;
  onClose: () => void;
  onSaved?: (report: TeamReport) => void;
}) {
  const { api, role } = useStaffNotes()!;
  const refreshIdentity = account.refresh;
  const [draft, setDraft] = useState(() => hotelSession().draft);
  const [last, setLast] = useState(() => hotelSession().last);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(!!pendingEditorSave("hotel"));
  const busy = useRef(saving),
    alive = useRef(false),
    summary = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState<{
    message: string;
    action: () => void;
    cancel?: () => void;
  }>();
  const trigger = useRef<HTMLElement | null>(null);
  const blocked =
    !!account.error ||
    (role === "staff" && account.identity.report_format !== "hotel");
  const dirty =
    !!draft.date || !!draft.notes || draft.rooms.some(hotelRoomHasInput);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (api.active()) rememberHotelDraft(draft);
  }, [api, draft]);
  useEffect(() => {
    if (Object.keys(errors).length) summary.current?.focus();
  }, [errors]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const settle = useCallback(
    async (operation: Promise<TeamReport>) => {
      try {
        const report = await operation;
        if (
          alive.current &&
          api.active() &&
          consumeEditorSave(operation, "hotel")
        ) {
          setDraft(rememberHotelSave(report));
          setLast(report);
          setErrors({});
          toast.success(
            "Data Hotel tersimpan. Form siap untuk input berikutnya.",
            { role: "status" },
          );
          onSaved?.(report);
          requestAnimationFrame(() => {
            if (alive.current && api.active())
              document.getElementById("rooms.0.hotel")?.focus();
          });
        }
      } catch (error) {
        if (
          alive.current &&
          api.active() &&
          consumeEditorSave(operation, "hotel")
        ) {
          setErrors(fieldErrors(error));
          void refreshIdentity().catch(() => {});
        }
      } finally {
        if (alive.current && api.active()) {
          busy.current = false;
          setSaving(false);
        }
      }
    },
    [api, onSaved, refreshIdentity],
  );
  useEffect(() => {
    const operation = pendingEditorSave("hotel");
    if (operation) void settle(operation);
  }, [settle]);
  const confirm: Confirm = (message, action, cancel) => {
    trigger.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setPending({ message, action, cancel });
  };
  const close = () => {
    const leave = () => {
      rememberHotelDraft(newHotelDraft());
      onClose();
    };
    if (dirty)
      confirm(
        "Keluar akan menghapus isian yang belum disimpan. Hasil simpan terakhir tetap tersedia di daftar laporan.",
        leave,
      );
    else leave();
  };
  return (
    <div data-testid="hotel-editor" className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-primary">
            Laporan Hotel / Tambah Data
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl">Tambah Data Hotel</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Catat kamar dan penghuni. Format mengikuti akun Anda; kamar baru
            tidak memerlukan paket.
          </p>
        </div>
        <span className="rounded-lg border bg-background px-3 py-2 text-sm">
          {account.identity.username} · Format Hotel
        </span>
      </header>
      {blocked && (
        <div role="alert" className="admin-panel space-y-3 p-4">
          <p>
            {account.error ||
              "Penetapan format akun bukan Hotel lagi. Isian tetap tersedia, tetapi tidak dapat disimpan."}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void account.refresh().catch(() => {})}
          >
            Periksa akun lagi
          </Button>
        </div>
      )}
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <form
          noValidate
          id="hotel-input-form"
          className="min-w-0 space-y-5"
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy.current || blocked) return;
            try {
              const payload = hotelInput(draft, hotelRequestId(draft));
              busy.current = true;
              setSaving(true);
              setErrors({});
              const identity = await account.refresh();
              if (!alive.current || !api.active()) return;
              if (role === "staff" && identity.report_format !== "hotel") {
                setErrors({
                  __all__:
                    "Format akun berubah. Isian dipertahankan; simpan tidak dikirim.",
                });
                return;
              }
              await settle(
                beginEditorSave(() => api.hotel.save(payload), "hotel"),
              );
            } catch (error) {
              if (alive.current && api.active()) setErrors(fieldErrors(error));
            } finally {
              if (alive.current && api.active()) {
                busy.current = false;
                setSaving(false);
              }
            }
          }}
        >
          {!!Object.keys(errors).length && (
            <div
              ref={summary}
              tabIndex={-1}
              role="alert"
              aria-label="Periksa isian Hotel"
              className="space-y-2 rounded-xl border border-destructive bg-background p-4 outline-offset-4"
            >
              <h3 className="font-semibold">Periksa isian Hotel</h3>
              <ul className="space-y-2 text-sm">
                {Object.entries(errors).map(([path, error]) => (
                  <li key={path}>
                    {path === "__all__" ? (
                      error
                    ) : (
                      <a
                        href={`#${path}`}
                        className="underline"
                        onClick={(event) => {
                          event.preventDefault();
                          let target: HTMLElement | null = null,
                            field = path;
                          while (field && !target) {
                            target = document.getElementById(field);
                            field = field.includes(".")
                              ? field.slice(0, field.lastIndexOf("."))
                              : "";
                          }
                          target?.focus();
                          target?.scrollIntoView({ block: "center" });
                        }}
                      >
                        {error}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
              <p className="text-xs">
                Isian tidak dihapus. Jika koneksi terputus, coba lagi dengan
                isian yang sama agar tidak membuat data ganda.
              </p>
            </div>
          )}
          <fieldset
            disabled={saving}
            className="!m-0 min-w-0 space-y-5 !border-0 !p-0"
          >
            {draft.rooms.map((room, index) => (
              <HotelRoomFields
                key={room.key}
                room={room}
                index={index}
                errors={errors}
                confirm={confirm}
                change={(next) =>
                  setDraft((old) => ({
                    ...old,
                    rooms: old.rooms.map((r, i) => (i === index ? next : r)),
                  }))
                }
                remove={
                  draft.rooms.length > 1
                    ? () =>
                        setDraft((old) => ({
                          ...old,
                          rooms: old.rooms.filter((_, i) => i !== index),
                        }))
                    : undefined
                }
              />
            ))}
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={draft.rooms.length >= 100}
              onClick={() =>
                setDraft((old) => ({
                  ...old,
                  rooms: [...old.rooms, newHotelRoom()],
                }))
              }
            >
              <Plus aria-hidden="true" className="size-4" />
              Tambah Kamar
            </Button>
            <section className="admin-panel grid gap-4 p-4 sm:grid-cols-2">
              <EditorInput
                path="report_date"
                label="Tanggal laporan *"
                value={draft.date}
                type="date"
                errors={errors}
                change={(date) => setDraft((old) => ({ ...old, date }))}
              />
              <EditorInput
                path="notes"
                label="Catatan laporan"
                value={draft.notes}
                multiline
                errors={errors}
                change={(notes) => setDraft((old) => ({ ...old, notes }))}
              />
            </section>
          </fieldset>
          <footer className="flex flex-wrap justify-between gap-3 rounded-xl border bg-background p-4">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={saving}
              onClick={close}
            >
              Kembali ke daftar
            </Button>
            <Button
              type="submit"
              className="min-h-11"
              disabled={saving || blocked}
              aria-busy={saving}
            >
              <Save aria-hidden="true" className="size-4" />
              {saving ? "Menyimpan…" : "Tambah Data"}
            </Button>
          </footer>
        </form>
        <aside className="min-w-0 space-y-5">
          <section
            className="admin-panel space-y-3 p-4 sm:p-5"
            aria-label="Ringkasan data belum disimpan"
          >
            <h3 className="text-xl">Ringkasan data</h3>
            <p className="text-sm font-medium">Belum disimpan</p>
            <ul className="space-y-3 text-sm">
              {draft.rooms.map((r, i) => (
                <li
                  key={r.key}
                  className="border-b pb-3 [overflow-wrap:anywhere]"
                >
                  <p className="font-medium">
                    Kamar {i + 1}:{" "}
                    {r.mode === "existing"
                      ? `Periode existing ${r.rentalId || "belum dipilih"}`
                      : `${r.hotel || "Hotel belum diisi"} · ${r.number || "Nomor belum diisi"}`}
                  </p>
                  <p>
                    {r.people || "—"} penghuni baru ·{" "}
                    {r.mode === "new"
                      ? `${r.beds || "—"} kasur`
                      : "penghuni lama tidak berubah"}
                  </p>
                </li>
              ))}
            </ul>
            <p className="rounded-lg bg-muted/40 p-3 text-sm leading-6">
              Input berulang: setelah berhasil, seluruh form dikosongkan dan
              Anda tetap di halaman ini. Hasil server dan akses salin tetap
              tersedia terpisah di bawah.
            </p>
          </section>
          {last && (
            <section
              aria-label="Hasil simpan terakhir"
              className="min-w-0 space-y-3"
            >
              <div className="admin-panel space-y-2 p-4">
                <h3 className="text-xl">Hasil Simpan Terakhir</h3>
                <p className="text-sm [overflow-wrap:anywhere]">{last.title}</p>
                <p className="text-xs text-muted-foreground">
                  {teamTime(last.created_at)} · ID {last.id}
                </p>
                <p className="text-xs text-muted-foreground">
                  Salinan ini berasal dari hasil server terakhir, bukan form
                  kosong atau isian baru.
                </p>
              </div>
              <ReportMessageView
                key={last.id}
                saved
                message={formatReportMessage(last)}
              />
              <ReportExportMenu key={`export:${last.id}`} reportId={last.id} reportSummary={last} />
            </section>
          )}
        </aside>
      </div>
      <Dialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open) {
            pending?.cancel?.();
            setPending(undefined);
          }
        }}
      >
        <DialogContent
          className="admin-theme"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (trigger.current?.isConnected) trigger.current.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Konfirmasi perubahan isian</DialogTitle>
            <DialogDescription>{pending?.message}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                pending?.cancel?.();
                setPending(undefined);
              }}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={() => {
                pending?.action();
                setPending(undefined);
              }}
            >
              Lanjutkan
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

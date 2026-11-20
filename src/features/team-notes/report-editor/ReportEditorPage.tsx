import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, LockKeyhole, Save } from "lucide-react";
import { Tabs } from "radix-ui";
import { ReportMessageView } from "../ReportMessageView";
import { previewReportMessage } from "../reportMessage";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { useStaffNotes } from "../staffNotesContext";
import {
  reportDate,
  reportTypes,
  teamError,
  type TeamReport,
} from "../teamData";
import {
  automatic,
  availableFormats,
  dirtyDraft,
  fieldErrors,
  newFieldDraft,
  structuredInput,
  type Errors,
  type Format,
  type ReportBus,
  type ReportContext,
} from "./editorData";
import {
  EditorInput,
  EditorSelect,
  FormSection,
  type Confirm,
} from "./EditorFields";
import {
  accountReportFormats,
  type ReportIdentity,
} from "../../../utils/reportFormats";
import { useReportIdentity } from "./useReportIdentity";
import { FullPackageReportForm } from "./FullPackageReportForm";
import { VisaReportForm } from "./VisaReportForm";
import { HotelReportForm } from "./HotelReportForm";
import { HotelEditor } from "../hotel/HotelEditor";
import { ExpensesReportForm } from "./ExpensesReportForm";
import { VariantReportForm } from "./VariantReportForm";
import { FieldFinanceForm } from "./FieldFinanceForm";
import { SourcePanel } from "./SourcePanel";
import {
  readEditorDraft,
  rememberEditorDraft,
  discardEditorDraft,
  pendingEditorSave,
  beginEditorSave,
  consumeEditorSave,
  pendingFieldAttempt,
  rememberFieldAttempt,
  clearFieldAttempt,
} from "./editorDraft";

type EditorPageProps = {
  onClose: () => void;
  onSaved: (report: TeamReport) => void;
  onHotelSaved?: (report: TeamReport) => void;
};

export function ReportEditorPage(props: EditorPageProps) {
  const account = useReportIdentity();
  if (!account.identity)
    return (
      <section className="space-y-4" aria-label="Identitas laporan">
        <Button variant="outline" onClick={props.onClose}>
          Kembali ke daftar
        </Button>
        {account.error ? (
          <div role="alert" className="admin-panel space-y-3 p-4">
            <p>{account.error}</p>
            <Button onClick={() => void account.refresh().catch(() => {})}>
              Coba muat akun lagi
            </Button>
          </div>
        ) : (
          <p role="status">Memuat akun dan format laporan…</p>
        )}
      </section>
    );
  return (
    <AccountEditor
      {...props}
      account={{ ...account, identity: account.identity }}
    />
  );
}

function AccountEditor(
  props: EditorPageProps & {
    account: ReturnType<typeof useReportIdentity> & {
      identity: ReportIdentity;
    };
  },
) {
  // Latch the initial form: a format change must block saving, not destroy filled input.
  const [hotel, setHotel] = useState(
    () => !pendingFieldAttempt() && props.account.identity.report_format === "hotel",
  );
  return hotel ? (
    <HotelEditor
      account={props.account}
      onClose={props.onClose}
      onSaved={props.onHotelSaved}
    />
  ) : (
    <AssignedReportEditor {...props} onHotel={() => setHotel(true)} />
  );
}

function AssignedReportEditor({
  onClose,
  onSaved,
  account,
  onHotel,
}: EditorPageProps & {
  account: ReturnType<typeof useReportIdentity> & { identity: ReportIdentity };
  onHotel: () => void;
}) {
  const { api, role } = useStaffNotes()!;
  const refreshIdentity = account.refresh;
  const [editorTab, setEditorTab] = useState("input");
  const [saveFailed, setSaveFailed] = useState(false);
  const [recovery, setRecovery] = useState(pendingFieldAttempt);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [restored] = useState(readEditorDraft);
  const [restoredPending, setRestoredPending] = useState(
    !!restored?.kind && automatic(restored.kind),
  );
  const [catalog, setCatalog] = useState<{
    data?: Awaited<ReturnType<typeof api.editor.catalog>>;
    error?: string;
  }>();
  const [catalogRetry, setCatalogRetry] = useState(0),
    [packageId, setPackage] = useState(restored?.packageId || ""),
    [kind, setKind] = useState<Format | "">(
      restored?.kind || account.identity.report_format || "",
    );
  const assignedFormat = account.identity.report_format;
  const formatChanged = role === "staff" && kind !== (assignedFormat || "");
  const editable = !!kind;
  const [date, setDate] = useState(
    () => restored?.date || new Date().toLocaleDateString("en-CA"),
  );
  const [draft, setDraft] = useState(() => restored?.draft || newFieldDraft(kind, date)),
    [errors, setErrors] = useState<Errors>({}),
    [saving, setSaving] = useState(() => !!pendingEditorSave());
  const savingRef = useRef(saving),
    heading = useRef<HTMLHeadingElement>(null),
    summary = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState<{
    message: string;
    action: () => void;
    cancel?: () => void;
    trigger: HTMLElement | null;
  }>();
  const modalTrigger = useRef<HTMLElement | null>(null);
  const [cycle, setCycle] = useState<{
    version: number;
    previous?: ReportContext;
  }>({ version: 0 });
  const [source, setSource] = useState<{
    key: string;
    data?: ReportContext;
    loaded?: number;
    error?: string;
  }>();
  const [reviewedKey, setReviewedKey] = useState(""),
    [sourceBlocked, setSourceBlocked] = useState(false);
  const [busResponse, setBuses] = useState<{
    key: string;
    data?: ReportBus[];
    error?: string;
  }>();
  const settleSave = useCallback(
    async (operation: Promise<TeamReport>) => {
      try {
        const report = await operation;
        if (mounted.current && api.active() && consumeEditorSave(operation)) {
          clearFieldAttempt();
          setRecovery(undefined);
          discardEditorDraft();
          onSaved(report);
        }
      } catch (error) {
        if (mounted.current && api.active() && consumeEditorSave(operation)) {
          const fields = fieldErrors(error);
          const rejected = error as { response?: { status?: number; data?: { code?: string } } };
          const status = rejected.response?.status;
          // A timeout or throttle can reject a replay before the server checks request_id.
          if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
            clearFieldAttempt();
            setRecovery(undefined);
          }
          setSaveFailed(true);
          if (fields.report_type || fields.report_format) {
            fields.__all__ = fields.report_type || fields.report_format;
            delete fields.report_type;
            delete fields.report_format;
            void refreshIdentity().catch(() => {});
          }
          setErrors(fields);
          if (
            (error as { response?: { status?: number } }).response?.status ===
              409 ||
            fields.preview_token
          )
            setSourceBlocked(true);
        }
      } finally {
        if (mounted.current && api.active()) {
          savingRef.current = false;
          setSaving(false);
        }
      }
    },
    [api, onSaved, refreshIdentity],
  );
  useEffect(() => {
    const operation = pendingEditorSave();
    if (operation) void settleSave(operation);
  }, [settleSave]);
  const pkg = catalog?.data?.packages.find(
    (item) => String(item.id) === packageId,
  );
  const allowed = pkg
    ? availableFormats(
        pkg,
        catalog?.data?.assignments || [],
        role,
        assignedFormat,
      )
    : [];
  const formatAllowed = !!kind && allowed.includes(kind);
  const sourceKey = JSON.stringify([packageId, kind, draft.bus, cycle.version]),
    busKey = `${packageId}:${kind}`;
  const current = source?.key === sourceKey ? source : undefined;
  const currentBuses = busResponse?.key === busKey ? busResponse : undefined;
  const context = current?.data,
    shownPackage = context?.package || pkg;
  const needsSource = !!kind && automatic(kind);
  const readySource =
    !needsSource ||
    (!!context &&
      !restoredPending &&
      !sourceBlocked &&
      (!cycle.previous || reviewedKey === sourceKey));
  const choices = kind === "full_package" ? currentBuses?.data : context?.buses;
  const readyBus = kind !== "full_package" || !!currentBuses?.data;
  const dirty = dirtyDraft(draft, kind, date);
  useEffect(() => {
    if (!api.active()) return;
    if (dirty) rememberEditorDraft({ packageId, kind, date, draft });
    else discardEditorDraft();
  }, [api, dirty, packageId, kind, date, draft]);
  useEffect(() => {
    heading.current?.focus();
  }, []);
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
  useEffect(() => {
    if (role === "staff" && !assignedFormat) return;
    let live = true;
    void api.editor
      .catalog()
      .then((data) => {
        if (live && api.active()) setCatalog({ data });
      })
      .catch((error) => {
        if (live && api.active()) setCatalog({ error: teamError(error) });
      });
    return () => {
      live = false;
    };
  }, [api, catalogRetry, role, assignedFormat]);
  useEffect(() => {
    if (!packageId || kind !== "full_package" || !formatAllowed) return;
    let live = true;
    void api.editor
      .buses(+packageId)
      .then((data) => {
        if (live && api.active()) setBuses({ key: busKey, data });
      })
      .catch((error) => {
        if (live && api.active())
          setBuses({ key: busKey, error: teamError(error) });
      });
    return () => {
      live = false;
    };
  }, [api, packageId, kind, busKey, catalogRetry, formatAllowed]);
  useEffect(() => {
    if (!packageId || !kind || !automatic(kind) || !formatAllowed) return;
    let live = true;
    void api.editor
      .context(+packageId, kind, draft.bus)
      .then((data) => {
        if (live && api.active())
          setSource({ key: sourceKey, data, loaded: Date.now() });
      })
      .catch((error) => {
        if (live && api.active())
          setSource({ key: sourceKey, error: teamError(error) });
      });
    return () => {
      live = false;
    };
  }, [api, packageId, kind, draft.bus, sourceKey, formatAllowed]);
  const confirm: Confirm = (message, action, cancel) => {
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    modalTrigger.current = trigger;
    setPending({ message, action, cancel, trigger });
  };
  const cancelPending = () => {
    pending?.cancel?.();
    setPending(undefined);
  };
  const resetSource = () => {
    setSaveFailed(false);
    setRestoredPending(false);
    setCycle((value) => ({ version: value.version + 1 }));
    setSourceBlocked(false);
  };
  const changeContext = (nextPackage: string, nextKind: Format | "") => {
    if (recovery) return;
    if (nextPackage === packageId && nextKind === kind) return;
    const apply = () => {
      if (nextKind === "hotel") {
        discardEditorDraft();
        onHotel();
        return;
      }
      setPackage(nextPackage);
      setKind(nextKind);
      setDraft(newFieldDraft(nextKind, date));
      setErrors({});
      resetSource();
    };
    if (dirty)
      confirm(
        "Mengganti paket atau format akan mengosongkan isian format saat ini. Isian tidak dihapus jika dibatalkan.",
        apply,
      );
    else apply();
  };
  const refreshSource = () => {
    setCycle((value) => ({
      version: value.version + 1,
      previous: current?.data || value.previous,
    }));
    setSourceBlocked(false);
  };
  const props = { draft, change: setDraft, errors };
  const changeDate = (next: string) => {
    setDate(next);
    if (draft.finance) setDraft({ ...draft, finance: { ...draft.finance, transactions: draft.finance.transactions.map(row =>
      row.kind === "operational_expense" && !row.quantity && !row.unit_price && row.occurred_on === date ? { ...row, occurred_on: next } : row) } });
  };
  const close = () => {
    if (recovery) { onClose(); return; }
    const leave = () => {
      discardEditorDraft();
      onClose();
    };
    if (dirty)
      confirm(
        "Keluar dari editor akan menghapus isian yang belum disimpan.",
        leave,
      );
    else leave();
  };
  const focusField = (path: string) => {
    setEditorTab("input");
    requestAnimationFrame(() => {
      let target: HTMLElement | null = null;
      while (path && !target) {
        target = document.getElementById(path);
        path = path.includes(".") ? path.slice(0, path.lastIndexOf(".")) : "";
      }
      target?.focus();
      target?.scrollIntoView({ block: "center", behavior: "instant" });
    });
  };
  return (
    <div data-testid="report-editor" className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="text-xs font-medium text-primary">
            Laporan Tim / Laporan Baru
          </p>
          <h2
            ref={heading}
            tabIndex={-1}
            className="mt-2 text-2xl font-bold outline-offset-4"
          >
            {kind === "field_1" ? "Laporan Keberangkatan" : kind === "visa" ? "Laporan Visa Only" : "Buat Laporan"}
          </h2>
          {kind === "field_1" || kind === "visa" ? (
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
                <LockKeyhole
                  aria-hidden="true"
                  className="size-3.5 text-muted-foreground"
                />
                {account.identity.username} · Format {reportTypes[kind]}
              </span>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              {account.identity.username} ·{" "}
              {editable ? reportTypes[kind] : "Format laporan belum dipilih"}
            </p>
          )}
        </div>
        <span className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground">
          {saving
            ? "Menyimpan…"
            : recovery ? "Hasil simpan belum dipastikan" : saveFailed
              ? "Gagal simpan · isian dipertahankan"
              : "Belum disimpan"}
        </span>
      </header>
      {account.error && (
        <div role="alert" className="admin-panel space-y-3 p-4">
          <p>
            {account.error} Isian tetap dipertahankan; simpan diblokir sampai
            akun terverifikasi.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void account.refresh().catch(() => {})}
          >
            Coba muat akun lagi
          </Button>
        </div>
      )}
      {formatChanged && (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <p>
            Penetapan format akun berubah menjadi{" "}
            <strong>
              {assignedFormat
                ? accountReportFormats[assignedFormat]
                : "Belum ditetapkan"}
            </strong>
            . Isian sebelumnya tetap tersedia, tetapi tidak dapat disimpan.
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => changeContext("", assignedFormat || "")}
          >
            Gunakan penetapan terbaru
          </Button>
        </div>
      )}
      {role === "staff" && !assignedFormat && !kind && (
        <section className="admin-panel space-y-3 p-5">
          <h3 className="font-semibold">Format laporan belum ditetapkan</h3>
          <p className="text-sm text-muted-foreground">
            Hubungi Super Admin untuk menetapkan format laporan pada akun Anda.
            Tidak ada format yang dipilih otomatis.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => void account.refresh().catch(() => {})}
            >
              Periksa penetapan lagi
            </Button>
            <Button variant="outline" onClick={close}>
              Kembali ke daftar
            </Button>
          </div>
        </section>
      )}
      {role === "admin" && !editable && (
        <section className="space-y-3" aria-label="Pilih jenis laporan Admin">
          <p className="text-sm text-muted-foreground">
            Buat laporan sebagai {account.identity.username}, bukan atas nama
            Staff.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(accountReportFormats).map(([value, label]) => (
              <Button
                key={value}
                variant="outline"
                className="min-h-16 justify-start whitespace-normal"
                onClick={() => changeContext(packageId, value as Format)}
              >
                {label}
              </Button>
            ))}
          </div>
          <Button variant="outline" onClick={close}>
            Kembali ke daftar
          </Button>
        </section>
      )}
      {restored && (
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          Isian sementara dipulihkan setelah navigasi. Belum disimpan ke server;
          muat ulang browser atau berganti akun akan menghapusnya. Periksa
          sumber terbaru sebelum simpan.
        </p>
      )}
      {recovery && <section role="alert" className="admin-panel space-y-3 p-4">
        <p>Hasil percobaan simpan belum dipastikan. Isian dikunci agar transaksi tidak terkirim ulang dengan data berbeda. Cek hasil memakai identitas request yang sama, termasuk setelah muat ulang browser atau perubahan penetapan.</p>
        <p className="text-sm">{reportTypes[recovery.report_type]} · Tanggal laporan {reportDate(recovery.report_date)}. Pemulihan hanya tersedia pada tab dan sesi login ini.</p>
        <Button type="button" disabled={saving} onClick={async () => {
          if (savingRef.current || !api.active()) return;
          savingRef.current = true; setSaving(true);
          await settleSave(beginEditorSave(() => api.editor.replayFinance(recovery)));
        }}>Cek hasil simpan sebelumnya</Button>
      </section>}
      {editable && (
        <form
          noValidate
          className="min-w-0 space-y-5"
          onSubmit={async (event) => {
            event.preventDefault();
            // A portalled dialog is still a React child of this form.
            if (event.target !== event.currentTarget) return;
            if (savingRef.current) return;
            if (recovery) return;
            if (formatChanged || account.error) return;
            try {
              if (!kind || !allowed.includes(kind)) {
                setErrors({
                  __all__:
                    "Paket ini belum dapat digunakan dengan format laporan akun. Periksa akses paket dan penetapan Anda.",
                });
                return;
              }
              const submission = draft.finance && ![draft.finance.transactions, draft.finance.opening_balances, draft.finance.cash_checks].some(rows => rows.length)
                ? { ...draft, finance: undefined } : draft;
              const prepared = structuredInput(
                +packageId,
                kind,
                date,
                submission,
                context?.preview_token,
              );
              if (!readySource || !readyBus) {
                setErrors({
                  preview_token:
                    "Periksa dan konfirmasi sumber backend sebelum simpan.",
                });
                return;
              }
              if (
                context &&
                current?.loaded &&
                Date.now() - current.loaded >= context.preview_expires_in * 1000
              ) {
                setSourceBlocked(true);
                setErrors({
                  preview_token:
                    "Pratinjau kedaluwarsa. Muat ulang sumber dan periksa perubahan.",
                });
                return;
              }
              savingRef.current = true;
              setSaveFailed(false);
              setSaving(true);
              setErrors({});
              const verified = await account.refresh();
              if (!mounted.current || !api.active()) return;
              if (role === "staff" && verified.report_format !== kind) {
                setErrors({
                  __all__:
                    "Penetapan format berubah. Isian dipertahankan; gunakan penetapan terbaru sebelum menyimpan.",
                });
                return;
              }
              if (prepared.input_version === 2) {
                rememberFieldAttempt(prepared);
                setRecovery(pendingFieldAttempt());
              }
              await settleSave(
                beginEditorSave(() =>
                  api.editor.save(
                    +packageId,
                    kind,
                    date,
                    submission,
                    context?.preview_token,
                  ),
                ),
              );
            } catch (error) {
              if (mounted.current && api.active()) {
                setErrors(fieldErrors(error));
                if (
                  (error as { response?: { status?: number } }).response
                    ?.status === 409 ||
                  fieldErrors(error).preview_token
                )
                  setSourceBlocked(true);
              }
            } finally {
              savingRef.current = false;
              if (mounted.current && api.active()) setSaving(false);
            }
          }}
        >
          {!!Object.keys(errors).length && (
            <div
              ref={summary}
              tabIndex={-1}
              role="alert"
              aria-label="Periksa isian laporan"
              className="space-y-2 rounded-xl border border-destructive/40 bg-background p-4 outline-offset-4"
            >
              <h3 className="!font-sans text-base font-semibold">
                Periksa isian laporan
              </h3>
              <ul className="space-y-2 text-sm">
                {Object.entries(errors).map(([path, message]) => (
                  <li key={path}>
                    {path === "__all__" ? (
                      message
                    ) : (
                      <a
                        className="underline underline-offset-4"
                        href={`#${path}`}
                        onClick={(event) => {
                          event.preventDefault();
                          focusField(path);
                        }}
                      >
                        {message}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!catalog ? (
            <p role="status">Memuat paket dan penugasan…</p>
          ) : catalog.error ? (
            <div role="alert" className="admin-panel space-y-3 p-4">
              <p>{catalog.error}</p>
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => {
                  setCatalog(undefined);
                  setCatalogRetry((n) => n + 1);
                }}
              >
                Coba muat penugasan lagi
              </Button>
            </div>
          ) : (
            !catalog.data?.packages.length && (
              <div className="admin-panel space-y-2 p-4">
                <h3 className="text-base font-semibold">
                  {role === "staff"
                    ? "Belum ada penugasan laporan"
                    : "Belum ada paket untuk laporan"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {role === "staff"
                    ? "Minta Super Admin memberikan akses paket. Format tetap mengikuti penetapan akun."
                    : "Paket nyata yang belum diarsipkan akan tersedia di sini."}
                </p>
              </div>
            )
          )}
          <Tabs.Root
            value={editorTab}
            onValueChange={setEditorTab}
            className="min-w-0 space-y-4"
          >
            <Tabs.List
              aria-label="Tampilan editor laporan"
              className={`flex gap-2 border-b pb-3 ${kind === "field_1" || kind === "visa" ? "" : "xl:hidden"}`}
            >
              <Tabs.Trigger
                value="input"
                className="min-h-11 rounded-lg px-4 text-sm font-semibold focus-visible:outline-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                Isi
              </Tabs.Trigger>
              <Tabs.Trigger
                value="preview"
                className="min-h-11 rounded-lg px-4 text-sm font-semibold focus-visible:outline-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                Pratinjau
              </Tabs.Trigger>
            </Tabs.List>
            <div className={`grid min-w-0 items-start gap-5 ${kind === "field_1" || kind === "visa" ? "" : "xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"}`}>
              <Tabs.Content
                value="input"
                forceMount
                className={`min-w-0 data-[state=inactive]:hidden ${kind === "field_1" || kind === "visa" ? "" : "xl:!block"}`}
              >
                <fieldset disabled={saving || !!recovery} className="min-w-0 space-y-5">
                  {kind === "field_1" ? (
                    <FormSection title="Keberangkatan">
                      <div className="grid gap-4 sm:grid-cols-3">
                        <EditorSelect
                          path="package"
                          label="Paket keberangkatan *"
                          value={packageId}
                          change={(id) => changeContext(id, kind)}
                          errors={errors}
                        >
                          <option value="">Pilih paket</option>
                          {catalog?.data?.packages.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                              {item.group ? ` · ${item.group}` : ""}
                            </option>
                          ))}
                        </EditorSelect>
                        <EditorInput
                          path="report_date"
                          label="Tanggal laporan *"
                          type="date"
                          value={date}
                          change={changeDate}
                          errors={errors}
                        />
                        <EditorSelect
                          path="report_data.bus"
                          label="Bus"
                          value={draft.bus}
                          change={(bus) => {
                            const apply = () => {
                              setDraft({ ...draft, bus });
                              resetSource();
                            };
                            if (dirty)
                              confirm(
                                "Mengganti bus mengubah sumber jamaah. Isian manual tetap dipertahankan; periksa sumber baru sebelum simpan.",
                                apply,
                              );
                            else apply();
                          }}
                          errors={errors}
                        >
                          <option value="">Seluruh paket / Semua bus</option>
                          {choices?.map((bus) => (
                            <option value={bus.id} key={bus.id}>
                              Bus {bus.bus_number}
                              {bus.status === "active"
                                ? ""
                                : ` · ${bus.status}`}
                            </option>
                          ))}
                        </EditorSelect>
                      </div>
                      <p className="text-xs text-muted-foreground pt-1">
                        Keberangkatan:{" "}
                        {shownPackage?.departure_date
                          ? reportDate(shownPackage.departure_date)
                          : "Belum tersedia"}
                        . Jumlah biaya diisi sesuai pemakaian.
                      </p>
                    </FormSection>
                  ) : (
                    <FormSection
                      title={`${reportTypes[kind]} · paket dan tanggal`}
                    >
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        <EditorSelect
                          path="package"
                          label="Paket laporan *"
                          value={packageId}
                          change={(id) => changeContext(id, kind)}
                          errors={errors}
                          hint={
                            role === "staff"
                              ? "Sumber API: hanya paket dalam penugasan aktif Anda."
                              : "Sumber API: paket nyata, bukan nama bebas."
                          }
                        >
                          <option value="">Pilih paket</option>
                          {catalog?.data?.packages.filter((item) => kind !== "visa" || availableFormats(item, catalog.data!.assignments, role, assignedFormat).includes("visa")).map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                              {item.group ? ` · ${item.group}` : ""}
                            </option>
                          ))}
                        </EditorSelect>
                        <EditorInput
                          path="report_date"
                          label="Tanggal laporan *"
                          type="date"
                          value={date}
                          change={changeDate}
                          errors={errors}
                          hint="Input manual. Berbeda dari waktu snapshot sumber saat simpan."
                        />
                      </div>
                      {pkg && !allowed.length && (
                        <p className="text-sm text-muted-foreground">
                          Format belum tersedia untuk penugasan/kategori resmi
                          paket ini. Hubungi Super Admin; kategori tidak ditebak
                          dari nama atau harga.
                        </p>
                      )}
                      {shownPackage && (
                        <details className="text-sm [overflow-wrap:anywhere]">
                          <summary className="min-h-11 cursor-pointer py-3 text-xs font-medium text-muted-foreground">
                            {kind === "visa" ? "Lihat judul dan tanggal paket" : "Lihat judul otomatis dan keberangkatan"}
                          </summary>
                          <div className="rounded-lg bg-muted/40 p-3">
                            <p className="text-xs text-muted-foreground">
                              {kind === "visa" ? "Tanggal paket · sumber paket" : "Keberangkatan · sumber paket"}
                            </p>
                            <p className="mt-1">
                              {shownPackage.departure_date
                                ? reportDate(shownPackage.departure_date)
                                : "Paket tidak mencantumkan tanggal keberangkatan"}
                            </p>
                            <p className="mt-3 text-xs text-muted-foreground">
                              Judul otomatis · pratinjau, final ditetapkan
                              server
                            </p>
                            <p className="mt-1 font-medium">
                              {kind
                                ? [
                                    reportTypes[kind],
                                    shownPackage.name,
                                    shownPackage.group,
                                    date,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ")
                                : "Pilih format laporan"}
                            </p>
                            <p className="mt-2 text-xs text-muted-foreground">
                              Penulis mengikuti akun login; tidak dapat diubah
                              melalui form.
                            </p>
                          </div>
                        </details>
                      )}
                    </FormSection>
                  )}
                  {editable && (
                    <div className="min-w-0 space-y-5">
                      <div className="min-w-0 space-y-5">
                        {["full_package", "field_2"].includes(kind) && (
                          <FormSection title="Cakupan bus">
                            <EditorSelect
                              path="report_data.bus"
                              label="Bus laporan"
                              value={draft.bus}
                              change={(bus) => {
                                const apply = () => {
                                  setDraft({ ...draft, bus });
                                  resetSource();
                                };
                                if (dirty)
                                  confirm(
                                    "Mengganti bus mengubah sumber jamaah. Isian manual tetap dipertahankan; periksa sumber baru sebelum simpan.",
                                    apply,
                                  );
                                else apply();
                              }}
                              errors={errors}
                              hint="Opsional. Hanya bus nyata paket; tidak menebak dari kuota atau jumlah jamaah."
                            >
                              <option value="">
                                Seluruh paket / tanpa memilih bus
                              </option>
                              {choices?.map((bus) => (
                                <option value={bus.id} key={bus.id}>
                                  Bus {bus.bus_number}
                                  {bus.status === "active"
                                    ? ""
                                    : ` · ${bus.status}`}
                                </option>
                              ))}
                            </EditorSelect>
                            {kind === "full_package" &&
                              (!pkg ? (
                                <p className="text-sm text-muted-foreground">
                                  Pilih paket untuk memuat bus yang tersedia.
                                </p>
                              ) : !currentBuses ? (
                                <p role="status">Memuat bus paket…</p>
                              ) : currentBuses.error ? (
                                <div role="alert">
                                  <p>{currentBuses.error}</p>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                      setCatalogRetry((n) => n + 1)
                                    }
                                  >
                                    Coba muat bus lagi
                                  </Button>
                                </div>
                              ) : (
                                !choices?.length && (
                                  <p className="text-xs text-muted-foreground">
                                    Paket tanpa bus. Tidak ada kapasitas buatan.
                                  </p>
                                )
                              ))}
                          </FormSection>
                        )}
                        {kind === "full_package" && (
                          <FullPackageReportForm {...props} />
                        )}
                        {kind === "visa" && (
                          <VisaReportForm
                            {...props}
                            context={context}
                            onJamaahChanged={() => setCycle(previous => ({ version: previous.version + 1 }))}
                            packageId={packageId ? Number(packageId) : undefined}
                            packageName={
                              shownPackage
                                ? `${shownPackage.name} · ${shownPackage.group}`
                                : undefined
                            }
                          />
                        )}
                        {kind === "hotel" && (
                          <HotelReportForm {...props} confirm={confirm} />
                        )}
                        {kind === "field_1" && (
                          <ExpensesReportForm {...props} confirm={confirm} date={date} />
                        )}
                        {kind === "field_2" && <VariantReportForm {...props} />}
                        {(kind === "field_1" || kind === "field_2") && draft.finance &&
                          <FieldFinanceForm {...props} kind={kind} date={date} packageId={Number(packageId) || 0} confirm={confirm} />}
                      </div>
                      <aside
                        className="min-w-0 space-y-4"
                        aria-label="Pemeriksaan sebelum simpan"
                      >
                        <FormSection title={kind === "visa" ? "Data pendukung" : "2. Periksa sebelum simpan"}>
                          {kind === "hotel" ? (
                            <p className="text-sm text-muted-foreground">
                              Periksa hotel, nomor kamar, kasur, orang, dan
                              setiap nama manual. Total final kamar/orang/kasur
                              divalidasi dan dikembalikan backend saat simpan.
                            </p>
                          ) : kind === "full_package" ? (
                            <p className="text-sm text-muted-foreground">
                              Periksa konteks paket, bus, kegiatan, kendala dan
                              tindak lanjut. Manifest final akan diambil server
                              saat simpan.
                            </p>
                          ) : (
                            <div
                              id="preview_token"
                              tabIndex={-1}
                              className="space-y-4"
                            >
                              <span className="inline-block rounded-full bg-accent px-2 py-1 text-xs text-accent-foreground">
                                Data otomatis · backend
                              </span>
                              {!pkg ? (
                                <p className="text-sm text-muted-foreground">
                                  Pilih paket untuk memuat sumber lengkap dari
                                  backend.
                                </p>
                              ) : !current ? (
                                <p role="status">Memuat sumber lengkap…</p>
                              ) : current.error ? (
                                <p
                                  role="alert"
                                  className="text-sm text-destructive"
                                >
                                  {current.error}
                                </p>
                              ) : (
                                context && (
                                  <SourcePanel
                                    key={sourceKey}
                                    context={context}
                                    kind={kind}
                                  />
                                )
                              )}
                              {errors.preview_token && (
                                <p className="text-sm text-destructive">
                                  {errors.preview_token}
                                </p>
                              )}
                              {sourceBlocked && (
                                <p className="text-sm text-destructive">
                                  Sumber perlu diperiksa ulang. Isian manual
                                  tetap dipertahankan.
                                </p>
                              )}
                              <Button
                                type="button"
                                variant="outline"
                                className="min-h-11"
                                onClick={refreshSource}
                              >
                                Muat ulang sumber
                              </Button>
                              {(cycle.previous || restoredPending) &&
                                context &&
                                reviewedKey !== sourceKey && (
                                  <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-950">
                                    <p className="text-sm font-semibold">
                                      Periksa sumber terbaru sebelum menggunakan
                                      token baru.
                                    </p>
                                    {cycle.previous && (
                                      <details>
                                        <summary className="min-h-11 cursor-pointer py-2 text-sm">
                                          Bandingkan dengan sumber sebelumnya
                                        </summary>
                                        <SourcePanel
                                          context={cycle.previous}
                                          kind={kind}
                                        />
                                      </details>
                                    )}
                                    <Button
                                      type="button"
                                      variant="outline"
                                      className="min-h-11 whitespace-normal"
                                      onClick={() => {
                                        setReviewedKey(sourceKey);
                                        setRestoredPending(false);
                                        setSourceBlocked(false);
                                        setErrors({});
                                      }}
                                    >
                                      Gunakan sumber terbaru
                                    </Button>
                                  </div>
                                )}
                            </div>
                          )}
                          <p className="text-xs leading-5 text-muted-foreground">
                            {kind === "visa" ? "Jumlah visa belum terbit adalah data pendukung, bukan jumlah setoran paspor." : "Belum ada laporan tersimpan sampai server menyatakan berhasil. Angka SAR dan IDR tetap terpisah; tidak ada konversi atau perubahan data jamaah."}
                          </p>
                        </FormSection>
                      </aside>
                    </div>
                  )}
                </fieldset>
              </Tabs.Content>
              <Tabs.Content
                value="preview"
                forceMount
                className={`min-w-0 data-[state=inactive]:hidden ${kind === "field_1" || kind === "visa" ? "" : "xl:!block"}`}
              >
                {pkg && kind && allowed.includes(kind) ? (
                  <ReportMessageView
                    message={previewReportMessage(
                      pkg,
                      kind,
                      date,
                      draft,
                      context,
                      choices,
                    )}
                  />
                ) : (
                  <div className="admin-panel p-5 text-sm text-muted-foreground">
                    Pilih paket untuk melihat pratinjau teks laporan. Belum ada
                    laporan tersimpan.
                  </div>
                )}
              </Tabs.Content>
            </div>
          </Tabs.Root>
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-4">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              className="min-h-11"
              onClick={close}
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              Kembali ke daftar
            </Button>
            <Button
              type="submit"
              disabled={
                saving ||
                !!recovery ||
                account.loading ||
                !!account.error ||
                formatChanged ||
                !pkg ||
                !kind ||
                !allowed.includes(kind) ||
                !readySource ||
                !readyBus
              }
              className="min-h-11"
            >
              <Save aria-hidden="true" className="size-4" />
              {saving ? "Menyimpan…" : "Simpan & Salin Pesan"}
            </Button>
          </footer>
        </form>
      )}
      <Dialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open) cancelPending();
        }}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            modalTrigger.current?.focus();
          }}
          className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-md"
        >
          <DialogHeader>
            <DialogTitle>Periksa perubahan isian</DialogTitle>
            <DialogDescription>{pending?.message}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={cancelPending}
            >
              Pertahankan isian
            </Button>
            <Button
              type="button"
              className="min-h-11"
              onClick={() => {
                const action = pending?.action;
                setPending(undefined);
                action?.();
              }}
            >
              Ganti konteks
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

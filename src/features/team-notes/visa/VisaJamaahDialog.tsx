import { useEffect, useRef, useState } from "react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { teamError } from "../teamData";
import type { TeamApi } from "../teamApi";
import { visaStages, type VisaJamaah } from "./visaApi";

export function VisaJamaahDialog({
  api,
  row,
  packageId,
  close,
  changed,
}: {
  api: TeamApi;
  row: VisaJamaah;
  packageId: number;
  close: () => void;
  changed: (message: string, issued: boolean) => void;
}) {
  const [detail, setDetail] = useState<VisaJamaah>();
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [mode, setMode] = useState<"detail" | "edit" | "issue">("detail");
  const [input, setInput] = useState({
    full_name: "",
    passport_number: "",
    phone: "",
    visa_number: "",
  });
  const [file, setFile] = useState<File>();
  const [date, setDate] = useState(""),
    [days, setDays] = useState("90");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const locked = useRef(false),
    mounted = useRef(false),
    errorFocus = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    mounted.current = true;
    let live = true;
    void api.visa
      .detail(packageId, row.id)
      .then((data) => {
        if (live && api.active()) {
          setDetail(data);
          setInput({
            full_name: data.full_name,
            passport_number: data.passport_number || "",
            phone: data.phone || "",
            visa_number: data.visa_number || "",
          });
          setDate(data.departure_date || "");
        }
      })
      .catch((e) => {
        if (live && api.active()) setLoadError(teamError(e));
      });
    return () => {
      live = false;
      mounted.current = false;
    };
  }, [api, packageId, row.id, retry]);
  const ready =
    detail?.visa_status === "visa_processing" &&
    !!detail.visa_number &&
    !!detail.visa_document;
  const field = (key: keyof typeof input, label: string) => (
    <div className="space-y-1.5">
      <label htmlFor={"visa-edit-" + key} className="text-sm font-medium">
        {label}
      </label>
      <Input
        id={"visa-edit-" + key}
        value={input[key]}
        required={key === "full_name"}
        maxLength={key === "full_name" ? 255 : 100}
        onChange={(event) => setInput({ ...input, [key]: event.target.value })}
        className="min-h-11"
      />
    </div>
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !locked.current) close();
      }}
    >
      <DialogContent
        className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        onEscapeKeyDown={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{row.full_name}</DialogTitle>
          <DialogDescription>
            Data jamaah terbaru. Laporan yang sudah tersimpan tidak diubah.
          </DialogDescription>
        </DialogHeader>
        {loadError ? (
          <div role="alert" className="space-y-3">
            <p>{loadError}</p>
            <Button
              variant="outline"
              onClick={() => {
                setLoadError("");
                setRetry((n) => n + 1);
              }}
            >
              Coba Lagi
            </Button>
          </div>
        ) : !detail ? (
          <p role="status">Memuat data jamaah…</p>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              if (locked.current || mode === "detail") return;
              locked.current = true;
              setBusy(true);
              setError("");
              void (async () => {
                try {
                  if (mode === "edit")
                    await api.visa.update(packageId, row.id, {
                      ...input,
                      ...(file ? { visa_document: file } : {}),
                    });
                  else await api.visa.issue(packageId, row.id, date, days);
                  if (mounted.current && api.active())
                    changed(
                      mode === "issue"
                        ? "Visa berhasil ditandai terbit."
                        : "Data jamaah berhasil diperbarui.",
                      mode === "issue",
                    );
                } catch (e) {
                  if (mounted.current && api.active()) {
                    setError(teamError(e));
                    requestAnimationFrame(() => errorFocus.current?.focus());
                  }
                } finally {
                  locked.current = false;
                  if (mounted.current && api.active()) setBusy(false);
                }
              })();
            }}
          >
            <p className="rounded-lg bg-muted p-3 text-sm">
              {visaStages[detail.visa_status || ""] ||
                "Status visa belum diketahui"}
            </p>
            {error && (
              <p
                ref={errorFocus}
                tabIndex={-1}
                role="alert"
                className="text-sm text-destructive outline-offset-4"
              >
                {error}
              </p>
            )}
            {mode === "detail" ? (
              <>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  {[
                    ["Nama", detail.full_name],
                    ["Paspor", detail.passport_number],
                    ["Telepon", detail.phone],
                    ["Nomor visa", detail.visa_number],
                    ["Mulai visa", detail.departure_date],
                    ["Akhir visa", detail.visa_expiry_date],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="[overflow-wrap:anywhere]">
                        {value || "Belum diisi"}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    onClick={() => setMode("edit")}
                  >
                    Edit Data
                  </Button>
                  {detail.visa_status !== "visa_issued" && (
                    <Button
                      type="button"
                      className="min-h-11"
                      disabled={!ready}
                      onClick={() => setMode("issue")}
                    >
                      Tandai Visa Terbit
                    </Button>
                  )}
                </div>
                {!ready && detail.visa_status !== "visa_issued" && (
                  <p className="text-sm text-muted-foreground">
                    Status harus Visa diproses. Lengkapi nomor dan dokumen visa
                    melalui Edit Data.
                  </p>
                )}
              </>
            ) : mode === "edit" ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  {field("full_name", "Nama jamaah *")}
                  {field("passport_number", "Nomor paspor")}
                  {field("phone", "Nomor telepon")}
                  {field("visa_number", "Nomor visa")}
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="visa-edit-document"
                    className="text-sm font-medium"
                  >
                    Dokumen visa (PDF)
                  </label>
                  <Input
                    id="visa-edit-document"
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setFile(e.target.files?.[0])}
                    className="min-h-11"
                  />
                  {detail.visa_document && (
                    <p className="text-sm text-muted-foreground">
                      Dokumen sudah tersimpan. Kosongkan untuk
                      mempertahankannya.
                    </p>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="text-sm">
                  Tandai visa <strong>{detail.full_name}</strong> sudah terbit?
                  Setelah berhasil, jamaah pindah ke daftar Visa Sudah Terbit.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="visa-issue-date">
                      Tanggal mulai visa *
                    </label>
                    <Input
                      id="visa-issue-date"
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="min-h-11"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="visa-issue-days">
                      Durasi visa (hari) *
                    </label>
                    <Input
                      id="visa-issue-days"
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={days}
                      onChange={(e) => setDays(e.target.value)}
                      className="min-h-11"
                    />
                  </div>
                </div>
              </>
            )}
            <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={busy}
                onClick={() => {
                  if (mode === "detail") close();
                  else {
                    setMode("detail");
                    setError("");
                  }
                }}
              >
                {mode === "detail" ? "Tutup" : "Batal"}
              </Button>
              {mode !== "detail" && (
                <Button type="submit" disabled={busy} className="min-h-11">
                  {busy
                    ? "Menyimpan…"
                    : mode === "issue"
                      ? "Konfirmasi Visa Terbit"
                      : "Simpan Data"}
                </Button>
              )}
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

import { useRef, useState } from "react";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { EditorInput } from "../report-editor/EditorFields";
import { fieldErrors } from "../report-editor/editorData";
import { teamError, type TeamReport } from "../teamData";
import type { TeamApi } from "../teamApi";

export function VisaReportEditDialog({
  api,
  report,
  close,
  saved,
}: {
  api: TeamApi;
  report: TeamReport;
  close: () => void;
  saved: (report: TeamReport) => void;
}) {
  const [input, setInput] = useState({
    passport_al_hatim: String(report.report_data?.passport_al_hatim ?? ""),
    passport_al_mudhef: String(report.report_data?.passport_al_mudhef ?? ""),
    notes: String(report.report_data?.notes ?? ""),
  });
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const locked = useRef(false),
    errorRef = useRef<HTMLParagraphElement>(null);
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
          if (locked.current) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Edit Data Laporan</DialogTitle>
          <DialogDescription>
            {report.package_label} · Perbarui setoran dan catatan pada laporan
            ini.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (locked.current) return;
            locked.current = true;
            setBusy(true);
            setError("");
            setErrors({});
            void api.visa
              .correctReport(report.id, input, report.report_data || {})
              .then((result) => {
                if (api.active()) saved(result);
              })
              .catch((e) => {
                if (api.active()) {
                  setError(teamError(e));
                  setErrors(fieldErrors(e));
                  requestAnimationFrame(() => errorRef.current?.focus());
                }
              })
              .finally(() => {
                locked.current = false;
                if (api.active()) setBusy(false);
              });
          }}
        >
          {error && (
            <p
              ref={errorRef}
              tabIndex={-1}
              role="alert"
              className="text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <fieldset disabled={busy} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <EditorInput
                path="report_data.passport_al_hatim"
                label="Al Hatim (jamaah) *"
                type="number"
                value={input.passport_al_hatim}
                change={(value) =>
                  setInput({ ...input, passport_al_hatim: value })
                }
                errors={errors}
              />
              <EditorInput
                path="report_data.passport_al_mudhef"
                label="Al Mudhef (jamaah) *"
                type="number"
                value={input.passport_al_mudhef}
                change={(value) =>
                  setInput({ ...input, passport_al_mudhef: value })
                }
                errors={errors}
              />
            </div>
            <EditorInput
              path="report_data.notes"
              label="Catatan"
              multiline
              value={input.notes}
              change={(value) => setInput({ ...input, notes: value })}
              errors={errors}
            />
          </fieldset>
          <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={close}
              className="min-h-11"
            >
              Batal
            </Button>
            <Button type="submit" disabled={busy} className="min-h-11">
              {busy ? "Menyimpan…" : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

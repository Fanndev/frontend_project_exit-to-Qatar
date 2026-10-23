import { useEffect, useRef, useState } from "react";
import { ArrowLeft, FilePenLine } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { useStaffNotes } from "../staffNotesContext";
import { ReportMessageView } from "../ReportMessageView";
import { ReportExportMenu } from "../ReportExportMenu";
import { formatReportMessage } from "../reportMessage";
import { reportDate, type TeamReport } from "../teamData";
import { VisaJamaahPanel } from "./VisaJamaahPanel";
import { VisaDepositSummary } from "./VisaDepositSummary";
import { VisaReportEditDialog } from "./VisaReportEditDialog";

export function VisaReportDetail({
  report,
  close,
  saved,
  onJamaahChanged,
  initialCopy,
  initialEdit = false,
}: {
  report: TeamReport;
  close: () => void;
  saved: (report: TeamReport) => void;
  onJamaahChanged: () => void;
  initialCopy?: Promise<boolean>;
  initialEdit?: boolean;
}) {
  const { api } = useStaffNotes()!;
  const [editing, setEditing] = useState(initialEdit);
  const title=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{if(!initialEdit) title.current?.focus();},[initialEdit]);
  const [notice, setNotice] = useState("");
  const packageContext = report.context_snapshot?.package as
    { departure_date?: string | null } | undefined;
  return (
    <div className="min-w-0 space-y-5">
      <Button
        type="button"
        variant="ghost"
        onClick={close}
        className="min-h-11 -ml-3"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Kembali ke daftar
      </Button>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 ref={title} tabIndex={-1} className="text-2xl outline-offset-4">Laporan Visa Only</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {report.author_name} · {reportDate(report.report_date)}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={() => setEditing(true)}
        >
          <FilePenLine aria-hidden="true" className="size-4" />
          Edit Data
        </Button>
      </header>
      {notice && (
        <p role="status" className="text-sm text-primary">
          {notice}
        </p>
      )}
      <section
        className="admin-panel grid min-w-0 gap-4 p-4 sm:p-5 lg:grid-cols-[1fr_20rem]"
        aria-label="Ringkasan laporan Visa"
      >
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-primary">
            Paket Visa Only
          </p>
          <h3 className="mt-2 text-lg font-semibold [overflow-wrap:anywhere]">
            {report.package_label}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Tanggal paket{" "}
            {packageContext?.departure_date
              ? reportDate(packageContext.departure_date)
              : "belum tersedia"}
          </p>
        </div>
        <div>
          <h3 className="mb-2 text-xs font-medium text-muted-foreground">
            Setoran paspor · tersimpan
          </h3>
          <VisaDepositSummary data={report.report_data} />
        </div>
      </section>
      <section className="admin-panel min-w-0 p-3 sm:p-5">
        <VisaJamaahPanel
          packageId={report.package ?? undefined}
          onChanged={onJamaahChanged}
        />
      </section>
      {typeof report.report_data?.notes === "string" &&
        report.report_data.notes && (
          <section className="rounded-xl border bg-card p-4">
            <h3 className="mb-2 text-sm font-semibold">Catatan</h3>
            <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">
              {report.report_data.notes}
            </p>
          </section>
        )}
      <details open={!!initialCopy} className="admin-panel min-w-0 p-4">
        <summary className="cursor-pointer text-sm font-semibold">
          Salin dan unduh laporan tersimpan
        </summary>
        <div className="mt-4 space-y-4">
          <ReportMessageView
            key={JSON.stringify(report.report_data)}
            message={formatReportMessage(report)}
            saved
            initialCopy={initialCopy}
          />
          <ReportExportMenu reportId={report.id} reportSummary={report} />
        </div>
      </details>
      {editing && (
        <VisaReportEditDialog
          api={api}
          report={report}
          close={() => setEditing(false)}
          saved={(result) => {
            saved(result);
            setEditing(false);
            setNotice("Laporan berhasil diperbarui.");
          }}
        />
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { useStaffNotes } from "./staffNotesContext";
import {
  reportDate,
  reportTypes,
  type ReportFilters,
  type TeamReport,
} from "./teamData";
import type { ReportFileType } from "./reportDownloads";

const filterLabels: Record<string, string> = {
  search: "Pencarian",
  package_id: "Paket ID",
  report_type: "Format",
  author_id: "Staff ID",
  date_from: "Mulai",
  date_to: "Sampai",
};

export function ReportExportMenu({
  reportId,
  filters,
  count,
  accountSummary,
  reportSummary,
  disabled = false,
}: {
  reportId?: string;
  filters?: ReportFilters;
  count?: number;
  accountSummary?: { username: string; formatLabel?: string; id?: number };
  reportSummary?: TeamReport;
  disabled?: boolean;
}) {
  const { api, role } = useStaffNotes()!;
  const [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState(""),
    [failed, setFailed] = useState(false),
    [lastAttemptedType, setLastAttemptedType] = useState<ReportFileType | null>(
      null,
    );
  const [open, setOpen] = useState(false);
  const locked = useRef(false),
    alive = useRef(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const download = async (fileType: ReportFileType) => {
    if (locked.current || disabled || !api.active()) return;
    locked.current = true;
    setBusy(true);
    setFailed(false);
    setLastAttemptedType(fileType);
    setFeedback("Menyiapkan unduhan…");
    try {
      const file = reportId
        ? await api.exportReport(reportId, fileType)
        : await api.exportReports(fileType, { ...filters, page: 1 });
      if (!alive.current || !api.active()) return;
      const url = URL.createObjectURL(file.blob),
        link = document.createElement("a");
      link.href = url;
      link.download = file.filename;
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setFeedback(
        `Unduhan ${fileType === "pdf" ? "PDF" : "Excel"} disiapkan · ${reportId ? "laporan ini" : `${count ?? "seluruh"} laporan sesuai filter, seluruh halaman`}.`,
      );
    } catch (error) {
      if (alive.current && api.active()) {
        setFailed(true);
        setFeedback(
          error instanceof Error
            ? error.message
            : "Unduhan gagal. Silakan coba lagi.",
        );
      }
    } finally {
      if (alive.current && api.active()) {
        locked.current = false;
        setBusy(false);
      }
    }
  };

  const scope = reportId ? "laporan ini" : "hasil filter";

  return (
    <div className="min-w-0 space-y-2">
      <DropdownMenu
        open={open}
        onOpenChange={(next) => {
          if (!next || !locked.current) setOpen(next);
        }}
      >
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 aria-disabled:opacity-50"
            aria-disabled={busy}
            aria-busy={busy}
            disabled={disabled || (!reportId && (!count || !filters))}
          >
            <Download aria-hidden="true" className="size-4" />
            {busy ? "Menyiapkan unduhan…" : `Unduh ${scope}`}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="admin-theme max-w-[calc(100vw-2rem)]"
        >
          {(["pdf", "xlsx"] as const).map((fileType) => (
            <DropdownMenuItem
              key={fileType}
              className="min-h-11 cursor-pointer flex-wrap whitespace-normal"
              disabled={busy}
              onSelect={() => void download(fileType)}
            >
              <span className="font-medium">
                {fileType === "pdf" ? "PDF" : "Excel"}
              </span>
              <span className="text-muted-foreground">
                {" · "}
                {reportId
                  ? "Satu Laporan Ini"
                  : "Seluruh Hasil Filter (Semua Halaman)"}
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {reportId ? (
        <p
          data-testid="report-export-scope"
          className="max-w-prose text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]"
        >
          Cakupan Unduh: satu laporan tersimpan
          {reportSummary
            ? ` · ${reportSummary.title} · Akun: ${reportSummary.author_name}${reportSummary.author !== null ? ` (#${reportSummary.author})` : ""} · Format: ${reportTypes[reportSummary.report_type || "legacy"]} · Tanggal laporan: ${reportDate(reportSummary.report_date)}`
            : ` · ID: ${reportId}`}
          .
        </p>
      ) : (
        <div
          data-testid="report-export-scope"
          className="max-w-prose space-y-0.5 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]"
        >
          <p>
            <strong className="font-medium text-foreground">
              Cakupan Unduh:
            </strong>{" "}
            {count === undefined ? "jumlah belum tersedia" : `${count} laporan`}
            , seluruh halaman hasil filter aktif
            {role === "admin" && filters?.author_id
              ? ` · Akun: ${accountSummary?.username || "Identitas belum dimuat"} (#${filters.author_id})`
              : role === "staff"
                ? " · Hanya laporan Anda"
                : " · Semua akun tim"}
            {` · Format tersimpan: ${filters?.report_type ? reportTypes[filters.report_type as keyof typeof reportTypes] || filters.report_type : "Semua format"}`}
            .
          </p>
          {filters && (
            <p className="text-[11px] text-muted-foreground/90">
              {filters.date_from || filters.date_to
                ? `Periode tanggal laporan: ${filters.date_from ? reportDate(filters.date_from) : "Tanpa batas awal"} s/d ${filters.date_to ? reportDate(filters.date_to) : "Tanpa batas akhir"} · `
                : ""}
              {Object.entries(filters)
                .filter(
                  ([key]) =>
                    key !== "page" &&
                    key !== "report_type" &&
                    key !== "author_id" &&
                    !key.startsWith("date_") &&
                    (role === "admin" || key !== "author_id"),
                )
                .map(([key, value]) => `${filterLabels[key] || key}: ${value}`)
                .join(" · ")}
            </p>
          )}
        </div>
      )}

      {feedback && (
        <div className="flex flex-wrap items-center gap-2">
          <p
            role={failed ? "alert" : "status"}
            aria-atomic="true"
            className={`text-sm ${failed ? "text-destructive font-medium" : "text-muted-foreground"}`}
          >
            {feedback}
          </p>
          {failed && lastAttemptedType && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void download(lastAttemptedType)}
              className="min-h-11 gap-1 px-3 text-sm"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Coba Lagi
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

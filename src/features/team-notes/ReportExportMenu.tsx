import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { useStaffNotes } from "./staffNotesContext";
import type { ReportFilters } from "./teamData";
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
  disabled = false,
}: {
  reportId?: string;
  filters?: ReportFilters;
  count?: number;
  disabled?: boolean;
}) {
  const { api, role } = useStaffNotes()!;
  const [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState(""),
    [failed, setFailed] = useState(false);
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
        `Unduhan ${fileType === "pdf" ? "PDF" : "Excel"} disiapkan · ${reportId ? "laporan ini" : `${count ?? "seluruh"} laporan sesuai filter, semua halaman`}.`,
      );
    } catch (error) {
      if (alive.current && api.active()) {
        setFailed(true);
        setFeedback(
          error instanceof Error ? error.message : "Unduhan gagal. Coba lagi.",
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
        <DropdownMenuContent align="end">
          {(["pdf", "xlsx"] as const).map((fileType) => (
            <DropdownMenuItem
              key={fileType}
              className="min-h-11"
              disabled={busy}
              onSelect={() => void download(fileType)}
            >
              {fileType === "pdf" ? "PDF" : "Excel"} · {scope}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {!reportId && (
        <p className="max-w-prose text-xs leading-5 text-muted-foreground">
          Cakupan:{" "}
          {count === undefined ? "jumlah belum tersedia" : `${count} laporan`},
          seluruh halaman sesuai filter aktif
          {role === "staff" ? " · hanya laporan Anda" : " · laporan tim"}.
          {filters &&
            Object.entries(filters)
              .filter(
                ([key]) =>
                  key !== "page" && (role === "admin" || key !== "author_id"),
              )
              .map(([key, value]) => ` ${filterLabels[key] || key}: ${value}.`)
              .join("")}
        </p>
      )}
      <p
        role="status"
        aria-atomic="true"
        className={`text-sm ${failed ? "text-destructive" : "text-muted-foreground"}`}
      >
        {feedback}
      </p>
    </div>
  );
}

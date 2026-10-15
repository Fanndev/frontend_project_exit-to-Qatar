import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { AccountPicker } from "./AccountPicker";
import { useStaffNotes } from "./staffNotesContext";
import {
  reportDate,
  reportQuery,
  reportTypes,
  teamError,
  type Page,
  type ReportFilters,
  type ReportPackage,
} from "./teamData";
import { TeamError, TeamPagination } from "./teamUi";

function PackagePicker({
  onChoose,
}: {
  onChoose: (value: ReportPackage) => void;
}) {
  const { api } = useStaffNotes()!;
  const [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    [retry, setRetry] = useState(0);
  const key = JSON.stringify([search, page, retry]);
  const [response, setResponse] = useState<{
    key: string;
    data?: Page<ReportPackage>;
    error?: string;
  }>();
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      void api
        .packages(search, page)
        .then((data) => {
          if (live && api.active()) setResponse({ key, data });
        })
        .catch((error) => {
          if (live && api.active())
            setResponse({ key, error: teamError(error) });
        });
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [api, search, page, retry, key]);
  const current = response?.key === key ? response : undefined;
  return (
    <div className="min-w-0 space-y-3">
      <label htmlFor="report-package-search" className="text-sm">
        Cari nama paket
      </label>
      <input
        id="report-package-search"
        type="search"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />
      {!current ? (
        <p role="status">Memuat paket…</p>
      ) : current.error ? (
        <TeamError
          message={current.error}
          retry={() => setRetry((n) => n + 1)}
        />
      ) : (
        current.data && (
          <>
            <ul className="max-h-64 space-y-1 overflow-y-auto">
              {current.data.items.map((pkg) => (
                <li key={pkg.id}>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto min-h-11 w-full justify-start whitespace-normal text-left [overflow-wrap:anywhere]"
                    onClick={() => onChoose(pkg)}
                  >
                    {pkg.name}
                    {pkg.group ? ` · ${pkg.group}` : ""}
                  </Button>
                </li>
              ))}
            </ul>
            {!current.data.items.length && (
              <p className="text-sm text-muted-foreground">
                Tidak ada paket yang cocok.
              </p>
            )}
            <TeamPagination
              page={page}
              pages={current.data.pages}
              count={current.data.count}
              loading={false}
              onChange={setPage}
            />
          </>
        )
      )}
    </div>
  );
}

const labels: Record<string, string> = {
  search: "Pencarian",
  package_id: "Paket",
  report_type: "Jenis",
  author_id: "Staff",
  date_from: "Mulai",
  date_to: "Sampai",
};

export function TeamReportFilters({
  filters,
  apply,
  reset,
}: {
  filters: ReportFilters;
  apply: (patch: Partial<ReportFilters>) => void;
  reset: () => void;
}) {
  const { role } = useStaffNotes()!;
  const [draft, setDraft] = useState(filters),
    [expanded, setExpanded] = useState(false);
  const [picker, setPicker] = useState<"package" | "author" | null>(null),
    [error, setError] = useState("");
  const [packageName, setPackageName] = useState(""),
    [authorName, setAuthorName] = useState("");
  const pickerTrigger = useRef<HTMLButtonElement | null>(null);
  const [appliedKey, setAppliedKey] = useState(JSON.stringify(filters));
  const nextKey = JSON.stringify(filters);
  // Sync URL/back navigation without replacing focused controls or collapsing mobile filters.
  if (nextKey !== appliedKey) {
    setAppliedKey(nextKey);
    setDraft(filters);
    setError("");
    if (filters.package_id !== draft.package_id) setPackageName("");
    if (filters.author_id !== draft.author_id) setAuthorName("");
  }
  const focusApply = () =>
    document.getElementById("team-apply-filters")?.focus();
  const chips = Object.entries(filters).filter(
    ([key, value]) => key !== "page" && value,
  );
  const fieldClass = "min-w-0 space-y-1.5 text-sm";
  const choiceClass =
    "h-auto min-h-11 w-full justify-start whitespace-normal text-left [overflow-wrap:anywhere]";
  return (
    <section aria-label="Filter laporan" className="admin-panel min-w-0 p-4">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            reportQuery(draft, role);
            setError("");
            apply(draft);
          } catch (failure) {
            setError(teamError(failure));
          }
        }}
      >
        <div className="flex flex-wrap items-end gap-2">
          <div className={`${fieldClass} grow basis-56`}>
            <label htmlFor="team-search">Cari laporan</label>
            <input
              id="team-search"
              type="search"
              placeholder="Judul, isi, atau perjalanan"
              value={draft.search || ""}
              onChange={(e) => setDraft({ ...draft, search: e.target.value })}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 sm:hidden"
            aria-expanded={expanded}
            aria-controls="team-report-extra-filters"
            onClick={() => setExpanded((value) => !value)}
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            Filter{chips.length ? ` (${chips.length})` : ""}
          </Button>
          <Button
            id="team-apply-filters"
            type="submit"
            variant="outline"
            className="min-h-11"
          >
            Terapkan Filter
          </Button>
        </div>
        <div
          id="team-report-extra-filters"
          className={`${expanded ? "grid" : "hidden"} grid-cols-1 gap-3 sm:grid sm:grid-cols-2 ${role === "admin" ? "xl:grid-cols-5" : "xl:grid-cols-4"}`}
        >
          <div className={fieldClass}>
            <label htmlFor="report-kind">Jenis laporan</label>
            <select
              id="report-kind"
              value={draft.report_type || ""}
              onChange={(e) =>
                setDraft({ ...draft, report_type: e.target.value })
              }
            >
              <option value="">Semua jenis</option>
              {Object.entries(reportTypes).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className={fieldClass}>
            <label htmlFor="team-filter-package">Paket</label>
            <Button
              id="team-filter-package"
              type="button"
              variant="outline"
              className={choiceClass}
              aria-label="Pilih paket"
              onClick={(event) => {
                pickerTrigger.current = event.currentTarget;
                setPicker("package");
              }}
            >
              {draft.package_id
                ? packageName || `Paket #${draft.package_id}`
                : "Semua paket"}
            </Button>
          </div>
          {role === "admin" && (
            <div className={fieldClass}>
              <label htmlFor="team-filter-author">Staff / penulis</label>
              <Button
                id="team-filter-author"
                type="button"
                variant="outline"
                className={choiceClass}
                aria-label="Pilih staff"
                onClick={(event) => {
                  pickerTrigger.current = event.currentTarget;
                  setPicker("author");
                }}
              >
                {draft.author_id
                  ? authorName || `Penulis #${draft.author_id}`
                  : "Semua penulis"}
              </Button>
            </div>
          )}
          <div className={fieldClass}>
            <label htmlFor="team-from">Tanggal laporan mulai</label>
            <input
              id="team-from"
              type="date"
              value={draft.date_from || ""}
              onChange={(e) =>
                setDraft({ ...draft, date_from: e.target.value })
              }
            />
          </div>
          <div className={fieldClass}>
            <label htmlFor="team-to">Tanggal laporan sampai</label>
            <input
              id="team-to"
              type="date"
              min={draft.date_from || undefined}
              value={draft.date_to || ""}
              onChange={(e) => setDraft({ ...draft, date_to: e.target.value })}
            />
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
      {!!chips.length && (
        <div
          className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3"
          aria-label="Filter aktif"
        >
          {chips.map(([key, value]) => {
            let display = String(value);
            if (key === "report_type")
              display =
                reportTypes[value as keyof typeof reportTypes] || String(value);
            if (key.startsWith("date_")) display = reportDate(String(value));
            return (
              <Button
                key={key}
                type="button"
                variant="secondary"
                className="h-auto min-h-11 max-w-full whitespace-normal text-left text-xs [overflow-wrap:anywhere]"
                aria-label={`Hapus filter ${labels[key]}`}
                onClick={() => {
                  focusApply();
                  apply({ [key]: "" });
                }}
              >
                {labels[key]}: {display}
                <X className="size-3 shrink-0" aria-hidden="true" />
              </Button>
            );
          })}
          <Button
            type="button"
            variant="ghost"
            className="min-h-11 text-sm"
            onClick={() => {
              focusApply();
              reset();
            }}
          >
            Reset Filter
          </Button>
        </div>
      )}
      <Dialog
        open={picker !== null}
        onOpenChange={(open) => {
          if (!open) setPicker(null);
        }}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            pickerTrigger.current?.focus();
          }}
          className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        >
          <DialogHeader>
            <DialogTitle>
              {picker === "package"
                ? "Pilih paket laporan"
                : "Pilih staff / penulis"}
            </DialogTitle>
            <DialogDescription>
              Pilihan diterapkan setelah menekan Terapkan Filter.
            </DialogDescription>
          </DialogHeader>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => {
              if (picker === "package") {
                setDraft({ ...draft, package_id: "" });
                setPackageName("");
              } else {
                setDraft({ ...draft, author_id: "" });
                setAuthorName("");
              }
              setPicker(null);
            }}
          >
            Semua {picker === "package" ? "paket" : "penulis"}
          </Button>
          {picker === "package" ? (
            <PackagePicker
              onChoose={(pkg) => {
                setDraft({ ...draft, package_id: String(pkg.id) });
                setPackageName(pkg.name);
                setPicker(null);
              }}
            />
          ) : (
            role === "admin" && (
              <AccountPicker
                value={null}
                onChange={(account) => {
                  setDraft({
                    ...draft,
                    author_id: account ? String(account.id) : "",
                  });
                  setAuthorName(account?.username || "");
                  setPicker(null);
                }}
              />
            )
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

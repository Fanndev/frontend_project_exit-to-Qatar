import { useEffect, useState } from "react";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { NoteComposer } from "./NoteComposer";
import { AccountPicker } from "./AccountPicker";
import { useStaffNotes } from "./staffNotesContext";
import {
  teamError,
  type AccountChoice,
  type Page,
  type ReportFilters,
  type TeamReport,
} from "./teamData";
import { TeamError, TeamPagination } from "./teamUi";
import { teamTime } from "./teamData";

export function TeamReportsPanel() {
  const { api, role } = useStaffNotes()!;
  const [draft, setDraft] = useState({
      search: "",
      date_from: "",
      date_to: "",
    }),
    [author, setAuthor] = useState<AccountChoice | null>(null);
  const [filters, setFilters] = useState<ReportFilters>({ page: 1 }),
    [version, setVersion] = useState(0);
  const [data, setData] = useState<Page<TeamReport> | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [compose, setCompose] = useState(false),
    [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<string | null>(null),
    [detail, setDetail] = useState<TeamReport | null>(null),
    [detailError, setDetailError] = useState(""),
    [detailRetry, setDetailRetry] = useState(0);
  // Request lifecycle resets loading/error when server filters change.
  useEffect(() => {
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError("");
    void api
      .reports(filters)
      .then((data) => {
        if (live && api.active()) setData(data);
      })
      .catch((e) => {
        if (live && api.active()) setError(teamError(e));
      })
      .finally(() => {
        if (live && api.active()) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [api, filters, version]);
  // Clear the previous response before requesting a different detail.
  useEffect(() => {
    if (!selected) return;
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetail(null);
    setDetailError("");
    void api
      .report(selected)
      .then((value) => {
        if (live && api.active()) setDetail(value);
      })
      .catch((e) => {
        if (live && api.active()) setDetailError(teamError(e));
      });
    return () => {
      live = false;
    };
  }, [api, selected, detailRetry]);
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl">Laporan Tim</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {role === "admin"
              ? "Laporan kegiatan dan kendala dari seluruh tim."
              : "Laporan kegiatan dan kendala yang Anda tulis."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            className="min-h-11"
            type="button"
            variant="outline"
            onClick={() => setVersion((n) => n + 1)}
          >
            Segarkan Laporan
          </Button>
          <Button
            className="min-h-11"
            type="button"
            onClick={() => setCompose(true)}
          >
            Buat Laporan
          </Button>
        </div>
      </header>
      <form
        className="admin-panel space-y-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          setFilters({
            ...draft,
            author_id: author ? String(author.id) : "",
            page: 1,
          });
        }}
      >
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label htmlFor="team-search">Cari laporan</label>
            <input
              id="team-search"
              type="search"
              value={draft.search}
              onChange={(e) => setDraft({ ...draft, search: e.target.value })}
              placeholder="Judul, isi, atau perjalanan"
            />
          </div>
          <div>
            <label htmlFor="team-from">Tanggal awal</label>
            <input
              id="team-from"
              type="date"
              value={draft.date_from}
              onChange={(e) =>
                setDraft({ ...draft, date_from: e.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="team-to">Tanggal akhir</label>
            <input
              id="team-to"
              type="date"
              value={draft.date_to}
              onChange={(e) => setDraft({ ...draft, date_to: e.target.value })}
            />
          </div>
        </div>
        {role === "admin" && (
          <details>
            <summary className="cursor-pointer py-3 text-sm font-medium">
              Filter penulis{author ? `: ${author.username}` : " (semua tim)"}
            </summary>
            <AccountPicker value={author} onChange={setAuthor} />
          </details>
        )}
        <div className="flex gap-2">
          <Button className="min-h-11" type="submit" variant="outline">
            Terapkan Filter
          </Button>
          <Button
            className="min-h-11"
            type="button"
            variant="ghost"
            onClick={() => {
              setDraft({ search: "", date_from: "", date_to: "" });
              setAuthor(null);
              setFilters({ page: 1 });
            }}
          >
            Reset Filter
          </Button>
        </div>
      </form>
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}
      {loading && <p role="status">Memuat laporan…</p>}
      {error && (
        <TeamError
          message={error}
          retry={() => {
            setFilters((old) => ({ ...old, page: 1 }));
            setVersion((n) => n + 1);
          }}
        />
      )}
      {!loading && !error && data && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {data.items.map((report) => (
              <article
                key={report.id}
                className="admin-panel min-w-0 space-y-3 p-5"
                data-testid="team-report-card"
              >
                <h3 className="text-base font-semibold [overflow-wrap:anywhere]">
                  {report.title}
                </h3>
                <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
                  {report.author_name} · {report.report_date}
                  {report.package_label ? ` · ${report.package_label}` : ""}
                </p>
                <p className="line-clamp-3 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">
                  {report.body}
                </p>
                <p className="text-xs text-muted-foreground">
                  Dibuat {teamTime(report.created_at)}
                </p>
                <Button
                  className="min-h-11"
                  type="button"
                  variant="outline"
                  onClick={() => setSelected(report.id)}
                >
                  Buka laporan
                </Button>
              </article>
            ))}
          </div>
          {!data.items.length && (
            <p className="admin-panel p-6 text-sm text-muted-foreground">
              Belum ada laporan yang sesuai. Buat laporan baru atau sesuaikan
              filter.
            </p>
          )}
          <TeamPagination
            page={filters.page}
            pages={data.pages}
            count={data.count}
            loading={loading}
            onChange={(page) => setFilters({ ...filters, page })}
          />
        </>
      )}
      {compose && (
        <NoteComposer
          mode="report"
          open
          onClose={() => setCompose(false)}
          onSave={async (input) => {
            try {
              await api.createReport({
                title: input.title,
                body: input.body,
                report_date: input.date,
                package_label: input.packageName,
              });
              if (api.active()) {
                setNotice("Laporan berhasil disimpan.");
                setFilters({ page: 1 });
                setDraft({ search: "", date_from: "", date_to: "" });
                setAuthor(null);
                setVersion((n) => n + 1);
              }
            } catch (e) {
              throw new Error(teamError(e));
            }
          }}
        />
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(value) => {
          if (!value) setSelected(null);
        }}
      >
        <DialogContent className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="[overflow-wrap:anywhere]">
              {detail?.title || "Detail laporan"}
            </DialogTitle>
            <DialogDescription>
              {detail
                ? `${detail.author_name} · ${detail.report_date}`
                : "Memuat laporan yang dipilih."}
            </DialogDescription>
          </DialogHeader>
          {detailError ? (
            <TeamError
              message={detailError}
              retry={() => setDetailRetry((n) => n + 1)}
            />
          ) : detail ? (
            <div className="space-y-3 text-sm [overflow-wrap:anywhere]">
              {detail.package_label && (
                <p>Paket/perjalanan: {detail.package_label}</p>
              )}
              <p className="whitespace-pre-wrap leading-7">{detail.body}</p>
              <p className="text-xs text-muted-foreground">
                Dibuat {teamTime(detail.created_at)}
              </p>
            </div>
          ) : (
            <p role="status">Memuat laporan…</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

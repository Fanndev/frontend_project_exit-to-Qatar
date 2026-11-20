import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ClipboardCopy,
  ExternalLink,
  FileText,
  MoreHorizontal,
  Plus,
  RefreshCw,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { ReportEditorPage } from "./report-editor/ReportEditorPage";
import { TeamReportFilters } from "./TeamReportFilters";
import { TeamReportToolbar } from "./TeamReportToolbar";
import { ReportSnapshot } from "./ReportSnapshot";
import { FieldOneReportList } from "./FieldOneReportList";
import { SavedFormatReportList } from "./SavedFormatReportList";
import { ReportMessageView } from "./ReportMessageView";
import { copyReportText } from "./reportClipboard";
import { formatReportMessage } from "./reportMessage";
import { ReportExportMenu } from "./ReportExportMenu";
import { useStaffNotes } from "./staffNotesContext";
import { AdminAccountCards, type AdminAccountCard } from "./AdminAccountCards";
import {
  accountReportFormats,
  type AccountReportFormat,
} from "../../utils/reportFormats";
import {
  readReportFilters,
  reportDate,
  reportNavigation,
  reportTypes,
  resetReportFilters,
  teamError,
  teamTime,
  updateReportFilters,
  type AccountChoice,
  type Page,
  type ReportFilters,
  type TeamReport,
} from "./teamData";
import type { TeamApi } from "./teamApi";
import { TeamError, TeamPagination } from "./teamUi";
import { VisaReportDetail } from "./visa/VisaReportDetail";

type Response<T> = { owner: TeamApi; key: string; data?: T; error?: string };

export function TeamReportsPanel() {
  const { api, role } = useStaffNotes()!;
  const [params, setParams] = useSearchParams();
  const filters = readReportFilters(params, role),
    filterKey = JSON.stringify(filters);
  const [version, setVersion] = useState(0),
    [detailRetry, setDetailRetry] = useState(0);
  const [response, setResponse] = useState<Response<Page<TeamReport>>>(),
    [detailResponse, setDetailResponse] = useState<Response<TeamReport>>();
  const [notice, setNotice] = useState<{ message: string; error?: boolean }>();
  const [autoCopy, setAutoCopy] = useState<{
    owner: TeamApi;
    id: string;
    promise: Promise<boolean>;
  }>();

  const [accountSearch, setAccountSearch] = useState("");
  const [accountPage, setAccountPage] = useState(1);
  const [accountsRetry, setAccountsRetry] = useState(0);
  const [showAccountGrid, setShowAccountGrid] = useState(false);
  const accountsKey = JSON.stringify([
    accountSearch,
    accountPage,
    accountsRetry,
  ]);
  const [accountsResponse, setAccountsResponse] =
    useState<Response<Page<AccountChoice>>>();
  const [accountResponse, setAccountResponse] =
    useState<Response<AccountChoice>>();
  const currentAccounts =
    accountsResponse?.owner === api && accountsResponse.key === accountsKey
      ? accountsResponse
      : undefined;
  const selectedAccountResponse =
    role === "admin" &&
    accountResponse?.owner === api &&
    accountResponse.key === filters.author_id
      ? accountResponse
      : undefined;
  useEffect(() => {
    if (role !== "admin") return;
    let live = true;
    const timer = setTimeout(() => {
      void api
        .reportAccounts(accountSearch, accountPage)
        .then((data) => {
          if (live && api.active())
            setAccountsResponse({ owner: api, key: accountsKey, data });
        })
        .catch((error) => {
          if (live && api.active())
            setAccountsResponse({
              owner: api,
              key: accountsKey,
              error: teamError(error),
            });
        });
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [api, role, accountsKey, accountSearch, accountPage]);
  useEffect(() => {
    if (role !== "admin" || !filters.author_id) return;
    const id = filters.author_id;
    let live = true;
    void api
      .reportAccount(id)
      .then((data) => {
        if (live && api.active())
          setAccountResponse({ owner: api, key: id, data });
      })
      .catch((error) => {
        if (live && api.active())
          setAccountResponse({ owner: api, key: id, error: teamError(error) });
      });
    return () => {
      live = false;
    };
  }, [api, role, filters.author_id, accountsRetry]);
  useEffect(() => {
    if (role === "staff" && params.has("author_id")) {
      const next = new URLSearchParams(params);
      next.delete("author_id");
      setParams(next, { replace: true });
    }
  }, [role, params, setParams]);

  const returnFocus = useRef<HTMLElement | null>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const selected = params.get("report") || "",
    compose = !selected && params.get("compose") === "1";
  const listKey = `${filterKey}:${version}`,
    detailKey = `${selected}:${detailRetry}`;
  // A response belongs to both its session and query, never just the last request to finish.
  const current =
    response?.owner === api && response.key === listKey ? response : undefined;
  const currentDetail =
    detailResponse?.owner === api && detailResponse.key === detailKey
      ? detailResponse
      : undefined;
  const data = current?.data,
    detail = currentDetail?.data;
  useEffect(() => {
    let live = true;
    void api
      .reports(JSON.parse(filterKey) as ReportFilters)
      .then((data) => {
        if (live && api.active())
          setResponse({ owner: api, key: listKey, data });
      })
      .catch((error) => {
        if (live && api.active())
          setResponse({ owner: api, key: listKey, error: teamError(error) });
      });
    return () => {
      live = false;
    };
  }, [api, filterKey, listKey]);
  useEffect(() => {
    if (!selected) return;
    let live = true;
    void api
      .report(selected)
      .then((data) => {
        if (live && api.active())
          setDetailResponse({ owner: api, key: detailKey, data });
      })
      .catch((error) => {
        if (live && api.active())
          setDetailResponse({
            owner: api,
            key: detailKey,
            error: teamError(error),
          });
      });
    return () => {
      live = false;
    };
  }, [api, selected, detailKey]);
  const close = () => setParams(reportNavigation(params), { replace: true });
  const restoreFocus = (event: Event) => {
    event.preventDefault();
    (returnFocus.current?.isConnected
      ? returnFocus.current
      : heading.current
    )?.focus();
  };
  const navigate = (element: HTMLElement, id?: string, editor = false) => {
    returnFocus.current = element;
    setNotice(undefined);
    setParams(reportNavigation(params, id, editor));
  };
  const apply = (patch: Partial<ReportFilters>) =>
    setParams(updateReportFilters(params, { ...patch, page: 1 }, role));

  const handleSelectAccount = (account: AdminAccountCard | null) => {
    if (!account) {
      setParams(
        updateReportFilters(
          params,
          { author_id: "", report_type: "", page: 1 },
          role,
        ),
      );
    } else {
      const patch: Partial<ReportFilters> = {
        author_id: String(account.id),
        // A package selected for a different format must not silently hide this account's reports.
        ...(filters.report_type !== (account.report_format || "")
          ? { package_id: "" }
          : {}),
        page: 1,
      };
      if (account.report_format) {
        patch.report_type = account.report_format;
      } else {
        patch.report_type = "";
      }
      setParams(updateReportFilters(params, patch, role));
    }
  };

  const selectedAccount = selectedAccountResponse?.data;

  const accountFormatLabel = selectedAccount?.report_format
    ? accountReportFormats[selectedAccount.report_format as AccountReportFormat]
    : selectedAccount
      ? selectedAccount.report_format === null
        ? "Belum ditetapkan"
        : "Format belum tersedia"
      : undefined;

  const exportSummary = selectedAccount
    ? {
        id: selectedAccount.id,
        username: selectedAccount.username,
        formatLabel: accountFormatLabel,
      }
    : undefined;

  const hasFilters = Object.keys(filters).some((key) => key !== "page");
  const kind = (row: TeamReport) => reportTypes[row.report_type || "legacy"];
  if (selected && detail?.report_type === "visa" && detail.schema_version === 2)
    return (
      <VisaReportDetail
        key={api === currentDetail?.owner ? detail.id : ""}
        report={detail}
        initialEdit={params.get("edit_visa")==="1"}
        close={close}
        onJamaahChanged={() => setVersion((n) => n + 1)}
        saved={(report) => {
          setDetailResponse({ owner: api, key: detailKey, data: report });
          setVersion((n) => n + 1);
        }}
        initialCopy={
          autoCopy?.owner === api && autoCopy.id === detail.id
            ? autoCopy.promise
            : undefined
        }
      />
    );
  if (compose)
    return (
      <ReportEditorPage
        onClose={close}
        onHotelSaved={() => setVersion((n) => n + 1)}
        onSaved={(report) => {
          if (!api.active()) return;
          setAutoCopy({
            owner: api,
            id: report.id,
            promise: copyReportText(formatReportMessage(report).text),
          });
          setDetailResponse({
            owner: api,
            key: `${report.id}:${detailRetry}`,
            data: report,
          });
          setVersion((n) => n + 1);
          setParams(reportNavigation(params, report.id), { replace: true });
        }}
      />
    );
  const actions = (row: TeamReport) => {
    const url = `${window.location.origin}${window.location.pathname}?${reportNavigation(params, row.id)}`;
    return (
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          className="min-h-11 px-3"
          onClick={(event) => navigate(event.currentTarget, row.id)}
        >
          Buka
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              className="size-11 shrink-0"
              aria-label={`Lainnya: ${row.title}`}
            >
              <MoreHorizontal className="size-5" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="admin-theme w-48">
            {row.report_type==="visa" && row.schema_version===2 && <DropdownMenuItem className="min-h-11" onSelect={()=>{
              const next=reportNavigation(params,row.id);next.set("edit_visa","1");setParams(next);
            }}>Edit Data</DropdownMenuItem>}
            <DropdownMenuItem
              className="min-h-11"
              onSelect={() => {
                void (async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    if (api.active())
                      setNotice({ message: "Tautan laporan disalin." });
                  } catch {
                    if (api.active())
                      setNotice({
                        message:
                          "Tautan gagal disalin. Gunakan Buka di Tab Baru lalu salin alamat dari browser.",
                        error: true,
                      });
                  }
                })();
              }}
            >
              <ClipboardCopy aria-hidden="true" />
              Salin Tautan
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-11">
              <a href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden="true" />
                Buka di Tab Baru
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  };
  return (
    <div className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 ref={heading} tabIndex={-1} className="text-xl outline-offset-4 font-bold">
            Laporan Tim
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {role === "admin"
              ? "Laporan kegiatan dan kendala dari seluruh tim."
              : "Laporan kegiatan dan kendala yang Anda tulis."}
          </p>
        </div>
      </header>

      {/* ── Toolbar Laporan Tim Sederhana seperti Tipe Paket ── */}
      <TeamReportToolbar
        filters={filters}
        totalCount={data?.count}
        loading={!current}
        onApply={apply}
        onReset={() => setParams(resetReportFilters(params))}
        onRefresh={() => setVersion((n) => n + 1)}
        onAdd={(el) => navigate(el, undefined, true)}
        accounts={currentAccounts?.data?.items || []}
        selectedAccount={selectedAccount}
        onSelectAccount={handleSelectAccount}
        showAccountGrid={showAccountGrid}
        onToggleAccountGrid={() => setShowAccountGrid((v) => !v)}
      />

      {/* ── Direktori Akun Staf (Collapsible / Opsional untuk Admin) ── */}
      {role === "admin" && showAccountGrid && (
        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3 animate-in fade-in duration-200">
          <AdminAccountCards
            accounts={currentAccounts?.data?.items || []}
            selectedAuthorId={filters.author_id}
            loading={!currentAccounts}
            error={currentAccounts?.error}
            onRetry={() => setAccountsRetry((n) => n + 1)}
            onSelect={handleSelectAccount}
            search={accountSearch}
            onSearch={(value) => {
              setAccountSearch(value);
              setAccountPage(1);
            }}
            page={accountPage}
            directory={currentAccounts?.data}
            onPage={setAccountPage}
          />
        </div>
      )}
      <ReportExportMenu
        key={`${filterKey}:${role}`}
        filters={filters}
        count={data?.count}
        accountSummary={exportSummary}
        disabled={
          !current ||
          !!current.error ||
          (role === "admin" && !!filters.author_id && !selectedAccount)
        }
      />
      {role === "admin" && filters.author_id && (
        <div
          data-testid="account-report-context"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5 text-xs text-primary"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-foreground">
              Konteks Laporan:
            </span>
            <span>
              {selectedAccount?.username || `Akun #${filters.author_id}`}
            </span>
            <span className="text-muted-foreground">
              (ID: #{filters.author_id})
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="font-medium">
              {selectedAccount
                ? `Format akun saat ini: ${accountFormatLabel}`
                : selectedAccountResponse?.error
                  ? "Identitas akun belum dapat dimuat"
                  : "Memuat identitas akun…"}
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="text-[11px] text-muted-foreground">
              {filters.report_type
                ? `Filter tersimpan: ${reportTypes[filters.report_type as keyof typeof reportTypes] || filters.report_type}. `
                : "Semua format tersimpan. "}
              Laporan historis tetap menyajikan format aslinya; penetapan akun
              bukan format riwayat.
            </span>
          </div>
          {selectedAccountResponse?.error && (
            <TeamError
              message={selectedAccountResponse.error}
              retry={() => setAccountsRetry((n) => n + 1)}
            />
          )}
          {filters.report_type && (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 whitespace-normal"
              onClick={() => apply({ report_type: "", package_id: "" })}
            >
              Semua format tersimpan akun ini
            </Button>
          )}
          <button
            type="button"
            onClick={() => handleSelectAccount(null)}
            className="min-h-11 text-xs font-semibold underline underline-offset-4 hover:opacity-80"
          >
            Tampilkan Semua Akun
          </button>
        </div>
      )}
      {notice && (
        <p
          role={notice.error ? "alert" : "status"}
          className={`rounded-lg border p-3 text-sm ${notice.error ? "border-destructive/30 text-destructive" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}
        >
          {notice.message}
        </p>
      )}
      <section
        role="region"
        aria-label="Daftar laporan"
        aria-busy={!current}
        className="min-w-0 space-y-4"
      >
        {!current ? (
          <div role="status" className="admin-panel p-6 text-sm">
            Memuat laporan…
          </div>
        ) : current.error ? (
          <div className="space-y-3">
            <TeamError
              message={current.error}
              retry={() => setVersion((n) => n + 1)}
            />
            {filters.page > 1 && (
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() =>
                  setParams(updateReportFilters(params, { page: 1 }, role))
                }
              >
                Ke halaman pertama
              </Button>
            )}
          </div>
        ) : (
          data && (
            <>
              {!data.items.length ? (
                <div className="admin-panel space-y-2 p-6 text-center">
                  <FileText
                    aria-hidden="true"
                    className="mx-auto size-7 text-muted-foreground"
                  />
                  <h3 className="text-base font-semibold">
                    {hasFilters
                      ? "Tidak ada laporan yang cocok"
                      : "Belum ada laporan"}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {hasFilters
                      ? "Sesuaikan pencarian atau reset filter untuk melihat laporan lainnya."
                      : "Laporan yang Anda berhak lihat akan muncul di sini. Mulai dengan Buat Laporan."}
                  </p>
                </div>
              ) : data.items.every((row) => row.report_type === "field_1") ? (
                <FieldOneReportList items={data.items} actions={actions} />
              ) : ["hotel", "field_2", "full_package", "visa"].includes(
                  data.items[0].report_type || "",
                ) &&
                data.items.every(
                  (row) => row.report_type === data.items[0].report_type,
                ) ? (
                <SavedFormatReportList items={data.items} actions={actions} />
              ) : (
                <>
                  <div className="admin-panel hidden overflow-hidden lg:block">
                    <table
                      aria-label="Laporan tim"
                      className="w-full table-fixed text-left text-xs"
                    >
                      <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                        <tr>
                          {[
                            "Laporan",
                            "Paket",
                            "Jenis",
                            "Staff",
                            "Tanggal laporan",
                            "Dibuat",
                            "Aksi",
                          ].map((title, index) => (
                            <th
                              scope="col"
                              key={title}
                              className={`px-3 py-3 font-medium ${index === 0 ? "w-[23%]" : index === 6 ? "w-32" : ""}`}
                            >
                              {title}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {data.items.map((row) => (
                          <tr
                            key={row.id}
                            className="align-top transition-colors hover:bg-muted/20"
                          >
                            <td className="px-3 py-3">
                              <p
                                data-testid="report-title"
                                className="font-semibold text-foreground [overflow-wrap:anywhere]"
                              >
                                {row.title}
                              </p>
                              {row.body && (
                                <p className="mt-1 line-clamp-2 text-muted-foreground [overflow-wrap:anywhere]">
                                  {row.body}
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-3 [overflow-wrap:anywhere]">
                              {row.package_label || "Tidak terkait paket"}
                            </td>
                            <td className="px-3 py-3">
                              <span className="inline-block rounded-md bg-accent px-2 py-1 text-accent-foreground [overflow-wrap:anywhere]">
                                {kind(row)}
                              </span>
                            </td>
                            <td className="px-3 py-3 [overflow-wrap:anywhere]">
                              {row.author_name}
                            </td>
                            <td className="px-3 py-3">
                              <time dateTime={row.report_date}>
                                {reportDate(row.report_date)}
                              </time>
                            </td>
                            <td className="px-3 py-3 text-muted-foreground">
                              <time dateTime={row.created_at}>
                                {teamTime(row.created_at)}
                              </time>
                            </td>
                            <td className="px-2 py-2">{actions(row)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="space-y-3 lg:hidden">
                    {data.items.map((row) => (
                      <article
                        key={row.id}
                        className="admin-panel min-w-0 space-y-3 p-4"
                        data-testid="team-report-card"
                      >
                        <div>
                          <span className="inline-block rounded-md bg-accent px-2 py-1 text-xs text-accent-foreground">
                            {kind(row)}
                          </span>
                          <h3
                            data-testid="report-title"
                            className="mt-2 text-base font-semibold [overflow-wrap:anywhere]"
                          >
                            {row.title}
                          </h3>
                          <p className="mt-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">
                            {row.package_label || "Tidak terkait paket"}
                          </p>
                        </div>
                        <dl className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <dt className="text-muted-foreground">Staff</dt>
                            <dd className="mt-1 [overflow-wrap:anywhere]">
                              {row.author_name}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">
                              Tanggal laporan
                            </dt>
                            <dd className="mt-1">
                              <time dateTime={row.report_date}>
                                {reportDate(row.report_date)}
                              </time>
                            </dd>
                          </div>
                        </dl>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
                          <p className="text-xs text-muted-foreground">
                            Dibuat {teamTime(row.created_at)}
                          </p>
                          {actions(row)}
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
              <TeamPagination
                page={filters.page}
                pages={data.pages}
                count={data.count}
                loading={false}
                onChange={(page) =>
                  setParams(updateReportFilters(params, { page }, role))
                }
              />
            </>
          )
        )}
      </section>
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <DialogContent
          onCloseAutoFocus={restoreFocus}
          className="admin-theme team-workspace-dialog max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
        >
          <DialogHeader>
            <DialogTitle className="[overflow-wrap:anywhere]">
              {detail?.title || "Detail laporan"}
            </DialogTitle>
            <DialogDescription>
              {detail
                ? `${detail.author_name} · Tanggal laporan ${reportDate(detail.report_date)}`
                : "Laporan tersimpan sesuai akses akun Anda."}
            </DialogDescription>
          </DialogHeader>
          {!currentDetail ? (
            <p role="status">Memuat laporan…</p>
          ) : currentDetail.error ? (
            <TeamError
              message={currentDetail.error}
              retry={() => setDetailRetry((n) => n + 1)}
            />
          ) : (
            detail && (
              <div className="space-y-4 text-sm [overflow-wrap:anywhere]">
                <ReportMessageView
                  key={detail.id}
                  message={formatReportMessage(detail)}
                  saved
                  wholeLabel={
                    detail.report_type === "hotel" &&
                    detail.schema_version === 2
                      ? "Salin Seluruh Laporan"
                      : undefined
                  }
                  initialCopy={
                    autoCopy?.owner === api && autoCopy.id === detail.id
                      ? autoCopy.promise
                      : undefined
                  }
                />
                <ReportExportMenu
                  key={`export:${detail.id}`}
                  reportId={detail.id}
                  reportSummary={detail}
                />
                <dl className="grid gap-3 rounded-lg bg-muted/40 p-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">
                      Paket / perjalanan
                    </dt>
                    <dd>{detail.package_label || "Tidak terkait paket"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Jenis laporan</dt>
                    <dd>{kind(detail)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Tanggal laporan</dt>
                    <dd>{reportDate(detail.report_date)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Dibuat</dt>
                    <dd>{teamTime(detail.created_at)}</dd>
                  </div>
                </dl>
                {detail.body && (
                  <p className="whitespace-pre-wrap leading-7">{detail.body}</p>
                )}
                {detail.report_type && detail.report_type !== "legacy" && (
                  <ReportSnapshot report={detail} />
                )}
              </div>
            )
          )}
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={close}
          >
            Kembali ke daftar
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

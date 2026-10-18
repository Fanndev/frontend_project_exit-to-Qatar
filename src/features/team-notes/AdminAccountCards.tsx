import { Check, Building2, Bus, ClipboardList, User } from "lucide-react";
import type { AccountChoice, Page } from "./teamData";
import { accountReportFormats } from "../../utils/reportFormats";
import { TeamError, TeamPagination } from "./teamUi";

export type AdminAccountCard = AccountChoice;

export function AdminAccountCards({
  accounts,
  selectedAuthorId,
  loading = false,
  error,
  onRetry,
  onSelect,
  search = "",
  onSearch,
  page = 1,
  directory,
  onPage,
}: {
  accounts: AccountChoice[];
  selectedAuthorId?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  onSelect: (account: AccountChoice | null) => void;
  search?: string;
  onSearch?: (value: string) => void;
  page?: number;
  directory?: Page<AccountChoice>;
  onPage?: (value: number) => void;
}) {
  // Independent filter buttons, not tabs: every card supports Tab/Enter/Space.
  const choices = [null, ...accounts];
  return (
    <section aria-label="Pemilih Akun Laporan" className="min-w-0 space-y-3">
      <h3 className="text-sm font-semibold">Pilih Akun Laporan Tim</h3>
      {onSearch && (
        <div className="max-w-lg space-y-1.5 text-sm">
          <label htmlFor="report-account-search">Cari akun laporan</label>
          <input
            id="report-account-search"
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
          />
        </div>
      )}
      {loading && (
        <p role="status" className="text-sm">
          Memuat akun laporan tim…
        </p>
      )}
      {error && onRetry && <TeamError message={error} retry={onRetry} />}
      {!loading && !error && !accounts.length && (
        <p className="text-sm text-muted-foreground">
          {search
            ? "Tidak ada akun yang cocok. Ubah pencarian akun."
            : "Belum ada akun Staff yang tersedia untuk dipilih."}
        </p>
      )}
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {choices.map((account) => {
          const active = account
            ? selectedAuthorId === String(account.id)
            : !selectedAuthorId;
          const Icon = !account
            ? ClipboardList
            : account.report_format === "hotel"
              ? Building2
              : account.report_format === "field_1" ||
                  account.report_format === "full_package"
                ? Bus
                : account.report_format === "field_2"
                  ? ClipboardList
                  : User;
          const format = account?.report_format
            ? accountReportFormats[account.report_format]
            : account?.report_format === null
              ? "Belum ditetapkan"
              : "Format belum tersedia";
          return (
            <button
              key={account?.id || "all"}
              id={`account-card-${account?.id || "all"}`}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(account)}
              className={`relative block min-h-24 w-full min-w-0 space-y-2 whitespace-normal rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${active ? "border-primary bg-accent ring-2 ring-primary/20" : "border-border bg-card hover:bg-muted"}`}
            >
              <span className="flex w-full min-w-0 items-start gap-3">
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className="block text-sm font-semibold leading-5 text-foreground">
                    {account ? `Laporan Admin ${format}` : "Semua Laporan"}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {account?.username || "Semua akun yang berhak diakses"}
                  </span>
                  {account && (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      ID: #{account.id}
                      {!account.is_active ? " · Nonaktif" : ""}
                    </span>
                  )}
                </span>
              </span>
              {active && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                  <Check className="size-3.5" aria-hidden="true" />
                  Dipilih
                </span>
              )}
            </button>
          );
        })}
      </div>
      {directory && onPage && (
        <TeamPagination
          page={page}
          pages={directory.pages}
          count={directory.count}
          loading={loading}
          onChange={onPage}
        />
      )}
    </section>
  );
}

import type { ReactNode } from "react";
import type { TeamReport } from "./teamData";
import { reportDate, teamTime } from "./teamData";
import { fieldOneSummary } from "./reportAmount";
export function FieldOneReportList({
  items,
  actions,
}: {
  items: TeamReport[];
  actions: (row: TeamReport) => ReactNode;
}) {
  const identity = (row: TeamReport) => (
    <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
      <p data-testid="report-title" className="font-semibold">
        {row.title}
      </p>
      <p>{row.package_label || "Tidak terkait paket"}</p>
      <p className="text-xs text-muted-foreground">
        Keberangkatan {fieldOneSummary(row).departure}
      </p>
      <p className="text-xs text-muted-foreground">
        Tanggal laporan {reportDate(row.report_date)} · {row.author_name}
      </p>
      <p className="text-xs text-muted-foreground">
        Dibuat {teamTime(row.created_at)}
      </p>
    </div>
  );
  return (
    <>
      <div className="admin-panel hidden min-w-0 lg:block">
        <table
          aria-label="Laporan Lapangan 1"
          className="w-full table-fixed text-left text-sm"
        >
          <thead>
            <tr>
              {[
                "Keberangkatan / paket",
                "Bus / jamaah",
                "Pengeluaran SAR",
                "Pengeluaran IDR",
                "Aksi",
              ].map((title, i) => (
                <th
                  key={title}
                  scope="col"
                  className={`p-3 ${i === 0 ? "w-[32%]" : i === 4 ? "w-32" : ""}`}
                >
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((row) => {
              const summary = fieldOneSummary(row);
              return (
                <tr key={row.id} className="border-t align-top">
                  <td className="p-3">{identity(row)}</td>
                  <td className="p-3 [overflow-wrap:anywhere]">
                    <p>{summary.bus}</p>
                    <p>{summary.jamaah}</p>
                  </td>
                  <td className="p-3 tabular-nums [overflow-wrap:anywhere]">
                    {summary.SAR}
                  </td>
                  <td className="p-3 tabular-nums [overflow-wrap:anywhere]">
                    {summary.IDR}
                  </td>
                  <td className="p-2">{actions(row)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 lg:hidden">
        {items.map((row) => {
          const summary = fieldOneSummary(row);
          return (
            <article
              key={row.id}
              data-testid="team-report-card"
              className="admin-panel min-w-0 space-y-3 p-4"
            >
              {identity(row)}
              <p className="text-sm [overflow-wrap:anywhere]">
                {summary.bus} · {summary.jamaah}
              </p>
              <dl className="grid min-w-0 grid-cols-2 gap-3 text-sm">
                {(["SAR", "IDR"] as const).map((currency) => (
                  <div key={currency} className="min-w-0">
                    <dt>Pengeluaran {currency}</dt>
                    <dd className="font-semibold tabular-nums [overflow-wrap:anywhere]">
                      {summary[currency]}
                    </dd>
                  </div>
                ))}
              </dl>
              {actions(row)}
            </article>
          );
        })}
      </div>
    </>
  );
}

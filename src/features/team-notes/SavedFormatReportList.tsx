import type { ReactNode } from "react";
import { reportDate, reportTypes, teamTime, type TeamReport } from "./teamData";
import { VisaDepositSummary } from "./visa/VisaDepositSummary";

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const rows = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value : "Tidak tersimpan";
const count = (value: unknown) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? String(value)
    : "Tidak tersimpan";

// Summaries use saved format/result, never the account's current assignment or live Hotel placement.
export function SavedFormatReportList({
  items,
  actions,
}: {
  items: TeamReport[];
  actions: (row: TeamReport) => ReactNode;
}) {
  const kind = items[0].report_type;
  const labels =
    kind === "hotel"
      ? ["Hotel / kamar", "Penghuni / kasur"]
      : kind === "visa"
        ? ["Paket", "Setor paspor"]
        : kind === "field_2"
          ? ["Paket", "Jamaah / varian"]
          : ["Paket", "Jamaah / check-in"];
  const summary = (row: TeamReport): [string, string] => {
    const data = object(row.report_data),
      result = object(row.result);
    if (row.report_type === "hotel") {
      return [
        rows(data.rooms)
          .map((input) => {
            const room = object(input);
            return `${text(row.schema_version === 2 ? room.hotel : data.hotel)} · Kamar ${text(room.number)}`;
          })
          .join("; ") || "Kamar tidak tersimpan",
        `${count(result.room_count)} kamar · ${count(result.people_count)} penghuni · ${count(result.bed_count)} kasur`,
      ];
    }
    if (row.report_type === "field_2")
      return [
        row.package_label || "Paket tidak tersimpan",
        `${count(result.jamaah_count)} jamaah\n${
          rows(object(row.source_snapshot).groups)
            .map((input) => {
              const group = object(input);
              return `${text(group.variant_name)}: ${count(group.count)}`;
            })
            .join("\n") || "Varian tidak tersimpan"
        }`,
      ];
    if (row.report_type === "visa")
      return [
        row.package_label || "Paket tidak tersimpan",
        row.schema_version === 2
          ? `Al Hatim: ${count(data.passport_al_hatim)} jamaah\nAl Mudhef: ${count(data.passport_al_mudhef)} jamaah`
          : `Visa belum terbit: ${count(result.pending_count)} jamaah\nRiwayat format lama`,
      ];
    return [
      row.package_label || "Paket tidak tersimpan",
      `${count(result.jamaah_count)} jamaah · ${count(result.checked_in_count)} sudah check-in`,
    ];
  };
  const identity = (row: TeamReport) => (
    <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
      <p data-testid="report-title" className="font-semibold">
        {row.title}
      </p>
      <p className="text-xs text-muted-foreground">
        {row.author_name} · {reportTypes[row.report_type || "legacy"]}
      </p>
      <p className="text-xs text-muted-foreground">
        Tanggal laporan {reportDate(row.report_date)}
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
          aria-label={`Laporan ${reportTypes[kind || "legacy"]}`}
          className="w-full table-fixed text-left text-sm"
        >
          <thead>
            <tr>
              {["Laporan", ...labels, "Aksi"].map((label, i) => (
                <th
                  key={label}
                  scope="col"
                  className={`p-3 ${i === 3 ? "w-32" : ""}`}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id} className="border-t align-top">
                <td className="p-3">{identity(row)}</td>
                {summary(row).map((value, i) => (
                  <td
                    key={i}
                    className="p-3 whitespace-pre-wrap [overflow-wrap:anywhere]"
                  >
                    {row.report_type === "visa" &&
                    row.schema_version === 2 &&
                    i === 1 ? (
                      <VisaDepositSummary data={row.report_data} />
                    ) : (
                      value
                    )}
                  </td>
                ))}
                <td className="p-2">{actions(row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 lg:hidden">
        {items.map((row) => (
          <article
            key={row.id}
            data-testid="team-report-card"
            className="admin-panel min-w-0 space-y-3 p-4"
          >
            {identity(row)}
            <dl className="space-y-2 text-sm">
              {summary(row).map((value, i) => (
                <div key={i}>
                  <dt className="text-xs text-muted-foreground">{labels[i]}</dt>
                  <dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {row.report_type === "visa" &&
                    row.schema_version === 2 &&
                    i === 1 ? (
                      <VisaDepositSummary data={row.report_data} />
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            {actions(row)}
          </article>
        ))}
      </div>
    </>
  );
}

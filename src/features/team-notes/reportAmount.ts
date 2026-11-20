import { reportDate, type TeamReport } from "./teamData";
// Decimal strings stay exact: avoid converting financial snapshots to binary floats.
export function reportAmount(value: unknown, missing = "—"): string {
  if (value === "Belum lengkap") return value;
  if (typeof value !== "string" && typeof value !== "number") return missing;
  const text = String(value).trim();
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(text)) return missing;
  const [whole, fraction] = text.split(".");
  return (
    whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".") +
    (fraction && fraction !== "00" ? `,${fraction}` : "")
  );
}
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
export function fieldOneSummary(report: TeamReport) {
  const context = object(report.context_snapshot),
    result = object(report.result),
    data = object(report.report_data);
  const bus = object(context.selected_bus || object(context.package).bus),
    currencies = report.schema_version === 2
      ? object(object(result.finance).by_currency)
      : object(result.currencies);
  const departure = object(context.package).departure_date;
  return {
    departure:
      typeof departure === "string" ? reportDate(departure) : "Tidak tersimpan",
    bus:
      typeof bus.bus_number === "number"
        ? `Bus ${bus.bus_number}`
        : data.bus
          ? "Bus tidak tersimpan"
          : "Seluruh paket / Semua bus",
    jamaah:
      typeof result.jamaah_count === "number"
        ? `${result.jamaah_count} jamaah`
        : "Jumlah jamaah tidak tersimpan",
    SAR: reportAmount(object(currencies.SAR)[report.schema_version === 2 ? "operational_expenses" : "expenses_total"], "Tidak tersimpan"),
    IDR: reportAmount(object(currencies.IDR)[report.schema_version === 2 ? "operational_expenses" : "expenses_total"], "Tidak tersimpan"),
  };
}

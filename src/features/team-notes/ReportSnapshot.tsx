import type { TeamReport } from "./teamData";

// Read-only saved values, not a live-source preview or a client-side calculation.
const labels: Record<string, string> = {
  passport_al_hatim: "Setor paspor ke Al Hatim (jamaah)",
  passport_al_mudhef: "Setor paspor ke Al Mudhef (jamaah)",
  hotel: "Hotel",
  number: "Nomor / nama kamar",
  beds: "Jumlah kasur",
  people: "Jumlah penghuni",
  added_people: "Penghuni baru",
  added_people_count: "Jumlah penghuni baru",
  occupants: "Penghuni tersimpan",
  occupant_capacity: "Kapasitas orang",
  rental_start_date: "Mulai sewa kamar",
  rental_end_date: "Akhir sewa kamar",
  name: "Nama",
  start_date: "Mulai stay",
  end_date: "Akhir stay",
  days_remaining: "Sisa hari saat simpan",
  reference_date: "Tanggal acuan",
  timezone: "Zona waktu",
  hotel_name: "Nama hotel",
  rooms: "Kamar",
  names: "Daftar nama",
  people_count: "Jumlah orang",
  bed_count: "Jumlah kasur",
  room_number: "Nomor kamar",
  package_name: "Nama paket",
  departure_date: "Tanggal keberangkatan",
  report_date: "Tanggal laporan",
  totals: "Total",
  expenses: "Pengeluaran",
  quantity: "Kuantitas",
  unit_price: "Tarif satuan",
  currency: "Mata uang",
  amount: "Nominal",
  total: "Total",
  notes: "Catatan",
  jamaah: "Jamaah",
  full_name: "Nama lengkap",
  variants: "Varian",
  variant_name: "Nama varian",
  bus_number: "Nomor bus",
  buses: "Bus",
  SAR: "SAR",
  IDR: "IDR",
};
function SavedValue({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === "")
    return <span className="text-muted-foreground">Tidak diisi</span>;
  if (typeof value === "boolean") return <span>{value ? "Ya" : "Tidak"}</span>;
  if (Array.isArray(value))
    return value.length ? (
      <ol className="space-y-2 border-l border-border pl-3">
        {value.map((item, index) => (
          <li key={index}>
            <span className="text-xs text-muted-foreground">{index + 1}. </span>
            <SavedValue value={item} />
          </li>
        ))}
      </ol>
    ) : (
      <span className="text-muted-foreground">Tidak ada rincian</span>
    );
  if (typeof value === "object")
    return (
      <dl className="space-y-2">
        {Object.entries(value).map(([key, item]) => (
          <div key={key}>
            <dt className="text-xs text-muted-foreground">
              {labels[key] || key.replaceAll("_", " ")}
            </dt>
            <dd className="mt-0.5 whitespace-pre-wrap [overflow-wrap:anywhere]">
              <SavedValue value={item} />
            </dd>
          </div>
        ))}
      </dl>
    );
  return (
    <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">
      {String(value)}
    </span>
  );
}
export function ReportSnapshot({ report }: { report: TeamReport }) {
  const visa = report.report_type === "visa" && report.schema_version === 2;
  const context = visa && report.context_snapshot
    ? { package: report.context_snapshot.package, captured_at: report.context_snapshot.captured_at }
    : report.context_snapshot;
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {report.report_type === "hotel" ? "Rincian Hotel berasal dari snapshot saat laporan disimpan, bukan kondisi kamar terbaru." : visa ? "Setoran dan sumber berikut adalah data saat laporan disimpan." : "Rincian berikut berasal dari snapshot laporan tersimpan. Nominal SAR dan IDR tetap terpisah."}
      </p>
      {(
        [
          ["Isian laporan", report.report_data],
          ["Hasil tersimpan", report.result],
          [report.report_type === "hotel" && report.schema_version === 2 ? "Konteks Hotel saat simpan" : "Konteks paket tersimpan", context],
          ["Data sumber tersimpan", report.source_snapshot],
        ] as const
      ).map(
        ([title, value]) =>
          value &&
          Object.keys(value).length > 0 && (
            <section
              key={title}
              className="rounded-lg border border-border p-3"
            >
              <h3 className="mb-3 text-sm font-semibold">{title}</h3>
              <SavedValue value={value} />
            </section>
          ),
      )}
    </div>
  );
}

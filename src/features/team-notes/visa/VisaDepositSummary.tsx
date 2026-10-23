type Deposits = Record<string, unknown>;
const count = (value: unknown) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value.toLocaleString("id-ID")
    : "—";

export function VisaDepositSummary({ data }: { data?: Deposits }) {
  return (
    <dl
      aria-label="Jumlah setoran paspor tersimpan"
      className="grid min-w-0 grid-cols-2 gap-2"
    >
      {[
        ["Al Hatim", "passport_al_hatim"],
        ["Al Mudhef", "passport_al_mudhef"],
      ].map(([label, key]) => (
        <div
          key={key}
          className="min-w-0 rounded-xl border border-primary/15 bg-primary/5 px-3 py-2.5"
        >
          <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums text-primary">
            {count(data?.[key])}{" "}
            <span className="text-xs font-normal text-muted-foreground">
              jamaah
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

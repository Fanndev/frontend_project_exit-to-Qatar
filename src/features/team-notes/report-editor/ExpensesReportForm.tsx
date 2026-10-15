import { Button } from "../../../components/ui/button";
import {
  decimal,
  expensePreview,
  moneyMinor,
  type Currency,
} from "./editorData";
import {
  AdditionalNotes,
  EditorInput,
  EditorSelect,
  FormSection,
  type Confirm,
  type FormProps,
} from "./EditorFields";
export function ExpensesReportForm({
  draft,
  change,
  errors,
  confirm,
}: FormProps & { confirm: Confirm }) {
  let preview: ReturnType<typeof expensePreview> | undefined;
  try {
    preview = expensePreview(draft);
  } catch {
    /* Incomplete is not a successful zero preview. */
  }
  const currencies = (["SAR", "IDR"] as const).filter((currency) =>
    draft.expenses.some((e) => e.currency === currency),
  );
  return (
    <FormSection
      title="Pengeluaran Lapangan 1 · input manual"
      path="report_data.expenses"
      errors={errors}
    >
      <p className="text-sm text-muted-foreground">
        Isi dasar/satuan dan kuantitas secara eksplisit (misalnya kardus, supir,
        atau penerima eSIM). Jumlah ketua bus/eSIM tidak dianggap sama dengan
        seluruh jamaah. Tarif tidak diisi otomatis.
      </p>
      {draft.expenses.map((row, index) => {
        const p = `report_data.expenses.${index}`,
          label = index + 1;
        const update = (patch: Partial<typeof row>) =>
          change({
            ...draft,
            expenses: draft.expenses.map((item, i) =>
              i === index ? { ...item, ...patch } : item,
            ),
          });
        let line: string | undefined;
        try {
          if (
            /^\d+$/.test(row.quantity) &&
            +row.quantity >= 1 &&
            +row.quantity <= 1000000
          )
            line = decimal(BigInt(row.quantity) * moneyMinor(row.unit_price));
        } catch {
          /* Show an incomplete indicator, not zero. */
        }
        return (
          <fieldset
            id={p}
            tabIndex={-1}
            key={index}
            className="min-w-0 space-y-4 rounded-xl border border-border p-4"
          >
            <legend className="px-1 text-sm font-semibold">
              Pengeluaran {label}
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <EditorInput
                path={`${p}.item`}
                label={`Item ${label} *`}
                value={row.item}
                change={(item) => update({ item })}
                errors={errors}
                maxLength={150}
              />
              <EditorInput
                path={`${p}.basis`}
                label={`Dasar / satuan ${label} *`}
                value={row.basis}
                change={(basis) => update({ basis })}
                errors={errors}
                maxLength={150}
              />
              <EditorInput
                path={`${p}.quantity`}
                label={`Kuantitas ${label} *`}
                value={row.quantity}
                change={(quantity) => update({ quantity })}
                errors={errors}
                type="number"
              />
              <EditorInput
                path={`${p}.unit_price`}
                label={`Tarif satuan ${label} *`}
                value={row.unit_price}
                change={(unit_price) => update({ unit_price })}
                errors={errors}
                hint="Tanpa pemisah ribuan; desimal gunakan titik, contoh 15.50."
              />
              <EditorSelect
                path={`${p}.currency`}
                label={`Mata uang ${label} *`}
                value={row.currency}
                change={(currency) =>
                  update({ currency: currency as Currency })
                }
                errors={errors}
              >
                <option value="SAR">Riyal Saudi (SAR)</option>
                <option value="IDR">Rupiah (IDR)</option>
              </EditorSelect>
            </div>
            <p className="text-sm font-semibold tabular-nums">
              Total item sementara:{" "}
              {line === undefined
                ? "Lengkapi kuantitas dan tarif"
                : `${row.currency} ${line}`}
            </p>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 text-destructive"
              onClick={() =>
                confirm(
                  "Hapus baris pengeluaran ini? Isian saldo mata uang tetap disimpan selama editor terbuka.",
                  () =>
                    change({
                      ...draft,
                      expenses: draft.expenses.filter((_, i) => i !== index),
                    }),
                )
              }
            >
              Hapus Pengeluaran {label}
            </Button>
          </fieldset>
        );
      })}
      {!draft.expenses.length && (
        <p className="text-sm text-muted-foreground">
          Belum ada biaya. Laporan tanpa pengeluaran dapat disimpan sebagai
          catatan.
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        className="min-h-11"
        disabled={draft.expenses.length >= 200}
        onClick={() =>
          change({
            ...draft,
            expenses: [
              ...draft.expenses,
              {
                item: "",
                basis: "",
                quantity: "",
                unit_price: "",
                currency: "SAR",
              },
            ],
          })
        }
      >
        Tambah Pengeluaran
      </Button>
      <div id="report_data.balances" tabIndex={-1} className="space-y-4">
        {errors["report_data.balances"] && (
          <p className="text-sm text-destructive">
            {errors["report_data.balances"]}
          </p>
        )}
        {currencies.map((currency, index) => {
          const b = draft.balances[currency],
            p = `report_data.balances.${index}`,
            summary = preview?.currencies[currency];
          const update = (patch: Partial<typeof b>) =>
            change({
              ...draft,
              balances: { ...draft.balances, [currency]: { ...b, ...patch } },
            });
          return (
            <fieldset
              id={p}
              tabIndex={-1}
              key={currency}
              className="min-w-0 space-y-4 rounded-xl border border-border p-4"
            >
              <legend className="px-1 text-sm font-semibold">
                Saldo laporan · {currency}
              </legend>
              <p className="text-xs text-muted-foreground">
                Dana hanya untuk laporan ini. Nol wajib diisi eksplisit; tidak
                ada saldo otomatis dari laporan lain.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <EditorInput
                  path={`${p}.opening_balance`}
                  label={`Dana awal ${currency} *`}
                  value={b.opening_balance}
                  change={(opening_balance) => update({ opening_balance })}
                  errors={errors}
                />
                <EditorInput
                  path={`${p}.additional_funds`}
                  label={`Dana masuk tambahan ${currency} *`}
                  value={b.additional_funds}
                  change={(additional_funds) => update({ additional_funds })}
                  errors={errors}
                />
                <EditorInput
                  path={`${p}.cash_on_hand`}
                  label={`Uang fisik akhir ${currency}`}
                  value={b.cash_on_hand}
                  change={(cash_on_hand) => update({ cash_on_hand })}
                  errors={errors}
                  hint="Opsional. Kosong berarti belum diperiksa, bukan nol."
                />
                <EditorInput
                  path={`${p}.discrepancy_note`}
                  label={`Penjelasan selisih ${currency}`}
                  value={b.discrepancy_note}
                  change={(discrepancy_note) => update({ discrepancy_note })}
                  errors={errors}
                  hint="Wajib jika sisa dana negatif atau uang fisik berbeda."
                  multiline
                />
              </div>
              <dl className="space-y-2 rounded-lg bg-muted/40 p-3 text-sm tabular-nums">
                <div>
                  Total pengeluaran sementara:{" "}
                  {summary
                    ? `${currency} ${summary.expenses_total}`
                    : "Lengkapi nominal"}
                </div>
                <div>
                  Sisa dana hitungan:{" "}
                  {summary
                    ? `${currency} ${summary.remaining}`
                    : "Belum dapat dihitung"}
                </div>
                <div>
                  Selisih pemeriksaan:{" "}
                  {summary?.discrepancy === null
                    ? "Belum diperiksa"
                    : summary
                      ? `${currency} ${summary.discrepancy}`
                      : "Belum dapat dihitung"}
                </div>
              </dl>
            </fieldset>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Ringkasan ini pemeriksaan awal desimal, bukan hasil final. Server
        memvalidasi dan menyimpan hasil final; SAR dan IDR tidak
        dikonversi/digabung.
      </p>
      <AdditionalNotes draft={draft} change={change} errors={errors} />
    </FormSection>
  );
}

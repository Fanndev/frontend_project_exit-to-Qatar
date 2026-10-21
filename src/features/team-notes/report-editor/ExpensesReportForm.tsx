import { Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { reportAmount } from "../reportAmount";
import {
  decimal,
  expensePreview,
  field1DefaultExpenses,
  field1ExampleRates,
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
  date = "",
}: FormProps & { confirm: Confirm; date?: string }) {
  const finance = draft.finance;
  const entries = finance?.transactions.map((row, index) => ({ row, index })).filter(entry => entry.row.kind === "operational_expense");
  const expenses = entries ? entries.map(({ row }) => ({ item: row.item || "", basis: row.basis || "", quantity: row.quantity || "",
    unit_price: row.unit_price || "", currency: row.currency })) : draft.expenses;
  let preview: ReturnType<typeof expensePreview> | undefined;
  try {
    preview = expensePreview(draft);
  } catch {
    /* Incomplete input is not a successful zero. */
  }
  const currencies = finance ? [] : (["SAR", "IDR"] as const).filter((currency) =>
    draft.expenses.some((row) => row.currency === currency),
  );
  return (
    <div className="min-w-0 space-y-5">
      <FormSection
        title="Pengeluaran operasional"
        path={finance ? "report_data.transactions" : "report_data.expenses"}
        errors={errors}
      >
        <p className="text-sm text-muted-foreground">
          Isi jumlah dan tarif sesuai pemakaian. Hapus item yang tidak digunakan.
        </p>
        <details
          className="rounded-lg border border-border px-3"
          aria-label="Contoh tarif"
        >
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">
            Lihat contoh tarif
          </summary>
          <p className="pb-3 text-sm text-muted-foreground">
            Contoh bukan tarif tetap. Jumlah bus, kardus, pax, ketua bus, dan
            penerima eSIM diisi terpisah sesuai pemakaian. Tarif ditulis tanpa
            pemisah ribuan.
          </p>
          <dl className="grid gap-x-6 gap-y-2 pb-4 text-sm sm:grid-cols-2">
            {field1DefaultExpenses
              .filter((item) => field1ExampleRates[item.item])
              .map((item) => (
                <div key={item.item} className="flex justify-between gap-3">
                  <dt>{item.item}</dt>
                  <dd className="shrink-0 tabular-nums">
                    {reportAmount(field1ExampleRates[item.item])} {item.currency}
                  </dd>
                </div>
              ))}
          </dl>
        </details>
        <div
          role="table"
          aria-label="Tabel pengeluaran operasional"
          className="min-w-0 divide-y divide-border"
        >
          <div
            role="row"
            className="hidden grid-cols-[minmax(0,2fr)_minmax(0,.7fr)_minmax(0,.9fr)_minmax(0,1.2fr)_minmax(0,.9fr)_minmax(0,1.2fr)_2.75rem] gap-3 px-1 pb-2 text-sm font-medium text-muted-foreground xl:grid"
          >
            {["Item", "Jumlah", "Satuan", "Tarif", "Mata uang", "Total sementara", "Aksi"].map((label) => (
              <span role="columnheader" key={label}>
                {label}
              </span>
            ))}
          </div>
          {expenses.map((row, index) => {
            const actualIndex = entries?.[index].index ?? index;
            const path = finance ? `report_data.transactions.${actualIndex}` : `report_data.expenses.${index}`;
            const update = (patch: Partial<typeof row>) =>
              change({
                ...draft,
                ...(finance ? { finance: { ...finance, transactions: finance.transactions.map((item, i) =>
                  i === actualIndex ? { ...item, ...patch } : item) } } : { expenses: draft.expenses.map((item, i) =>
                  i === index ? { ...item, ...patch } : item,
                ) }),
              });
            let total: string | undefined;
            try {
              if (
                /^\d+$/.test(row.quantity) &&
                +row.quantity >= 1 &&
                +row.quantity <= 1000000
              )
                total = decimal(
                  BigInt(row.quantity) * moneyMinor(row.unit_price),
                );
            } catch {
              /* Incomplete stays explicit. */
            }
            return (
              <div
                role="row"
                id={path}
                tabIndex={-1}
                key={entries?.[index].row.transaction_id || index}
                className="my-3 grid min-w-0 grid-cols-2 items-start gap-3 rounded-xl border border-border p-3 xl:my-0 xl:grid-cols-[minmax(0,2fr)_minmax(0,.7fr)_minmax(0,.9fr)_minmax(0,1.2fr)_minmax(0,.9fr)_minmax(0,1.2fr)_2.75rem] xl:rounded-none xl:border-0 xl:px-1 xl:py-3"
              >
                <div role="cell" className="col-span-2 min-w-0 xl:col-span-1">
                  <EditorInput
                    compact
                    path={`${path}.item`}
                    label={`Item ${index + 1} *`}
                    value={row.item}
                    change={(item) => update({ item })}
                    errors={errors}
                    maxLength={150}
                  />
                </div>
                <div role="cell" className="min-w-0">
                  <EditorInput
                    compact
                    path={`${path}.quantity`}
                    label={`Kuantitas ${index + 1} *`}
                    type="number"
                    value={row.quantity}
                    change={(quantity) => update({ quantity })}
                    errors={errors}
                  />
                </div>
                <div role="cell" className="min-w-0 space-y-1.5">
                  <label
                    htmlFor={`${path}.basis`}
                    className="block text-sm font-medium xl:sr-only"
                  >
                    Dasar / satuan {index + 1} *
                  </label>
                  <input
                    id={`${path}.basis`}
                    required
                    list="field-one-bases"
                    value={row.basis}
                    maxLength={150}
                    onChange={(event) => update({ basis: event.target.value })}
                    aria-invalid={!!errors[`${path}.basis`]}
                    aria-describedby={
                      errors[`${path}.basis`]
                        ? `${path}.basis-error`
                        : undefined
                    }
                    className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-background text-base sm:text-sm"
                  />
                  {errors[`${path}.basis`] && (
                    <p
                      id={`${path}.basis-error`}
                      className="text-sm text-destructive"
                    >
                      {errors[`${path}.basis`]}
                    </p>
                  )}
                </div>
                <div role="cell" className="min-w-0 space-y-2">
                  <EditorInput
                    compact
                    path={`${path}.unit_price`}
                    label={`Tarif satuan ${index + 1} *`}
                    value={row.unit_price}
                    change={(unit_price) => update({ unit_price })}
                    errors={errors}
                  />
                </div>
                <div role="cell" className="min-w-0">
                  <EditorSelect
                    compact
                    path={`${path}.currency`}
                    label={`Mata uang ${index + 1} *`}
                    value={row.currency}
                    change={(currency) =>
                      update({ currency: currency as Currency })
                    }
                    errors={errors}
                  >
                    <option value="SAR">SAR</option>
                    <option value="IDR">IDR</option>
                  </EditorSelect>
                </div>
                <div role="cell" className="min-w-0 space-y-1.5">
                  <p className="text-sm font-medium xl:sr-only">Total sementara</p>
                  <output className="flex min-h-11 items-center text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">
                    {total === undefined
                      ? "Belum lengkap"
                      : `${reportAmount(total)} ${row.currency}`}
                  </output>
                </div>
                <div role="cell" className="flex min-w-0 justify-end self-end xl:self-start">
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11 max-w-full px-3 text-muted-foreground hover:text-destructive xl:w-11 xl:px-0"
                    aria-label={`Hapus ${row.item || `baris ${index + 1}`}`}
                    onClick={() =>
                      confirm(
                        `Hapus ${row.item || `pengeluaran ${index + 1}`}? Saldo yang sudah diisi tetap dipertahankan.`,
                        () =>
                          change({
                            ...draft,
                            ...(finance ? { finance: { ...finance, transactions: finance.transactions.filter((_, i) => i !== actualIndex) } } : { expenses: draft.expenses.filter(
                              (_, i) => i !== index,
                            ) }),
                          }),
                      )
                    }
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    <span className="xl:sr-only">Hapus</span>
                  </Button>
                </div>
                {finance && <div className="col-span-2 grid min-w-0 gap-3 sm:grid-cols-2 xl:col-span-7">
                  <EditorInput path={`${path}.occurred_on`} label={`Tanggal pengeluaran ${index + 1} *`} type="date"
                    value={finance.transactions[actualIndex].occurred_on} errors={errors}
                    change={occurred_on => change({ ...draft, finance: { ...finance, transactions: finance.transactions.map((item, i) => i === actualIndex ? { ...item, occurred_on } : item) } })} />
                  <EditorInput path={`${path}.description`} label={`Uraian pengeluaran ${index + 1} *`} maxLength={500}
                    value={finance.transactions[actualIndex].description} errors={errors}
                    change={description => change({ ...draft, finance: { ...finance, transactions: finance.transactions.map((item, i) => i === actualIndex ? { ...item, description } : item) } })} />
                </div>}
              </div>
            );
          })}
        </div>
        <datalist id="field-one-bases">
          {["bus", "kardus", "pax", "orang", "manual"].map((basis) => (
            <option value={basis} key={basis} />
          ))}
        </datalist>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          disabled={(finance?.transactions.length ?? draft.expenses.length) >= 200}
          onClick={() =>
            change({
              ...draft,
              ...(finance ? { finance: { ...finance, transactions: [...finance.transactions, { transaction_id: crypto.randomUUID(),
                kind: "operational_expense", occurred_on: date, description: "", item: "", quantity: "", basis: "", unit_price: "", currency: "SAR" }] } } : { expenses: [
                ...draft.expenses,
                {
                  item: "",
                  quantity: "",
                  basis: "",
                  unit_price: "",
                  currency: "SAR",
                },
              ] }),
            })
          }
        >
          Tambah Pengeluaran
        </Button>
      </FormSection>
      {currencies.map((currency, index) => {
        // Same order as the payload, including reports using only IDR.
        const balance = draft.balances[currency],
          path = `report_data.balances.${index}`,
          summary = preview?.currencies[currency];
        const update = (patch: Partial<typeof balance>) =>
          change({
            ...draft,
            balances: {
              ...draft.balances,
              [currency]: { ...balance, ...patch },
            },
          });
        return (
          <FormSection
            key={currency}
            title={`Saldo dalam ${currency}`}
            path={path}
            errors={errors}
          >
            <div className="grid min-w-0 gap-4 sm:grid-cols-3">
              <EditorInput
                path={`${path}.opening_balance`}
                label={
                  currency === "SAR" ? "Saldo sebelumnya *" : "Dana awal IDR *"
                }
                value={balance.opening_balance}
                change={(opening_balance) => update({ opening_balance })}
                errors={errors}
                hint={currency}
              />
              <EditorInput
                path={`${path}.additional_funds`}
                label={
                  currency === "SAR"
                    ? "Saldo hari ini *"
                    : "Dana masuk tambahan IDR *"
                }
                value={balance.additional_funds}
                change={(additional_funds) => update({ additional_funds })}
                errors={errors}
                hint={currency}
              />
              <EditorInput
                path={`${path}.cash_on_hand`}
                label={
                  currency === "SAR"
                    ? "Total uang real"
                    : "Uang fisik akhir IDR"
                }
                value={balance.cash_on_hand}
                change={(cash_on_hand) => update({ cash_on_hand })}
                errors={errors}
                hint={`${currency} · opsional; bukan sisa dana hitungan.`}
              />
            </div>
            <EditorInput
              path={`${path}.discrepancy_note`}
              label={`Penjelasan selisih ${currency}`}
              value={balance.discrepancy_note}
              change={(discrepancy_note) => update({ discrepancy_note })}
              errors={errors}
              multiline
              hint="Wajib jika sisa dana negatif atau uang fisik berbeda. Maksimal 2.000 karakter."
            />
            <div className="rounded-lg bg-muted/40 p-3 text-sm tabular-nums">
              <p>
                Total pengeluaran sementara:{" "}
                {summary
                  ? `${reportAmount(summary.expenses_total)} ${currency}`
                  : "Belum lengkap"}
              </p>
              <p>
                Sisa dana hitungan:{" "}
                {summary
                  ? `${reportAmount(summary.remaining)} ${currency}`
                  : "Belum lengkap"}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Pratinjau sementara sesuai rumus existing. Nilai final
                divalidasi backend; SAR/IDR tidak dikonversi atau digabung.
              </p>
            </div>
          </FormSection>
        );
      })}
      <AdditionalNotes draft={draft} change={change} errors={errors} />
    </div>
  );
}

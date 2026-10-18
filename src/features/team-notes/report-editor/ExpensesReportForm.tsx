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
}: FormProps & { confirm: Confirm }) {
  let preview: ReturnType<typeof expensePreview> | undefined;
  try {
    preview = expensePreview(draft);
  } catch {
    /* Incomplete input is not a successful zero. */
  }
  const currencies = (["SAR", "IDR"] as const).filter((currency) =>
    draft.expenses.some((row) => row.currency === currency),
  );
  return (
    <div className="min-w-0 space-y-5">
      <FormSection
        title="Pengeluaran operasional"
        path="report_data.expenses"
        errors={errors}
      >
        <p className="text-xs leading-5 text-muted-foreground">
          Tarif contoh hanya petunjuk, bukan harga semua paket. Isi kuantitas
          dan tarif yang benar; ketua bus dan penerima eSIM tidak otomatis
          mengikuti jumlah jamaah. Hapus item yang tidak digunakan.
        </p>
        <div
          role="table"
          aria-label="Tabel pengeluaran operasional"
          className="min-w-0 divide-y divide-border"
        >
          <div
            role="row"
            className="hidden grid-cols-[1.4fr_.7fr_.8fr_1.1fr_.9fr] gap-3 pb-2 text-xs text-muted-foreground xl:grid"
          >
            {["Item", "Jumlah", "Satuan", "Tarif", "Total"].map((label) => (
              <span role="columnheader" key={label}>
                {label}
              </span>
            ))}
          </div>
          {draft.expenses.map((row, index) => {
            const path = `report_data.expenses.${index}`;
            const update = (patch: Partial<typeof row>) =>
              change({
                ...draft,
                expenses: draft.expenses.map((item, i) =>
                  i === index ? { ...item, ...patch } : item,
                ),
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
            const example =
              field1DefaultExpenses.find((item) => item.item === row.item)
                ?.currency === row.currency
                ? field1ExampleRates[row.item]
                : undefined;
            return (
              <div
                role="row"
                id={path}
                tabIndex={-1}
                key={index}
                className="grid min-w-0 grid-cols-2 gap-3 py-4 xl:grid-cols-[1.4fr_.7fr_.8fr_1.1fr_.9fr]"
              >
                <div role="cell" className="col-span-2 min-w-0 xl:col-span-1">
                  <EditorInput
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
                    className="block text-sm font-medium"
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
                    path={`${path}.unit_price`}
                    label={`Tarif satuan ${index + 1} *`}
                    value={row.unit_price}
                    change={(unit_price) => update({ unit_price })}
                    errors={errors}
                    hint={
                      example
                        ? `Contoh: ${reportAmount(example)} ${row.currency}. Konfirmasi tarif paket.`
                        : "Tarif manual; nominal tanpa pemisah ribuan."
                    }
                  />
                  <EditorSelect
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
                <div role="cell" className="min-w-0 space-y-3">
                  <p className="text-xs font-medium">Total item sementara</p>
                  <output className="block text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">
                    {total === undefined
                      ? "Belum lengkap"
                      : `${reportAmount(total)} ${row.currency}`}
                  </output>
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11 max-w-full px-2 text-destructive"
                    aria-label={`Hapus ${row.item || `baris ${index + 1}`}`}
                    onClick={() =>
                      confirm(
                        `Hapus ${row.item || `pengeluaran ${index + 1}`}? Saldo yang sudah diisi tetap dipertahankan.`,
                        () =>
                          change({
                            ...draft,
                            expenses: draft.expenses.filter(
                              (_, i) => i !== index,
                            ),
                          }),
                      )
                    }
                  >
                    <Trash2 aria-hidden="true" className="size-4" /> Hapus
                  </Button>
                </div>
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
          disabled={draft.expenses.length >= 200}
          onClick={() =>
            change({
              ...draft,
              expenses: [
                ...draft.expenses,
                {
                  item: "",
                  quantity: "",
                  basis: "",
                  unit_price: "",
                  currency: "SAR",
                },
              ],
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

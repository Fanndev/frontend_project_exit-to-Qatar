import { useEffect, useState } from "react";
import { Button } from "../../../components/ui/button";
import { useStaffNotes } from "../staffNotesContext";
import { teamError } from "../teamData";
import { reportAmount } from "../reportAmount";
import { EditorInput, EditorSelect, FormSection, type FormProps, type Confirm } from "./EditorFields";
import type { Currency, FieldTransaction } from "./editorData";
import type { FieldCashScope } from "./fieldPaymentData";
import { FieldPaymentPicker } from "./FieldPaymentPicker";

const kinds = { operational_expense: "Pengeluaran operasional", operational_funding: "Dana operasional diterima",
  operational_return: "Dana operasional dikembalikan", payment_link: "Tautkan payment existing", cash_payment: "Pembayaran cash baru" };
export function FieldFinanceForm({ draft, change, errors, confirm, kind, date, packageId }: FormProps & {
  kind: "field_1" | "field_2"; date: string; packageId: number; confirm: Confirm;
}) {
  const { api } = useStaffNotes()!;
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<{ key: string; data?: FieldCashScope; error?: string }>();
  const key = `${packageId}:${date}:${retry}`;
  useEffect(() => {
    if (!packageId || !date) return;
    let live = true;
    void api.editor.cashBalance(packageId, date).then(data => { if (live && api.active()) setResponse({ key, data }); })
      .catch(error => { if (live && api.active()) setResponse({ key, error: teamError(error) }); });
    return () => { live = false; };
  }, [api, packageId, date, key]);
  const current = response?.key === key ? response : undefined;
  const finance = draft.finance!;
  const patch = (index: number, patch: Partial<FieldTransaction>) => change({ ...draft, finance: { ...finance,
    transactions: finance.transactions.map((row, i) => i === index ? { ...row, ...patch } : row) } });
  return <div className="min-w-0 space-y-5">
    <FormSection title={kind === "field_1" ? "Transaksi masuk dan pengembalian dana" : "Keuangan penugasan"}
      path={kind === "field_1" ? "report_data.transactions.extra" : "report_data.transactions"} errors={errors}>
      <p className="text-sm text-muted-foreground">Catat kejadian baru penugasan sendiri. Dana operasional bukan pendapatan perusahaan; payment existing ditautkan sekali. Cash jamaah SAR, gateway mengikuti IDR pada invoice.</p>
      {finance.transactions.map((row, index) => {
        if (kind === "field_1" && row.kind === "operational_expense") return null;
        const path = `report_data.transactions.${index}`;
        return <section id={path} tabIndex={-1} key={row.transaction_id} className="grid min-w-0 gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
          <EditorSelect path={`${path}.kind`} label={`Jenis transaksi ${index + 1} *`} value={row.kind} errors={errors}
            change={value => patch(index, { kind: value as FieldTransaction["kind"], currency: value === "cash_payment" ? "SAR" : row.currency,
              amount: "", invoice_id: "", payment_history_id: "", item: "", basis: "", quantity: "", unit_price: "", cash_payment_address: "" })}>
            {Object.entries(kinds).filter(([value]) => kind === "field_2" || value !== "operational_expense").map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </EditorSelect>
          <EditorInput path={`${path}.occurred_on`} label={`Tanggal transaksi ${index + 1} *`} type="date" value={row.occurred_on} errors={errors} change={occurred_on => patch(index, { occurred_on })} />
          <div className="sm:col-span-2"><EditorInput path={`${path}.description`} label={`Uraian transaksi ${index + 1} *`} value={row.description} errors={errors} maxLength={500} change={description => patch(index, { description })} /></div>
          <EditorSelect path={`${path}.currency`} label={`Mata uang transaksi ${index + 1} *`} value={row.currency} errors={errors} change={currency => patch(index, { currency: currency as Currency })}>
            <option value="SAR">SAR</option>{row.kind !== "cash_payment" && <option value="IDR">IDR</option>}
          </EditorSelect>
          {row.kind === "operational_expense" ? <>
            <EditorInput path={`${path}.item`} label={`Item transaksi ${index + 1} *`} value={row.item || ""} errors={errors} maxLength={150} change={item => patch(index, { item })} />
            <EditorInput path={`${path}.basis`} label={`Satuan transaksi ${index + 1} *`} value={row.basis || ""} errors={errors} maxLength={150} change={basis => patch(index, { basis })} />
            <EditorInput path={`${path}.quantity`} label={`Kuantitas transaksi ${index + 1} *`} type="number" value={row.quantity || ""} errors={errors} change={quantity => patch(index, { quantity })} />
            <EditorInput path={`${path}.unit_price`} label={`Tarif transaksi ${index + 1} *`} value={row.unit_price || ""} errors={errors} change={unit_price => patch(index, { unit_price })} />
          </> : <EditorInput path={`${path}.amount`} label={`Nominal transaksi ${index + 1} *`} value={row.amount || ""} errors={errors} change={amount => patch(index, { amount })}
            hint="Nominal asli, maksimal dua desimal. Nilai pembayaran dan status final divalidasi server." />}
          {(row.kind === "payment_link" || row.kind === "cash_payment") && <FieldPaymentPicker row={row} change={patchValue => patch(index, patchValue)} packageId={packageId} path={path} errors={errors} />}
          {row.kind === "cash_payment" && <EditorInput path={`${path}.cash_payment_address`} label={`Lokasi penerimaan cash ${index + 1} *`} value={row.cash_payment_address || ""} errors={errors} maxLength={1000} change={cash_payment_address => patch(index, { cash_payment_address })} />}
          <Button type="button" variant="outline" onClick={() => confirm("Hapus transaksi yang belum disimpan ini?", () => change({ ...draft, finance: { ...finance,
            transactions: finance.transactions.filter((_, i) => i !== index) } }))}>Hapus transaksi {index + 1}</Button>
        </section>;
      })}
      <Button type="button" variant="outline" disabled={finance.transactions.length >= 200} onClick={() => change({ ...draft, finance: { ...finance,
        transactions: [...finance.transactions, { transaction_id: crypto.randomUUID(), kind: "operational_funding", occurred_on: date, description: "", currency: "SAR", amount: "" }] } })}>Tambah transaksi</Button>
    </FormSection>
    <FormSection title="Saldo kas penugasan" path="report_data" errors={errors}>
      <p className="text-sm text-muted-foreground">Saldo server sebelum laporan ini disimpan. Saldo awal dicatat sekali per petugas, paket, dan mata uang. Sisa saldo dan uang fisik mempunyai arti berbeda.</p>
      {!packageId ? <p>Pilih paket untuk memuat saldo kas sendiri.</p> : !current ? <p role="status">Memuat saldo kas…</p> : current.error ? <div role="alert">{current.error}
        <Button type="button" variant="outline" onClick={() => setRetry(value => value + 1)}>Muat ulang saldo</Button></div> : null}
      {(["SAR", "IDR"] as const).map(currency => {
        const balance = current?.data?.by_currency[currency];
        const openingIndex = finance.opening_balances.findIndex(row => row.currency === currency), opening = finance.opening_balances[openingIndex];
        const checkIndex = finance.cash_checks.findIndex(row => row.currency === currency), check = finance.cash_checks[checkIndex];
        return <section key={currency} id={`report_data.cash_checks.${currency}`} tabIndex={-1} className="min-w-0 space-y-3 rounded-lg border border-border p-3">
          <h4 className="font-medium">Kas {currency}</h4>
          {balance && <p className="text-sm">{balance.amount === null ? `Belum lengkap · ${balance.reasons.join(", ")}` : `${reportAmount(balance.amount)} ${currency}`} · {balance.status}</p>}
          {errors[`report_data.cash_checks.${currency}`] && <p role="alert">{errors[`report_data.cash_checks.${currency}`]}</p>}
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={!!opening} disabled={!balance || !!balance.opening}
            onChange={event => change({ ...draft, finance: { ...finance, opening_balances: event.target.checked
              ? [...finance.opening_balances, { currency, amount: "", as_of: date }] : finance.opening_balances.filter(row => row.currency !== currency) } })} />Catat saldo awal {currency}</label>
          {balance?.opening && <p className="text-sm">Saldo awal sudah tercatat: {reportAmount(balance.opening.amount)} {currency}. Tidak perlu diisi ulang.</p>}
          {opening && <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <EditorInput path={`report_data.opening_balances.${openingIndex}.amount`} label={`Saldo awal ${currency} *`} value={opening.amount} errors={errors} hint="Nol boleh dicatat secara eksplisit. Ini basis kas, bukan pendapatan."
              change={amount => change({ ...draft, finance: { ...finance, opening_balances: finance.opening_balances.map((row, i) => i === openingIndex ? { ...row, amount } : row) } })} />
            <EditorInput path={`report_data.opening_balances.${openingIndex}.as_of`} label={`Tanggal saldo awal ${currency} *`} type="date" value={opening.as_of} errors={errors}
              change={as_of => change({ ...draft, finance: { ...finance, opening_balances: finance.opening_balances.map((row, i) => i === openingIndex ? { ...row, as_of } : row) } })} />
          </div>}
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={!!check} onChange={event => change({ ...draft, finance: { ...finance,
            cash_checks: event.target.checked ? [...finance.cash_checks, { currency, cash_on_hand: "", discrepancy_note: "" }] : finance.cash_checks.filter(row => row.currency !== currency) } })} />Periksa uang fisik {currency}</label>
          {check && <>
            <EditorInput path={`report_data.cash_checks.${checkIndex}.cash_on_hand`} label={`Uang fisik akhir ${currency}`} value={check.cash_on_hand} errors={errors} hint="Kosong berarti tidak dicatat, bukan nol."
              change={cash_on_hand => change({ ...draft, finance: { ...finance, cash_checks: finance.cash_checks.map((row, i) => i === checkIndex ? { ...row, cash_on_hand } : row) } })} />
            <EditorInput path={`report_data.cash_checks.${checkIndex}.discrepancy_note`} label={`Penjelasan selisih ${currency}`} value={check.discrepancy_note} errors={errors} multiline
              change={discrepancy_note => change({ ...draft, finance: { ...finance, cash_checks: finance.cash_checks.map((row, i) => i === checkIndex ? { ...row, discrepancy_note } : row) } })} />
          </>}
        </section>;
      })}
    </FormSection>
  </div>;
}

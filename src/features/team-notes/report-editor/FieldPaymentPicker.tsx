import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../../components/ui/button";
import { useStaffNotes } from "../staffNotesContext";
import { teamError, validDate, type Page } from "../teamData";
import { reportAmount } from "../reportAmount";
import { moneyMinor, type Errors, type FieldTransaction } from "./editorData";
import { EditorInput, EditorSelect } from "./EditorFields";
import type { FieldInvoice, FieldPaymentSource } from "./fieldPaymentData";

export function FieldPaymentPicker({ row, change, packageId, path, errors }: {
  row: FieldTransaction; change: (patch: Partial<FieldTransaction>) => void; packageId: number; path: string; errors: Errors;
}) {
  const { api } = useStaffNotes()!;
  const [search, setSearch] = useState(""), [query, setQuery] = useState(""), [page, setPage] = useState(1), [retry, setRetry] = useState(0);
  const [choices, setChoices] = useState<{ key: string; data?: Page<FieldInvoice>; error?: string }>();
  const [detail, setDetail] = useState<{ key: string; data?: FieldInvoice; error?: string }>();
  const [source, setSource] = useState<{ key: string; data?: FieldPaymentSource; error?: string; status?: number }>();
  const [confirmedSourceDate, setConfirmedSourceDate] = useState({ key: "", date: "" });
  const sourceKey = `${packageId}:${row.invoice_id}:${row.payment_history_id}:${retry}`;
  useEffect(() => {
    if (!packageId || !row.invoice_id || !row.payment_history_id || row.kind !== "payment_link") return;
    let live = true;
    void api.editor.paymentSource(packageId, Number(row.invoice_id), Number(row.payment_history_id)).then(data => {
      if (live && api.active()) setSource({ key: sourceKey, data });
    }).catch(error => { if (live && api.active()) setSource({ key: sourceKey, error: teamError(error), status: error?.response?.status }); });
    return () => { live = false; };
  }, [api, packageId, row.invoice_id, row.payment_history_id, row.kind, sourceKey]);
  const listKey = `${packageId}:${query}:${page}:${retry}`, detailKey = `${packageId}:${row.invoice_id}:${retry}`;
  useEffect(() => {
    if (!packageId) return;
    let live = true;
    void api.editor.invoices(packageId, query, page).then(data => {
      if (live && api.active()) setChoices({ key: listKey, data });
    }).catch(error => { if (live && api.active()) setChoices({ key: listKey, error: teamError(error) }); });
    return () => { live = false; };
  }, [api, packageId, query, page, listKey]);
  useEffect(() => {
    if (!packageId || !row.invoice_id) return;
    let live = true;
    void api.editor.invoice(packageId, Number(row.invoice_id)).then(data => {
      if (live && api.active()) setDetail({ key: detailKey, data });
    }).catch(error => { if (live && api.active()) setDetail({ key: detailKey, error: teamError(error) }); });
    return () => { live = false; };
  }, [api, packageId, row.invoice_id, detailKey]);
  const list = choices?.key === listKey ? choices : undefined;
  const current = row.invoice_id && detail?.key === detailKey ? detail : undefined;
  const invoice = current?.data;
  const payment = source?.key === sourceKey ? source : undefined;
  const invoicePayment = invoice?.payment_histories.find(item => String(item.id) === row.payment_history_id);
  const sourceDate = confirmedSourceDate.key === sourceKey ? confirmedSourceDate.date : "";
  const canCash = invoice?.currency === "SAR" && moneyMinor(invoice.remaining_amount) > 0n
    && !["cancelled", "refunded", "fully_paid"].includes(invoice.status) && !invoice.payment_histories.some(payment => payment.status === "pending");
  return <div className="col-span-full min-w-0 space-y-3 rounded-lg border border-border p-3">
    <p className="text-sm">Invoice dan payment existing dari paket penugasan. Pemilihan ini belum mengubah pembayaran.</p>
    <label className="block text-sm" htmlFor={`${path}.search`}>Cari invoice atau jamaah</label>
    <div className="flex min-w-0 gap-2">
      <input id={`${path}.search`} className="min-h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3"
        value={search} onChange={event => setSearch(event.target.value)} onKeyDown={event => {
          if (event.key === "Enter") { event.preventDefault(); setQuery(search.trim()); setPage(1); setRetry(value => value + 1); }
        }} />
      <Button type="button" variant="outline" onClick={() => { setQuery(search.trim()); setPage(1); setRetry(value => value + 1); }}>Cari invoice</Button>
    </div>
    {!list ? <p role="status">Memuat invoice…</p> : list.error ? <p role="alert">{list.error}</p> : <>
      <EditorSelect path={`${path}.invoice_id`} label="Invoice jamaah *" value={row.invoice_id || ""} errors={errors}
        change={invoice_id => change({ invoice_id, payment_history_id: "", amount: "" })}>
        <option value="">Pilih invoice</option>
        {row.invoice_id && !list.data!.items.some(item => String(item.id) === row.invoice_id) && <option value={row.invoice_id}>Invoice terpilih #{row.invoice_id}</option>}
        {list.data!.items.map(item => <option key={item.id} value={item.id}>{item.invoice_number} · {item.jamaah_name} · {item.currency || "Mata uang belum terverifikasi"}</option>)}
      </EditorSelect>
      {!list.data!.items.length && <p>Tidak ada invoice sesuai pencarian.</p>}
      <div className="flex items-center gap-3 text-sm">
        <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Invoice sebelumnya</Button>
        <span>Halaman {page} / {list.data!.pages}</span>
        <Button type="button" variant="outline" disabled={page >= list.data!.pages} onClick={() => setPage(page + 1)}>Invoice berikutnya</Button>
      </div>
    </>}
    {(list?.error || current?.error) && <Button type="button" variant="outline" onClick={() => setRetry(value => value + 1)}>Muat ulang invoice</Button>}
    {row.invoice_id && !current && <p role="status">Memeriksa invoice terpilih…</p>}
    {current?.error && <p role="alert">{current.error}</p>}
    {invoice && <>
      <p className="text-sm">{invoice.invoice_number} · {invoice.jamaah_name} · {invoice.status}. Sisa tagihan: {reportAmount(invoice.remaining_amount)} {invoice.currency || "(mata uang belum terverifikasi)"}.</p>
      <Link className="inline-block min-h-11 py-3 text-sm underline" to={`/admin/invoices/${invoice.id}`}>Buka invoice asal</Link>
      {!invoice.currency ? <p role="alert">Mata uang invoice belum terverifikasi. Pembayaran tidak dapat dipilih.</p> : row.kind === "cash_payment" ? <>
        <Button type="button" variant="outline" disabled={!canCash} onClick={() => change({ currency: "SAR", amount: invoice.remaining_amount })}>Gunakan sisa tagihan SAR</Button>
        {!canCash && <p role="alert">Cash baru memerlukan invoice SAR dengan sisa tagihan dan tanpa payment pending. Gunakan detail invoice untuk verifikasi payment yang sudah ada.</p>}
      </> : <EditorSelect path={`${path}.payment_history_id`} label="Payment existing *" value={row.payment_history_id || ""} errors={errors}
        change={value => change({ payment_history_id: value, amount: "" })}>
        <option value="">Pilih payment yang sudah tercatat</option>
        {invoice.payment_histories.map(payment => <option key={payment.id} value={payment.id} disabled={!payment.currency || payment.currency !== invoice.currency}>
          #{payment.id} · {payment.status} · {payment.payment_method} · {reportAmount(payment.amount)} {payment.currency || "unresolved"}
        </option>)}
      </EditorSelect>}
      {row.kind === "payment_link" && row.payment_history_id && (!payment ? <p role="status">Memeriksa sumber payment…</p> : payment.error
        ? <div className="space-y-3"><p role="alert">{payment.error}</p>
          {payment.status === 404 && invoicePayment && <>
            <p className="text-sm">Payment ini tersedia pada invoice, tetapi belum dapat dibaca dari riwayat keuangan pribadi. Konfirmasi tanggal kejadian dari bukti sumber. Tanggal akan diperiksa saat laporan disimpan.</p>
            <EditorInput path={`${path}.source_date`} label="Tanggal kejadian sesuai bukti sumber *" type="date" value={sourceDate}
              change={date => setConfirmedSourceDate({ key: sourceKey, date })} errors={errors} />
            <Button type="button" variant="outline" disabled={!validDate(sourceDate) || !invoicePayment.currency || invoicePayment.currency !== invoice.currency}
              onClick={() => change({ occurred_on: sourceDate, amount: invoicePayment.amount, currency: invoicePayment.currency! })}>Gunakan payment dengan tanggal dikonfirmasi</Button>
          </>}
          <Button type="button" variant="outline" onClick={() => setRetry(value => value + 1)}>Muat ulang sumber payment</Button></div>
        : <div className="space-y-2 text-sm"><p>Sumber payment: {payment.data!.occurred_on} · {payment.data!.status} · {reportAmount(payment.data!.amount)} {payment.data!.currency || "unresolved"}</p>
          <Button type="button" variant="outline" disabled={!payment.data!.currency || payment.data!.currency !== invoice.currency} onClick={() => change({
            occurred_on: payment.data!.occurred_on, amount: payment.data!.amount, currency: payment.data!.currency!,
          })}>Gunakan payment terpilih</Button></div>)}
    </>}
  </div>;
}

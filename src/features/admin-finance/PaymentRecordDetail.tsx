import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { RefundCreateDialog } from '../../components/RefundCreateDialog';
import AdminPaymentModal from '../../pages/admin/sections/invoices/AdminPaymentModal';
import VerifyPaymentModal from '../../pages/admin/sections/customers/VerifyPaymentModal';
import { TeamError } from '../team-notes/teamUi';
import { reportDate, teamError } from '../team-notes/teamData';
import { paymentMoney as invoiceMoney } from './paymentRecords';
import type { InvoicePayment, OperationalInvoice, PaymentRecord, PaymentRecordsApi } from './paymentRecords';

export const sourceLabels = {invoice:'Tagihan',payment:'Pembayaran',field_1:'Lapangan 1',field_2:'Lapangan 2'};
export const kindLabels: Record<string,string> = {invoice:'Tagihan',operational_funding:'Dana operasional masuk',operational_return:'Pengembalian dana operasional',operational_expense:'Pengeluaran operasional',full:'Pelunasan',dp:'DP',installment:'Cicilan',refund:'Refund'};
export const statusLabels: Record<string,string> = {pending:'Menunggu',dp_paid:'DP terbayar',fully_paid:'Lunas',cancelled:'Dibatalkan',refunded:'Refund',success:'Berhasil',failed:'Gagal',expired:'Kedaluwarsa',recorded:'Tercatat'};
export const methodLabels: Record<string,string> = {cash:'Tunai',bayar_di_tempat:'Bayar di tempat',bank_transfer:'Transfer bank',manual_transfer:'Transfer manual',manual_qris:'QRIS manual',midtrans_qris:'QRIS Midtrans',midtrans_va:'Virtual Account',refund:'Refund'};
export const invoiceStatus = (status: string) => status === 'pending' ? 'Belum dibayar' : statusLabels[status] || status;
export function RecordStatus({row}: {row: PaymentRecord}) {
  return <div className="space-y-1">
    {row.invoice && <span className={`payment-badge status-${row.invoice.status}`}>{invoiceStatus(row.invoice.status)}</span>}
    {row.transaction_status && <span className={`payment-badge status-${row.transaction_status}`}>{row.invoice ? 'Transaksi: ' : ''}{statusLabels[row.transaction_status] || row.transaction_status}</span>}
    {['unresolved','excluded'].includes(row.inclusion_status) && <small>{row.inclusion_status === 'unresolved' ? 'Perlu diperiksa' : 'Di luar rekap'}</small>}
  </div>;
}
export function PaymentRecordDetail({api, identity, invoiceId, paymentId, changed, download}: {
  api: PaymentRecordsApi; identity: string; invoiceId: number | null; paymentId: number | null;
  changed: () => void; download: (id: number) => void;
}) {
  const [revision,setRevision] = useState(0);
  const [response,setResponse] = useState<{row?: PaymentRecord;invoice?: OperationalInvoice;error?: string}>();
  const [pay,setPay] = useState(false),[verify,setVerify] = useState<InvoicePayment | null>(null),[refund,setRefund] = useState(false);
  const [operation,setOperation] = useState<'cancel' | 'blacklist' | null>(null),[reason,setReason] = useState('');
  const [due,setDue] = useState(''),[busy,setBusy] = useState(false),[actionError,setActionError] = useState('');
  useEffect(() => {
    let live = true;setResponse(undefined);
    void (async()=>{
      if (!identity && !invoiceId) throw new Error('ID invoice tidak valid.');
      let row: PaymentRecord | undefined;
      try { row = identity ? await api.detail(identity) : undefined; }
      catch (error) {
        // The synthetic row disappears after the first history; the operational invoice stays valid.
        if (!/^invoice:[1-9]\d*$/.test(identity) || (error as {response?:{status?:number}})?.response?.status !== 404) throw error;
      }
      const syntheticId = /^invoice:[1-9]\d*$/.test(identity) ? Number(identity.slice(8)) : null;
      const target = row?.invoice_id || syntheticId || invoiceId;
      const invoice = target ? await api.invoice(target) : undefined;
      // Legacy payment deep links must work even if a history is not on the visible list page.
      if (invoice && paymentId && !invoice.payment_histories.some(item=>item.id === paymentId)) {
        invoice.payment_histories = [...invoice.payment_histories,await api.payment(paymentId,invoice.id)];
      }
      if (live && api.active()) {setResponse({row,invoice});setDue(invoice?.due_date || '');}
    })().catch(error=>{if (live && api.active()) setResponse({error:teamError(error)});});
    return ()=>{live=false;};
  },[api,identity,invoiceId,paymentId,revision]);
  const refresh = () => {setRevision(n=>n+1);changed();};
  const mutate = async (run:()=>Promise<unknown>) => {
    if (busy || !api.active()) return;
    setBusy(true);setActionError('');
    try {await run();if (api.active()) {setOperation(null);setReason('');refresh();}}
    catch(error) {if (api.active()) setActionError(teamError(error));}
    finally {if (api.active()) setBusy(false);}
  };
  if (!response) return <p role="status">Memuat detail pembayaran…</p>;
  if (response.error) return <TeamError message={response.error} retry={()=>setRevision(n=>n+1)}/>;
  const {row,invoice} = response;
  return <div className="payment-detail space-y-4 text-sm text-slate-700">
    {row && <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4" aria-label="Sumber catatan">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Sumber transaksi</p><p className="font-semibold text-slate-900">{sourceLabels[row.source]} · {kindLabels[row.kind] || row.kind}</p></div>
        <RecordStatus row={row}/>
      </div>
      <p className="leading-relaxed">{row.description}</p>
      <p className="text-xs text-slate-500">{reportDate(row.occurred_on)}{row.date_timezone ? ` (${row.date_timezone})` : ''}</p>
      <p className="font-semibold text-slate-900">{row.amount === null ? 'Belum ada pembayaran; tagihan tidak masuk penerimaan.' : `${row.direction === 'in' ? 'Masuk' : 'Keluar'} ${invoiceMoney(row,row.amount)}`}</p>
      <dl className="payment-detail-list"><div><dt>Petugas</dt><dd>{row.staff?.name || 'Tidak tercatat'}</dd></div><div><dt>Paket sumber</dt><dd>{row.package?.name || 'Tidak tercatat'}</dd></div><div><dt>Cakupan rekap</dt><dd>{row.inclusion_status}</dd></div></dl>
      {row.exclusion_reasons.length > 0 && <details><summary>Penjelasan cakupan</summary><ul>{row.exclusion_reasons.map(reason=><li key={reason}>{reason}</li>)}</ul></details>}
      {row.origin_reports.map(origin=><p key={origin.id}><Link className="underline" aria-label={`Laporan asal ${origin.id}`} to={`/admin/reports?view=team&tab=notes&report=${encodeURIComponent(origin.id)}`}>{sourceLabels[origin.report_type]} · Laporan {reportDate(origin.report_date)}</Link>{origin.staff?.name && ` · ${origin.staff.name}`}{origin.package?.name && ` · ${origin.package.name}`}</p>)}
      <small className="text-muted-foreground">{row.identity}</small>
    </section>}
    {invoice && <>
      <section aria-label="Invoice dan tagihan" className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Invoice</p><h3 className="break-all font-mono text-base font-bold text-slate-900">{invoice.invoice_number}</h3></div>
          <Button variant="outline" onClick={()=>download(invoice.id)}>Unduh PDF</Button>
        </div>
        <dl className="payment-detail-list">
          <div><dt>Jamaah</dt><dd>{invoice.jamaah_name}</dd></div><div><dt>Paket tagihan</dt><dd>{invoice.package_name || 'Tidak tercatat'}</dd></div>
          <div><dt>Status invoice</dt><dd>{invoiceStatus(invoice.status)}</dd></div><div><dt>Total tagihan</dt><dd>{invoiceMoney(invoice,invoice.total_amount)}</dd></div>
          <div><dt>{['cancelled','refunded'].includes(invoice.status) ? 'Sisa tercatat' : 'Sisa tagihan'}</dt><dd>{invoice.remaining_amount === null ? 'Belum tersedia' : invoiceMoney(invoice,invoice.remaining_amount)}</dd></div>
        </dl>
        <form className="grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end" onSubmit={event=>{event.preventDefault();void mutate(()=>api.update(invoice.id,{due_date:due || null}));}}>
          <label className="min-w-0 text-xs font-semibold text-slate-700">Tenggat pembayaran<input type="date" className="mt-1.5 min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900" value={due} disabled={invoice.status === 'cancelled' || busy} onChange={event=>setDue(event.target.value)}/></label>
          <Button type="submit" variant="outline" className="w-full sm:w-auto" disabled={busy || invoice.status === 'cancelled'}>Simpan tenggat</Button>
        </form>
      </section>
      <section aria-label="Riwayat pembayaran" className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <h3 className="font-semibold text-slate-900">Riwayat pembayaran</h3>
        {!invoice.payment_histories.length && <p>Belum ada riwayat pembayaran.</p>}
        {invoice.payment_histories.map(history=><article key={history.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:p-4" data-payment-id={history.id}>
          <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-base text-slate-900">{invoiceMoney(history,history.amount)}</strong><span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold">{statusLabels[history.status] || history.status}</span></div>
          <p className="font-medium text-slate-700">{kindLabels[history.payment_type] || history.payment_type} · {methodLabels[history.payment_method] || history.payment_method}</p>
          <p className="text-xs text-slate-500">{history.created_at ? reportDate(history.created_at.slice(0,10)) : 'Tanggal tidak tercatat'}{history.reference && ` · Referensi: ${history.reference}`}</p>
          {history.note && <p>{history.note}</p>}
          {(history.transfer_proof || history.status === 'pending') && <div className="flex flex-wrap gap-2 pt-1">
            {history.transfer_proof && <Button asChild variant="outline"><a href={history.transfer_proof} target="_blank" rel="noopener noreferrer">Lihat bukti pembayaran #{history.id}</a></Button>}
            {history.status === 'pending' && <Button variant="outline" onClick={()=>setVerify(history)}>Verifikasi pembayaran #{history.id}</Button>}
          </div>}
        </article>)}
      </section>
      <div className="grid gap-2 border-t border-slate-200 pt-4 sm:grid-cols-2">
        {['pending','dp_paid'].includes(invoice.status) && <Button className="w-full" onClick={()=>setPay(true)}>Bayar tagihan</Button>}
        {!['cancelled','refunded'].includes(invoice.status) && <Button className="w-full" variant="outline" onClick={()=>setRefund(true)}>Ajukan refund</Button>}
        {invoice.status === 'pending' && <Button className="w-full" variant="destructive" onClick={()=>setOperation('cancel')}>Batalkan tagihan</Button>}
        {invoice.jamaah && <><Button className="w-full" variant="outline" onClick={()=>setOperation('blacklist')}>Blacklist jamaah</Button><Button asChild className="w-full" variant="outline"><Link to={`/admin/customers/${invoice.jamaah}`}>Lihat jamaah</Link></Button></>}
      </div>
      {pay && <AdminPaymentModal isOpen={pay} onClose={()=>setPay(false)} invoice={invoice} onSuccess={refresh} signal={api.signal()}/>}
      {verify && <VerifyPaymentModal open={!!verify} onOpenChange={open=>{if(!open) setVerify(null);}} payment={{...verify,invoice_number:invoice.invoice_number}} onDone={refresh} signal={api.signal()}/>}
      {refund && <RefundCreateDialog open={refund} onOpenChange={setRefund} onSuccess={refresh} initialInvoice={{...invoice,remaining_amount:invoice.remaining_amount ?? undefined}} signal={api.signal()}/>}
      <Dialog open={!!operation} onOpenChange={open=>{if(!open) setOperation(null);}}><DialogContent className="admin-theme"><DialogHeader><DialogTitle>{operation === 'cancel' ? 'Batalkan tagihan?' : 'Blacklist jamaah?'}</DialogTitle><DialogDescription>{invoice.invoice_number} · {invoice.jamaah_name}</DialogDescription></DialogHeader>
        {operation === 'blacklist' && <label>Alasan blacklist<textarea className="w-full rounded border p-2" required value={reason} onChange={event=>setReason(event.target.value)}/></label>}
        {actionError && <p role="alert">{actionError}</p>}
        <Button variant="destructive" disabled={busy || (operation === 'blacklist' && !reason.trim())} onClick={()=>void mutate(()=>operation === 'cancel' ? api.cancel(invoice.id) : api.blacklist(invoice.id,reason.trim()))}>Ya, {operation === 'cancel' ? 'batalkan' : 'blacklist'}</Button>
      </DialogContent></Dialog>
    </>}
    {actionError && !operation && <p role="alert" className="text-destructive">{actionError}</p>}
  </div>;
}

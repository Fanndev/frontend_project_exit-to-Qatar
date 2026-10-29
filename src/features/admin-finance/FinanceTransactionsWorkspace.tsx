import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Eye, Filter, RefreshCw } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { useAuthStore } from '../../stores/authStore';
import { createTeamApi } from '../team-notes/teamApi';
import { reportDate, teamError, type Page, type TeamRole } from '../team-notes/teamData';
import { TeamError, TeamPagination } from '../team-notes/teamUi';
import type { FieldCashScope } from '../team-notes/report-editor/fieldPaymentData';
import { createFinanceApi, type FinanceSummary } from './financeTransactions';
import { createPaymentRecordsApi, paymentFilterKeys, paymentRecordsQuery, summaryFilters, type PaymentFilters, type PaymentRecord } from './paymentRecords';
import { PaymentRecordDetail, RecordStatus, sourceLabels, kindLabels } from './PaymentRecordDetail';
import { paymentMoney as invoiceMoney } from './paymentRecords';
import { FinanceFiltersForm } from './FinanceFilters';
import './paymentRecords.css';

type Response<T> = {key:string;data?:T;error?:string};
function saveFile(file:{blob:Blob;filename:string}) {
  const url = URL.createObjectURL(file.blob), anchor = Object.assign(document.createElement('a'),{href:url,download:file.filename});
  document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function FinanceTransactionsWorkspace({token,role}: {token:string;role:TeamRole}) {
  const [params,setParams] = useSearchParams();
  const life = useRef(new AbortController());
  const userId = useAuthStore(state=>state.userId);
  useEffect(()=>{
    life.current = new AbortController();
    const unsubscribe = useAuthStore.subscribe(state=>{if(state.accessToken !== token || state.role !== role || state.userId !== userId) life.current.abort();});
    return ()=>{life.current.abort();unsubscribe();};
  },[token,role,userId]);
  const api = useMemo(()=>createPaymentRecordsApi(token,role,()=>life.current.signal),[token,role]);
  const aggregates = useMemo(()=>createFinanceApi(token,role,()=>life.current.signal),[token,role]);
  const choices = useMemo(()=>createTeamApi(token,role,()=>life.current.signal),[token,role]);
  const filters: PaymentFilters = {page:Number(params.get('page') || 1)};
  for (const key of paymentFilterKeys) {const value = params.get(key);if(value) filters[key] = value;}
  const filterKey = JSON.stringify(filters), summaryScope = JSON.stringify(summaryFilters(filters));
  let filterError = '';
  try {paymentRecordsQuery(filters,role);} catch(error) {filterError = teamError(error);}
  const [retry,setRetry] = useState(0),[filterOpen,setFilterOpen] = useState(false),[search,setSearch] = useState(filters.search || '');
  const listKey = `${filterKey}:${retry}`, totalKey = `${summaryScope}:${retry}`;
  const [rows,setRows] = useState<Response<Page<PaymentRecord>>>(),[totals,setTotals] = useState<Response<FinanceSummary>>(),[cash,setCash] = useState<Response<FieldCashScope>>();
  useEffect(()=>{setSearch(filters.search || '');},[filters.search]);
  useEffect(()=>{
    if(filterError) return;let live = true;
    void api.list(JSON.parse(filterKey)).then(data=>{if(live && api.active()) setRows({key:listKey,data});}).catch(error=>{if(live && api.active()) setRows({key:listKey,error:teamError(error)});});
    return ()=>{live=false;};
  },[api,listKey,filterKey,filterError]);
  useEffect(()=>{
    if(role !== 'admin' || filterError) return;let live = true;
    void aggregates.summary(JSON.parse(summaryScope)).then(data=>{if(live && aggregates.active())setTotals({key:totalKey,data});}).catch(error=>{if(live && aggregates.active())setTotals({key:totalKey,error:teamError(error)});});
    return ()=>{live=false;};
  },[aggregates,role,summaryScope,totalKey,filterError]);
  const asOf = filters.date_to || new Date().toISOString().slice(0,10), cashKey = `${filters.package_id}:${filters.staff_id}:${asOf}:${retry}`;
  useEffect(()=>{
    if(role !== 'admin' || filterError || !filters.package_id || !filters.staff_id) return;let live=true;
    void aggregates.cashBalance(Number(filters.package_id),Number(filters.staff_id),asOf).then(data=>{if(live && aggregates.active())setCash({key:cashKey,data});}).catch(error=>{if(live && aggregates.active())setCash({key:cashKey,error:teamError(error)});});
    return ()=>{live=false;};
  },[aggregates,role,filterError,filters.package_id,filters.staff_id,asOf,cashKey]);
  const current = rows?.key === listKey ? rows : undefined, summary = totals?.key === totalKey ? totals : undefined, currentCash = cash?.key === cashKey ? cash : undefined;
  const apply = (next:PaymentFilters) => {const target = new URLSearchParams();for(const key of paymentFilterKeys) if(next[key])target.set(key,next[key]!);if(next.page>1)target.set('page',String(next.page));setParams(target);};
  const identity = params.get('transaction') || '', legacyInvoice = params.get('invoice') || '', legacyPayment = params.get('payment') || '';
  const selected = !!(identity || legacyInvoice);
  const originFocus = useRef<HTMLElement | null>(null), detailHeading = useRef<HTMLHeadingElement>(null);
  const openDetail = (row:PaymentRecord) => {originFocus.current=document.activeElement instanceof HTMLElement ? document.activeElement : null;const next=new URLSearchParams(params);next.delete('invoice');next.delete('payment');next.set('transaction',row.identity);setParams(next);};
  const closeDetail = () => {const next=new URLSearchParams(params);for(const key of ['transaction','invoice','payment'])next.delete(key);setParams(next);};
  const [downloadState,setDownloadState] = useState<{scope:string;busy?:boolean;error?:string;message?:string}>();
  const downloading = useRef(false), latestScope = useRef(params.toString());latestScope.current=params.toString();
  const download = async (invoiceId?:number) => {
    if(downloading.current || filterError || !api.active() || (!invoiceId && role !== 'admin'))return;
    downloading.current=true;const scope=latestScope.current, navigationScope=window.location.search;setDownloadState({scope,busy:true});
    try {const file=invoiceId ? await api.pdf(invoiceId) : await aggregates.export(JSON.parse(summaryScope));if(!api.active() || latestScope.current !== scope || window.location.search !== navigationScope)return;saveFile(file);setDownloadState({scope,message:invoiceId ? 'Invoice disiapkan untuk diunduh.' : 'Ekspor transaksi disiapkan sesuai cakupan ringkasan.'});}
    catch(error){if(api.active() && latestScope.current===scope)setDownloadState({scope,error:teamError(error)});}
    finally{downloading.current=false;if(api.active())setDownloadState(value=>value?.busy ? undefined : value);}
  };
  const entity = (row:PaymentRecord) => <><strong>{row.jamaah?.full_name || row.description || 'Tanpa keterangan'}</strong><small>{row.invoice?.package?.name || row.package?.name || 'Paket tidak tercatat'}</small><span className="payment-source">{sourceLabels[row.source]}</span></>;
  const invoiceCell = (row:PaymentRecord) => row.invoice ? <><span>{row.invoice.invoice_number}</span><small>Total {invoiceMoney(row.invoice,row.invoice.total_amount)}</small><small>{['cancelled','refunded'].includes(row.invoice.status) ? 'Sisa tercatat' : 'Sisa'} {row.invoice.remaining_amount === null ? 'Belum tersedia' : invoiceMoney(row.invoice,row.invoice.remaining_amount)}</small></> : <span>—</span>;
  const transaction = (row:PaymentRecord) => row.amount === null ? <><span>—</span><small>Belum ada pembayaran</small></> : <><strong className={row.inclusion_status === 'included' ? row.direction === 'in' ? 'text-emerald-700' : 'text-rose-700' : ''}>{row.direction === 'in' ? '+' : '−'} {invoiceMoney(row,row.amount)}</strong><small>{kindLabels[row.kind] || row.kind}</small></>;
  const actions = (row:PaymentRecord) => <div className="payment-actions"><Button size="icon" variant="ghost" aria-label={`Detail ${row.jamaah?.full_name || row.description || row.identity}`} onClick={()=>openDetail(row)}><Eye aria-hidden="true"/></Button>{row.invoice_id && <Button size="icon" variant="ghost" disabled={!!downloadState?.busy} aria-label={`Unduh invoice ${row.invoice!.invoice_number}`} onClick={()=>void download(row.invoice_id!)}><Download aria-hidden="true"/></Button>}</div>;
  const fileStatus = downloadState?.scope === params.toString() && (downloadState.error ? <p role="alert" className="text-sm text-destructive">{downloadState.error}</p> : downloadState.message ? <p role="status" className="text-sm">{downloadState.message}</p> : downloadState.busy ? <p role="status">Menyiapkan unduhan…</p> : null);
  return <main className="payment-records mx-auto min-w-0 space-y-4 py-2" data-testid="finance-workspace">
    <header><h1 ref={detailHeading} tabIndex={-1} className="text-2xl font-semibold">Pembayaran</h1><p className="mt-1 text-sm text-muted-foreground">Tagihan dan transaksi dalam satu tempat.</p></header>
    {role === 'admin' && !filterError && <section aria-label="Ringkasan pembayaran" className="payment-overview">
      {!summary ? <p role="status">Memuat ringkasan keuangan…</p> : summary.error ? <TeamError message={summary.error} retry={()=>setRetry(n=>n+1)}/> : <>
        <div className="grid gap-4 md:grid-cols-2">{(['SAR','IDR'] as const).map(currency=><section key={currency} aria-label={`Ringkasan ${currency}`} className="admin-panel min-w-0 space-y-2 p-3"><h2 className="text-base font-semibold">{currency}</h2><dl className="grid grid-cols-2 gap-3">{([['payment_receipts','Penerimaan terkonfirmasi'],['operational_expenses','Pengeluaran operasional']] as const).map(([key,label])=><div className="min-w-0" key={key}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 font-semibold [overflow-wrap:anywhere]">{invoiceMoney({currency},summary.data!.by_currency[currency][key])}</dd></div>)}</dl><details><summary>Rincian {currency}</summary><dl className="mt-3 space-y-2">{([['payment_refunds','Refund pembayaran'],['internal_transfer_in','Dana operasional masuk'],['internal_transfer_out','Dana operasional kembali'],['net_flow','Arus bersih transaksi']] as const).map(([key,label])=><div key={key}><dt>{label}</dt><dd>{invoiceMoney({currency},summary.data!.by_currency[currency][key])}</dd></div>)}</dl><p className="mt-2 text-sm">Arus bersih bukan profit atau saldo akhir.</p></details></section>)}</div>
        <details className="text-sm"><summary>{summary.data!.coverage.status === 'partial' ? 'Data sebagian · perlu diperiksa' : 'Cakupan ringkasan dan ekspor'}</summary><div className="admin-panel mt-2 space-y-2 p-4"><p>Rekap seluruh transaksi untuk periode, paket, petugas, sumber transaksi dan mata uang yang didukung; bukan jumlah halaman.</p><p>Pencarian, jenis catatan, status invoice/transaksi dan cakupan rekap hanya memfilter daftar. Sumber Tagihan dan mata uang Belum terverifikasi tidak membatasi ringkasan/ekspor.</p><p>Ekspor hanya transaksi, tanpa baris tagihan. Total/sisa invoice tidak dijumlahkan.</p><p>{summary.data!.coverage.unresolved_transactions_count} transaksi belum lengkap.</p><p>{summary.data!.coverage.legacy_reports_excluded_count} laporan lama belum memiliki rincian transaksi; tidak masuk rekap transaksi.</p><p>Pending, excluded dan unresolved tidak menjadi penerimaan terkonfirmasi. Tanggal payment/tagihan memakai UTC; transaksi lapangan mengikuti tanggal sumber.</p></div></details>
      </>}
      <details className="text-sm"><summary>Saldo kas petugas</summary><section aria-label="Saldo kas petugas" className="admin-panel mt-2 space-y-2 p-4">{!filters.package_id || !filters.staff_id ? <p>Pilih paket dan petugas untuk melihat saldo kas.</p> : !currentCash ? <p role="status">Memuat saldo kas…</p> : currentCash.error ? <TeamError message={currentCash.error} retry={()=>setRetry(n=>n+1)}/> : <><p>Saldo sampai {reportDate(asOf)}, termasuk transaksi sebelum awal periode filter.</p>{(['SAR','IDR'] as const).map(currency=>{const value=currentCash.data!.by_currency[currency];return <div key={currency}><p>{currency}: {value.amount === null ? 'Belum dapat dihitung' : invoiceMoney({currency},value.amount)}</p>{value.reasons.map(reason=><p key={reason}>{reason}</p>)}</div>;})}</>}</section></details>
    </section>}
    <section aria-label="Daftar pembayaran" className="admin-panel min-w-0">
      <div className="flex min-w-0 flex-wrap gap-2 border-b p-4">
        <form className="flex min-w-0 flex-1 gap-2" onSubmit={event=>{event.preventDefault();apply({...filters,search,page:1});}}><input className="min-h-11 min-w-0 flex-1 rounded-lg border px-3 text-sm" type="search" aria-label="Cari jamaah, invoice, atau keterangan" placeholder="Cari jamaah, invoice, atau keterangan…" value={search} onChange={event=>setSearch(event.target.value)}/><Button type="submit" variant="outline">Cari</Button></form>
        <Dialog open={filterOpen} onOpenChange={setFilterOpen}><DialogTrigger asChild><Button variant="outline"><Filter aria-hidden="true"/>Filter</Button></DialogTrigger><DialogContent className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>Filter pembayaran</DialogTitle><DialogDescription>Pilih cakupan daftar pembayaran.</DialogDescription></DialogHeader><FinanceFiltersForm key={filterKey} filters={filters} api={choices} role={role} apply={next=>{apply(next);setFilterOpen(false);}}/></DialogContent></Dialog>
        <Button variant="outline" size="icon" aria-label="Muat ulang pembayaran" onClick={()=>setRetry(n=>n+1)}><RefreshCw aria-hidden="true"/></Button>
        {role === 'admin' && <Button variant="outline" disabled={!!downloadState?.busy || !!filterError} onClick={()=>void download()}><Download aria-hidden="true"/>Ekspor transaksi</Button>}
      </div>
      {role === 'admin' && <p className="px-4 py-3 text-sm text-muted-foreground">Ringkasan dan ekspor: filter periode/paket/petugas/sumber transaksi/SAR–IDR. Pencarian dan status hanya untuk daftar.</p>}
      {fileStatus && <div className="px-4 pb-3">{fileStatus}</div>}
      {filterError ? <div className="p-4"><TeamError message={filterError} retry={()=>apply({page:1})} label="Reset filter"/></div> : !current ? <p role="status" className="p-4">Memuat pembayaran…</p> : current.error ? <div className="p-4"><TeamError message={current.error} retry={()=>setRetry(n=>n+1)}/></div> : !current.data!.items.length ? <p className="p-5">Tidak ada catatan sesuai filter.</p> : <>
        <table className="payment-table"><caption className="sr-only">Tagihan dan transaksi pembayaran</caption><colgroup>{[24,12,22,19,15,8].map((width,i)=><col key={i} style={{width:`${width}%`}}/>)}</colgroup><thead><tr>{['Jamaah/Keterangan','Tanggal','Invoice/Tagihan','Transaksi','Status','Aksi'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>{current.data!.items.map(row=><tr key={row.identity} data-record={row.identity}><td>{entity(row)}</td><td><time dateTime={row.occurred_on}>{reportDate(row.occurred_on)}</time></td><td>{invoiceCell(row)}</td><td>{transaction(row)}</td><td><RecordStatus row={row}/></td><td>{actions(row)}</td></tr>)}</tbody></table>
        <div className="payment-cards">{current.data!.items.map(row=><article key={row.identity} data-record={row.identity} className="space-y-3 border-b p-4"><div>{entity(row)}</div><time dateTime={row.occurred_on}>{reportDate(row.occurred_on)}</time><div className="grid grid-cols-2 gap-3"><div><p className="text-muted-foreground">Invoice/Tagihan</p>{invoiceCell(row)}</div><div><p className="text-muted-foreground">Transaksi</p>{transaction(row)}</div></div><div className="flex flex-wrap items-center justify-between gap-2"><RecordStatus row={row}/>{actions(row)}</div></article>)}</div>
      </>}
      {current?.data && !filterError && <div className="border-t p-4"><TeamPagination page={filters.page} pages={current.data.pages} count={current.data.count} loading={false} onChange={page=>apply({...filters,page})}/></div>}
    </section>
    <Dialog open={selected} onOpenChange={open=>{if(!open)closeDetail();}}><DialogContent className="admin-theme payment-detail-panel max-h-[90dvh] overflow-y-auto sm:max-w-xl" onCloseAutoFocus={event=>{event.preventDefault();(originFocus.current?.isConnected ? originFocus.current : detailHeading.current)?.focus();}}><DialogHeader><DialogTitle>Detail pembayaran</DialogTitle><DialogDescription>Invoice, transaksi dan sumber sesuai akses akun.</DialogDescription></DialogHeader>
      {selected && <PaymentRecordDetail key={`${identity}:${legacyInvoice}:${legacyPayment}`} api={api} identity={identity} invoiceId={legacyInvoice && /^[1-9]\d*$/.test(legacyInvoice) ? Number(legacyInvoice) : null} paymentId={legacyPayment && /^[1-9]\d*$/.test(legacyPayment) ? Number(legacyPayment) : null} changed={()=>setRetry(n=>n+1)} download={id=>void download(id)}/>}
      {fileStatus}
    </DialogContent></Dialog>
  </main>;
}

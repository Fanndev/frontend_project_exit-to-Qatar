import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Eye, Filter, RefreshCw, Search } from 'lucide-react';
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
  const entity = (row:PaymentRecord) => <div className="space-y-0.5">
    <strong className="block text-sm font-semibold text-slate-900 leading-snug">{row.jamaah?.full_name || row.description || 'Tanpa keterangan'}</strong>
    <small className="block text-xs text-slate-500 leading-tight">{row.invoice?.package?.name || row.package?.name || 'Paket tidak tercatat'}</small>
    <span className="payment-source">{sourceLabels[row.source]}</span>
  </div>;
  const invoiceCell = (row:PaymentRecord) => row.invoice ? <div className="space-y-0.5">
    <span className="font-mono text-xs font-bold text-slate-800 tracking-tight block">{row.invoice.invoice_number}</span>
    <small className="text-xs text-slate-600 block">Total {invoiceMoney(row.invoice,row.invoice.total_amount)}</small>
    <small className="text-[11px] text-slate-400 block">{['cancelled','refunded'].includes(row.invoice.status) ? 'Sisa tercatat' : 'Sisa'} {row.invoice.remaining_amount === null ? 'Belum tersedia' : invoiceMoney(row.invoice,row.invoice.remaining_amount)}</small>
  </div> : <span className="text-slate-400">—</span>;
  const transaction = (row:PaymentRecord) => row.amount === null ? <div className="space-y-0.5">
    <span className="text-slate-400 text-sm">—</span>
    <small className="text-xs text-slate-400 block">Belum ada pembayaran</small>
  </div> : <div className="space-y-0.5">
    <strong className={`block text-sm font-bold tracking-tight ${row.inclusion_status === 'included' ? row.direction === 'in' ? 'text-emerald-700' : 'text-rose-700' : 'text-slate-700'}`}>
      {row.direction === 'in' ? '+' : '−'} {invoiceMoney(row,row.amount)}
    </strong>
    <small className="text-xs text-slate-500 block">{kindLabels[row.kind] || row.kind}</small>
  </div>;
  const actions = (row:PaymentRecord) => <div className="payment-actions flex items-center justify-end gap-1">
    <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors" aria-label={`Detail ${row.jamaah?.full_name || row.description || row.identity}`} onClick={()=>openDetail(row)}>
      <Eye className="size-4" aria-hidden="true"/>
    </Button>
    {row.invoice_id && <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg text-sky-600 hover:text-sky-700 hover:bg-sky-50 transition-colors disabled:opacity-40" disabled={!!downloadState?.busy} aria-label={`Unduh invoice ${row.invoice!.invoice_number}`} onClick={()=>void download(row.invoice_id!)}>
      <Download className="size-4" aria-hidden="true"/>
    </Button>}
  </div>;
  const fileStatus = downloadState?.scope === params.toString() && (downloadState.error ? <p role="alert" className="text-sm text-destructive">{downloadState.error}</p> : downloadState.message ? <p role="status" className="text-sm">{downloadState.message}</p> : downloadState.busy ? <p role="status">Menyiapkan unduhan…</p> : null);
  return <main className="payment-records mx-auto min-w-0 space-y-4 py-2" data-testid="finance-workspace">
    <header className="mb-4">
      <p className="mb-1 text-xs font-medium text-muted-foreground">Keuangan / Pembayaran</p>
      <h1 ref={detailHeading} tabIndex={-1} className="text-2xl font-bold tracking-tight text-foreground">Pembayaran</h1>
      <p className="mt-1 text-sm text-muted-foreground">Tagihan dan transaksi dalam satu tempat.</p>
    </header>
    {role === 'admin' && !filterError && <section aria-label="Ringkasan pembayaran" className="payment-overview">
      {!summary ? <p role="status" className="p-4 text-sm text-slate-500">Memuat ringkasan keuangan…</p> : summary.error ? <TeamError message={summary.error} retry={()=>setRetry(n=>n+1)}/> : <>
        <div className="grid gap-3 md:grid-cols-2">
          {(['SAR','IDR'] as const).map(currency => (
            <section key={currency} aria-label={`Ringkasan ${currency}`} className="admin-panel min-w-0 rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center justify-center font-bold text-xs px-2.5 py-0.5 rounded-full tracking-wide ${
                    currency === 'SAR' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-sky-50 text-sky-700 border border-sky-200'
                  }`}>
                    {currency}
                  </span>
                  <h2 className="text-sm font-bold text-slate-800">{currency}</h2>
                </div>
                <span className="text-[11px] font-medium text-slate-400">Ringkasan Kas</span>
              </div>
              <dl className="grid grid-cols-2 gap-2 pt-0.5">
                {([['payment_receipts','Penerimaan terkonfirmasi'],['operational_expenses','Pengeluaran operasional']] as const).map(([key,label]) => (
                  <div className={`min-w-0 rounded-xl p-2.5 border ${
                    key === 'payment_receipts' ? 'bg-emerald-50/40 border-emerald-100 text-emerald-950' : 'bg-slate-50 border-slate-100 text-slate-900'
                  }`} key={key}>
                    <dt className={`text-[11px] font-semibold leading-tight ${key === 'payment_receipts' ? 'text-emerald-800' : 'text-slate-500'}`}>{label}</dt>
                    <dd className="mt-1 font-bold text-sm sm:text-base [overflow-wrap:anywhere] tracking-tight">{invoiceMoney({currency},summary.data!.by_currency[currency][key])}</dd>
                  </div>
                ))}
              </dl>
              <details className="text-xs">
                <summary className="cursor-pointer text-xs font-semibold text-slate-600 hover:text-slate-900 py-1.5 px-2 rounded-lg bg-slate-50/70 border border-slate-100 hover:bg-slate-100 flex items-center justify-between transition-colors list-none select-none">
                  <span>Rincian {currency}</span>
                </summary>
                <dl className="mt-2 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 text-xs">
                  {([['payment_refunds','Refund pembayaran'],['internal_transfer_in','Dana operasional masuk'],['internal_transfer_out','Dana operasional kembali'],['net_flow','Arus bersih transaksi']] as const).map(([key,label]) => (
                    <div key={key} className="flex items-center justify-between py-0.5 border-b border-slate-100 last:border-0">
                      <dt className="text-slate-500">{label}</dt>
                      <dd className="font-semibold text-slate-800">{invoiceMoney({currency},summary.data!.by_currency[currency][key])}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-1.5 text-[11px] text-slate-400 italic">Arus bersih bukan profit atau saldo akhir.</p>
              </details>
            </section>
          ))}
        </div>
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold text-slate-700 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${summary.data!.coverage.status === 'partial' ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
              {summary.data!.coverage.status === 'partial' ? 'Data sebagian · perlu diperiksa' : 'Cakupan ringkasan dan ekspor'}
            </span>
          </summary>
          <div className="admin-panel mt-2 space-y-1.5 p-3.5 text-xs text-slate-600 bg-slate-50/50 rounded-xl border border-slate-200">
            <p>Rekap seluruh transaksi untuk periode, paket, petugas, sumber transaksi dan mata uang yang didukung; bukan jumlah halaman.</p>
            <p>Pencarian, jenis catatan, status invoice/transaksi dan cakupan rekap hanya memfilter daftar. Sumber Tagihan dan mata uang Belum terverifikasi tidak membatasi ringkasan/ekspor.</p>
            <p>Ekspor hanya transaksi, tanpa baris tagihan. Total/sisa invoice tidak dijumlahkan.</p>
            <p>{summary.data!.coverage.unresolved_transactions_count} transaksi belum lengkap.</p>
            <p>{summary.data!.coverage.legacy_reports_excluded_count} laporan lama belum memiliki rincian transaksi; tidak masuk rekap transaksi.</p>
            <p>Pending, excluded dan unresolved tidak menjadi penerimaan terkonfirmasi. Tanggal payment/tagihan memakai UTC; transaksi lapangan mengikuti tanggal sumber.</p>
          </div>
        </details>
      </>}
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-slate-700 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-slate-400"></span>
            Saldo kas petugas
          </span>
        </summary>
        <section aria-label="Saldo kas petugas" className="admin-panel mt-2 space-y-2 p-3.5 text-xs text-slate-600 bg-slate-50/50 rounded-xl border border-slate-200">
          {!filters.package_id || !filters.staff_id ? (
            <p className="text-slate-400 italic">Pilih paket dan petugas untuk melihat saldo kas.</p>
          ) : !currentCash ? (
            <p role="status">Memuat saldo kas…</p>
          ) : currentCash.error ? (
            <TeamError message={currentCash.error} retry={()=>setRetry(n=>n+1)}/>
          ) : (
            <>
              <p className="font-medium text-slate-700">Saldo sampai {reportDate(asOf)}, termasuk transaksi sebelum awal periode filter.</p>
              <div className="grid gap-2 sm:grid-cols-2 pt-1">
                {(['SAR','IDR'] as const).map(currency => {
                  const value = currentCash.data!.by_currency[currency];
                  return (
                    <div key={currency} className="rounded-lg bg-white p-2.5 border border-slate-200/80 shadow-2xs">
                      <p className="font-bold text-slate-800">{currency}: {value.amount === null ? 'Belum dapat dihitung' : invoiceMoney({currency},value.amount)}</p>
                      {value.reasons.map(reason => <p key={reason} className="text-[11px] text-slate-400 mt-0.5">{reason}</p>)}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </details>
    </section>}
    <section aria-label="Daftar pembayaran" className="admin-panel min-w-0 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      <div className="flex min-w-0 flex-wrap items-center gap-2.5 p-3.5 sm:p-4 border-b border-slate-100">
        <form className="relative flex min-w-0 flex-1 max-w-xl items-center gap-2" onSubmit={event=>{event.preventDefault();apply({...filters,search,page:1});}}>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
            <input
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm bg-white placeholder:text-slate-400 focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-all"
              type="search"
              aria-label="Cari jamaah, invoice, atau keterangan"
              placeholder="Cari jamaah, invoice, atau keterangan…"
              value={search}
              onChange={event=>setSearch(event.target.value)}
            />
          </div>
          <Button type="submit" variant="outline" className="h-10 px-4 rounded-xl border-slate-200 bg-white font-semibold text-xs text-slate-700 hover:bg-slate-50 hover:border-slate-300 shadow-2xs shrink-0 cursor-pointer">
            Cari
          </Button>
        </form>
        <Dialog open={filterOpen} onOpenChange={setFilterOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="h-10 px-3.5 rounded-xl border-slate-200 bg-white font-semibold text-xs text-slate-700 hover:bg-slate-50 hover:border-slate-300 shadow-2xs flex items-center gap-1.5 shrink-0 cursor-pointer">
              <Filter className="size-3.5 text-slate-500" aria-hidden="true"/>
              <span>Filter</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Filter pembayaran</DialogTitle>
              <DialogDescription>Pilih cakupan daftar pembayaran.</DialogDescription>
            </DialogHeader>
            <FinanceFiltersForm key={filterKey} filters={filters} api={choices} role={role} apply={next=>{apply(next);setFilterOpen(false);}}/>
          </DialogContent>
        </Dialog>
        <Button variant="outline" size="icon" aria-label="Muat ulang pembayaran" className="h-10 w-10 rounded-xl border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300 shadow-2xs flex items-center justify-center shrink-0 cursor-pointer" onClick={()=>setRetry(n=>n+1)}>
          <RefreshCw className="size-4" aria-hidden="true"/>
        </Button>
        {role === 'admin' && (
          <Button variant="outline" disabled={!!downloadState?.busy || !!filterError} onClick={()=>void download()} className="h-10 px-3.5 rounded-xl border-slate-300 bg-white font-semibold text-xs text-slate-700 hover:bg-slate-50 hover:border-slate-400 shadow-2xs flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50">
            <Download className="size-3.5 text-slate-500" aria-hidden="true"/>
            <span>Ekspor transaksi</span>
          </Button>
        )}
      </div>
      {role === 'admin' && (
        <p className="px-4 py-2.5 text-[11px] text-slate-500 bg-slate-50/50 border-b border-slate-100 flex items-center gap-1.5 m-0 leading-normal">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0"></span>
          <span>Ringkasan dan ekspor: filter periode/paket/petugas/sumber transaksi/SAR–IDR. Pencarian dan status hanya untuk daftar.</span>
        </p>
      )}
      {fileStatus && <div className="px-4 pb-3">{fileStatus}</div>}
      {filterError ? (
        <div className="p-4"><TeamError message={filterError} retry={()=>apply({page:1})} label="Reset filter"/></div>
      ) : !current ? (
        <p role="status" className="p-4 text-sm text-slate-500">Memuat pembayaran…</p>
      ) : current.error ? (
        <div className="p-4"><TeamError message={current.error} retry={()=>setRetry(n=>n+1)}/></div>
      ) : !current.data!.items.length ? (
        <p className="p-8 text-center text-sm text-slate-500">Tidak ada catatan sesuai filter.</p>
      ) : <>
        <table className="payment-table">
          <caption className="sr-only">Tagihan dan transaksi pembayaran</caption>
          <colgroup>{[24,12,22,19,15,8].map((width,i)=><col key={i} style={{width:`${width}%`}}/>)}</colgroup>
          <thead>
            <tr>{['Jamaah/Keterangan','Tanggal','Invoice/Tagihan','Transaksi','Status','Aksi'].map(label=><th scope="col" key={label}>{label}</th>)}</tr>
          </thead>
          <tbody>
            {current.data!.items.map(row=>(
              <tr key={row.identity} data-record={row.identity}>
                <td>{entity(row)}</td>
                <td><time className="text-xs font-semibold text-slate-700" dateTime={row.occurred_on}>{reportDate(row.occurred_on)}</time></td>
                <td>{invoiceCell(row)}</td>
                <td>{transaction(row)}</td>
                <td><RecordStatus row={row}/></td>
                <td>{actions(row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="payment-cards">
          {current.data!.items.map(row=>(
            <article key={row.identity} data-record={row.identity} className="space-y-3 border-b border-slate-100 p-4 hover:bg-slate-50/50 transition-colors">
              <div>{entity(row)}</div>
              <time className="text-xs text-slate-500 font-medium block" dateTime={row.occurred_on}>{reportDate(row.occurred_on)}</time>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50/80 p-2.5 border border-slate-100">
                <div><p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Invoice/Tagihan</p>{invoiceCell(row)}</div>
                <div><p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Transaksi</p>{transaction(row)}</div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <RecordStatus row={row}/>
                {actions(row)}
              </div>
            </article>
          ))}
        </div>
      </>}
      {current?.data && !filterError && (
        <div className="border-t border-slate-100 p-4 bg-slate-50/40">
          <TeamPagination page={filters.page} pages={current.data.pages} count={current.data.count} loading={false} onChange={page=>apply({...filters,page})}/>
        </div>
      )}
    </section>
    <Dialog open={selected} onOpenChange={open=>{if(!open)closeDetail();}}>
      <DialogContent className="admin-theme payment-detail-panel max-h-[90dvh] overflow-y-auto sm:max-w-xl" onCloseAutoFocus={event=>{event.preventDefault();(originFocus.current?.isConnected ? originFocus.current : detailHeading.current)?.focus();}}>
        <DialogHeader>
          <DialogTitle>Detail pembayaran</DialogTitle>
          <DialogDescription>Invoice, transaksi dan sumber sesuai akses akun.</DialogDescription>
        </DialogHeader>
        {selected && <PaymentRecordDetail key={`${identity}:${legacyInvoice}:${legacyPayment}`} api={api} identity={identity} invoiceId={legacyInvoice && /^[1-9]\d*$/.test(legacyInvoice) ? Number(legacyInvoice) : null} paymentId={legacyPayment && /^[1-9]\d*$/.test(legacyPayment) ? Number(legacyPayment) : null} changed={()=>setRetry(n=>n+1)} download={id=>void download(id)}/>}
        {fileStatus}
      </DialogContent>
    </Dialog>
  </main>;
}

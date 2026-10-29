import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { TeamError, TeamPagination } from '../team-notes/teamUi';
import { teamError, type TeamRole } from '../team-notes/teamData';
import type { TeamApi } from '../team-notes/teamApi';
import { paymentRecordsQuery, type PaymentFilters } from './paymentRecords';

function ChoicePicker({kind,api,choose}: {kind:'package' | 'staff';api:TeamApi;choose:(id:string,label:string)=>void}) {
  const [search,setSearch] = useState(''),[page,setPage] = useState(1),[retry,setRetry] = useState(0);
  const key = JSON.stringify([kind,search,page,retry]);
  const [response,setResponse] = useState<{key:string;items?:{id:number;label:string}[];count?:number;pages?:number;error?:string}>();
  useEffect(()=>{
    let live = true;
    const timer = setTimeout(()=>{
      void (kind === 'package' ? api.packages(search,page).then(data=>({...data,items:data.items.map(row=>({id:row.id,label:row.name}))})) : api.reportAccounts(search,page).then(data=>({...data,items:data.items.map(row=>({id:row.id,label:row.username}))})))
        .then(data=>{if(live && api.active()) setResponse({key,...data});}).catch(error=>{if(live && api.active()) setResponse({key,error:teamError(error)});});
    },200);
    return ()=>{live=false;clearTimeout(timer);};
  },[api,key,kind,page,search]);
  const current = response?.key === key ? response : undefined;
  return <div className="space-y-3"><label>Cari {kind === 'package' ? 'paket' : 'petugas'}<input className="mt-1 w-full rounded border p-2" type="search" value={search} onChange={event=>{setSearch(event.target.value);setPage(1);}}/></label>
    {!current ? <p role="status">Memuat pilihan…</p> : current.error ? <TeamError message={current.error} retry={()=>setRetry(n=>n+1)}/> : <>
      <ul className="max-h-64 overflow-y-auto">{current.items!.map(row=><li key={row.id}><Button className="h-auto min-h-11 w-full justify-start whitespace-normal text-left" variant="ghost" onClick={()=>choose(String(row.id),row.label)}>{row.label}</Button></li>)}</ul>
      {!current.items!.length && <p>Tidak ada pilihan sesuai pencarian.</p>}
      <TeamPagination page={page} pages={current.pages!} count={current.count!} loading={false} onChange={setPage}/>
    </>}
  </div>;
}
export function FinanceFiltersForm({filters,apply,api,role}: {filters:PaymentFilters;apply:(filters:PaymentFilters)=>void;api:TeamApi;role:TeamRole}) {
  const [draft,setDraft] = useState(filters),[picker,setPicker] = useState<'package' | 'staff' | null>(null),[error,setError] = useState('');
  const [names,setNames] = useState<Record<string,string>>({});
  const change = (key:keyof PaymentFilters,value:string) => setDraft({...draft,[key]:value});
  const control = 'mt-1 min-h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm';
  const selects = [
    ['source','Sumber',[['','Semua sumber'],['invoice','Tagihan'],['payment','Pembayaran'],['field_1','Lapangan 1'],['field_2','Lapangan 2']]],
    ['currency','Mata uang transaksi',[['','Semua mata uang'],['SAR','SAR'],['IDR','IDR'],['unresolved','Belum terverifikasi']]],
    ['invoice_status','Status invoice',[['','Semua status invoice'],['pending','Belum dibayar'],['dp_paid','DP terbayar'],['fully_paid','Lunas'],['cancelled','Dibatalkan'],['refunded','Refund']]],
    ['transaction_status','Status transaksi',[['','Semua status transaksi'],['pending','Menunggu'],['success','Berhasil'],['failed','Gagal'],['expired','Kedaluwarsa'],['cancelled','Dibatalkan'],['refunded','Refund'],['recorded','Tercatat']]],
  ] as const;
  return <form className="space-y-4" onSubmit={event=>{event.preventDefault();try {paymentRecordsQuery(draft,role);setError('');apply({...draft,page:1});}catch(failure){setError(teamError(failure));}}}>
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      {(['date_from','date_to'] as const).map((key,index)=><label key={key} className="min-w-0 text-sm">{index ? 'Tanggal akhir' : 'Tanggal mulai'}<input type="date" className={control} value={draft[key] || ''} onChange={event=>change(key,event.target.value)}/></label>)}
      {(['package',...(role === 'admin' ? ['staff'] as const : [])] as const).map(kind=>{const key = kind === 'package' ? 'package_id' : 'staff_id',label = kind === 'package' ? 'paket' : 'petugas';return <div key={kind} className="min-w-0 text-sm"><p>{kind === 'package' ? 'Paket' : 'Petugas'}</p><div className="flex min-w-0 gap-1"><Button type="button" variant="outline" className="h-auto min-h-11 min-w-0 flex-1 justify-start whitespace-normal text-left" onClick={()=>setPicker(kind)}>{draft[key] ? names[`${kind}:${draft[key]}`] || `${label} #${draft[key]}` : `Pilih ${label}`}</Button>{draft[key] && <Button type="button" variant="ghost" aria-label={`Hapus filter ${label}`} onClick={()=>change(key,'')}>Hapus</Button>}</div></div>;})}
      {selects.map(([key,label,options])=><label key={key} className="min-w-0 text-sm">{label}<select aria-label={label} className={control} value={draft[key] || ''} onChange={event=>change(key,event.target.value)}>{options.map(([value,name])=><option value={value} key={value}>{name}</option>)}</select></label>)}
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2"><Button type="submit">Terapkan filter</Button><Button type="button" variant="outline" onClick={()=>{setDraft({page:1});setError('');apply({page:1});}}>Reset filter</Button></div>
    <Dialog open={!!picker} onOpenChange={open=>{if(!open)setPicker(null);}}><DialogContent className="admin-theme max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>Pilih {picker === 'package' ? 'paket' : 'petugas'}</DialogTitle><DialogDescription>Telusuri pilihan sesuai akses akun.</DialogDescription></DialogHeader>{picker && <ChoicePicker key={picker} kind={picker} api={api} choose={(id,label)=>{change(picker === 'package' ? 'package_id' : 'staff_id',id);setNames({...names,[`${picker}:${id}`]:label});setPicker(null);}}/>}</DialogContent></Dialog>
  </form>;
}

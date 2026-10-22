import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { TeamError, TeamPagination } from '../team-notes/teamUi';
import { teamError } from '../team-notes/teamData';
import type { TeamApi } from '../team-notes/teamApi';
import { financeQuery, type FinanceFilters } from './financeTransactions';
export const financeFilterKeys = ['date_from', 'date_to', 'package_id', 'staff_id', 'source', 'currency'] as const;
function ChoicePicker({ kind, api, choose }: {
    kind: 'package' | 'staff';
    api: TeamApi;
    choose: (id: string, label: string) => void;
}) {
    const [search, setSearch] = useState(''), [page, setPage] = useState(1), [retry, setRetry] = useState(0);
    const key = JSON.stringify([kind, search, page, retry]);
    const [response, setResponse] = useState<{
        key: string;
        data?: {
            items: {
                id: number;
                label: string;
            }[];
            count: number;
            pages: number;
        };
        error?: string;
    }>();
    useEffect(() => {
        let live = true;
        const timer = setTimeout(() => {
            void (kind === 'package' ? api.packages(search, page).then(data => ({ ...data, items: data.items.map(row => ({ id: row.id, label: row.name })) }))
                : api.reportAccounts(search, page).then(data => ({ ...data, items: data.items.map(row => ({ id: row.id, label: row.username })) })))
                .then(data => { if (live && api.active())
                setResponse({ key, data }); }).catch(error => { if (live && api.active())
                setResponse({ key, error: teamError(error) }); });
        }, 200);
        return () => { live = false; clearTimeout(timer); };
    }, [api, key, kind, page, search]);
    const current = response?.key === key ? response : undefined;
    return <div className="space-y-3"><label className="block text-sm" htmlFor="finance-choice-search">Cari {kind === 'package' ? 'paket' : 'petugas'}</label>
    <input id="finance-choice-search" className="min-h-11 w-full rounded-lg border border-input px-3" type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }}/>
    {!current ? <p role="status">Memuat pilihan…</p> : current.error ? <TeamError message={current.error} retry={() => setRetry(value => value + 1)}/> : <>
      <ul className="max-h-64 overflow-y-auto">{current.data!.items.map(row => <li key={row.id}><Button className="h-auto min-h-11 w-full justify-start whitespace-normal text-left" variant="ghost" onClick={() => choose(String(row.id), row.label)}>{row.label}</Button></li>)}</ul>
      {!current.data!.items.length && <p>Tidak ada pilihan sesuai pencarian.</p>}
      <TeamPagination page={page} pages={current.data!.pages} count={current.data!.count} loading={false} onChange={setPage}/>
    </>}
  </div>;
}
export function FinanceFiltersForm({ filters, apply, api }: {
    filters: FinanceFilters;
    apply: (filters: FinanceFilters) => void;
    api: TeamApi;
}) {
    const [draft, setDraft] = useState(filters), [picker, setPicker] = useState<'package' | 'staff' | null>(null), [error, setError] = useState('');
    const [names, setNames] = useState<Record<string, string>>({}), [applied, setApplied] = useState(JSON.stringify(filters));
    if (applied !== JSON.stringify(filters)) {
        setApplied(JSON.stringify(filters));
        setDraft(filters);
        setError('');
    }
    const change = (key: keyof FinanceFilters, value: string) => setDraft({ ...draft, [key]: value });
    const control = 'min-h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm';
    return <section aria-label="Filter transaksi" className="admin-panel min-w-0 p-4"><form className="space-y-3" onSubmit={event => { event.preventDefault(); try {
        financeQuery(draft);
        setError('');
        apply({ ...draft, page: 1 });
    }
    catch (failure) {
        setError(teamError(failure));
    } }}>
    <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {(['date_from', 'date_to'] as const).map((key, index) => <label className="min-w-0 space-y-1 text-sm" key={key}><span>{index ? 'Tanggal akhir' : 'Tanggal mulai'}</span><input type="date" className={control} value={draft[key] || ''} onChange={event => change(key, event.target.value)}/></label>)}
      {(['package', 'staff'] as const).map(kind => { const key = kind === 'package' ? 'package_id' : 'staff_id', label = kind === 'package' ? 'paket' : 'petugas'; return <div className="min-w-0 space-y-1 text-sm" key={kind}><p>{kind === 'package' ? 'Paket' : 'Petugas'}</p><div className="flex min-w-0 gap-1"><Button type="button" variant="outline" className="h-auto min-h-11 min-w-0 flex-1 justify-start whitespace-normal text-left" onClick={() => setPicker(kind)}>{draft[key] ? names[`${kind}:${draft[key]}`] || `${label} #${draft[key]}` : `Pilih ${label}`}</Button>{draft[key] && <Button type="button" variant="ghost" aria-label={`Hapus filter ${label}`} onClick={() => change(key, '')}>Hapus</Button>}</div></div>; })}
      <div className="min-w-0 space-y-1 text-sm"><label htmlFor="finance-source">Sumber transaksi</label><select id="finance-source" className={control} value={draft.source || ''} onChange={event => change('source', event.target.value)}><option value="">Semua sumber</option><option value="field_1">Lapangan 1</option><option value="field_2">Lapangan 2</option><option value="payment">Payment</option></select></div>
      <div className="min-w-0 space-y-1 text-sm"><label htmlFor="finance-currency">Mata uang transaksi</label><select id="finance-currency" className={control} value={draft.currency || ''} onChange={event => change('currency', event.target.value)}><option value="">SAR dan IDR terpisah</option><option>SAR</option><option>IDR</option></select></div>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2"><Button type="submit" className="min-h-11">Terapkan filter</Button><Button type="button" variant="outline" className="min-h-11" onClick={() => { setDraft({ page: 1 }); setError(''); apply({ page: 1 }); }}>Reset filter</Button></div>
  </form><Dialog open={!!picker} onOpenChange={open => { if (!open)
        setPicker(null); }}><DialogContent className="admin-theme max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>Pilih {picker === 'package' ? 'paket' : 'petugas'}</DialogTitle><DialogDescription>Telusuri pilihan sesuai akses akun.</DialogDescription></DialogHeader>{picker && <ChoicePicker key={picker} kind={picker} api={api} choose={(id, label) => { change(picker === 'package' ? 'package_id' : 'staff_id', id); setNames({ ...names, [`${picker}:${id}`]: label }); setPicker(null); }}/>}</DialogContent></Dialog>
  </section>;
}

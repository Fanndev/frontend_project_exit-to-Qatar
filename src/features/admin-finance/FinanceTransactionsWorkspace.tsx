import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MyTable } from '../../components/MyTable';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import type { ColumnConfig } from '../../types/table';
import { useAuthStore } from '../../stores/authStore';
import { createTeamApi } from '../team-notes/teamApi';
import { reportAmount } from '../team-notes/reportAmount';
import { reportDate, teamError, type Page } from '../team-notes/teamData';
import { TeamError, TeamPagination } from '../team-notes/teamUi';
import { createFinanceApi, financeQuery, type FinanceFilters, type FinanceRow, type FinanceSummary } from './financeTransactions';
import { FinanceFiltersForm, financeFilterKeys } from './FinanceFilters';
import type { FieldCashScope } from '../team-notes/report-editor/fieldPaymentData';
const sourceLabels = { field_1: 'Lapangan 1', field_2: 'Lapangan 2', payment: 'Payment' };
const kindLabels: Record<string, string> = { operational_funding: 'Dana operasional masuk', operational_return: 'Pengembalian dana operasional', operational_expense: 'Pengeluaran operasional', full: 'Pembayaran penuh', dp: 'DP', installment: 'Cicilan', refund: 'Refund' };
const money = (value: string, currency: FinanceRow['currency']) => `${reportAmount(value)} ${currency || '(Mata uang belum terverifikasi)'}`;
function Sources({ row }: {
    row: FinanceRow;
}) {
    return <div className="flex flex-col items-start gap-1 text-sm">
    {row.origin_reports.map(origin => <Link key={origin.id} className="inline-flex min-h-11 items-center underline" aria-label={`Laporan asal ${origin.id}`} to={`/admin/reports?view=team&tab=notes&report=${encodeURIComponent(origin.id)}`}>{sourceLabels[origin.report_type]} · Laporan {reportDate(origin.report_date)}{origin.staff?.name ? ` · ${origin.staff.name}` : ''}</Link>)}
    {row.invoice_id && <Link className="inline-flex min-h-11 items-center underline" to={`/admin/invoices/${row.invoice_id}`}>Invoice #{row.invoice_id}</Link>}
    {row.payment_history_id && <Link className="inline-flex min-h-11 items-center underline" to={`/admin/payments?invoice=${row.invoice_id}&payment=${row.payment_history_id}`}>Payment #{row.payment_history_id}</Link>}
    {!row.origin_reports.length && !row.invoice_id && <p>Sumber tidak tersedia.</p>}
  </div>;
}
function Inclusion({ row }: {
    row: FinanceRow;
}) { return <div className="space-y-1 text-sm"><p>{row.status}</p><p className={row.inclusion_status === 'included' ? 'text-emerald-700' : 'text-amber-800'}>{row.inclusion_status}</p>{row.exclusion_reasons.map(reason => <p className="[overflow-wrap:anywhere]" key={reason}>{reason}</p>)}</div>; }
type Response<T> = {
    key: string;
    data?: T;
    error?: string;
};
export function FinanceTransactionsWorkspace({ token }: {
    token: string;
}) {
    const [params, setParams] = useSearchParams();
    const life = useRef(new AbortController());
    useEffect(() => { life.current = new AbortController(); return () => life.current.abort(); }, []);
    const api = useMemo(() => createFinanceApi(token, 'admin', () => life.current.signal), [token]);
    const choices = useMemo(() => createTeamApi(token, 'admin', () => life.current.signal), [token]);
    const filters: FinanceFilters = { page: Number(params.get('page') || 1) };
    for (const key of financeFilterKeys) {
        const value = params.get(key);
        if (value)
            filters[key] = value;
    }
    const filterKey = JSON.stringify(filters), { page: _, ...aggregate } = filters, summaryKey = JSON.stringify(aggregate);
    let filterError = '';
    try {
        financeQuery(filters);
    }
    catch (error) {
        filterError = teamError(error);
    }
    const [retry, setRetry] = useState(0), [detailRetry, setDetailRetry] = useState(0);
    const listKey = `${filterKey}:${retry}`, totalKey = `${summaryKey}:${retry}`;
    const [rows, setRows] = useState<Response<Page<FinanceRow>>>(), [totals, setTotals] = useState<Response<FinanceSummary>>();
    const [detail, setDetail] = useState<Response<FinanceRow>>(), [cash, setCash] = useState<Response<FieldCashScope>>();
    const selected = params.get('transaction') || '', detailKey = `${selected}:${detailRetry}`;
    const asOf = filters.date_to || new Date().toISOString().slice(0, 10), cashKey = `${filters.package_id}:${filters.staff_id}:${asOf}:${retry}`;
    useEffect(() => {
        if (filterError)
            return;
        let live = true;
        void api.list(JSON.parse(filterKey)).then(data => { if (live && api.active())
            setRows({ key: listKey, data }); }).catch(error => { if (live && api.active())
            setRows({ key: listKey, error: teamError(error) }); });
        return () => { live = false; };
    }, [api, listKey, filterKey, filterError]);
    useEffect(() => {
        if (filterError)
            return;
        let live = true;
        void api.summary({ page: 1, ...JSON.parse(summaryKey) }).then(data => { if (live && api.active())
            setTotals({ key: totalKey, data }); }).catch(error => { if (live && api.active())
            setTotals({ key: totalKey, error: teamError(error) }); });
        return () => { live = false; };
    }, [api, summaryKey, totalKey, filterError]);
    useEffect(() => {
        if (!selected) {
            setDetail(undefined);
            return;
        }
        let live = true;
        void api.detail(selected).then(data => { if (live && api.active())
            setDetail({ key: detailKey, data }); }).catch(error => { if (live && api.active())
            setDetail({ key: detailKey, error: teamError(error) }); });
        return () => { live = false; };
    }, [api, selected, detailKey]);
    useEffect(() => {
        if (filterError || !filters.package_id || !filters.staff_id)
            return;
        let live = true;
        void api.cashBalance(Number(filters.package_id), Number(filters.staff_id), asOf).then(data => { if (live && api.active())
            setCash({ key: cashKey, data }); }).catch(error => { if (live && api.active())
            setCash({ key: cashKey, error: teamError(error) }); });
        return () => { live = false; };
    }, [api, cashKey, filters.package_id, filters.staff_id, asOf, filterError]);
    const current = rows?.key === listKey ? rows : undefined, summary = totals?.key === totalKey ? totals : undefined, opened = detail?.key === detailKey ? detail : undefined, currentCash = cash?.key === cashKey ? cash : undefined;
    const apply = (next: FinanceFilters) => { const target = new URLSearchParams(); for (const key of financeFilterKeys)
        if (next[key])
            target.set(key, next[key]!); if (next.page > 1)
        target.set('page', String(next.page)); setParams(target); };
    const originFocus = useRef<HTMLElement | null>(null);
    const openDetail = (row: FinanceRow) => { setDetail(undefined); originFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; const next = new URLSearchParams(params); next.set('transaction', row.identity); setParams(next); };
    const closeDetail = () => { setDetail(undefined); const next = new URLSearchParams(params); next.delete('transaction'); setParams(next); };
    const [exportState, setExportState] = useState<{
        key: string;
        busy?: boolean;
        message?: string;
        error?: string;
    }>();
    const exporting = useRef(false), latestScope = useRef(summaryKey);
    latestScope.current = summaryKey;
    const mounted = useRef(false);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
    const download = async () => {
        if (exporting.current || filterError)
            return;
        exporting.current = true;
        const key = summaryKey;
        setExportState({ key, busy: true });
        try {
            const file = await api.export(filters);
            if (!mounted.current || !api.active() || latestScope.current !== key)
                return;
            const url = URL.createObjectURL(file.blob), anchor = Object.assign(document.createElement('a'), { href: url, download: file.filename });
            document.body.append(anchor);
            anchor.click();
            anchor.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            setExportState({ key, message: 'Excel transaksi disiapkan untuk seluruh hasil filter.' });
        }
        catch (error) {
            if (mounted.current && api.active() && latestScope.current === key)
                setExportState({ key, error: teamError(error) });
        }
        finally {
            exporting.current = false;
            if (mounted.current)
                setExportState(value => value?.busy ? undefined : value);
        }
    };
    const columns: ColumnConfig<FinanceRow & {
        id: string;
    }>[] = [
        { key: 'occurred_on', label: 'Tanggal', render: row => <time dateTime={row.occurred_on}>{reportDate(row.occurred_on)}</time> },
        { key: 'source', label: 'Sumber / jenis', render: row => <div className="space-y-1"><p className="font-semibold">{sourceLabels[row.source]}</p><p>{kindLabels[row.kind] || row.kind}</p></div> },
        { key: 'description', label: 'Keterangan', render: row => <span className="[overflow-wrap:anywhere]">{row.description || 'Tanpa keterangan'}</span> },
        { key: 'staff', label: 'Petugas', render: row => row.staff?.name || 'Tidak tercatat' },
        { key: 'package', label: 'Paket', render: row => row.package?.name || 'Tidak tercatat' },
        { key: 'amount', label: 'Masuk / keluar', render: row => <div className="space-y-1"><p>{row.direction === 'in' ? 'Masuk' : 'Keluar'}</p><p className="font-semibold">{money(row.amount, row.currency)}</p></div> },
        { key: 'status', label: 'Status / rekap', render: row => <Inclusion row={row}/> },
        { key: 'origin_reports', label: 'Sumber asal', render: row => <Sources row={row}/> },
        { key: 'actions', label: 'Detail', render: row => <Button type="button" variant="outline" className="min-h-11" aria-label={`Detail transaksi ${row.description || row.identity}`} onClick={() => openDetail(row)}>Detail</Button> }
    ];
    const measures = [['payment_receipts', 'Penerimaan pembayaran'], ['payment_refunds', 'Refund pembayaran'], ['operational_expenses', 'Pengeluaran operasional'], ['internal_transfer_in', 'Dana operasional masuk'], ['internal_transfer_out', 'Dana operasional kembali'], ['net_flow', 'Arus bersih transaksi']] as const;
    return <main className="mx-auto min-w-0 space-y-5 px-1 py-6 sm:px-0" data-testid="finance-workspace">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">Keuangan</h1><p className="mt-1 text-sm text-muted-foreground">Transaksi Lapangan 1, Lapangan 2, dan payment beserta sumber aslinya.</p></div><Button variant="outline" className="min-h-11" onClick={() => setRetry(value => value + 1)}>Muat ulang keuangan</Button></div>
    <FinanceFiltersForm filters={filters} apply={apply} api={choices}/>
    {filterError ? <TeamError message={filterError} retry={() => apply({ page: 1 })} label="Reset filter"/> : <>
      {!summary ? <p role="status">Memuat ringkasan keuangan…</p> : summary.error ? <TeamError message={summary.error} retry={() => setRetry(value => value + 1)}/> : <>
        <div className="grid gap-4 lg:grid-cols-2">{(['SAR', 'IDR'] as const).map(currency => <section key={currency} aria-label={`Ringkasan ${currency}`} className="admin-panel min-w-0 space-y-3 p-4"><h2 className="font-semibold">Ringkasan {currency}</h2><dl className="grid gap-3 sm:grid-cols-2">{measures.map(([key, label]) => <div className="min-w-0" key={key}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 font-semibold [overflow-wrap:anywhere]">{money(summary.data!.by_currency[currency][key], currency)}</dd></div>)}</dl></section>)}</div>
        <section aria-label="Cakupan ringkasan" className="admin-panel space-y-1 p-4 text-sm"><p>Cakupan: {summary.data!.coverage.status}. Total berasal dari seluruh hasil filter, bukan hanya halaman ini.</p><p>{summary.data!.coverage.unresolved_transactions_count} transaksi belum lengkap.</p><p>{summary.data!.coverage.legacy_reports_excluded_count} laporan lama belum memiliki rincian transaksi; tidak masuk rekap transaksi.</p><p>Pending, excluded, dan unresolved tidak menjadi penerimaan terkonfirmasi. Dana operasional dicatat terpisah. Arus bersih transaksi bukan saldo kas atau profit perusahaan.</p></section>
      </>}
      <section aria-label="Saldo kas petugas" className="admin-panel space-y-2 p-4 text-sm"><h2 className="font-semibold">Saldo kas petugas</h2>{!filters.package_id || !filters.staff_id ? <p>Pilih paket dan petugas untuk melihat saldo kas.</p> : !currentCash ? <p role="status">Memuat saldo kas…</p> : currentCash.error ? <TeamError message={currentCash.error} retry={() => setRetry(value => value + 1)}/> : <><p>Saldo sampai {reportDate(asOf)}, termasuk transaksi sebelum awal periode filter.</p><div className="grid gap-3 sm:grid-cols-2">{(['SAR', 'IDR'] as const).map(currency => { const value = currentCash.data!.by_currency[currency]; return <div key={currency}><p>{currency}: {value.amount === null ? 'Belum dapat dihitung' : money(value.amount, currency)}</p><p>{value.status}</p>{value.reasons.map(reason => <p key={reason}>{reason}</p>)}</div>; })}</div></>}</section>
      <div className="flex flex-wrap items-center gap-3"><Button type="button" className="min-h-11" variant="outline" disabled={!!exportState?.busy || !current?.data?.count} onClick={() => void download()}>Unduh Excel transaksi</Button>{exportState?.key === summaryKey && (exportState.error ? <p role="alert" className="text-sm text-destructive">{exportState.error}</p> : exportState.message && <p role="status" className="text-sm">{exportState.message}</p>)}</div>
      {!current ? <p role="status">Memuat transaksi…</p> : current.error ? <TeamError message={current.error} retry={() => setRetry(value => value + 1)}/> : !current.data!.items.length ? <p className="admin-panel p-5">Tidak ada transaksi sesuai filter.</p> : <MyTable columns={columns} data={current.data!.items.map(row => ({ ...row, id: row.identity }))} showAddButton={false} showSelection={false}/>}
      {current?.data && <TeamPagination page={filters.page} pages={current.data.pages} count={current.data.count} loading={false} onChange={page => apply({ ...filters, page })}/>}
    </>}
    <Dialog open={!!selected} onOpenChange={open => { if (!open)
        closeDetail(); }}><DialogContent className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-xl" onCloseAutoFocus={event => { if (originFocus.current?.isConnected) {
        event.preventDefault();
        originFocus.current.focus();
    } }}><DialogHeader><DialogTitle>Detail transaksi keuangan</DialogTitle><DialogDescription>Sumber transaksi tersimpan sesuai akses akun.</DialogDescription></DialogHeader>
      {!opened ? <p role="status">Memuat detail transaksi…</p> : opened.error ? <TeamError message={opened.error} retry={() => setDetailRetry(value => value + 1)}/> : <div className="min-w-0 space-y-3 text-sm [overflow-wrap:anywhere]"><p className="font-mono">{opened.data!.identity}</p><p>{sourceLabels[opened.data!.source]} · {kindLabels[opened.data!.kind] || opened.data!.kind}</p><p>{opened.data!.description || 'Tanpa keterangan'}</p><p>{reportDate(opened.data!.occurred_on)} · {opened.data!.direction === 'in' ? 'Masuk' : 'Keluar'} {money(opened.data!.amount, opened.data!.currency)}</p><p>{opened.data!.staff?.name || 'Petugas tidak tercatat'} · {opened.data!.package?.name || 'Paket tidak tercatat'}</p><Inclusion row={opened.data!}/><Sources row={opened.data!}/></div>}
    </DialogContent></Dialog>
  </main>;
}

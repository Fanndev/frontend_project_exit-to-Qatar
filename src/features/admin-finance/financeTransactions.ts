import api from '../../services/axios';
import { useAuthStore } from '../../stores/authStore';
import { readData, readPage, validDate, type TeamRole } from '../team-notes/teamData';
import { readReportDownload, reportDownloadError } from '../team-notes/reportDownloads';
import { readFieldCashScope } from '../team-notes/report-editor/fieldPaymentData';
export type FinanceFilters = {
    page: number;
    date_from?: string;
    date_to?: string;
    package_id?: string;
    staff_id?: string;
    source?: string;
    currency?: string;
};
export type FinanceRow = {
    identity: string;
    source: 'field_1' | 'field_2' | 'payment';
    kind: string;
    direction: 'in' | 'out';
    occurred_on: string;
    description: string;
    amount: string;
    currency: 'SAR' | 'IDR' | null;
    status: string;
    inclusion_status: 'included' | 'pending' | 'excluded' | 'unresolved';
    exclusion_reasons: string[];
    staff: {
        id: number | null;
        name: string | null;
    } | null;
    package: {
        id: number;
        name: string;
    } | null;
    origin_reports: {
        id: string;
        report_type: 'field_1' | 'field_2';
        report_date: string;
        staff?: FinanceRow['staff'];
        package?: FinanceRow['package'];
    }[];
    invoice_id: number | null;
    payment_history_id: number | null;
};
const sourceKinds = ['field_1', 'field_2', 'payment'];
const record = (value: unknown): Record<string, unknown> => {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new Error('Data keuangan tidak lengkap.');
    return value as Record<string, unknown>;
};
function text(value: unknown): string { if (typeof value !== 'string')
    throw new Error('Teks keuangan tidak valid.'); return value; }
function id(value: unknown): number {
    if (!Number.isSafeInteger(value) || Number(value) < 1)
        throw new Error('Identitas keuangan tidak valid.');
    return value as number;
}
function count(value: unknown): number { if (!Number.isSafeInteger(value) || Number(value) < 0)
    throw new Error('Cakupan keuangan tidak valid.'); return value as number; }
function date(value: unknown): string { const result = text(value); if (!validDate(result))
    throw new Error('Tanggal keuangan tidak valid.'); return result; }
function amount(value: unknown): string { const result = text(value); if (!/^-?\d+(?:\.\d{1,2})?$/.test(result))
    throw new Error('Nominal keuangan tidak valid.'); return result; }
function strings(value: unknown): string[] { if (!Array.isArray(value))
    throw new Error('Alasan keuangan tidak lengkap.'); return value.map(text); }
function staff(value: unknown): FinanceRow['staff'] { if (value === null)
    return null; const row = record(value); return { id: row.id === null ? null : id(row.id), name: row.name === null ? null : text(row.name) }; }
function pkg(value: unknown): FinanceRow['package'] { if (value === null)
    return null; const row = record(value); return { id: id(row.id), name: text(row.name) }; }
export function readFinanceRow(value: unknown): FinanceRow {
    const row = record(value), source = text(row.source), identity = text(row.identity), direction = text(row.direction), inclusion = text(row.inclusion_status);
    if (!sourceKinds.includes(source) || !['in', 'out'].includes(direction) || !['included', 'pending', 'excluded', 'unresolved'].includes(inclusion)
        || (row.currency !== null && row.currency !== 'SAR' && row.currency !== 'IDR') || !Array.isArray(row.origin_reports))
        throw new Error('Transaksi keuangan tidak valid.');
    const paymentId = row.payment_history_id === null ? null : id(row.payment_history_id), invoiceId = row.invoice_id === null ? null : id(row.invoice_id);
    if (source === 'payment' ? !paymentId || !invoiceId || identity !== `payment:${paymentId}` : !/^field:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identity) || paymentId !== null || invoiceId !== null)
        throw new Error('Identitas sumber transaksi tidak sesuai.');
    return { identity, source: source as FinanceRow['source'], kind: text(row.kind), direction: direction as FinanceRow['direction'], occurred_on: date(row.occurred_on), description: text(row.description), amount: amount(row.amount), currency: row.currency as FinanceRow['currency'], status: text(row.status), inclusion_status: inclusion as FinanceRow['inclusion_status'], exclusion_reasons: strings(row.exclusion_reasons), staff: staff(row.staff), package: pkg(row.package), origin_reports: row.origin_reports.map(value => {
            const origin = record(value), type = text(origin.report_type);
            if (!['field_1', 'field_2'].includes(type))
                throw new Error('Laporan asal tidak valid.');
            return { id: text(origin.id), report_type: type as 'field_1' | 'field_2', report_date: date(origin.report_date), ...('staff' in origin ? { staff: staff(origin.staff) } : {}), ...('package' in origin ? { package: pkg(origin.package) } : {}) };
        }), invoice_id: invoiceId, payment_history_id: paymentId };
}
const totalFields = ['payment_receipts', 'payment_refunds', 'operational_expenses', 'internal_transfer_in', 'internal_transfer_out', 'net_flow'] as const;
export function readFinanceSummary(value: unknown) {
    const data = record(readData(value)), currencies = record(data.by_currency), coverage = record(data.coverage);
    if (data.date_basis !== 'occurred_on' || data.payment_timezone !== 'UTC' || !['complete', 'partial'].includes(String(coverage.status)))
        throw new Error('Cakupan ringkasan keuangan tidak valid.');
    const totals = (currency: string) => { const row = record(currencies[currency]); return Object.fromEntries(totalFields.map(key => [key, amount(row[key])])) as Record<typeof totalFields[number], string>; };
    return { date_basis: 'occurred_on', payment_timezone: 'UTC', by_currency: { SAR: totals('SAR'), IDR: totals('IDR') }, coverage: { status: coverage.status as 'complete' | 'partial', unresolved_transactions_count: count(coverage.unresolved_transactions_count), legacy_reports_excluded_count: count(coverage.legacy_reports_excluded_count) } };
}
export type FinanceSummary = ReturnType<typeof readFinanceSummary>;
export function financeQuery(filters: FinanceFilters): Record<string, string | number> {
    const result: Record<string, string | number> = { page: id(filters.page), page_size: 25 };
    for (const key of ['date_from', 'date_to'] as const)
        if (filters[key])
            result[key] = date(filters[key]);
    if (filters.date_from && filters.date_to && filters.date_from > filters.date_to)
        throw new Error('Tanggal akhir tidak boleh sebelum tanggal awal.');
    for (const key of ['package_id', 'staff_id'] as const)
        if (filters[key]) {
            if (!/^[1-9]\d*$/.test(filters[key]!))
                throw new Error('Filter identitas tidak valid.');
            result[key] = id(Number(filters[key]));
        }
    if (filters.source) {
        if (!sourceKinds.includes(filters.source))
            throw new Error('Sumber transaksi tidak valid.');
        result.source = filters.source;
    }
    if (filters.currency) {
        if (!['SAR', 'IDR'].includes(filters.currency))
            throw new Error('Mata uang tidak valid.');
        result.currency = filters.currency;
    }
    return result;
}
export function createFinanceApi(token: string, role: TeamRole, signal: AbortSignal | (() => AbortSignal)) {
    const userId = useAuthStore.getState().userId;
    const currentSignal = () => typeof signal === 'function' ? signal() : signal;
    const active = () => !currentSignal().aborted && role === 'admin' && useAuthStore.getState().accessToken === token && useAuthStore.getState().role === role && useAuthStore.getState().userId === userId;
    const base = '/v1/admin/reports/finance-transactions/';
    async function request(url: string, params: Record<string, string | number> = {}, binary = false) {
        if (!active())
            throw new Error('Sesi berubah atau akses Keuangan ditolak.');
        const capturedSignal = currentSignal();
        const response = await api.request({ method: 'get', url, params, signal: capturedSignal, headers: { Authorization: `Bearer ${token}` }, ...(binary ? { responseType: 'blob' as const } : {}) });
        if (capturedSignal.aborted || !active())
            throw new Error('Sesi berubah. Data keuangan dibatalkan.');
        return response;
    }
    const aggregate = (filters: FinanceFilters) => { const params = financeQuery(filters); delete params.page; delete params.page_size; return params; };
    return { active,
        list: async (filters: FinanceFilters) => readPage((await request(base, financeQuery(filters))).data, readFinanceRow),
        summary: async (filters: FinanceFilters) => readFinanceSummary((await request(base + 'summary/', aggregate(filters))).data),
        detail: async (identity: string) => {
            if (!/^(field:[0-9a-f-]{36}|payment:[1-9]\d*)$/i.test(identity))
                throw new Error('Identitas transaksi tidak valid.');
            const row = readFinanceRow(readData((await request(base + identity + '/')).data));
            if (row.identity !== identity)
                throw new Error('Sumber transaksi tidak sesuai permintaan.');
            return row;
        },
        cashBalance: async (packageId: number, staffId: number, asOf: string) => {
            const data = readData((await request(base + 'cash-balance/', { package_id: id(packageId), staff_id: id(staffId), as_of: date(asOf) })).data);
            if (record(data).staff_id !== staffId)
                throw new Error('Saldo kas tidak sesuai petugas.');
            return readFieldCashScope(data, packageId, asOf);
        },
        export: async (filters: FinanceFilters) => {
            try {
                const file = await readReportDownload(await request(base + 'export/', { ...aggregate(filters), file_type: 'xlsx' }, true), 'xlsx');
                if (!active())
                    throw new Error('Sesi berubah. Unduhan dibatalkan.');
                return file;
            }
            catch (error) {
                throw new Error(await reportDownloadError(error));
            }
        }
    };
}
export type FinanceApi = ReturnType<typeof createFinanceApi>;

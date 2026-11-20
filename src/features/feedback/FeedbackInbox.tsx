import { useEffect, useMemo, useRef, useState } from 'react';
import MyTable from '../../components/MyTable';
import MyPagination from '../../components/MyPagination';
import type { ColumnConfig } from '../../types/table';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { useAuthStore } from '../../stores/authStore';
import { teamTime } from '../team-notes/teamData';
import { createFeedbackInternalApi, feedbackInternalError, type FeedbackInternalApi } from './feedbackInternalApi';
import { deliveryLabels, type FeedbackFilters, type FeedbackTab, type FeedbackPage, type FeedbackSummary, type Invitation, type FeedbackResponse, type PackageChoice } from './feedbackInternalData';
import { FeedbackDetail, type FeedbackSelection } from './FeedbackDetail';
import { trimFeedbackText } from './feedbackPublicData';
import {
  RefreshCw,
  Search,
  Filter,
  RotateCcw,
  Send,
  MessageSquare,
  CheckCircle2,
  Clock,
  Star,
  Eye,
  AlertCircle,
  FileCheck2,
  Calendar,
  Sparkles,
} from 'lucide-react';

const emptyFilters: FeedbackFilters = {
  search: '',
  service_type: '',
  package_id: '',
  date_from: '',
  date_to: '',
  reviewed: '',
  delivery_status: '',
};

export function FeedbackInbox() {
  const token = useAuthStore(state => state.accessToken);
  const role = useAuthStore(state => state.role);

  if (!token || (role !== 'staff' && role !== 'admin')) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-rose-200 text-rose-800">
        <p className="font-semibold text-sm">Akses pengelolaan pesan dan kesan ditolak.</p>
      </div>
    );
  }

  return <InboxContent key={`${token}:${role}`} token={token} role={role} />;
}

function InboxContent({ token, role }: { token: string; role: 'admin' | 'staff' }) {
  const api = useMemo(() => createFeedbackInternalApi(token, role), [token, role]);
  const originFocus = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  const restoreFocus = () => {
    const session = useAuthStore.getState();
    if (session.accessToken !== token || session.role !== role || document.querySelector('[role="dialog"]')) return;
    const target = originFocus.current?.isConnected
      ? originFocus.current
      : mainRef.current?.querySelector<HTMLElement>('button[data-tab-active="true"]');
    target?.focus();
  };

  const [tab, setTab] = useState<FeedbackTab>('invitations');
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState<FeedbackSelection | null>(null);
  const [packages, setPackages] = useState<PackageChoice[] | null>(null);
  const [packageError, setPackageError] = useState('');
  const [packageRetry, setPackageRetry] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void api
      .packages(controller.signal)
      .then(items => {
        if (api.active(controller.signal)) {
          setPackages(items);
          setPackageError('');
        }
      })
      .catch(error => {
        if (api.active(controller.signal)) {
          setPackageError(feedbackInternalError(error));
        }
      });
    return () => controller.abort();
  }, [api, packageRetry]);

  const switchTab = (next: FeedbackTab) => {
    setTab(next);
    setPage(1);
    setSelected(null);
    if (next === 'responses') {
      setDraft(current => ({ ...current, delivery_status: '' }));
      setFilters(current => ({ ...current, delivery_status: '' }));
    }
  };

  const choose = (name: keyof FeedbackFilters, value: string) => {
    setDraft(current => ({ ...current, [name]: value }));
    setFilters(current => ({ ...current, [name]: value }));
    setPage(1);
    setSelected(null);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setSelected(null);
    setVersion(v => v + 1);
    setPackageRetry(v => v + 1);
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const option = (name: keyof FeedbackFilters, label: string, options: [string, string][], disabled = false) => (
    <div className="space-y-1.5">
      <Label htmlFor={`filter-${name}`} className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
        {label}
      </Label>
      <Select
        value={draft[name] || 'all'}
        disabled={disabled}
        onValueChange={value => choose(name, value === 'all' ? '' : value)}
      >
        <SelectTrigger id={`filter-${name}`} className="min-h-11 w-full bg-slate-50/70 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([value, text]) => (
            <SelectItem key={value} value={value} className="text-xs sm:text-sm">
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <main ref={mainRef} aria-labelledby="feedback-page-title" className="space-y-6">
      {/* ── HEADER ── */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-[10px] font-bold uppercase tracking-widest">
            <Sparkles size={12} className="text-brand-primary" />
            <span>MODUL EVALUASI &amp; MASUKAN</span>
          </div>
          <h1 id="feedback-page-title" className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Pesan dan Kesan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
            Pantau undangan survei kepuasan jamaah, tinjau masukan operasional, dan catat evaluasi tindak lanjut internal.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-60"
          >
            <RefreshCw size={14} className={`text-brand-primary ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Menyegarkan...' : 'Segarkan Data'}</span>
          </button>
        </div>
      </header>

      {/* ── KPI METRICS CARDS ── */}
      <Summary key={JSON.stringify(filters) + tab + version} api={api} filters={filters} tab={tab} />

      {/* ── FILTER & SEARCH PANEL ── */}
      <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs space-y-4" aria-label="Filter feedback">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-slate-800">
            <Filter size={16} className="text-brand-primary" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Filter &amp; Pencarian Lanjutan</h3>
          </div>
          {Object.values(draft).some(Boolean) && (
            <span className="text-[11px] font-semibold text-brand-primary bg-brand-primary/5 px-2.5 py-0.5 rounded-full border border-brand-primary/10">
              Filter Aktif
            </span>
          )}
        </div>

        <form
          onSubmit={event => {
            event.preventDefault();
            setFilters({ ...draft, search: trimFeedbackText(draft.search ?? '') });
            setPage(1);
            setSelected(null);
          }}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {/* Search Input */}
          <div className="space-y-1.5">
            <Label htmlFor="feedback-search" className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Cari Undangan atau Respons
            </Label>
            <div className="relative">
              <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400 pointer-events-none">
                <Search size={16} />
              </span>
              <Input
                id="feedback-search"
                type="search"
                value={draft.search}
                onChange={event => setDraft(current => ({ ...current, search: event.target.value }))}
                className="min-h-11 pl-10 bg-slate-50/70 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium"
                placeholder="Nama jemaah, paket, atau ulasan..."
              />
            </div>
          </div>

          {/* Layanan */}
          {option('service_type', 'Jenis Layanan', [
            ['all', 'Semua Layanan'],
            ['full_package', 'Full Package (Bus & Visa)'],
            ['visa_only', 'Visa Umrah Only'],
          ])}

          {/* Paket */}
          {option(
            'package_id',
            'Paket / Keberangkatan',
            [
              ['all', packages ? 'Semua Paket' : packageError ? 'Pilihan paket belum tersedia' : 'Memuat paket...'],
              ...(packages ?? []).map(item => [String(item.id), item.name + (item.group ? ' · ' + item.group : '')] as [string, string]),
            ],
            !packages || packages.length === 0
          )}

          {/* Tanggal Mulai */}
          <div className="space-y-1.5">
            <Label htmlFor="feedback-date-from" className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Tanggal Mulai
            </Label>
            <Input
              id="feedback-date-from"
              type="date"
              value={draft.date_from}
              onChange={event => setDraft(current => ({ ...current, date_from: event.target.value }))}
              className="min-h-11 bg-slate-50/70 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium"
            />
          </div>

          {/* Tanggal Akhir */}
          <div className="space-y-1.5">
            <Label htmlFor="feedback-date-to" className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Tanggal Akhir
            </Label>
            <Input
              id="feedback-date-to"
              type="date"
              value={draft.date_to}
              onChange={event => setDraft(current => ({ ...current, date_to: event.target.value }))}
              className="min-h-11 bg-slate-50/70 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium"
            />
          </div>

          {/* Status Peninjauan */}
          {option('reviewed', 'Status Peninjauan', [
            ['all', 'Semua Status Peninjauan'],
            ['false', 'Belum Ditinjau'],
            ['true', 'Sudah Ditinjau'],
          ])}

          {/* Status Pengiriman (Hanya di tab Undangan) */}
          {tab === 'invitations' &&
            option('delivery_status', 'Status Pengiriman', [
              ['all', 'Semua Status Pengiriman'],
              ...Object.entries(deliveryLabels),
            ])}

          {/* Action Buttons */}
          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="submit"
                className="min-h-11 px-5 rounded-xl bg-brand-primary hover:bg-[#730031] text-white text-xs sm:text-sm font-bold shadow-2xs hover:shadow-xs transition-all cursor-pointer"
              >
                <Filter size={15} className="mr-1.5" />
                <span>Terapkan Filter</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 px-4 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 text-xs sm:text-sm font-bold transition-all cursor-pointer"
                onClick={() => {
                  setDraft(emptyFilters);
                  setFilters(emptyFilters);
                  setPage(1);
                  setSelected(null);
                }}
              >
                <RotateCcw size={14} className="mr-1.5 text-slate-400" />
                <span>Reset Filter</span>
              </Button>
            </div>

            <p className="text-[11px] text-slate-400 font-normal">
              Tanggal Undangan mengikuti waktu dibuat; tanggal Respons mengikuti waktu pengisian.
            </p>
          </div>
        </form>

        {packageError && (
          <div role="alert" className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
            <div className="flex items-center gap-2">
              <AlertCircle size={15} className="text-amber-600 shrink-0" />
              <span>Pilihan paket belum terhubung: {packageError}</span>
            </div>
            <button
              type="button"
              className="underline font-bold text-amber-900 cursor-pointer ml-3 shrink-0"
              onClick={() => {
                setPackageError('');
                setPackages(null);
                setPackageRetry(v => v + 1);
              }}
            >
              Muat Ulang
            </button>
          </div>
        )}
      </section>

      {/* ── TAB NAVIGATION & LIST ── */}
      <section className="space-y-4">
        {/* Custom Tab Switcher */}
        <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-200/80 pb-3">
          <div className="inline-flex p-1 bg-slate-100/90 border border-slate-200/60 rounded-xl gap-1">
            <button
              type="button"
              data-tab-active={tab === 'invitations'}
              onClick={() => switchTab('invitations')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                tab === 'invitations'
                  ? 'bg-brand-primary text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Send size={13} />
              <span>Undangan Feedback</span>
            </button>
            <button
              type="button"
              data-tab-active={tab === 'responses'}
              onClick={() => switchTab('responses')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                tab === 'responses'
                  ? 'bg-brand-primary text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <MessageSquare size={13} />
              <span>Respons &amp; Masukan</span>
            </button>
          </div>

          <span className="text-xs text-slate-400">
            {tab === 'invitations' ? 'Daftar pengiriman undangan ke jamaah' : 'Ulasan dan penilaian jamaah'}
          </span>
        </div>

        {/* Content List */}
        <FeedbackList
          key={JSON.stringify(filters) + tab + page + version}
          api={api}
          tab={tab}
          filters={filters}
          page={page}
          onPage={value => {
            setPage(value);
            setSelected(null);
          }}
          onOpen={id => {
            originFocus.current =
              document.activeElement instanceof HTMLElement && document.activeElement !== document.body
                ? document.activeElement
                : null;
            setSelected({ tab, id });
          }}
        />
      </section>

      {/* ── DETAIL MODAL ── */}
      {selected && (
        <FeedbackDetail
          key={`${selected.tab}:${selected.id}`}
          selection={selected}
          api={api}
          onClose={() => setSelected(null)}
          onRestoreFocus={restoreFocus}
          onUpdated={() => {
            setPage(1);
            setVersion(value => value + 1);
          }}
          onResponse={id => {
            switchTab('responses');
            setSelected({ tab: 'responses', id });
          }}
        />
      )}
    </main>
  );
}

function Summary({ api, filters, tab }: { api: FeedbackInternalApi; filters: FeedbackFilters; tab: FeedbackTab }) {
  const [data, setData] = useState<FeedbackSummary | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void api
      .summary(filters, tab, controller.signal)
      .then(value => {
        if (api.active(controller.signal)) setData(value);
      })
      .catch(failure => {
        if (api.active(controller.signal)) setError(feedbackInternalError(failure));
      });
    return () => controller.abort();
  }, [api, filters, tab, retry]);

  if (error) {
    return (
      <div role="alert" className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between text-xs text-rose-800">
        <p>Gagal memuat ringkasan feedback: {error}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => { setError(''); setData(null); setRetry(v => v + 1); }}>
          Coba Lagi
        </Button>
      </div>
    );
  }

  const responseRate =
    data && data.invitations_count > 0
      ? Math.round((data.responses_count / data.invitations_count) * 100)
      : null;

  return (
    <section aria-label="Ringkasan feedback" className="space-y-2">
      <div className="grid gap-4 sm:grid-cols-3">
        {/* Card 1: Total Undangan */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex items-center justify-between hover:border-brand-primary/30 transition-colors">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Total Undangan</span>
            <div className="text-2xl sm:text-3xl font-bold font-serif text-slate-900">
              {data ? data.invitations_count : '—'}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Terkirim ke jamaah purna rute</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 text-brand-primary flex items-center justify-center shrink-0 shadow-2xs">
            <Send size={20} />
          </div>
        </div>

        {/* Card 2: Respons Masuk */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex items-center justify-between hover:border-emerald-300 transition-colors">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Respons Masuk</span>
            <div className="text-2xl sm:text-3xl font-bold font-serif text-emerald-700">
              {data ? data.responses_count : '—'}
            </div>
            <p className="text-[11px] text-emerald-600 font-medium">
              {responseRate !== null ? `${responseRate}% tingkat pengisian jamaah` : 'Jawaban terhimpun'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0 shadow-2xs">
            <CheckCircle2 size={20} />
          </div>
        </div>

        {/* Card 3: Menunggu Peninjauan */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex items-center justify-between hover:border-amber-300 transition-colors">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Belum Ditinjau</span>
            <div className="text-2xl sm:text-3xl font-bold font-serif text-amber-700">
              {data ? data.unreviewed_count : '—'}
            </div>
            <p className="text-[11px] text-amber-600 font-medium">Perlu evaluasi tindak lanjut</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0 shadow-2xs">
            <Clock size={20} />
          </div>
        </div>
      </div>
    </section>
  );
}

function FeedbackList({
  api,
  tab,
  filters,
  page,
  onPage,
  onOpen,
}: {
  api: FeedbackInternalApi;
  tab: FeedbackTab;
  filters: FeedbackFilters;
  page: number;
  onPage: (page: number) => void;
  onOpen: (id: string) => void;
}) {
  const [data, setData] = useState<FeedbackPage<Invitation | FeedbackResponse> | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const promise =
      tab === 'invitations'
        ? api.invitations(filters, page, controller.signal)
        : api.responses(filters, page, controller.signal);
    void promise
      .then(value => {
        if (api.active(controller.signal)) setData(value);
      })
      .catch(failure => {
        if (api.active(controller.signal)) setError(feedbackInternalError(failure));
      });
    return () => controller.abort();
  }, [api, tab, filters, page, retry]);

  if (error) {
    return (
      <div role="alert" className="bg-white rounded-2xl p-8 border border-rose-200 text-center space-y-3">
        <p className="text-sm font-semibold text-rose-800">{error}</p>
        <Button type="button" variant="outline" className="min-h-11 rounded-xl" onClick={() => { setError(''); setData(null); setRetry(v => v + 1); }}>
          Coba Lagi
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white rounded-2xl p-12 border border-slate-200/80 text-center space-y-2">
        <div className="inline-block animate-spin text-brand-primary">
          <RefreshCw size={24} />
        </div>
        <p className="text-sm font-medium text-slate-500">
          {tab === 'invitations' ? 'Memuat daftar undangan...' : 'Memuat respons jamaah...'}
        </p>
      </div>
    );
  }

  if (!data.items.length) {
    return (
      <section className="bg-white rounded-2xl p-12 border border-slate-200/80 text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
          <MessageSquare size={22} />
        </div>
        <h3 className="font-serif text-lg font-bold text-slate-900">
          {Object.values(filters).some(Boolean)
            ? 'Tidak ada data sesuai filter'
            : tab === 'invitations'
              ? 'Belum ada undangan terkirim'
              : 'Belum ada respons masuk'}
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
          {Object.values(filters).some(Boolean)
            ? 'Coba sesuaikan kata kunci atau reset filter pencarian Anda.'
            : 'Data akan otomatis terisi setelah paket keberangkatan selesai dan undangan dikirimkan.'}
        </p>
      </section>
    );
  }

  const rows = data.items.map(item => ({
    id: item.id,
    rawItem: item,
    jamaah_name: item.jamaah_name,
    service_type: item.service_type,
    package_name: item.package_name || 'Tanpa paket',
    package_group: item.package_group,
    display_time: 'delivery_status' in item ? item.created_at : item.submitted_at,
    delivery_status: 'delivery_status' in item ? item.delivery_status : null,
    is_filled: 'delivery_status' in item ? Boolean(item.response_id || item.consumed_at) : null,
    reviewed_at: 'reviewed_at' in item ? item.reviewed_at : null,
    overall_rating: 'overall_rating' in item ? item.overall_rating : null,
    staff_rating: 'staff_rating' in item ? item.staff_rating : null,
  }));

  const columns: ColumnConfig<typeof rows[number]>[] = [
    {
      key: 'jamaah_name',
      label: 'PENERIMA',
      render: item => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary font-bold text-xs flex items-center justify-center shrink-0">
            {item.jamaah_name.charAt(0).toUpperCase()}
          </div>
          <div>
            <span className="font-bold text-slate-900 text-xs sm:text-sm block">{item.jamaah_name}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'package_name',
      label: 'LAYANAN / PERJALANAN',
      render: item => (
        <div className="space-y-1">
          <span
            className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
              item.service_type === 'visa_only'
                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                : 'bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            {item.service_type === 'visa_only' ? 'Visa Only' : 'Full Package'}
          </span>
          <p className="text-xs text-slate-800 font-semibold truncate max-w-xs">{item.package_name}</p>
          {item.package_group && <span className="text-[11px] text-slate-400 block">{item.package_group}</span>}
        </div>
      ),
    },
    {
      key: 'display_time',
      label: tab === 'invitations' ? 'WAKTU UNDANGAN' : 'WAKTU PENGISIAN',
      render: item => (
        <div className="text-xs text-slate-600">
          <time dateTime={item.display_time}>{teamTime(item.display_time)}</time>
        </div>
      ),
    },
    {
      key: 'delivery_status',
      label: tab === 'invitations' ? 'STATUS PENGIRIMAN' : 'STATUS PENINJAUAN',
      render: item => {
        if (tab === 'invitations' && item.delivery_status) {
          const status = item.delivery_status;
          const bgMap: Record<string, string> = {
            accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            sending: 'bg-blue-50 text-blue-700 border-blue-200',
            pending: 'bg-amber-50 text-amber-700 border-amber-200',
            failed: 'bg-rose-50 text-rose-700 border-rose-200',
            skipped: 'bg-slate-100 text-slate-600 border-slate-200',
          };
          return (
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${bgMap[status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
              {deliveryLabels[status]}
            </span>
          );
        }

        // Respons tab: Status Peninjauan
        return item.reviewed_at ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 size={12} />
            <span>Sudah Ditinjau</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock size={12} />
            <span>Belum Ditinjau</span>
          </span>
        );
      },
    },
    {
      key: 'is_filled',
      label: tab === 'invitations' ? 'PENGISIAN' : 'PENILAIAN',
      render: item => {
        if (tab === 'invitations') {
          return item.is_filled ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              <CheckCircle2 size={12} />
              <span>Sudah Mengisi</span>
            </span>
          ) : (
            <span className="inline-flex items-center text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
              Belum Mengisi
            </span>
          );
        }

        // Respons: rating
        return (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1 text-xs font-bold text-amber-600">
              <Star size={13} className="fill-amber-400 text-amber-400" />
              <span>{item.overall_rating}/5</span>
              <span className="text-slate-400 text-[10px] font-normal">(Umum)</span>
            </div>
            <div className="text-[11px] text-slate-500">
              Tim: <strong>{item.staff_rating}/5</strong>
            </div>
          </div>
        );
      },
    },
    {
      key: 'actions',
      label: 'DETAIL',
      render: item => (
        <button
          type="button"
          onClick={() => onOpen(item.id)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-brand-primary hover:text-white hover:border-brand-primary text-slate-700 text-xs font-bold transition-all shadow-2xs cursor-pointer active:scale-95"
        >
          <Eye size={13} />
          <span>Buka Detail</span>
        </button>
      ),
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>
          Menampilkan <strong>{data.count}</strong> {tab === 'invitations' ? 'undangan' : 'respons'}
        </span>
        <span>Halaman {page} dari {data.pages}</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <MyTable
          columns={columns}
          data={rows}
          showAddButton={false}
          showSelection={false}
          onRowClick={item => onOpen(item.id)}
        />
      </div>

      <MyPagination
        prevUrl={data.previous}
        nextUrl={data.next}
        currentPage={page}
        totalPages={data.pages}
        onNavigate={direction => onPage(typeof direction === 'number' ? direction : page + (direction === 'next' ? 1 : -1))}
      />
    </section>
  );
}

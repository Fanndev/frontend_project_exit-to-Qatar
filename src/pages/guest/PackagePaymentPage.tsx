import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Loader2, Receipt, Building2, Banknote, Copy, Upload, Info, ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useBookingStore } from '../../stores/bookingStore';
import { useJamaahStore } from '../../stores/useJamaahStore';
import usePaymentStore from '../../stores/paymentStore';
import { publicApi } from '../../services/axios';
import { guestPaymentRequest } from '../../services/guestPayment';
import { formatMoney, readCurrency } from '../../utils/currency';
import { guestPaymentTypes, moneyMinor, validateGuestPayment } from '../../utils/guestPayment';
import { catalogFormErrors } from '../../features/package-catalog/packageCatalog';
import type { Invoice } from '../../types/invoice';
import type { BankAccount } from '../../types/bankAccount';
import Footer from '../../components/guest/Footer';
import Navbar from '../../components/guest/Navbar';

export default function PackagePaymentPage() {
  const { invoice: number, id: legacyVisaId } = useParams();
  const navigate = useNavigate();
  const booking = useBookingStore();
  const invoice = booking.currentInvoice;
  const matches = !legacyVisaId && invoice && (!number || number === invoice.invoice_number);
  const ready = matches && booking.registrationToken && booking.currentJamaah?.id && readCurrency(invoice.currency);
  return <div className="min-h-[100dvh] bg-brand-bg font-sans text-gray-900">
    <Navbar activeKey="jadwal-bus" />
    <main>
      <section className="relative overflow-hidden pb-20 pt-32 text-white sm:pb-24 sm:pt-40">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/assets/Background_SectionHero_MenuLayanan.jpeg')" }} aria-hidden="true" />
        <div className="absolute inset-0 bg-black/55" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-brand-bg to-transparent" aria-hidden="true" />
        <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
          <button type="button" onClick={() => navigate(-1)} className="mb-7 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 bg-white/15 px-4 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><ChevronLeft size={18} /> Kembali</button>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wide !text-white"><Check size={14} /> {matches ? 'Pendaftaran diterima' : 'Pembayaran paket'}</p>
              <h1 className="mt-4 font-serif text-3xl font-bold leading-tight !text-white sm:text-5xl">Selesaikan Pembayaran</h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">Periksa tagihan dan ikuti instruksi pembayaran sesuai invoice resmi Anda.</p>
            </div>
            {matches && <div className="min-w-0 rounded-2xl border border-white/20 bg-brand-primary/90 px-5 py-4 shadow-xl backdrop-blur-sm sm:min-w-72"><p className="text-xs font-bold uppercase tracking-wide !text-white/70">Nomor invoice</p><p className="mt-1 break-all text-lg font-bold !text-white">{invoice.invoice_number}</p><p className="mt-2 text-xs !text-white/75">Simpan nomor ini untuk konfirmasi pembayaran.</p></div>}
          </div>
        </div>
      </section>
      <div className="relative z-20 mx-auto max-w-[1280px] px-5 pb-16 sm:px-8 lg:px-12">
        {!ready
          ? <div role="status" className="mx-auto max-w-2xl rounded-[26px] border border-gray-200 bg-white p-6 shadow-sm sm:p-8"><h2 className="font-serif text-xl font-bold text-brand-primary">Pembayaran memerlukan konfirmasi operator</h2><p className="mt-3 text-sm leading-relaxed text-gray-600">{matches && !readCurrency(invoice.currency) ? 'Mata uang invoice belum terverifikasi.' : 'Sesi pemilik invoice tidak tersedia.'} Hubungi operator untuk melanjutkan pembayaran invoice yang sama.</p>{matches && <p className="mt-4 font-semibold">{invoice.invoice_number} — {formatMoney(invoice.total_amount, invoice.currency)}</p>}</div>
          : <PaymentForm key={invoice.id + ':' + booking.bookingVersion} invoice={invoice} serviceType={booking.currentJamaah?.service_type} bookingVersion={booking.bookingVersion} />}
      </div>
    </main>
    <Footer />
  </div>;
}

function PaymentForm({ invoice, serviceType, bookingVersion }: { invoice: Invoice; serviceType?: string; bookingVersion: number }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { selectPaymentMethod } = useJamaahStore();
  const { uploadGenericProof } = usePaymentStore();
  const currency = readCurrency(invoice.currency)!;
  const types = guestPaymentTypes(invoice, serviceType).filter(type => currency === 'IDR' || type !== 'installment');
  const registrationChoice = location.state as { paymentType?: string; dpChoice?: string; customDp?: string; paymentMethod?: string; paymentProof?: File } | null;
  const requestedType = registrationChoice?.paymentType;
  const hasRegistrationChoice = invoice.status === 'pending' &&
    (requestedType === 'dp' || requestedType === 'full') && types.includes(requestedType);
  const [editingChoice, setEditingChoice] = useState(false);
  const [paymentType, setPaymentType] = useState<'dp' | 'full' | 'installment'>(() =>
    requestedType && types.some(type => type === requestedType)
      ? requestedType as 'dp' | 'full' | 'installment'
      : types.includes('dp') ? 'dp' : types[0] ?? 'full');
  const [dpChoice, setDpChoice] = useState<'standard' | 'custom'>(registrationChoice?.paymentType === 'dp' && registrationChoice.dpChoice === 'custom' ? 'custom' : 'standard');
  const [method, setMethod] = useState<'cash' | 'bayar_di_tempat' | 'bank_transfer' | 'manual_qris'>(() => {
    const chosen = registrationChoice?.paymentMethod;
    return currency === 'SAR'
      ? chosen === 'bayar_di_tempat' ? 'bayar_di_tempat' : 'cash'
      : chosen === 'manual_qris' ? 'manual_qris' : 'bank_transfer';
  });
  const [amount, setAmount] = useState(registrationChoice?.paymentType === 'dp' && registrationChoice.dpChoice === 'custom' ? registrationChoice.customDp || '' : '');
  const [proof, setProof] = useState<File | null>(() => currency === 'IDR' && registrationChoice?.paymentProof instanceof File ? registrationChoice.paymentProof : null);
  const [preview, setPreview] = useState<string | null>(null);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [bankError, setBankError] = useState('');
  const [bankAttempt, setBankAttempt] = useState(0);
  const [loadingBanks, setLoadingBanks] = useState(currency === 'IDR');
  const [qr, setQr] = useState<{qris_string: string; amount: string} | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const active = useRef(true);
  const saving = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const current = () => active.current && bookingVersion === useBookingStore.getState().bookingVersion;

  useEffect(() => {
    if (currency !== 'IDR') return;
    let activeRequest = true;
    setLoadingBanks(true); setBankError('');
    publicApi.get('/v1/payment/bank-accounts/', { params: { is_active: true } }).then(response => {
      if (!activeRequest) return;
      const data = response.data?.data ?? response.data?.results ?? response.data;
      if (!Array.isArray(data)) throw Error('Respons rekening tidak valid.');
      setBanks(data.filter(bank => bank.is_active !== false));
    }).catch(() => { if (activeRequest) setBankError('Gagal memuat rekening pembayaran.'); })
      .finally(() => { if (activeRequest) setLoadingBanks(false); });
    return () => { activeRequest = false; };
  }, [currency, bankAttempt]);
  useEffect(() => {
    if (!proof) { setPreview(null); return; }
    const url = URL.createObjectURL(proof); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [proof]);
  const chooseProof = (file?: File) => {
    if (!file || saving.current) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError('Bukti harus berupa gambar JPG, PNG, atau WEBP maksimal 2 MB.'); return;
    }
    setError(''); setProof(file);
  };
  useEffect(() => {
    const paste = (event: ClipboardEvent) => { if (currency === 'IDR') chooseProof(event.clipboardData?.files[0]); };
    document.addEventListener('paste', paste);
    return () => document.removeEventListener('paste', paste);
  }, [currency]);

  const customPayment = paymentType === 'installment' || (paymentType === 'dp' && dpChoice === 'custom');
  const payload = { invoice_number: invoice.invoice_number, payment_type: paymentType, ...(customPayment ? { amount } : {}) };
  async function generateQR() {
    if (saving.current) return;
    saving.current = true; setPending(true); setError('');
    try {
      const request = { ...payload, payment_method: 'manual_qris' };
      const result = await guestPaymentRequest(request, '/v1/payment/qris-manual/', { ...request });
      if (result && current()) {
        if (!result.qris_string || result.currency !== currency) throw Error('Respons QRIS tidak sesuai invoice. Hubungi operator.');
        setQr(result);
      }
    } catch (failure) { if (current()) setError(Object.values(catalogFormErrors(failure)).join(' | ')); }
    finally { saving.current = false; if (current()) setPending(false); }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving.current) return;
    saving.current = true; setPending(true); setError('');
    try {
      validateGuestPayment(invoice, serviceType, paymentType, customPayment ? amount : undefined);
      let result;
      if (currency === 'SAR') {
        result = await selectPaymentMethod({ ...payload, payment_method: method });
      } else {
        if (!proof) throw Error('Pilih bukti pembayaran terlebih dahulu.');
        if (method === 'manual_qris' && !qr) throw Error('Tampilkan QRIS invoice terlebih dahulu.');
        if (method === 'bank_transfer' && (loadingBanks || bankError || banks.length === 0)) throw Error('Rekening pembayaran belum tersedia. Coba lagi atau hubungi operator.');
        result = await uploadGenericProof({ ...payload, payment_method: method === 'manual_qris' ? 'manual_qris' : 'bank_transfer', photo: proof });
      }
      if (result && current()) navigate('/payment-status?method=' + (currency === 'SAR' ? method : 'transfer') + '&invoice=' + encodeURIComponent(invoice.invoice_number));
    } catch (failure) { if (current()) setError(Object.values(catalogFormErrors(failure)).join(' | ')); }
    finally { saving.current = false; if (current()) setPending(false); }
  }
  const payable = customPayment ? amount : paymentType === 'dp' ? invoice.dp_amount : invoice.remaining_amount;
  const payableMinor = moneyMinor(payable);
  const remainingMinor = moneyMinor(invoice.remaining_amount);
  const minimumDp = moneyMinor(invoice.dp_amount);
  const invalidCustomDp = paymentType === 'dp' && dpChoice === 'custom' &&
    (payableMinor === null || minimumDp === null || remainingMinor === null || payableMinor < minimumDp || payableMinor >= remainingMinor);
  const remainingAfter = payableMinor !== null && remainingMinor !== null && payableMinor <= remainingMinor
    ? `${(remainingMinor - payableMinor) / 100n}.${String((remainingMinor - payableMinor) % 100n).padStart(2, '0')}` : null;
  const optionClass = (selected: boolean) => `min-h-24 rounded-[22px] border-2 p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A1538] ${selected ? 'border-[#8A1538] bg-[#8A1538] text-white shadow-lg shadow-[#8A1538]/20' : 'border-gray-200 bg-white text-slate-700 hover:border-[#8A1538]/50'}`;
  const registeredJamaah = useBookingStore.getState().currentJamaah;
  const registeredPackage = registeredJamaah?.package;
  const selectedPackage = useBookingStore.getState().selectedPaket;
  const registeredPackageId = typeof registeredPackage === 'number' ? registeredPackage : registeredPackage?.id ?? registeredJamaah?.package_id;
  const packageName = typeof registeredPackage === 'object' && registeredPackage?.name
    ? registeredPackage.name
    : selectedPackage && selectedPackage.id === registeredPackageId ? selectedPackage.name : 'Paket terdaftar';
  const methodLabel = method === 'bank_transfer' ? 'Transfer Bank' : method === 'manual_qris' ? 'QRIS Manual' : method === 'bayar_di_tempat' ? 'Tunai di Tempat' : 'Tunai di Kantor';
  const showChoiceControls = types.length === 1 || !hasRegistrationChoice || editingChoice;
  return <div className="grid items-start gap-5 lg:grid-cols-12 lg:gap-8">
    <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-5 lg:col-start-8 lg:row-start-1">
      <section className="relative overflow-hidden rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-[0_10px_30px_rgba(0,0,0,0.04)] sm:p-7">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-brand-gradient-top via-brand-gold to-brand-gradient-down" aria-hidden="true" />
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <h2 className="font-serif text-xl font-bold text-gray-900">Ringkasan Tagihan</h2>
          <Receipt className="text-brand-primary" size={22} aria-hidden="true" />
        </div>
        <div className="mt-5 rounded-2xl bg-[#FAF8F5] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Paket terpilih</p>
          <p className="mt-1 break-words text-sm font-bold text-gray-900">{packageName}</p>
          <p className="mt-2 text-xs text-gray-600">{serviceType === 'visa_only' ? 'Visa Only · Pembayaran lunas' : 'Layanan perjalanan'}</p>
        </div>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex items-start justify-between gap-4"><dt className="text-gray-600">Total tagihan</dt><dd className="text-right font-semibold text-gray-900">{formatMoney(invoice.total_amount, currency)}</dd></div>
          <div className="flex items-start justify-between gap-4"><dt className="text-gray-600">Sisa tagihan</dt><dd className="text-right font-semibold text-gray-900">{formatMoney(invoice.remaining_amount, currency)}</dd></div>
          <div className="flex items-start justify-between gap-4"><dt className="text-gray-600">Status invoice</dt><dd className="text-right font-semibold text-brand-primary">{invoice.status === 'pending' ? 'Menunggu pembayaran' : invoice.status}</dd></div>
        </dl>
        <div className="mt-5 border-t border-dashed border-gray-200 pt-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Dibayar sekarang</p>
          <p className="mt-1 break-words font-serif text-3xl font-bold text-brand-primary">{invalidCustomDp ? 'Periksa nominal' : formatMoney(payable, currency)}</p>
          <p className="mt-2 text-xs leading-relaxed text-gray-500">Mata uang invoice: <strong>{currency}</strong> · nominal akhir mengikuti invoice server.</p>
        </div>
      </section>
      <div className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-xs leading-relaxed text-gray-600"><ShieldCheck size={18} className="shrink-0 text-brand-primary" /><p>Pembayaran dinyatakan lunas setelah diterima atau diverifikasi oleh petugas.</p></div>
    </aside>
    <div className="space-y-5 lg:col-span-7 lg:col-start-1 lg:row-start-1">
    {types.length === 0 ? <p role="status" className="rounded-[26px] border border-gray-200 bg-white p-6 text-sm">Invoice ini tidak dapat menerima pembayaran baru.</p> : <form onSubmit={submit} className="space-y-5" aria-busy={pending}>
      <fieldset disabled={pending} className="m-0 min-w-0 space-y-5 border-0 p-0">
        {hasRegistrationChoice && !editingChoice && types.length > 1 && <section className="space-y-4 rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-[0_10px_30px_rgba(0,0,0,0.04)] sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="font-serif text-lg font-bold text-slate-900">Pilihan Pembayaran Anda</h2><p className="mt-1 text-xs text-slate-500">Sesuai pilihan saat pendaftaran. Selesaikan pembayaran invoice ini di bawah.</p></div>
            <button type="button" onClick={() => setEditingChoice(true)} className="rounded-lg px-2 py-1 text-xs font-semibold text-[#8A1538] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A1538]">Ubah pilihan</button>
          </div>
          <dl className="space-y-2 border-t border-gray-100 pt-4 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Jenis pembayaran</dt><dd className="text-right font-semibold">{paymentType === 'dp' ? 'Uang muka (DP)' : 'Lunas'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Dibayar sekarang</dt><dd className="text-right font-bold text-[#8A1538]">{invalidCustomDp ? 'Periksa nominal DP' : formatMoney(payable, currency)}</dd></div>
            {paymentType === 'dp' && <div className="flex justify-between gap-3"><dt className="text-slate-500">Sisa setelah pembayaran</dt><dd className="text-right font-semibold">{remainingAfter === null || invalidCustomDp ? '—' : formatMoney(remainingAfter, currency)}</dd></div>}
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Metode</dt><dd className="text-right font-semibold">{methodLabel}</dd></div>
          </dl>
        </section>}
        {showChoiceControls && <>
        {types.length > 1 && <section className="space-y-4 rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-[0_10px_30px_rgba(0,0,0,0.04)] sm:p-7">
          <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">1</span><div><h2 className="font-serif text-lg font-bold text-gray-900 sm:text-xl">Pilih Tipe Pembayaran</h2><p className="mt-1 text-xs text-gray-500">Sesuaikan nominal pembayaran dengan tagihan pada invoice.</p></div></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(['dp', 'full'] as const).filter(type => types.includes(type)).map(type => <button key={type} type="button" aria-pressed={paymentType === type} disabled={!!qr} onClick={() => { setPaymentType(type); setDpChoice('standard'); setAmount(''); setProof(null); setError(''); }} className={optionClass(paymentType === type)}>
              <span className="block text-[10px] font-bold uppercase tracking-wider">{type === 'dp' ? 'Bayar DP' : 'Bayar Lunas'}</span>
              <span className="mt-3 block text-base font-bold">{formatMoney(type === 'dp' ? invoice.dp_amount : invoice.remaining_amount, currency)}</span>
            </button>)}
            {types.includes('installment') && <button type="button" aria-pressed={paymentType === 'installment'} onClick={() => { setPaymentType('installment'); setAmount(''); setProof(null); setMethod('bank_transfer'); setError(''); }} className={optionClass(paymentType === 'installment')}><span className="block text-[10px] font-bold uppercase tracking-wider">Cicilan</span><span className="mt-3 block text-xs">Setelah DP terverifikasi</span></button>}
          </div>
          {paymentType === 'dp' && <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3 text-xs"><strong>Pilihan Nominal DP</strong><span className="text-slate-400">Minimal {formatMoney(invoice.dp_amount, currency)}</span></div>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
              <button type="button" aria-pressed={dpChoice === 'standard'} disabled={!!qr} onClick={() => { setDpChoice('standard'); setAmount(''); setError(''); }} className={`rounded-lg px-2 py-3 text-xs font-semibold disabled:cursor-not-allowed ${dpChoice === 'standard' ? 'bg-[#8A1538] text-white' : 'bg-white text-slate-700'}`}>DP Standar</button>
              <button type="button" aria-pressed={dpChoice === 'custom'} disabled={!!qr} onClick={() => { setDpChoice('custom'); setMethod(currency === 'IDR' ? 'bank_transfer' : method); setError(''); }} className={`rounded-lg px-2 py-3 text-xs font-semibold disabled:cursor-not-allowed ${dpChoice === 'custom' ? 'bg-[#8A1538] text-white' : 'bg-white text-slate-700'}`}>Isi Nominal Sendiri</button>
            </div>
            {dpChoice === 'custom' && <label className="block text-sm font-bold text-gray-800">Nominal DP ({currency})<Input className="mt-2 min-h-12 rounded-xl px-4 text-base" inputMode="decimal" value={amount} placeholder="Masukkan nominal sesuai mata uang invoice" onChange={event => { setAmount(event.target.value); setError(''); }} required />{invalidCustomDp && amount && <span className="mt-2 block text-xs text-red-700">Nominal harus minimal DP invoice dan lebih kecil dari sisa tagihan.</span>}</label>}
            <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs"><div className="flex justify-between gap-3"><span>DP dibayar</span><strong>{invalidCustomDp ? 'Periksa nominal' : formatMoney(payable, currency)}</strong></div><div className="flex justify-between gap-3 border-t border-blue-200 pt-2"><span>Sisa tagihan nanti</span><strong>{remainingAfter === null || invalidCustomDp ? '—' : formatMoney(remainingAfter, currency)}</strong></div></div>
          </div>}
          {paymentType === 'installment' && <label className="block rounded-2xl border bg-white p-4 text-sm font-bold">Nominal cicilan ({currency})<Input className="mt-2 min-h-12 rounded-xl px-4 text-base" inputMode="decimal" value={amount} placeholder="Contoh: 500000.25" onChange={event => setAmount(event.target.value)} required /></label>}
        </section>}
        <section className="space-y-4 rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-[0_10px_30px_rgba(0,0,0,0.04)] sm:p-7">
          <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">{types.length === 1 ? '1' : '2'}</span><div><h2 className="font-serif text-lg font-bold text-gray-900 sm:text-xl">Metode Pembayaran</h2><p className="mt-1 text-xs leading-relaxed text-gray-500">Pilih metode yang tersedia untuk mata uang invoice Anda.</p></div></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(currency === 'SAR' ? [{id:'cash',label:'Tunai di Kantor',icon:Banknote},{id:'bayar_di_tempat',label:'Bayar di Tempat',icon:Banknote}] : [{id:'bank_transfer',label:'Transfer Bank',icon:Building2},...(paymentType === 'installment' || dpChoice === 'custom' && paymentType === 'dp' ? [] : [{id:'manual_qris',label:'QRIS Manual',icon:Receipt}])]).map(option => <button type="button" key={option.id} aria-pressed={method === option.id} disabled={!!qr} onClick={() => { setMethod(option.id as typeof method); setProof(null); setError(''); }} className={`flex min-h-24 items-center gap-3 rounded-2xl border-2 p-4 text-left text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${method === option.id ? 'border-brand-primary bg-[#FFFDF9] text-brand-primary' : 'border-gray-200 bg-white text-gray-700 hover:border-brand-primary/40'}`}><option.icon size={20} className="shrink-0" />{option.label}</button>)}
          </div>
          <div className="flex gap-3 rounded-xl border border-amber-200 bg-[#FFFBF2] p-4 text-xs leading-relaxed text-amber-900"><Info size={17} className="shrink-0" />{currency === 'SAR' ? 'Pilihan tunai mencatat instruksi pembayaran. Petugas akan mengonfirmasi setelah uang diterima.' : 'Transfer atau QRIS memerlukan bukti pembayaran yang akan diverifikasi admin.'}</div>
        </section>
        </>}
        {currency === 'IDR' && <section className="space-y-4 rounded-[24px] border border-gray-200 bg-white p-4 sm:p-5">
          {method === 'bank_transfer' ? <div className="space-y-3" aria-label="Rekening pembayaran"><h2 className="font-serif text-sm font-bold uppercase tracking-wider text-slate-800">Rekening Tujuan Transfer</h2>
            {loadingBanks ? <p role="status" className="text-sm">Memuat rekening…</p> : bankError ? <><p role="alert" className="text-sm text-red-700">{bankError}</p><Button type="button" variant="outline" className="min-h-11 px-4" onClick={() => setBankAttempt(value => value + 1)}>Coba lagi</Button></> : !banks.length ? <p className="text-sm">Rekening belum tersedia. Hubungi operator.</p> : banks.map(bank => <div key={bank.id} className="rounded-xl border border-gray-200 p-4 text-xs shadow-sm"><p className="font-semibold text-slate-500">{bank.display_bank_name || bank.bank_name}</p><div className="mt-2 flex flex-wrap items-center gap-3"><p className="break-all font-mono text-sm font-bold text-slate-900">{bank.account_number}</p><button type="button" aria-label={`Salin rekening ${bank.display_bank_name || bank.bank_name}`} onClick={() => navigator.clipboard.writeText(bank.account_number).catch(() => setError('Gagal menyalin rekening. Salin nomor rekening secara manual.'))} className="flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-brand-primary text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"><Copy size={17} /></button></div><p className="mt-2 text-slate-500">{bank.account_holder_name}</p></div>)}</div>
          : <div className="space-y-3"><h2 className="font-serif text-sm font-bold text-slate-800">QRIS Invoice</h2>{qr ? <><QRCodeSVG value={qr.qris_string} size={220} title="QRIS pembayaran invoice" /><p className="text-sm">{formatMoney(qr.amount, currency)}</p></> : <Button type="button" variant="outline" className="min-h-12 rounded-xl px-5 text-sm" onClick={generateQR}>Tampilkan QRIS invoice</Button>}</div>}
          <div className="border-t border-gray-100 pt-4"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Unggah Bukti Pembayaran *</p><p className="mt-1 text-xs text-slate-400">Gambar JPG, PNG, atau WEBP maksimal 2 MB.</p>
            <label className={`mt-3 flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-5 text-center transition-colors focus-within:ring-2 focus-within:ring-brand-primary focus-within:ring-offset-2 sm:p-7 ${proof ? 'border-emerald-300 bg-emerald-50' : 'border-gray-300 bg-[#FAF8F5] hover:border-brand-primary/50'}`} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); chooseProof(event.dataTransfer.files[0]); }}>
              <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => chooseProof(event.target.files?.[0])} aria-label="Pilih bukti pembayaran" />
              <span className={`flex h-12 w-12 items-center justify-center rounded-full ${proof ? 'bg-emerald-100 text-emerald-700' : 'bg-brand-primary/10 text-brand-primary'}`}><Upload size={23} aria-hidden="true" /></span>
              <span className="max-w-full break-words text-sm font-bold text-gray-900">{proof ? proof.name : 'Pilih atau seret bukti pembayaran'}</span>
              <span className={`rounded-xl px-5 py-3 text-sm font-bold ${proof ? 'bg-white text-emerald-700' : 'bg-brand-primary text-white'}`}>{proof ? 'Ganti foto bukti' : 'Pilih foto bukti'}</span>
              <span className="text-xs font-normal leading-relaxed text-gray-500">JPG, PNG, atau WEBP · maksimal 2 MB<br />Anda juga dapat menempel gambar dari clipboard.</span>
            </label>
            {preview && <img src={preview} alt="Pratinjau bukti pembayaran" className="mt-3 max-h-56 rounded-xl object-contain" />}
          </div>
        </section>}
        <p className="text-xs leading-relaxed text-slate-500">{currency === 'SAR' ? 'Pembayaran belum dinyatakan lunas sampai dicatat petugas.' : 'Bukti pembayaran menunggu verifikasi admin. Invoice belum dinyatakan lunas.'}</p>
        {error && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Button className="min-h-14 w-full rounded-2xl bg-gradient-to-r from-brand-gradient-top to-brand-gradient-down font-bold !text-white shadow-lg shadow-brand-primary/20 hover:brightness-110" type="submit" disabled={pending || invalidCustomDp || !types.includes(paymentType) || (currency === 'IDR' && (!proof || loadingBanks && method === 'bank_transfer' || !!bankError && method === 'bank_transfer' || !banks.length && method === 'bank_transfer' || method === 'manual_qris' && !qr))}>{pending ? <Loader2 className="animate-spin" size={18} /> : <ArrowRight size={18} />} {currency === 'SAR' ? 'Konfirmasi Pilihan Tunai' : 'Kirim Bukti Pembayaran'}</Button>
      </fieldset>
    </form>}
    {!!invoice.payment_histories?.length && <section className="rounded-[26px] border border-gray-200 bg-white p-5 text-sm sm:p-7"><h2 className="mb-3 font-serif text-lg font-bold">Riwayat pembayaran</h2>{invoice.payment_histories.map(history => <p key={history.id} className="border-t border-gray-100 py-3 first:border-t-0">{history.payment_method} — {formatMoney(history.amount, history.currency)} — {history.status}</p>)}</section>}
    </div>
  </div>;
}

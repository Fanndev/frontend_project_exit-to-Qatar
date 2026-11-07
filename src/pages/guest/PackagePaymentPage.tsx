import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Loader2, Receipt, Building2, Banknote, Copy, Upload, Info } from 'lucide-react';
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

export default function PackagePaymentPage() {
  const { invoice: number, id: legacyVisaId } = useParams();
  const navigate = useNavigate();
  const booking = useBookingStore();
  const invoice = booking.currentInvoice;
  const matches = !legacyVisaId && invoice && (!number || number === invoice.invoice_number);
  return <main className="min-h-screen bg-[#F7F8FA] pb-16 text-slate-800">
    <header className="border-b border-gray-200 bg-white px-4 py-4 shadow-sm sm:px-8">
      <div className="mx-auto flex max-w-6xl items-center gap-3">
        <Button variant="ghost" aria-label="Kembali" onClick={() => navigate(-1)}><ChevronLeft /></Button>
        <div><h1 className="font-serif text-lg font-bold text-slate-900">Pembayaran Paket</h1><p className="text-xs text-slate-400">{matches ? `Invoice: ${invoice.invoice_number}` : 'Invoice belum tersedia'}</p></div>
      </div>
    </header>
    <div className="mx-auto max-w-xl space-y-5 px-4 py-6 sm:px-5">
      {!matches || !booking.registrationToken || !booking.currentJamaah?.id || !readCurrency(invoice.currency)
        ? <div role="status" className="bg-white border rounded-2xl p-6 space-y-3">
          <h2 className="font-bold">Pembayaran memerlukan konfirmasi operator</h2>
          <p>{matches && !readCurrency(invoice.currency) ? 'Mata uang invoice belum terverifikasi.' : 'Sesi pemilik invoice tidak tersedia.'} Hubungi operator untuk melanjutkan pembayaran invoice yang sama.</p>
          {matches && <p>{invoice.invoice_number} — {formatMoney(invoice.total_amount, invoice.currency)}</p>}
        </div>
        : <PaymentForm key={invoice.id + ':' + booking.bookingVersion} invoice={invoice} serviceType={booking.currentJamaah?.service_type} bookingVersion={booking.bookingVersion} />}
    </div>
    <Footer className="mt-16" />
  </main>;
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
  const showChoiceControls = !hasRegistrationChoice || editingChoice;
  return <>
    <section className="relative overflow-hidden rounded-[26px] border border-gray-200 bg-white p-6 shadow-sm sm:p-7">
      <Receipt className="absolute right-6 top-6 text-[#8A1538]" size={24} aria-hidden />
      <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Total Harga Paket</p>
      <h2 className="mt-1 pr-8 font-serif text-3xl font-bold text-slate-900">{formatMoney(invoice.total_amount, currency)}</h2>
      <p className="mt-2 text-xs text-slate-500">Mata uang invoice: <strong>{currency}</strong> — terkunci</p>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-3 border-t border-gray-100 pt-5 text-xs">
        <span className="text-slate-500">Paket Terpilih</span>
        <span className="max-w-[70%] text-right font-bold text-slate-900">{packageName}</span>
      </div>
      <dl className="mt-4 space-y-2 text-xs text-slate-500"><div className="flex justify-between gap-3"><dt>Sisa tagihan</dt><dd className="font-semibold text-slate-800">{formatMoney(invoice.remaining_amount, currency)}</dd></div><div className="flex justify-between gap-3"><dt>Status invoice</dt><dd className="font-semibold text-slate-800">{invoice.status}</dd></div></dl>
    </section>
    {types.length === 0 ? <p role="status" className="rounded-2xl border bg-white p-5 text-sm">Invoice ini tidak dapat menerima pembayaran baru.</p> : <form onSubmit={submit} className="space-y-6" aria-busy={pending}>
      <fieldset disabled={pending} className="space-y-6">
        {hasRegistrationChoice && !editingChoice && <section className="space-y-4 rounded-[24px] border border-gray-200 bg-white p-4 sm:p-5">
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
        <section className="space-y-3">
          <h2 className="font-serif text-lg font-bold text-slate-900">1. Pilih Tipe Pembayaran</h2>
          <div className="grid grid-cols-2 gap-3">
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
            {dpChoice === 'custom' && <label className="block text-xs font-bold text-slate-700">Nominal DP ({currency})<Input className="mt-2" inputMode="decimal" value={amount} placeholder="Masukkan nominal sesuai mata uang invoice" onChange={event => { setAmount(event.target.value); setError(''); }} required />{invalidCustomDp && amount && <span className="mt-2 block text-red-700">Nominal harus minimal DP invoice dan lebih kecil dari sisa tagihan.</span>}</label>}
            <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs"><div className="flex justify-between gap-3"><span>DP dibayar</span><strong>{invalidCustomDp ? 'Periksa nominal' : formatMoney(payable, currency)}</strong></div><div className="flex justify-between gap-3 border-t border-blue-200 pt-2"><span>Sisa tagihan nanti</span><strong>{remainingAfter === null || invalidCustomDp ? '—' : formatMoney(remainingAfter, currency)}</strong></div></div>
          </div>}
          {paymentType === 'installment' && <label className="block rounded-2xl border bg-white p-4 text-sm font-bold">Nominal cicilan ({currency})<Input className="mt-2" inputMode="decimal" value={amount} placeholder="Contoh: 500000.25" onChange={event => setAmount(event.target.value)} required /></label>}
        </section>
        <section className="space-y-3">
          <h2 className="font-serif text-lg font-bold text-slate-900">2. Metode Pembayaran</h2>
          <p className="text-xs text-slate-500">Pilih metode yang tersedia untuk mata uang invoice Anda.</p>
          <div className="grid grid-cols-2 gap-3">
            {(currency === 'SAR' ? [{id:'cash',label:'Tunai di Kantor',icon:Banknote},{id:'bayar_di_tempat',label:'Bayar di Tempat',icon:Banknote}] : [{id:'bank_transfer',label:'Transfer Bank',icon:Building2},...(paymentType === 'installment' || dpChoice === 'custom' && paymentType === 'dp' ? [] : [{id:'manual_qris',label:'QRIS Manual',icon:Receipt}])]).map(option => <button type="button" key={option.id} aria-pressed={method === option.id} disabled={!!qr} onClick={() => { setMethod(option.id as typeof method); setProof(null); setError(''); }} className={`flex min-h-20 items-center gap-2 rounded-[20px] border-2 p-3 text-left text-xs font-bold transition-colors ${method === option.id ? 'border-[#8A1538] bg-[#8A1538]/5 text-[#8A1538]' : 'border-gray-200 bg-white text-slate-700 hover:border-[#8A1538]/50'}`}><option.icon size={20} className="shrink-0" />{option.label}</button>)}
          </div>
          <div className="flex gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs leading-relaxed text-blue-800"><Info size={17} className="shrink-0" />{currency === 'SAR' ? 'Pilihan tunai mencatat instruksi pembayaran. Petugas akan mengonfirmasi setelah uang diterima.' : 'Transfer atau QRIS memerlukan bukti pembayaran yang akan diverifikasi admin.'}</div>
        </section>
        </>}
        {currency === 'IDR' && <section className="space-y-4 rounded-[24px] border border-gray-200 bg-white p-4 sm:p-5">
          {method === 'bank_transfer' ? <div className="space-y-3" aria-label="Rekening pembayaran"><h2 className="font-serif text-sm font-bold uppercase tracking-wider text-slate-800">Rekening Tujuan Transfer</h2>
            {loadingBanks ? <p role="status" className="text-sm">Memuat rekening…</p> : bankError ? <><p role="alert" className="text-sm text-red-700">{bankError}</p><Button type="button" variant="outline" onClick={() => setBankAttempt(value => value + 1)}>Coba lagi</Button></> : !banks.length ? <p className="text-sm">Rekening belum tersedia. Hubungi operator.</p> : banks.map(bank => <div key={bank.id} className="rounded-xl border border-gray-200 p-4 text-xs shadow-sm"><p className="font-semibold text-slate-500">{bank.display_bank_name || bank.bank_name}</p><div className="mt-2 flex flex-wrap items-center gap-3"><p className="break-all font-mono text-sm font-bold text-slate-900">{bank.account_number}</p><button type="button" aria-label={`Salin rekening ${bank.display_bank_name || bank.bank_name}`} onClick={() => navigator.clipboard.writeText(bank.account_number).catch(() => setError('Gagal menyalin rekening. Salin nomor rekening secara manual.'))} className="rounded-lg bg-[#8A1538] p-2 text-white"><Copy size={15} /></button></div><p className="mt-2 text-slate-500">{bank.account_holder_name}</p></div>)}</div>
          : <div className="space-y-3"><h2 className="font-serif text-sm font-bold text-slate-800">QRIS Invoice</h2>{qr ? <><QRCodeSVG value={qr.qris_string} size={220} title="QRIS pembayaran invoice" /><p className="text-sm">{formatMoney(qr.amount, currency)}</p></> : <Button type="button" variant="outline" onClick={generateQR}>Tampilkan QRIS invoice</Button>}</div>}
          <div className="border-t border-gray-100 pt-4"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Unggah Bukti Pembayaran *</p><p className="mt-1 text-xs text-slate-400">Gambar JPG, PNG, atau WEBP maksimal 2 MB.</p>
            <label className="mt-3 flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-[24px] border-2 border-dashed border-gray-200 bg-[#F9FAFB] p-5 text-center text-xs font-semibold text-slate-700 focus-within:border-[#8A1538]" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); chooseProof(event.dataTransfer.files[0]); }}><Upload size={24} className="text-[#8A1538]" /><span>{proof ? proof.name : 'Klik atau seret bukti transfer ke sini'}</span><span className="text-[11px] font-normal text-slate-400">Anda juga dapat menempel gambar dari clipboard</span><Input className="mt-2 max-w-xs" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => chooseProof(event.target.files?.[0])} aria-label="Pilih bukti pembayaran" /></label>
            {preview && <img src={preview} alt="Pratinjau bukti pembayaran" className="mt-3 max-h-56 rounded-xl object-contain" />}
          </div>
        </section>}
        <p className="text-xs leading-relaxed text-slate-500">{currency === 'SAR' ? 'Pembayaran belum dinyatakan lunas sampai dicatat petugas.' : 'Bukti pembayaran menunggu verifikasi admin. Invoice belum dinyatakan lunas.'}</p>
        {error && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Button className="min-h-14 w-full rounded-[22px] bg-[#8A1538] font-bold text-white shadow-lg shadow-[#8A1538]/20 hover:bg-[#700f2d]" type="submit" disabled={pending || invalidCustomDp || !types.includes(paymentType) || (currency === 'IDR' && (!proof || loadingBanks && method === 'bank_transfer' || !!bankError && method === 'bank_transfer' || !banks.length && method === 'bank_transfer' || method === 'manual_qris' && !qr))}>{pending && <Loader2 className="animate-spin" />} {currency === 'SAR' ? 'Konfirmasi Pilihan Tunai' : 'Kirim Bukti Pembayaran'}</Button>
      </fieldset>
    </form>}
    {!!invoice.payment_histories?.length && <section className="rounded-2xl border border-gray-200 bg-white p-5 text-sm"><h2 className="mb-3 font-bold">Riwayat pembayaran</h2>{invoice.payment_histories.map(history => <p key={history.id} className="py-1">{history.payment_method} — {formatMoney(history.amount, history.currency)} — {history.status}</p>)}</section>}
  </>;
}

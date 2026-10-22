import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Loader2, Receipt } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useBookingStore } from '../../stores/bookingStore';
import { useJamaahStore } from '../../stores/useJamaahStore';
import usePaymentStore from '../../stores/paymentStore';
import { publicApi } from '../../services/axios';
import { guestPaymentRequest } from '../../services/guestPayment';
import { formatMoney, readCurrency } from '../../utils/currency';
import { guestPaymentTypes, validateGuestPayment } from '../../utils/guestPayment';
import { catalogFormErrors } from '../../features/package-catalog/packageCatalog';
import type { Invoice } from '../../types/invoice';
import Footer from '../../components/guest/Footer';

export default function PackagePaymentPage() {
  const { invoice: number, id: legacyVisaId } = useParams();
  const navigate = useNavigate();
  const booking = useBookingStore();
  const invoice = booking.currentInvoice;
  const matches = !legacyVisaId && invoice && (!number || number === invoice.invoice_number);
  return <main className="min-h-screen bg-gray-50 pb-20">
    <header className="bg-white border-b p-5 flex items-center gap-4">
      <Button variant="ghost" aria-label="Kembali" onClick={() => navigate(-1)}><ChevronLeft /></Button>
      <h1 className="font-bold text-xl">Invoice & Pembayaran</h1>
    </header>
    <div className="max-w-xl mx-auto p-5 space-y-5">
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
  const { selectPaymentMethod } = useJamaahStore();
  const { uploadGenericProof } = usePaymentStore();
  const currency = readCurrency(invoice.currency)!;
  const types = guestPaymentTypes(invoice, serviceType).filter(type => currency === 'IDR' || type !== 'installment');
  const [paymentType, setPaymentType] = useState<'dp' | 'full' | 'installment'>('full');
  const [method, setMethod] = useState<'cash' | 'bayar_di_tempat' | 'bank_transfer' | 'manual_qris'>(currency === 'SAR' ? 'cash' : 'bank_transfer');
  const [amount, setAmount] = useState('');
  const [proof, setProof] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [banks, setBanks] = useState<any[]>([]);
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

  const payload = { invoice_number: invoice.invoice_number, payment_type: paymentType, ...(paymentType === 'installment' ? { amount } : {}) };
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
      validateGuestPayment(invoice, serviceType, paymentType, amount);
      let result;
      if (currency === 'SAR') {
        result = await selectPaymentMethod({ invoice_number: invoice.invoice_number, payment_method: method, payment_type: paymentType });
      } else {
        if (!proof) throw Error('Pilih bukti pembayaran terlebih dahulu.');
        if (method === 'manual_qris' && !qr) throw Error('Tampilkan QRIS invoice terlebih dahulu.');
        result = await uploadGenericProof({ ...payload, payment_method: method === 'manual_qris' ? 'manual_qris' : 'bank_transfer', photo: proof });
      }
      if (result && current()) navigate('/payment-status?method=' + (currency === 'SAR' ? method : 'transfer') + '&invoice=' + encodeURIComponent(invoice.invoice_number));
    } catch (failure) { if (current()) setError(Object.values(catalogFormErrors(failure)).join(' | ')); }
    finally { saving.current = false; if (current()) setPending(false); }
  }
  const payable = paymentType === 'dp' ? invoice.dp_amount : paymentType === 'installment' ? amount : invoice.remaining_amount;
  return <>
    <section className="bg-white border rounded-2xl p-6 space-y-3">
      <Receipt className="text-[#8A1538]" aria-hidden />
      <h2 className="font-bold break-all">{invoice.invoice_number}</h2>
      <p className="text-sm">Mata uang: <b>{currency}</b> — terkunci</p>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between gap-3"><dt>Total tagihan</dt><dd>{formatMoney(invoice.total_amount, currency)}</dd></div>
        <div className="flex justify-between gap-3"><dt>Sisa tagihan</dt><dd>{formatMoney(invoice.remaining_amount, currency)}</dd></div>
        <div className="flex justify-between gap-3"><dt>Status invoice</dt><dd>{invoice.status}</dd></div>
      </dl>
      <p className="text-xs text-gray-500">Nominal final dari invoice server.</p>
    </section>
    {types.length === 0 ? <p role="status">Invoice ini tidak dapat menerima pembayaran baru.</p> : <form onSubmit={submit} className="bg-white border rounded-2xl p-6 space-y-5" aria-busy={pending}>
      <fieldset disabled={pending} className="space-y-5">
        <label className="block text-sm font-bold">Jenis pembayaran
          <select className="mt-2 w-full border rounded-lg p-3" value={paymentType} disabled={!!qr}
            onChange={event => { setPaymentType(event.target.value as typeof paymentType); setProof(null); setAmount(''); setError(''); if (event.target.value === 'installment') setMethod('bank_transfer'); }}>
            {types.map(type => <option key={type} value={type}>{type === 'dp' ? 'DP sesuai invoice' : type === 'installment' ? 'Cicilan' : 'Lunasi sisa tagihan'}</option>)}
          </select>
        </label>
        {paymentType === 'installment' && <label className="block text-sm font-bold">Nominal cicilan ({currency})
          <Input className="mt-2" inputMode="decimal" value={amount} placeholder="Contoh: 500000.25" onChange={event => setAmount(event.target.value)} required />
        </label>}
        <p className="text-lg font-bold text-[#8A1538]">Nominal pembayaran: {formatMoney(payable, currency)}</p>
        <label className="block text-sm font-bold">Metode pembayaran
          <select className="mt-2 w-full border rounded-lg p-3" value={method} disabled={!!qr}
            onChange={event => { setMethod(event.target.value as typeof method); setProof(null); setError(''); }}>
            {currency === 'SAR' ? <><option value="cash">Tunai di kantor</option><option value="bayar_di_tempat">Tunai di tempat keberangkatan</option></>
              : <><option value="bank_transfer">Transfer bank</option>{paymentType !== 'installment' && <option value="manual_qris">QRIS manual</option>}</>}
          </select>
        </label>
        {currency === 'IDR' && <>
          {method === 'bank_transfer' ? <section className="space-y-3 text-sm" aria-label="Rekening pembayaran">
            {loadingBanks ? <p role="status">Memuat rekening…</p> : bankError ? <><p role="alert">{bankError}</p><Button type="button" variant="outline" onClick={() => setBankAttempt(value => value + 1)}>Coba lagi</Button></>
              : !banks.length ? <p>Rekening belum tersedia. Hubungi operator.</p> : banks.map(bank => <div key={bank.id} className="border rounded-xl p-4 space-y-1">
                <b>{bank.display_bank_name || bank.bank_name}</b><p className="font-mono">{bank.account_number}</p><p>{bank.account_holder_name}</p>
                <Button type="button" variant="outline" onClick={() => navigator.clipboard.writeText(bank.account_number).catch(() => setError('Gagal menyalin rekening. Salin nomor rekening secara manual.'))}>Salin rekening</Button>
              </div>)}
          </section> : <section className="space-y-3">
            {qr ? <><QRCodeSVG value={qr.qris_string} size={220} title="QRIS pembayaran invoice" /><p>{formatMoney(qr.amount, currency)}</p></>
              : <Button type="button" variant="outline" onClick={generateQR}>Tampilkan QRIS invoice</Button>}
          </section>}
          <label className="block border border-dashed rounded-xl p-4 text-sm font-bold" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); chooseProof(event.dataTransfer.files[0]); }}>
            Bukti pembayaran (gambar, maksimal 2 MB)
            <Input className="mt-2" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => chooseProof(event.target.files?.[0])} />
            {proof && <span className="block mt-2 break-all">{proof.name}</span>}
          </label>
          {preview && <img src={preview} alt="Pratinjau bukti pembayaran" className="max-h-64 rounded-xl object-contain" />}
        </>}
        <p className="text-sm text-gray-600">{currency === 'SAR' ? 'Pilihan tunai adalah instruksi pembayaran. Pembayaran belum dinyatakan lunas sampai dicatat petugas.' : 'Bukti pembayaran menunggu verifikasi admin. Invoice belum dinyatakan lunas.'}</p>
        <Button className="w-full bg-[#8A1538] text-white" type="submit" disabled={pending || !types.includes(paymentType) || (currency === 'IDR' && (!proof || (method === 'manual_qris' && !qr)))}>
          {pending && <Loader2 className="animate-spin" />} {currency === 'SAR' ? 'Pilih pembayaran tunai' : 'Kirim bukti pembayaran'}
        </Button>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>}
    {!!invoice.payment_histories?.length && <section className="bg-white border rounded-2xl p-5 space-y-3">
      <h2 className="font-bold">Riwayat pembayaran</h2>
      {invoice.payment_histories.map(history => <p key={history.id} className="text-sm">{history.payment_method} — {formatMoney(history.amount, history.currency)} — {history.status}</p>)}
    </section>}
  </>;
}

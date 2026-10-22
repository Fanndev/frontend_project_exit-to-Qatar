import type { Currency } from '../../types/currency';
import { registrationRate } from '../../utils/guestPayment';
import { formatMoney } from '../../utils/currency';

export default function RegistrationCurrency({ variant, value, onChange, disabled }: {
  variant: any; value: Currency | ''; onChange: (value: Currency) => void; disabled?: boolean;
}) {
  return <fieldset disabled={disabled} className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3">
    <legend className="px-2 font-bold text-gray-900">Mata uang tagihan</legend>
    <p className="text-sm text-gray-600">Pilih sebelum mendaftar. Mata uang terkunci setelah invoice dibuat.</p>
    {(['SAR', 'IDR'] as const).map(currency => {
      const rate = registrationRate(variant, currency);
      return <label key={currency} className="flex items-center gap-3 text-sm">
        <input type="radio" name="registration-currency" value={currency} checked={value === currency}
          disabled={!rate} onChange={() => onChange(currency)} />
        <span>{currency} — {rate ? formatMoney(rate, currency) : 'Tarif belum tersedia'}</span>
      </label>;
    })}
    <p className="text-xs text-gray-500">Estimasi berdasarkan tarif katalog. Tagihan final mengikuti invoice server.</p>
  </fieldset>;
}

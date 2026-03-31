/**
 * Memformat angka ke dalam format mata uang Rupiah.
 * @param amount - Angka yang akan diformat
 * @param withSymbol - Apakah ingin menyertakan simbol 'Rp' (default: true)
 * @returns string format Rupiah
 */
export const formatRupiah = (
  amount: number,
  withSymbol: boolean = true,
): string => {
  return new Intl.NumberFormat("id-ID", {
    style: withSymbol ? "currency" : "decimal",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

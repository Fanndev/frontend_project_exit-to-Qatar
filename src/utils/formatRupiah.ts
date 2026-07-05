/**
 * Memformat angka ke dalam format mata uang Rupiah.
 * @param value - Angka atau string angka yang akan diformat
 * @returns string format Rupiah
 */
export const formatRupiah = (value: number | string | null | undefined): string => {
  if (value === null || value === undefined || value === '') return 'Rp 0';
  const numericValue = typeof value === 'string' ? parseFloat(value) : value;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(numericValue).replace(/,00/g, ''); // Outputs clean format like: Rp 5.000.000
};

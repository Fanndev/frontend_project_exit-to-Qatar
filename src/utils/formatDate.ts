type DateFormatStyle = "short" | "medium" | "long" | "full";

/**
 * Memformat objek Date atau string tanggal ke format Indonesia.
 * @param date - Objek Date atau string tanggal (ISO format)
 * @param dateStyle - Gaya format: 'short', 'medium', 'long', atau 'full'
 * @returns string tanggal terformat
 */
export const formatDate = (
  date: Date | string,
  dateStyle: DateFormatStyle = "long",
): string => {
  const dateObj = typeof date === "string" ? new Date(date) : date;

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: dateStyle,
    // Jika butuh waktu, kamu bisa tambahkan:
    // timeStyle: 'short'
  }).format(dateObj);
};

// Contoh Penggunaan:
const hariIni = new Date();

console.log(formatDate(hariIni, "short")); // Output: 30/03/26
console.log(formatDate(hariIni, "medium")); // Output: 30 Mar 2026
console.log(formatDate(hariIni, "long")); // Output: 30 Maret 2026
console.log(formatDate(hariIni, "full")); // Output: Senin, 30 Maret 2026

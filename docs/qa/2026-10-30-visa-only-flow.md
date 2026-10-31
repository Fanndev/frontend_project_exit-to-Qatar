# Pemeriksaan alur Guest — Visa Only, 30 Oktober 2026

## Perubahan

- `src/pages/guest/VisaRegistrationPage.tsx`: memperbaiki masuk langsung setelah memilih layanan lain; menolak detail paket yang sudah ditutup; membatasi program pada varian terkait, aktif, dengan durasi yang diterima backend. Mata uang tanpa tarif dinonaktifkan; hotel tanpa tarif dijelaskan dan tidak dapat ditambahkan. Persetujuan tidak dicentang otomatis.
- Pengecekan paspor hanya memakai endpoint guest yang sudah ada, tanpa fallback ke daftar jamaah. Request lama dibatalkan dan respons tidak boleh menimpa data manual atau paspor yang sudah berubah. Gangguan pengecekan dibedakan dari paspor yang tidak ditemukan; pengisian manual tetap tersedia.
- Error paspor ditampilkan pada input. Label, ringkasan error, navigasi keyboard, penguncian form saat mengirim, stepper tablet/ponsel dan nama berkas panjang diperbaiki. Kegagalan jaringan tanpa respons memerlukan pengecekan operator sebelum pengiriman ulang untuk menghindari registrasi ganda yang hasilnya belum diketahui.
- `src/services/visaOnlyRegistration.ts`: pembacaan katalog khusus Visa Only mengikuti pagination melalui API relatif. Endpoint multipart registrasi, allowlist, penyimpanan token dan invoice tetap dipertahankan.
- `src/utils/visaOnlyRegistration.ts`: pemeriksaan paket dan batas panjang identitas mengikuti backend; semua error jadwal wajib dapat ditampilkan bersama; penggabungan hasil lookup menjaga isian manual.
- `src/components/guest/Navbar.tsx`: menambahkan deklarasi tipe `forceSolid?: boolean` untuk properti yang sudah digunakan oleh perubahan lokal sebelumnya. Tidak mengubah perilaku navbar.
- `tests/visa-only-registration.test.mjs`: menambah regresi paket salah/ditutup/diarsipkan, pagination, lookup lama, batas identitas, dan error jadwal bersama.

Backend dan alur registrasi Full Package tidak diubah. Kontrak dibaca dari serializer, layanan registrasi privat, jadwal visa, model dan endpoint katalog backend lokal.

## Verifikasi

```powershell
node --test tests/visa-only-registration.test.mjs tests/guest-corrections.test.mjs tests/guest-currency-payment.test.mjs tests/guest-currency-view.test.mjs
pnpm exec eslint src/pages/guest/VisaRegistrationPage.tsx src/services/visaOnlyRegistration.ts src/utils/visaOnlyRegistration.ts
pnpm run build
```

Hasil: 50 tes lulus, ESLint tiga modul lulus, TypeScript dan Vite build lulus. Peringatan build yang masih ada: ukuran chunk dan import 404 secara statis/dinamis. Pemeriksaan whitespace seluruh working tree menemukan whitespace pada perubahan lokal lain; file Visa Only yang diubah bersih.

## Pengujian browser

Menggunakan komponen aplikasi sebenarnya dengan API sintetis terpisah pada port 5298, tanpa menambah mode bypass pada aplikasi produksi:

1. Memulai dengan paket Full Package yang memiliki flag legacy visa; form memilih katalog Visa Only, bukan paket tersebut.
2. Mata uang SAR tanpa tarif dinonaktifkan. Hotel tanpa tarif tidak dapat dipilih. Program lain dengan tarif hotel SAR menampilkan penjumlahan tepat.
3. NIK kosong dan identitas kosong tertahan di tahap masing-masing. Gagal lookup tetap mengizinkan isian manual.
4. Unggahan paspor PNG diterima; PDF palsu ditolak; tiket PDF valid diterima.
5. Penolakan backend pada paspor mengembalikan pengguna ke tahap 2, menampilkan pesan pada paspor, dan mempertahankan biodata, berkas, jadwal, mata uang serta hotel.
6. Setelah koreksi, HTTP 201 membuka `/package-payment/INV-QA-VISA-71`. Estimasi SAR 600.30 digantikan nominal final server SAR 601.30. Pemilihan instruksi tunai membawa header token pemilik yang benar.
7. Kedua percobaan multipart hanya memuat 22 field yang diizinkan, termasuk tiket PDF dan hotel `true`; boundary dibuat HTTP client. Jadwal `2026-11-10T17:00:00+07:00` konsisten dengan `Asia/Jakarta`.
8. Ponsel 390 × 844: scroll width 385 px, tidak ada ID DOM duplikat. Tampilan tahap 3 diperiksa; ukuran browser dikembalikan setelah pengujian.

Screenshot sintetis tersimpan di workspace pengguna: `visa-flow-mobile-20261030.png`.

## Batas pengujian dan data aktual

Pembacaan katalog API backend aktual dilakukan tanpa membuat registrasi/pembayaran baru. Pada saat diperiksa, varian demo Visa Only memiliki tarif **IDR 2.500.000**, tanpa tarif SAR dan tanpa tarif Hotel Aziziyyah. Opsi yang dinonaktifkan sesuai kondisi tersebut merupakan representasi data backend. Tarif harus dikonfigurasi melalui pengelolaan paket bila ingin menawarkan opsi tersebut.

Skenario HTTP 201, penolakan dan pembayaran browser memakai fixture lokal; tidak mengirim dokumen pribadi, membuat invoice operasional, mengubah seed atau mengirim notifikasi. Uji browser sintetis tidak membuktikan pengiriman notifikasi atau transaksi provider nyata.

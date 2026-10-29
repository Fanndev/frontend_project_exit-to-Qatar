# Verifikasi perbaikan guest — 29 Oktober 2026

## File pada pekerjaan ini

- `src/pages/guest/JadwalBus.tsx`
- `src/utils/guestCatalog.ts`
- `src/components/guest/GuestCatalogInformation.tsx`
- `src/pages/guest/CalculatorPage.tsx`
- `src/services/registrationDocuments.ts`
- `src/components/guest/PrivateRegistrationDocuments.tsx`
- `src/pages/guest/RegisterPage.tsx`
- `src/utils/fullPackageRegistration.ts`
- `src/services/fullPackageRegistration.ts`
- `tests/guest-corrections.test.mjs`
- Catatan QA ini.

Perubahan lokal sebelum pekerjaan dipertahankan. Tidak ada perubahan backend, dependensi aplikasi, commit, atau push.

## Perubahan perilaku

### Katalog

Semua filter tab dan hitungan memakai `package_type`. Empat kategori yang dikenali adalah `full_package`, `visa_only`, `reactivation_visa`, dan `land_arrangement` (tab `paket_la`). Paket aktif yang tidak diarsipkan dari endpoint publik tidak lagi dibuang berdasarkan flag legacy atau tahapan khusus bus. Visibilitas lifecycle tetap mengikuti endpoint publik backend; frontend tidak membuka data yang tidak dikembalikan server.

Reactivation dan Paket LA mempunyai panel informasi dari katalog tanpa manifest/kuota bus palsu, jam keberangkatan tetap, atau status visa perorangan. Keduanya tidak mempunyai jalur registrasi aktif karena frontend belum memiliki form Reactivation yang sesuai dan backend belum membuka registrasi LA. Full Package dan Visa Only mempertahankan rute `/register` dan `/daftar-visa`.

### Dokumen

Berkas pendaftaran privat ditangani terpisah dari dokumen keluaran admin. Service memeriksa kecocokan ID jamaah tracker dengan jamaah dan token pada booking sebelum GET. Visa Only menyediakan passport/ticket; Reactivation juga menyediakan previous_visa. Token hanya berada di header X-Registration-Token, tidak pada URL atau nama file/log. Respons terlambat tidak dipakai setelah sesi berubah.

Filename membaca Content-Disposition, mendukung filename* UTF-8, membersihkan komponen path/karakter kontrol, dan memakai fallback sesuai jenis dokumen. Object URL dilepas setelah unduhan dimulai. Tanpa sesi yang tepat, tombol privat tidak dirender dan tampil penjelasan. Error 404 dan jaringan ditangani dengan pesan umum yang aman.

Visa/tiket yang diterbitkan admin tetap menggunakan POST `/v1/jamaah/guest-download-document/` dengan passport_number/doc_type sesuai kontrak existing. Labelnya menyebut dokumen terbit dan terpisah dari berkas pendaftaran. previous_visa tidak dipakai sebagai dokumen visa terbit.

### Full Package

Kunjungan langsung ke `/register` memuat pilihan paket aktif, tidak diarsipkan, terbuka, dan berjenis Full Package dari API. Paket pertama dan varian pertama tidak dipilih otomatis. Varian wajib aktif, terkait dengan paket, serta bertipe Full Package (`plane_bus` dipetakan sebagai Full Package sesuai helper backend). Perubahan paket/varian mengosongkan pilihan mata uang dan rencana pembayaran. SAR/IDR wajib mempunyai tarif eksplisit yang valid pada varian pilihan; tidak ada konversi kurs/fallback harga induk/legacy.

NIK acak, email buatan, default jenis kelamin/tempat lahir palsu, serta fallback ID paket dan IDR dihapus. Foto KTP dipilih terpisah dari foto paspor. Stepper dan submit diperiksa ulang sebelum request. Paket kosong/varian kosong/tarif hilang ditolak sebelum HTTP.

Kartu program dan ringkasan memakai varian backend. Layar sebelum invoice menampilkan konfirmasi tarif dan DP backend; pilihan metode serta unggah bukti pembayaran dilakukan pada PackagePaymentPage setelah invoice tersedia. Rekening/harga/DP/kurs statis pada layar pembayaran lama tidak lagi dipakai. Request umum tetap `/v1/jamaah/`, dan invoice/token dari respons server dipertahankan melalui booking store. Invoice lama yang tidak terkait tidak dipakai untuk pengalihan. Receipt sesi yang sama mencegah pendaftaran ulang, termasuk ketika rencana bayar berubah.

## Pemeriksaan otomatis

- `pnpm run build`: lulus, termasuk `tsc -b`. Peringatan Vite mengenai ukuran chunk/import 404 statis dan dinamis yang sudah ada tetap tercatat; tidak ada error build.
- `node --test tests/guest-corrections.test.mjs tests/visa-only-registration.test.mjs tests/guest-currency-payment.test.mjs tests/guest-currency-view.test.mjs`: **45 lulus, 0 gagal**.
- ESLint terarah pada dua util baru, dua service baru, dan dua komponen baru: lulus.
- `git diff --check`: lulus.

Tes mencakup empat kategori beserta flag/tahap legacy yang tidak boleh menyaring kategori lain, rute daftar yang diizinkan, tidak adanya CTA registrasi pada panel LA/Reactivation, kepemilikan token dan pembatalan respons terlambat, endpoint dokumen terbit yang tetap, nama file/object URL, penolakan prasyarat/identitas Full Package sebelum HTTP, payload valid tanpa fallback, reuse invoice untuk rencana pembayaran berbeda, serta regresi Visa Only dan pembayaran yang sudah ada.

## Uji browser

Uji memakai source frontend sebenarnya dengan server API fixture HTTP lokal dan data sintetis, bukan perubahan database operasional.

1. Keempat tab menampilkan masing-masing satu item dari empat kategori fixture. Reactivation dan LA dapat dibuka dengan isi dan tarif backend serta tanpa tombol daftar aktif, manifest bus, atau status visa palsu.
2. `/register` langsung menampilkan placeholder pilihan paket. Setelah memilih paket, varian masih harus dipilih. Mata uang belum terpilih dan IDR tanpa tarif dinonaktifkan. Melanjutkan tanpa tarif sah menampilkan penjelasan.
3. Jalur Full Package valid dengan NIK, KTP, paspor, biodata, varian dan SAR membuka invoice baru `INV-FULL-80`. Request memakai package=1, variant=11, currency=SAR (semuanya ID fixture yang dipilih), email kosong tanpa pengganti, gender dan tempat lahir sesuai isian. Total invoice fixture sengaja berbeda dari estimasi dan halaman pembayaran mengikuti total server. DP dan metode tunai tetap tersedia sesuai invoice SAR.
4. Tracker pemilik dapat mengunduh tiket pendaftaran dari `/api/v1/jamaah/9/registration-documents/ticket/`; fixture mengonfirmasi header pemilik benar. Browser menyimpan filename UTF-8 dari server.
5. Tombol visa terbit memakai `/api/v1/jamaah/guest-download-document/` dengan doc_type=visa, bukan endpoint privat.
6. Pencarian jamaah lain menghilangkan kontrol privat walaupun token jamaah pertama masih ada. Tidak ada request privat tambahan untuk ID lain.
7. Pada viewport 390×844, kontrol privat dan dokumen terbit terpisah serta bisa digunakan. Lebar dokumen tidak melebihi viewport.

## Batasan

- Pengujian browser memakai fixture agar tidak membuat registrasi/pembayaran atau notifikasi operasional. Kontrak backend dibaca dari source; database backend tidak diubah.
- Token masih mengikuti booking store dalam memori. Reload penuh/direct tracker tanpa sesi sah tidak mendapat akses dokumen privat; pengguna perlu bantuan operator. Tidak ada fallback token melalui paspor atau query string.
- Reactivation dan Paket LA sengaja informasi saja; pekerjaan ini tidak menambahkan form registrasinya.
- Backend tetap menentukan ketersediaan final, tarif/invoice, penolakan duplikasi, dokumen yang tersedia, dan otorisasi. Frontend tidak mengasumsikan file privat pasti tersedia hanya karena sesi ada; 404 ditampilkan secara aman.

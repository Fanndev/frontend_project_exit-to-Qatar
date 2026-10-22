# QA — Navigasi layanan dan filter Paket

Tanggal: 13 Oktober 2026. Target: `/admin/services`.

## Implementasi dan batas kontrak

- Empat tab: Full Paket / Exit to Qatar (awal), Visa Only, Reactivation Visa, Paket LA. Dua tab terakhir nonaktif dengan label **Belum tersedia**.
- Identitas kategori memakai boolean resmi `has_visa_only` dari serializer backend. Tidak menyimpulkan kategori dari nama, varian, maupun harga. Validasi backend saat ini membuat paket full dan visa saling eksklusif.
- Tahapan Full: `preparation`, `data_verification`, `departure_preparation`, `in_journey`, `journey_completed`. Tahapan Visa: `preparation`, `data_verification`, `visa_counting`, `journey_completed`. Sumber: `paket/services.py`, `PackageStageTransitionService`.
- Status adalah `is_active`, terpisah dari tahapan. Pencarian mencakup `name` dan `group` (batch). Pilihan Paket memakai ID; opsi terbatas ke layanan aktif.
- Urutan awal Full: tanggal hari ini/berikutnya menaik, lalu tanggal lewat menurun. Visa memakai `registration_end_date` sebagai batas pendaftaran; tanggal kosong ditandai Belum ditetapkan dan ditempatkan terakhir. `departure_date` Visa tidak dipakai sebagai batas pendaftaran.
- Tab membersihkan Paket/Tahapan yang tidak relevan; pencarian, Status dan Urutan yang masih berlaku dipertahankan. Semua perubahan filter kembali ke halaman 1. Reset mempertahankan tab dan mengembalikan filter/urutan awal. Chip dapat dihapus individual.

Backend ditinjau pada commit `428455d`; fetch `origin/dev` terbaru `c3e80c2` tidak mengubah kontrak Paket (hanya cache Graphify). Tidak ada perubahan backend dalam task ini.

`TravelPackageViewSet` saat ini mengembalikan array lengkap. Filter server hanya status aktif dan rentang tanggal keberangkatan; pencarian hanya nama; ordering standar belum mendukung upcoming-first. Karena filter kategori/tahapan/ID/batch/urutan gabungan belum tersedia, FE memfilter **seluruh koleksi resmi API**, baru membaginya menjadi halaman UI 25 baris. Total hasil dihitung dari koleksi lengkap yang sudah difilter, bukan angka count filtered dari server.

Loader juga mendukung envelope pagination standar proyek (`status`, `data`, `pagination.count`, `pagination.num_pages`). Semua halaman harus selesai, count konsisten, ID unik, dan jumlah akhir cocok sebelum hasil diterbitkan. Respons parsial, kategori hilang, tanggal invalid, atau kegagalan halaman lanjutan menjadi error/retry. Pergantian sesi membatalkan request lama.

Tindak lanjut BE: sediakan filter gabungan dan ordering upcoming-first di server untuk skala dataset besar; tambahkan mapping eksplisit Reactivation Visa/Paket LA sebelum mengaktifkan tab. Jangan mengaktifkan kategori tersebut lewat alias ke Full/Visa. Jika format API berubah di luar array/envelope yang diverifikasi, tambahkan adapter kontrak dan test terlebih dahulu.

## Hasil pengujian

| Area acceptance criteria | Hasil / bukti |
| --- | --- |
| Empat tab, default Full, kategori resmi, dua kategori disabled | PASS — browser Admin dan Staff; unit kategori mengabaikan nama/harga menyesatkan |
| Paket, nama/batch, Tahapan, Status, Urutan dapat digabung | PASS — filter ID + batch + tahapan + aktif; opsi tahapan sesuai kategori |
| Tab membersihkan pilihan tidak relevan, chip individual, Reset tab aktif | PASS — browser dan unit |
| Hari ini/upcoming sebelum tanggal lewat, seluruh dataset | PASS — fixture 109 paket melintasi 2 halaman API; 106 Full dan 3 Visa; paket upcoming sengaja di halaman API kedua |
| Batas pendaftaran berbeda dari keberangkatan | PASS — tanggal Visa dari registration_end_date; tanggal kosong tidak diisi departure_date |
| Pagination, reset halaman, total hasil | PASS — 25 baris UI, perpindahan halaman, perubahan filter kembali ke halaman 1 |
| Loading, kosong, pencarian kosong, error/retry | PASS — loading tidak menampilkan tabel/empty-success; kegagalan halaman kedua tidak menerbitkan halaman pertama; retry pulih |
| Desktop/mobile/keyboard | PASS — Admin 1440px, Staff 390px; tab Arrow/Home/End, dropdown radio, chip panjang tanpa overflow halaman |
| Backend lokal nyata | PASS terbatas — kedua akun QA mendapat HTTP 200 array kosong; halaman browser Staff menampilkan 0 paket dan empty state yang benar |

Validasi otomatis:

- `node --test tests/*.test.mjs`: **78/78 PASS**, termasuk 8 test kontrak/filter katalog baru.
- `node tests/package-catalog-browser.mjs`: **7/7 PASS**; bukti di [browser-results.json](package-catalog/browser-results.json).
- `npx eslint src/features/package-catalog`: PASS.
- `npm run build`: PASS; warning existing untuk ukuran chunk dan impor 404 statis/dinamis.
- `git diff --check`: PASS.

Browser suite menggunakan komponen aplikasi asli dengan fixture pada batas HTTP, bukan data produksi. Kasus berisi paket tidak diklaim sebagai pengujian database nyata. Pemeriksaan API nyata menggunakan QA backend `127.0.0.1:8016` / FE `127.0.0.1:5198`, akun sintetis Admin/Staff, tanpa mengubah database atau menjalankan mutasi Paket.

Screenshot fixture: [Desktop](package-catalog/admin-desktop.png), [Visa](package-catalog/visa-desktop.png), [Mobile](package-catalog/staff-mobile.png).

Runner browser menerima `PLAYWRIGHT_MODULE_PATH` dan `BROWSER_EXECUTABLE_PATH` jika runtime Playwright/browser tidak tersedia dari resolusi default. Runner memakai Vite port 5271 dan menutupnya saat selesai.

## Scope yang tetap di luar task

Tidak mengubah halaman Jamaah, sidebar, registrasi, arsip, endpoint, atau aturan bisnis. Dialog dan aksi CRUD/broadcast existing dipertahankan; daftar direfresh setelah mutasi agar konsisten dengan filter baru. QA bisnis mutasi paket, pengiriman WhatsApp, dan otorisasi endpoint bukan cakupan pengujian ini.

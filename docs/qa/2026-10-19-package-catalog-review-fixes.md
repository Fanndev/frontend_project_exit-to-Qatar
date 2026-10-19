# Perbaikan review katalog paket — 19 Oktober 2026

Scope: lima temuan review pada perubahan lokal katalog/form paket. Tidak ada perubahan backend, migrasi, data produksi, invoice, atau penghapusan kolom tabel.

## Perubahan

- Form metadata di route `services/form` tidak mengirim `package_stage`; transisi tahap tetap memakai aksi operasional existing.
- Pembuatan paket beserta varian memakai satu `POST /api/v1/paket/` dengan `initial_variants`, sesuai transaksi atomik serializer backend. Tidak ada lagi request varian terpisah dengan hasil gagal yang diabaikan.
- Nama/harga/DP semua baris varian divalidasi; harga/DP varian pertama harus cocok dengan paket sesuai kontrak BE. Input tetap tersedia saat API menolak penyimpanan.
- Jenis varian awal berasal dari jenis layanan yang dipilih saat submit. Visa Only selalu mengirim `dp_amount: null`. Pengelolaan varian detail mengikuti jenis paket induknya, termasuk kompatibilitas varian lama `plane_bus`.
- Tab LA dapat dibuka dengan mouse/keyboard untuk membaca histori dan arsip. Form tambah/edit paket/varian serta aksi mutasi LA tidak ditawarkan, termasuk akses langsung ke route form lama.
- Daftar publik menyaring Reactivation/LA berdasarkan `package_type`; keduanya tidak diarahkan ke registrasi Full Package. Route dan alur layanan Full Package/Visa Only existing dipertahankan.
- Baris varian dari form tambah yang dibatalkan tidak ikut divalidasi/dikirim saat mengedit paket existing.

## Pengujian

- `node --test tests/package-catalog.test.mjs`: 13 unit test.
- `node tests/package-catalog-save-browser.mjs`: regresi form metadata Full Package/Visa Only, gagal simpan atomik dan retry, submit pending, pergantian layanan, form tambah yang dibatalkan, histori LA dan blokir route form, serta daftar publik.
- `node tests/package-catalog-browser.mjs`: 7 skenario katalog existing, termasuk filter, pagination, loading/error, dan staff mobile.
- `node tests/package-actions-browser.mjs`: 11 skenario aksi existing, termasuk keyboard, izin, data historis, bulk, staff mobile, dan guest. Ekspektasi menu diperbarui untuk menyertakan aksi arsip yang sudah ada pada HEAD.
- `npm run build`: TypeScript dan build Vite.
- Django `paket.tests_catalog_api`: 31 test API backend pada database SQLite in-memory sementara, menggunakan kode dan migrasi backend lokal. Konfigurasi database ditimpa sebelum Django dijalankan; `.env` dimatikan dan kredensial notifikasi/pembayaran dikosongkan.

Browser menggunakan API fixture terkontrol, bukan API produksi. Test Django menjalankan endpoint/serializer/database sebenarnya secara terisolasi; ini bukan pengujian browser end-to-end terhadap deployment/PostgreSQL produksi.

Browser dijalankan dengan Playwright dari runtime desktop dan Microsoft Edge. Gunakan `PLAYWRIGHT_MODULE_PATH` untuk lokasi Playwright runtime serta `BROWSER_EXECUTABLE_PATH` untuk Edge pada suite aksi. Hasil suite existing diarahkan ke direktori sementara melalui `PACKAGE_CATALOG_QA_OUTPUT` dan `PACKAGE_ACTIONS_QA_OUTPUT`, sehingga bukti QA lokal sebelumnya tidak ditimpa.

Peringatan existing yang tidak diperbaiki dalam scope ini: chunk Vite melebihi 500 kB, import statis/dinamis halaman 404, dan warning pagination queryset tanpa ordering pada salah satu test BE.

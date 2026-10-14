# Pesan dan Kesan — integrasi frontend

Task: [z8qu5d3r5u](https://app.clickup.com/t/1100330000019581/z8qu5d3r5u). Verifikasi: 14 Oktober 2026.

## Perubahan

- Detail jamaah Visa Only menyediakan konfirmasi penyerahan yang eksplisit. Status, waktu, dan petugas berasal dari server; penerbitan atau pengunduhan visa tidak mengonfirmasi penyerahan.
- Form `/pesan-dan-kesan#token=<token>` menggunakan snapshot undangan dan lima field: dua penilaian 1–5, pesan, saran opsional, dan pilihan izin dihubungi yang wajib eksplisit. Tidak meminta login, invoice, identitas, atau OTP.
- Token hanya dikirim melalui header `X-Feedback-Token`. Link undangan memberi akses ke form, bukan bukti identitas. Izin dihubungi tidak berarti izin publikasi.
- Halaman `/admin/feedback` menggunakan tab Undangan/Respons, pencarian, filter, pagination, ringkasan, serta detail dari API backend. Staff dan Admin memiliki akses yang sama; tamu ditolak.
- Jawaban asli bersifat tetap. Peninjauan dilakukan dengan aksi eksplisit; catatan internal ditambahkan terpisah dengan petugas dan waktu dari server.
- Retry memerlukan konfirmasi, hanya ditawarkan untuk kandidat gagal/belum dijawab/belum kedaluwarsa/belum mencapai tiga upaya. Backend memeriksa kelayakan terakhir. HTTP 202 berarti antrean pending; diterima provider tidak membuktikan pesan diterima atau dibaca jamaah.
- Perubahan akun membuang data sesi lama. Aksi tulis memiliki pengunci kirim ganda. Jika POST berhasil tetapi GET berikutnya gagal, hasil yang sudah diakui server tetap ditampilkan dan aksi berikutnya menunggu pembacaan ulang.
- Button, Dialog, Input, Label, Textarea, Select, MyTable, MyPagination, layout, dan navigasi yang tersedia digunakan kembali. Checkbox tabel dapat dinonaktifkan khusus feedback; perilaku default halaman lain tetap.

## Menjalankan verifikasi

Gunakan Node, dependency repository yang sudah terpasang, dan Playwright/Edge yang tersedia. Contoh untuk runtime pada workspace ini:

```powershell
$env:PLAYWRIGHT_MODULE_PATH='C:/Users/MSI/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
node --test tests/*.test.mjs
node tests/feedback-browser.mjs
node tests/feedback-http.mjs
npm run build
```

`feedback-browser.mjs` menjalankan test browser terbaru, tanpa screenshot. Test tersebut memakai respons API tiruan untuk error, race, perpindahan sesi, dan kondisi batas.

`feedback-http.mjs` menjalankan browser/frontend melalui HTTP ke kode Django sebenarnya dan PostgreSQL sementara. Memerlukan Docker aktif serta image lokal `exittoqatar-test-runner:local`, `postgres:15-alpine`, dan `nginx:1.29-alpine`. Backend default berada pada folder sibling `project-exit-to-Qatar`; gunakan `FEEDBACK_BACKEND_ROOT` untuk lokasi lain.

Harness memakai port loopback 5287/8019 dan menolak memakai server lain melalui header identitas run/database. Sumber backend dipasang hanya-baca, migrasi yang sudah tersedia diterapkan hanya ke database sementara, `.env` aplikasi tidak dimuat, cache/media sementara, dan database/API hanya terhubung ke jaringan internal. Gateway HTTP memiliki upstream tetap. Worker pengiriman tidak berjalan, antrean dimock, provider diblokir. Container, jaringan, serta manifest berisi token fixture dibersihkan setelah test.

## Hasil dan batas bukti

- Unit/browser: 140/140 lulus; 48 test browser feedback tercakup di dalamnya.
- HTTP nyata: 8/8 pemeriksaan lulus, dengan nol upaya akses provider.
- HTTP mencakup persistensi/idempotensi penyerahan, form kedua layanan, invalid/expired/used, kesamaan akses Staff/Admin, pagination/filter/ringkasan, peninjauan/catatan, retry pending, serta penolakan akses tamu.
- Typecheck/build dan lint file terkait lulus. Warning build existing: chunk lebih dari 500 kB dan import 404 statis/dinamis.
- Review final menemukan fokus keyboard hilang setelah konfirmasi penyerahan sukses. Ini diperbaiki sesuai acceptance criteria keyboard/focus: test baru gagal sebelum perbaikan dan lulus setelah fokus diarahkan ke status server, termasuk jika GET berikutnya gagal. Pembatalan serta pergantian akun/logout tetap teruji.
- Test navigasi lama memiliki kegagalan label yang sudah dicatat sebelum perubahan ini; tidak termasuk klaim 139 test di atas.
- Tidak menguji staging/produksi, mengirim WhatsApp, menjalankan worker delivery, atau menerapkan migrasi ke database aplikasi. Tidak ada perubahan backend, dependency, atau migration baru.
- Publikasi testimoni homepage dan transport demo lama di luar alur form/admin ini tidak diubah. Bukti preview 12 Oktober di folder ini adalah arsip, bukan bukti integrasi API saat ini.

Saran branch: `feat/z8qu5d3r5u-pesan-kesan-form-feedback-jamaah`.

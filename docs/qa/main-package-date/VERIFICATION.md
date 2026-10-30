# Perbaikan input tanggal paket pada main

Tanggal verifikasi: 30 Oktober 2026.

## Baseline dan cakupan verifikasi awal

- FE: `main` lokal, `b0076cf`.
- BE: `main` lokal, `1f96fc5`.
- Tidak melakukan merge/pull dari `dev` maupun `origin/main`. Setelah fetch,
  `origin/main` berada 37 commit di depan FE lokal dan 175 commit di depan BE
  lokal. Perbaikan ini sengaja memakai checkout main lama yang diminta.
- Perubahan aplikasi hanya pada `src/components/GregorianDatePicker.tsx`.
- Pada tahap verifikasi awal, belum commit, push, atau deploy ke produksi.

## Penyebab dan perbaikan

Di halaman produksi `/admin/services`, memilih hari `15` dari formulir tambah
paket langsung mengembalikan dropdown ke `Tgl`. Komponen mengambil semua
pilihan dari nilai ISO milik parent, tetapi mengirim string kosong ketika
pilihan belum lengkap. Akibatnya setiap pilihan parsial hilang saat render.

Komponen sekarang menyimpan pilihan parsial di state lokal. Parent tetap
menerima `YYYY-MM-DD` jika lengkap, atau string kosong jika belum lengkap.
Nilai baru/reset dari parent tetap disinkronkan ke dropdown.

## Hasil verifikasi

- Regression harness `/tests/gregorian-date-picker.html`: 10/10 PASS.
  Sebelum perbaikan: 8 FAIL dan 2 PASS. Mencakup keenam urutan pemilihan,
  edit tanggal, mengosongkan satu bagian, penggantian/reset dari parent,
  dan render ulang parent saat pilihan belum lengkap.
- `npm run build`: PASS (TypeScript dan Vite). Peringatan build yang ada:
  kombinasi static/dynamic import halaman 404 dan chunk lebih dari 500 kB.
- ESLint komponen yang diubah dan regression harness: PASS.
- `git diff --check`: PASS.
- BE image `project-exit-to-qatar-main:1f96fc5`: build PASS, memakai arsip
  tracked files pada commit tersebut, tanpa bind mount kode dev.
- Compose `exittoqatar-main-local`: web, PostgreSQL, Redis, dan Celery berjalan;
  web/database/Redis healthy. Database memakai volume baru yang terpisah.
- Django `check`: PASS; `migrate --check`: PASS.
- Uji browser dengan FE nyata dan API BE nyata:
  1. Membuat `QA Main - Tanggal Paket` dengan tanggal `2026-11-15`.
  2. Mengedit menjadi `2026-11-20`.
  3. Memuat ulang halaman, membuka edit kembali, dan memeriksa database:
     semuanya menunjukkan `2026-11-20`.
- Deskripsi diisi karena API main lama mewajibkannya. Peringatan Quill
  `bullet` dan ukuran grafik dashboard yang sudah ada tidak termasuk hotfix.

## Mengulang pengujian lokal

Jalankan `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`, lalu buka
`http://127.0.0.1:5173/tests/gregorian-date-picker.html`.

Compose uji BE tersimpan di repo backend pada
`.qa_runtime/main-hotfix/compose.yml`. Jalankan dari repo backend:

```powershell
docker compose -f .qa_runtime/main-hotfix/compose.yml up -d --wait
```

API lokal: `http://127.0.0.1:8000`. FE lokal memakai proxy `/api` ke API tersebut.
Data lokal uji tidak berasal dari database produksi.

## Integrasi dengan main terbaru

Setelah hotfix disimpan pada commit `3dce7fd`, hasil pull `origin/main`
(`9105d81`) digabungkan ke main lokal. Konflik `.gitignore` telah diselesaikan
dengan mempertahankan aturan remote dan pengecualian cache lokal.

Verifikasi ulang pada hasil gabungan:

- Build FE: PASS; ESLint komponen tanggal dan harness: PASS.
- Regression harness tanggal: 10/10 PASS.
- Semua `tests/*.test.mjs`: 70/70 PASS.
- `test:admin-navigation`: FAIL pada nama menu Staff, `Laporan Tim` dibanding
  `Tugas & Laporan Tim`. Kegagalan yang sama direproduksi dari arsip bersih
  `origin/main` pada `9105d81`; file navigasi dan tesnya identik dengan remote.
  Tidak ada perubahan navigasi dalam hotfix ini.

## Bukti

- [Form edit setelah tersimpan](saved-date.jpg)
- [Daftar paket setelah muat ulang](saved-package.jpg)

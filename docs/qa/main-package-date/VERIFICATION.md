# Perbaikan input tanggal paket pada main

Tanggal verifikasi: 30 Oktober 2026.

## Baseline dan cakupan

- FE: `main` lokal, `b0076cf`.
- BE: `main` lokal, `1f96fc5`.
- Tidak melakukan merge/pull dari `dev` maupun `origin/main`. Setelah fetch,
  `origin/main` berada 37 commit di depan FE lokal dan 175 commit di depan BE
  lokal. Perbaikan ini sengaja memakai checkout main lama yang diminta.
- Perubahan aplikasi hanya pada `src/components/GregorianDatePicker.tsx`.
- Pada verifikasi awal, belum commit, push, atau deploy ke produksi.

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

## Pemulihan kompatibilitas dengan BE main lama

Hotfix disimpan pada `3dce7fd`. Merge `2f208dd` kemudian membawa pembaruan
`origin/main` termasuk kontrak autentikasi baru: role pada respons login dan
endpoint `/accounts/me/`. BE main lama tidak menyediakan kontrak tersebut.

Atas permintaan pemulihan, merge `2f208dd` dibatalkan dengan parent pertama
(`git revert -m 1`), sehingga aplikasi kembali persis ke `3dce7fd`:
baseline FE lama `b0076cf` ditambah perbaikan tanggal dan regression harness.
Riwayat main tidak ditulis ulang. Perubahan autentikasi dan dashboard dari
merge tersebut tidak termasuk dalam versi pemulihan.

Verifikasi versi pemulihan: build FE dan lint komponen/harness PASS,
10/10 skenario tanggal PASS. Login browser ke BE main lama berhasil;
halaman paket tetap dapat dibuka setelah reload, dan tanggal paket uji
tetap `2026-11-20`. Sumber aplikasi dan dependency manifests identik
dengan `3dce7fd`.

## Bukti

- [Form edit setelah tersimpan](saved-date.jpg)
- [Daftar paket setelah muat ulang](saved-package.jpg)

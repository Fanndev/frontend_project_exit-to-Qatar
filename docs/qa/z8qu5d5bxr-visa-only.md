# Visa Only — z8qu5d5bxr

Basis FE `origin/dev`5ab6574 di-pull sebelum implementasi; kontrak BE310d9e4
diperluas pada branch fitur kode yang sama. Keputusan owner: setoran paspor
untuk Visa Only; data bus tetap konteks Full Paket, tanpa redesign global.

## Implementasi

- Format akun `visa` tersedia di form akun Admin existing. Staff hanya membaca
  penetapan `/accounts/me/`, bukan memilih format bebas atau akun lain.
- Editor existing langsung menampilkan identitas, paket resmi Visa Only, tanggal,
  jumlah setor paspor Al Hatim/Al Mudhef dan catatan. Tidak ada bus atau isian
  narrative Full Paket. Paket beda kategori tidak dimunculkan sebagai pilihan Visa.
- `VisaReportForm` hanya presentasi; payload/validasi di editorData, request di
  editorApi, formatter di reportMessage, penetapan di reportFormats. Tidak ada
  dependency/form-builder baru. Preview jumlah kosong tidak menjadi nol palsu.
- Jumlah integer0..1000000 manual dan terpisah dari daftar pending visa otomatis.
  Angka ini bukan formula progress Visa atau total jamaah unik kedua setoran.
- Schema2 diparse untuk Visa, schema1 riwayat tetap terbaca. List ringkas memuat
  kedua setoran; detail/salin/download memakai laporan final tersimpan. Tidak ada
  field bus pada tampilan rincian/ekspor Visa. Tanggal paket bukan asumsi keberangkatan.
- Error field, format berubah, gagal save/source, retry, navigasi dan isolasi sesi
  menggunakan alur existing. Clipboard gagal setelah save menyediakan Salin Lagi
  tanpa POST baru. Tidak mengirim WhatsApp otomatis.

## Bukti

- 150 unit test non-browser lulus, termasuk payload Visa dan kompatibilitas schema2.
- 23 browser editor lulus: Visa375px, invalid field/gagal save mempertahankan input,
  salin ulang tanpa POST, serta regresi format lain, sesi, keyboard dan responsif.
- `tests/visa-report-real.mjs`: JWT/response nyata PostgreSQL, tidak ada fixture API.
  Setoran11/4 tersimpan, pending32 tidak dijadikan jumlah setoran, satu POST,
  clipboard native, PDF/XLSX, Hotel tidak dapat membaca ID Visa, filter akun Admin.
  Field diperiksa pada375/768/1024/1440 dan screenshot lokal di
  `.qa_runtime/z8qu5d5bxr/`.
- Build TypeScript/Vite dan ESLint file perubahan lulus. Warning bundle besar dan
  mixed dynamic import404 existing tidak diubah.
- 225 test BE terkait lulus. Suite global BE bukan seluruhnya pass: baseline dev
  dan branch fitur sama-sama menghasilkan 51 failures/1 error dari 583 test;
  seluruh header kegagalan identik, tanpa kegagalan baru. Owner menyetujui push
  dengan catatan ini dan task tetap terbuka. Temuan di feedback/form/cleanup Windows. Lihat
  `docs/qa/z8qu5d5bxr-visa-only.md` di backend untuk rincian dan pembanding final.
- Review independen selesai; temuan field bus tersisa pada rincian/ekspor telah
  diperbaiki dan diverifikasi reviewer. Bukan klaim QA seluruh aplikasi.

## Menjalankan demo

Deploy/migrate BE fitur terlebih dahulu, lalu jalankan seeder
`seed_visa_report_demo --settings=qa_team_report_settings --confirm-isolated`
dengan `QA_REPORTS_DB_PORT` menunjuk Docker QA lokal. Seeder tidak mereset akun
atau laporan existing, tidak memakai DB produksi dan tidak mengirim notifikasi.

FE: `DEV_API_TARGET=http://127.0.0.1:8003 npm run dev -- --host 127.0.0.1 --port 5181 --strictPort`
(PowerShell: set `$env:DEV_API_TARGET` terlebih dahulu). Default proxy8000 tetap.
Login `demo_visa_1019`, password lokal `Demo-Local!2026#QA`; Admin existing tetap.

Uji integrasi opt-in: set `VISA_REPORT_QA=1` dan `PLAYWRIGHT_MODULE_PATH` bila
Playwright berada di runtime bundled, lalu `npm run test:visa-reports:real`.
Script hanya menerima host127.0.0.1 dan fixture seed khusus. Satu laporan QA
sintetis dibuat per run; tidak ada penghapusan/penimpaan riwayat.

Pekerjaan Hotel yang belum dikomit di worktree lain tidak dicampurkan pada task
ini. Gunakan port5181 untuk Visa baru; demo5180 adalah checkout Hotel sebelumnya.

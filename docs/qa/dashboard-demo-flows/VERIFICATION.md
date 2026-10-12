# Validasi interaksi dashboard demo — 12 Oktober 2026

## Kebutuhan disetujui
1. Klik masa stay membuka Jamaah beserta filter.
2. Angka bus/paket compact `total/sudah berangkat`, bukan frasa panjang.
3. Form pemberian tugas di Tugas & Laporan Tim dan satu quick-action card ke sana.
4. Tombol notifikasi kuning di pojok kanan atas hero Staff; animasi singkat, dapat dibuka, reduced-motion dihormati.

## Hasil
| Pengujian | Bukti |
| --- | --- |
| 6 flow browser baru | `browser-results.json`: semua PASS |
| Demo browser Admin/Staff | `../dashboard-demo/browser-results.json`: 2 PASS |
| Visual browser aplikasi utama | `../admin-visual-refresh/browser-results.json`: 14 PASS |
| Regresi dashboard | `dashboard-regression/browser-results.json`: 14 PASS |
| Unit | `unit-tests.log`: 54 PASS |
| Build | `build.log`: PASS; warning bundling existing |
| Scoped ESLint dashboard/layout/topbar | PASS |
| Preview runtime kedua port | `/__dashboard_demo/tasks`: HTTP200 |

Flow diuji pada fixture privat di direktori temporary, bukan database. Filter31–60 menghasilkan278 dari617 jamaah lengkap; reload, halaman2, hapus filter617, kelompok>=91 menghasilkan3, dan range invalid tidak menampilkan daftar tanpa filter. Rasio18/7 dan12/5 konsisten dengan5 paket tahap `in_journey` dan7 bus mereka.

Admin membuat tugas; Staff menerima melalui port berbeda. Membaca tidak menandai selesai; selesai merupakan aksi terpisah setelah dibaca. Status tetap tersedia setelah reload Admin. Pembatalan form tidak mengirim POST. Actor Staff tidak dapat membuat tugas meskipun payload menyatakan admin; penerima/payload invalid dan origin lain ditolak. `/api/*` asli tetap menolak mutasi405.

Badge kuning berada di dalam hero pada390px dan hilang hanya ketika tidak ada tugas belum dibaca; tugas belum selesai tetap terlihat di halaman tim. CSS animasi1,8 detik×2 (3,6 detik), bukan infinite; reduced motion diuji memberi `animation-name:none`. Daftar dan badge navbar menggunakan source/provider tugas demo yang sama. Tidak ada endpoint laporan keuangan yang diminta Staff.

View `/admin/reports?view=team` aplikasi utama menampilkan layanan belum terhubung tanpa menjalankan legacy laporan keuangan. Analytics existing tanpa view tim dipertahankan. Pengiriman tugas nyata dan filter backend masa stay belum diimplementasikan.

Review independen: tidak ada Critical/Important. Minor ditunda: lock file dapat tertinggal saat proses mati mendadak; recovery manual aman dengan kedua server berhenti didokumentasikan dalam README demo. Tidak ada perbaikan backend, akun nyata, migration, push, atau task eksternal yang diubah.

Publish: verifikasi di atas dilakukan sebelum publish. Pada permintaan user berikutnya, perubahan frontend terkait di-commit dan di-push ke `feat/z8qu5d2u07-dashboard_operasional`; tidak ada merge ke dev atau PR. Runtime JSON, skill dan pekerjaan QA akun terpisah tidak disertakan.

## Jalankan ulang
```powershell
$env:PLAYWRIGHT_MODULE_PATH='C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
$env:BROWSER_EXECUTABLE_PATH='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
node tests/dashboard-demo-flows.mjs
node tests/dashboard-demo-browser.mjs
node tests/admin-visual-browser.mjs
$env:DASHBOARD_QA_OUTPUT='docs/qa/dashboard-demo-flows/dashboard-regression'
node tests/dashboard-browser.mjs
node --test tests/*.test.mjs
npm run build
```

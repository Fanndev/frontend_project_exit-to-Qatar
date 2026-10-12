# Dashboard operasional — z8qu5d2u07

Tanggal: 11 Oktober 2026 (Asia/Singapore).

Task: [FE Dashboard Operasional Staff dan Super Admin](https://app.clickup.com/t/z8qu5d2u07).

Branch: `feat/z8qu5d2u07-dashboard_operasional`.
Baseline frontend: `de47c5a`; backend snapshot: `551964d`.

## Hasil

Implementasi dashboard dan pengujian dalam scope selesai. **Jangan menganggap
seluruh navigasi end-to-end sudah clear**: guard pembayaran Staff serta filter
halaman tujuan yang belum tersedia tetap menjadi dependency/temuan terpisah.
Tidak ada perubahan backend, sidebar, route guard, sesi, halaman tujuan, guest,
atau flow invoice/pembayaran/refund. Status ClickUp tidak ditutup oleh run ini.

| Pemeriksaan | Hasil |
| --- | --- |
| Semua suite Node yang tersedia di tests/*.test.mjs | 51 PASS (9 dashboard + 42 regresi akun) |
| Browser dashboard dengan HTTP fixture | 14 PASS, 0 FAIL; response fixture bukan klaim backend live |
| Browser login/request Django nyata + PostgreSQL | Staff 375px PASS; Super Admin 1440px PASS |
| Test dashboard backend existing di PostgreSQL | 5 PASS, tanpa skip |
| TypeScript + Vite production build | PASS |
| ESLint file dashboard/helper yang diubah | PASS |
| Script navigasi existing | PASS; pemeriksaan layout berbasis nama class diganti dengan geometri browser |
| Python helper compile; git diff --check | PASS |

Build masih memberi warning existing: 404.tsx sekaligus diimpor static/dynamic,
serta chunk aplikasi >500 kB. Tidak ditangani karena di luar scope. Tidak
mengklaim lint seluruh repo atau pengujian seluruh bisnis aplikasi lulus dari
hasil scoped lint/test ini.

## Perubahan dan kontrak

- Page Dashboard.tsx hanya menghubungkan layout, role, state, dan komponen.
- features/admin-dashboard/dashboardData.ts memvalidasi dan memproyeksikan field
  operasional; payload keuangan tidak disimpan di snapshot Staff.
- useDashboard.ts mengambil `/api/v1/admin/reports/dashboard/`, membatalkan
  request lama, mempertahankan snapshot sukses saat refresh gagal dengan label
  data terakhir, dan tidak mengubah timestamp sukses pada kegagalan.
- OperationalDashboard.tsx menampilkan prioritas, ringkasan, aksi cepat,
  keberangkatan, paket, dan operational_activity. Urutan/tahap/hitungan dari
  backend; tidak ada perhitungan total dari list yang terpotong pagination.
- FinancialDashboard.tsx hanya mounted untuk role admin. KPI/report existing
  tetap digunakan; tidak ada penjumlahan invoice, rumus profit, atau endpoint
  baru. Kontrol Hari/Minggu/Bulan, layanan paket, dan pagination dipertahankan.
  Request performance memakai limit=100 yang sudah didukung endpoint existing
  (default backend 5 akan membuat paginator lima baris tidak terjangkau).
  Ringkasan keuangan menampilkan maksimal 100 paket yang dikembalikan server;
  daftar operasional tidak memakai endpoint/ranking keuangan ini.
- Data lokal di-remount saat identitas/token/role berubah, memanfaatkan fondasi
  sesi existing, tanpa mengimplementasikan ulang otorisasi.
- Layout menggunakan token Qatar existing, Lucide, target kontrol minimal 44px,
  focus visible, progress kursi, dan state status/alert. CSS global link/button/
  heading/list diatasi di dashboard saja; tidak mengubah stylesheet global.

UI/UX Pro Max memandu hierarchy prioritas, akses keyboard, kontras, skeleton,
empty/error/retry, reflow mobile, dan penggunaan token existing. Tidak ada
dependency produk baru. Formatter dijalankan sebagai tooling sementara, bukan
ditambahkan ke package.json/lockfile.

## Acceptance criteria

| # | Kriteria | Verifikasi |
| --- | --- | --- |
| 1 | 4 prioritas, 3 totals, keberangkatan/paket/aktivitas/5 aksi untuk kedua role | PASS browser kedua role dan live backend |
| 2 | Label hari ini/7 hari; angka backend, bukan estimasi pagination | PASS; fixture membedakan total 731 dari list/KPI 3; live priority 1/1/2/1 |
| 3 | Antrean terfilter dan detail paket terpilih | Detail/href PASS; filter tujuan PARTIAL, lihat temuan di bawah |
| 4 | Tahap/keterisian sesuai response; layanan tanpa bus tidak palsu | PASS; null menjadi Tanpa bus aktif; check-in hanya bila dua field disediakan backend |
| 5 | Staff tidak melihat income/finance/profit/ranking | PASS; payload fixture sengaja menyertakan finance tetapi tidak dirender/disimpan oleh snapshot Staff |
| 6 | Tidak ada request finance/fallback agregasi invoice Staff | PASS fixture + log HTTP nyata; Staff hanya login/me/dashboard pada live run |
| 7 | Informasi dan kontrol keuangan Admin existing | PASS chart/KPI/distribusi/pendapatan paket; periode/layanan; next/previous/reset pagination |
| 8 | Akses invoice/verifikasi/refund Staff tetap tersedia | Invoice/refund link tetap tersedia; pembayaran BLOCKED oleh guard existing, tidak diubah task ini |
| 9 | Loading/error bukan angka nol palsu | PASS slow/error/malformed/403; error dengan retry |
| 10 | Kosong informatif; refresh dan waktu sukses | PASS kedua role kosong; retry/refresh; timestamp tetap saat gagal |
| 11 | Desktop/mobile tidak terpotong | PASS 375/812/1024/1440/1920px, collapse desktop, dark theme, reduced motion; screenshot ditinjau |
| 12 | Hasil kedua role/navigation/states dicatat; failure luar scope dilaporkan | PASS dokumentasi, dengan dependency navigasi tetap terbuka |

## Temuan di luar scope

1. **Staff verifikasi pembayaran masih ditolak guard.** Tombol menuju
   `/admin/payments?status=pending` bekerja, tetapi navigation.ts masih memberi
   akses payments hanya super_admin. Browser mengonfirmasi halaman Akses halaman
   dibatasi. Ditindaklanjuti dalam task akses keuangan/role
   [z8qu5d2re3](https://app.clickup.com/t/z8qu5d2re3), bukan dengan mengubah guard
   dari dashboard.
2. **Filter status URL pembayaran belum tersedia.** payments/page.tsx membaca
   parameter invoice, sedangkan filterStatus awal all; status=pending dari link
   dashboard belum diadopsi. Bukti yang perlu verifikasi dihitung lebih spesifik
   backend (pending dengan bukti manual); tidak membuat filter proof baru pada
   halaman pembayaran di task ini.
3. **Filter approval URL belum persis diterapkan ke filter status.** customers/
   page.tsx membuka tab pending sebagai default, tetapi filterStatus awal kosong;
   status=pending_approval belum mengisi filter status. Dashboard mengirim route
   existing yang sama, tanpa mengubah daftar/flow approval.
4. **Filter rentang keberangkatan dari URL belum tersedia.** Kartu 7 hari menuju
   daftar jadwal existing tanpa mengarang parameter yang tidak didukung. Daftar
   tujuh hari dan detail package_id pada dashboard sendiri sudah akurat.

Pengujian link/guard tidak menyatakan daftar tujuan sudah menyaring persis
seperti counter. Resolusi empat temuan ini diperlukan untuk menutup seluruh
acceptance navigasi end-to-end; isi halaman tujuan tetap di luar pengujian.

## Bukti dan isolasi

- browser-results.json: 14 probe, HTTP request fixture, tidak ada pageerror.
- live-browser-results.json: login/JWT serta response accounts/reports nyata
  dari Django dengan PostgreSQL **15.19**, DB **qa_accounts_dashboard** dalam
  container khusus tanpa volume; password/token response teredaksi.
- Data dummy live: satu approval, satu bukti pending, keberangkatan hari ini dan
  hari +6 (hari +7 tidak masuk), satu check-in hari ini, bus 3/20 kursi (termasuk
  kursi pending approval), paket Visa tanpa bus. Satu pembayaran success 100.000
  untuk memverifikasi keuangan Admin. Akun/data nyata tidak disentuh.
- Snapshot backend diekspor dengan git archive, tidak mengubah checkout/backend
  schema produksi. Media/cache/email/Celery dan kredensial dummy memakai QA
  settings backend. API bisnis selain accounts/reports diberi fixture kosong
  dalam browser; bukan pengujian CORS/proxy deployment atau bisnis halaman lain.
- Helper menolak database/folder non-QA dan seed jika user sudah ada. Fixture
  manifest dengan password dummy hanya berada di TEMP, tidak dipush.
- Screenshot: staff/admin desktop/mobile, data kosong, refresh-error, dark, dan
  live-staff/live-admin. Artefak eksperimen awal bukan bukti hasil final.
- Review kode menemukan kasus halaman kosong saat refresh menyusutkan hasil;
  regresi red/green dan clamp halaman menanganinya. Coverage pagination juga
  ditambahkan. Graphify code update selesai; warning parser pada
  file lama create_dialog.tsx/detail_backup.tsx/test_api.ts tidak diperbaiki.

## Menjalankan ulang

Tidak ada perubahan package.json dalam commit fitur. Dari root frontend:

```powershell
node --test tests/dashboard-data.test.mjs tests/staff-directory.test.mjs tests/staff-account-flow.test.mjs
node scripts/test-admin-navigation.mjs
npm run build
npx eslint src/features/admin-dashboard src/pages/admin/sections/Dashboard.tsx tests/dashboard*.mjs scripts/test-admin-navigation.mjs
$env:PLAYWRIGHT_MODULE_PATH='C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
$env:BROWSER_EXECUTABLE_PATH='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
node tests/dashboard-browser.mjs
```

Integrasi live memerlukan virtualenv backend dan Docker/PostgreSQL terisolasi:

```powershell
$qaRoot=Join-Path $env:TEMP ('exit-accounts-qa-dashboard-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path (Join-Path $qaRoot 'backend') | Out-Null
$qaArchive=Join-Path $qaRoot 'backend.tar'
git -C ../project-exit-to-Qatar archive --format=tar --output=$qaArchive 551964d
tar -xf $qaArchive -C (Join-Path $qaRoot 'backend')
$env:DASHBOARD_QA_ROOT=$qaRoot
$env:DASHBOARD_QA_DATABASE='qa_accounts_dashboard'
$env:DASHBOARD_QA_DB_PASSWORD='isolated_qa_only'
$env:DASHBOARD_QA_DB_PORT='61359'
$qaPython='C:/fanndev/project/exitbymisykat/project-exit-to-Qatar/.venv/Scripts/python.exe'
docker run -d --name exit-dashboard-qa-z8qu5d2u07 -p 127.0.0.1:61359:5432 -e POSTGRES_PASSWORD=isolated_qa_only -e POSTGRES_DB=qa_accounts_dashboard postgres:15-alpine
# Pastikan container/port nama tersebut belum dipakai. Tunggu pg_isready sukses.
docker exec exit-dashboard-qa-z8qu5d2u07 pg_isready -U postgres
& $qaPython -X utf8 tests/dashboard_live.py migrate --noinput
& $qaPython -X utf8 tests/dashboard_live.py test v1.reports.tests_dashboard --noinput
& $qaPython -X utf8 tests/dashboard_live.py seed
& $qaPython -X utf8 tests/dashboard_live.py runserver 127.0.0.1:18001 --noreload
# Terminal lain, env DASHBOARD_QA_ROOT dan runtime browser yang sama:
node tests/dashboard-live-browser.mjs
```

Helper server QA dan container milik run ini dihentikan setelah bukti disimpan.
Fixture disposable dapat dibuat ulang; jangan menghapus database atau container
development lain. Folder sumber TEMP/bukti dipertahankan untuk audit.

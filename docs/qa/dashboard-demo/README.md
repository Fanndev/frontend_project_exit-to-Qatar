# Dashboard demo frontend — 12 Oktober 2026

Revisi owner: hapus Pekerjaan Prioritas, urutan ringkasan Total Jamaah → Total Batal → Bus Aktif → Paket Aktif → Pendapatan Bulanan. Staff tidak menampilkan pendapatan; memiliki empat kartu operasional. Aksi cepat tetap tersedia.

## Preview siap dilihat
- Super Admin: http://127.0.0.1:5198/admin/dashboard
- Staff: http://127.0.0.1:5199/admin/dashboard
- Login otomatis menggunakan sesi **demo sintetis**, bukan akun backend. Setiap halaman menampilkan label DATA DEMO.
- Aplikasi utama di port 5173 tetap memakai API/backend asli. Data Total Batal belum ada pada kontrak backend; kartu menampilkan `—` secara jujur.
- Bus/paket memakai format compact `total/sudah berangkat` dengan keterangan. Hitungan berangkat yang belum disediakan backend tampil `—`, bukan perkiraan.
- Form tugas: Super Admin membuka `/admin/reports?view=team`, lalu **Beri Tugas**. Di aplikasi utama view tim hanya menampilkan status belum terhubung, tanpa meminta laporan keuangan untuk Staff.
- Staff menerima tugas baru lewat tombol kuning di pojok kanan atas hero dashboard. Animasi 3,6 detik lalu berhenti; reduced motion mematikannya. Hitungan adalah tugas **belum dibaca**, bukan semua tugas belum selesai.

## Seeder dan menjalankan ulang
```powershell
node scripts/seed-dashboard-demo.mjs --date 2026-10-12
node scripts/preview-dashboard-demo.mjs --role admin --port 5198
# terminal lain
node scripts/preview-dashboard-demo.mjs --role staff --port 5199
```

Output seed default: `.qa_runtime/dashboard-demo/seed.json`. `--output` dapat dipakai untuk fixture pengujian di direktori terpisah. Seed untuk tanggal sama menghasilkan isi yang sama; input tanggal kalender invalid ditolak. Saat mengganti seed, restart server preview untuk memuat fixture baru.

## Isi data sintetis
- 1800 jamaah, 55 batal, 18 bus aktif, 12 paket aktif dan pendapatan bulan berjalan Rp690 juta khusus Admin.
- Keberangkatan hari ini/+3/+5 hari, keterisian bus, check-in dan layanan tanpa bus.
- Semua 12 paket aktif disediakan; jumlah bus pada daftar sama dengan ringkasan.
- Masa tinggal Saudi: 0–20 (32), 21–30 (154), 31–60 (278), 61–80 (122), 81–90 (28), >=91 (3). Total 617. Legenda angka/text mendampingi donut.
- Countdown visa terpisah: lewat 3 hari, berakhir hari ini, sisa 5 dan 14 hari. Tidak menganggap lama tinggal >=91 selalu overstay legal.
- Empat layanan dengan total konsisten: Exit Qatar 1250, Visa Only 370, Reactivation Visa 140, Paket LA 40.
- Aktivitas, grafik harian/mingguan/bulanan, distribusi metode pembayaran, pendapatan per paket dan filter existing.
- Tugas contoh harga 4 juta menjadi 5 juta di headbar. Klik Staff menandai dibaca dalam penyimpanan demo bersama; tidak mengubah harga. Admin membuka instruksi tidak menandai tugas penerima sebagai dibaca.
- Klik irisan/legenda masa stay membuka Jamaah demo dengan filter URL. Filter terlihat, tetap berlaku saat reload/pagination, dan dapat dihapus; dataset lengkap617 digunakan, tidak menyimpulkan hitungan dari satu halaman.

## Batas keamanan
Seeder menggunakan Node filesystem saja: tanpa Django, DB connection, network API, migration, delete, atau reset akun. Server preview menggunakan `configFile:false` sehingga proxy backend existing tidak terbawa, binds `127.0.0.1`, menolak port 5173/8000, dan menolak seluruh non-GET `/api/*` dengan 405. Role actor dikunci pada server preview, bukan query URL/JWT payload. Endpoint keuangan mengembalikan 403 untuk Staff.

Payload tambahan monitoring/tugas hanya dikenali bila `import.meta.env.DEV` dan flag yang didefinisikan server preview bernilai true. Build production dan dev normal mengabaikan payload/query preview. Ini fixture UI, **bukan pengujian otorisasi backend**. Tujuan yang disimulasikan kini dashboard, Jamaah dan Tugas & Laporan Tim. Tujuan lain mengembalikan 404 penjelasan, bukan meneruskan request ke backend.

Tugas demo memakai namespace terpisah `/__dashboard_demo/tasks`, bukan API produksi. Hanya namespace ini menerima create oleh actor Admin demo serta read/complete oleh actor Staff demo. Data disimpan dalam sidecar `seed.json.tasks.json` dengan marker sintetis, lock eksklusif dan rename atomik. Role tidak diambil dari payload; origin mutasi diperiksa. Semua non-GET `/api/*` tetap ditolak405. Perubahan tugas sinkron antara kedua port melalui polling5 detik atau saat window mendapat fokus. Ini penyimpanan fixture lokal, bukan backend bisnis atau pengubahan database.

Catatan recovery: penghentian proses mendadak saat menulis dapat meninggalkan `seed.json.tasks.json.lock`. Jika muncul pesan pembaruan sedang berlangsung terus-menerus, hentikan **kedua** server demo dahulu, verifikasi file lock berada tepat di direktori seed demo yang digunakan, lalu hapus hanya file `.lock` tersebut. Jangan menghapus `seed.json.tasks.json` (berisi tugas owner) dan jangan menghapus lock saat server masih bekerja. Recovery otomatis belum ditambahkan.

Cache Vite dipisahkan per port preview untuk mencegah invalidasi dependency silang antara server Admin, Staff dan dev utama. Pengujian sebelumnya sempat menemukan fetch modul Staff gagal dengan cache bersama; setelah cache terpisah, kedua role pass.

## QA
```powershell
node --test tests/*.test.mjs
$env:PLAYWRIGHT_MODULE_PATH='C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
$env:BROWSER_EXECUTABLE_PATH='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
node tests/dashboard-demo-browser.mjs
node tests/admin-visual-browser.mjs
$env:DASHBOARD_QA_OUTPUT='docs/qa/dashboard-demo/dashboard-regression'
node tests/dashboard-browser.mjs
npm run build
```

Bukti: 54 unit test pass (termasuk reproducibility, invalid date dan production/normal-dev gate), dua skenario browser lengkap Admin/Staff pass, 13 visual check aplikasi utama pass, 14 regresi dashboard pass. Screenshot di folder ini menggunakan data demo, bukan statistik nyata. Build pass dengan warning chunk besar/import 404 existing. Focused lint dashboard/layout/topbar pass.

Review independen tidak menemukan Critical/Important code defect; satu kegagalan lingkungan Vite pada browser Staff ditangani dengan cache terpisah lalu kedua role diuji ulang. Tidak ada push, backend change, seed PostgreSQL, perubahan akun nyata, atau task ClickUp yang ditutup.

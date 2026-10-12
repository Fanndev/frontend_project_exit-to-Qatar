# Admin visual refresh — 12 Oktober 2026

## Hasil yang diterapkan
- Fondasi styling admin terisolasi: cream, kartu putih, maroon, serif heading, UI Geist, navbar sederhana dan sidebar fixed/collapsed/mobile drawer.
- Dashboard existing dipresentasikan ulang tanpa perubahan data/API/role. Admin melihat 3 operasional + 2 keuangan; Staff hanya 3 operasional. Seluruh prioritas, aksi, aktivitas, keberangkatan, paket dan kontrol grafik keuangan tetap tersedia.
- Pilot Jamaah list/form/detail dan login diperhalus. Shared theme menjangkau AdminLayout, tetapi seluruh modal/modul belum menjalani redesign individual.
- Hero mengikuti revisi owner: perbukitan batu kapur Qatar, bukan Kaaba.
- Monitoring lama tinggal, countdown visa terpisah, empat kategori layanan dan tugas Staff ditampilkan sebagai **belum terhubung**. Grafik berisi ring netral dan hitungan `—`, bukan angka 0 palsu. Belum ada pengiriman/penerimaan tugas live.

## Bukti verifikasi
| Pemeriksaan | Hasil |
| --- | --- |
| `node --test tests/*.test.mjs` | 51 pass, 0 fail; `unit-tests.log` |
| `node tests/admin-visual-browser.mjs` | 13 pass, 0 fail; `browser-results.json` |
| `node tests/dashboard-browser.mjs` | 14 pass, 0 fail; `dashboard-regression/browser-results.json` |
| `npm run build` | Pass; `build.log` |
| ESLint layout/dashboard/navigation yang disentuh | Pass; tidak mengklaim lint seluruh repository |
| FE proxy `/api/v1/paket/` ke BE development | HTTP 200 |
| Guest `/kontak` computed styles sebelum/sesudah | Identik; `guest-baseline.json`, `guest-before.png`, `guest-after.png` |

Browser menggunakan response fixture di batas HTTP, komponen dan CSS aplikasi asli, Edge headless, serta reduced motion. Tidak mengganti sumber permission aplikasi dengan preview role. Lebar 390/768/1024/1440 diperiksa; test regresi juga landscape. Angka pada screenshot bukti adalah **fixture pengujian**, bukan klaim statistik development nyata.

Red/green: sebelum implementasi, kartu summary belum ada dan judul Jamaah belum sesuai. Dua isu review kemudian direproduksi: angka nominal pecah ke dua baris, tombol kategori mewarisi hover shadow/translate global. Keduanya sekarang pass setelah angka memakai lebar kartu penuh dan specificity reset scoped diperbaiki. Brand terpotong direproduksi lalu diperbaiki; arrow collapsed tetap utuh dan sidebar fixed saat scroll.

Warning build existing: impor 404 statis+dinamis dan chunk >500kB. Tidak memperluas pekerjaan ke optimasi bundling.

## Review dan batasan
Review independen: tidak ada Critical; Important angka/hover sudah diperbaiki dan diuji. Branding dinaikkan menjadi Important sesuai kebutuhan owner lalu diperbaiki. Minor ditunda: portal dialog/popover generik memperoleh token admin, tetapi belum semua reset/typography descendant dan redesign individual diterapkan.

Tidak diuji ulang: transaksi/mutasi Jamaah dan submission login ke akun nyata; tidak ada seed/reset akun nyata. Pengujian dashboard API pada PostgreSQL telah dilakukan di task sebelumnya, tidak diklaim sebagai pengujian baru pada refresh visual ini. Pemeriksaan live kali ini terbatas pada readiness koneksi FE→BE HTTP 200.

Revisi monitoring live dan tugas Staff belum selesai; kebutuhan sumber data/akses dicatat di [BACKEND-HANDOVER.md](BACKEND-HANDOVER.md). Halaman tujuan dan mekanisme role tidak diubah. Isu filter/guard tujuan dari task dashboard sebelumnya tetap out of scope.

## Asset
Built-in ImageGen dipakai, bukan fallback CLI. Aset final: `public/images/admin/qatar-hills-hero.jpg` (236401 bytes); sumber generasi disimpan terpisah di Codex. Aset Kaaba lokal yang tidak digunakan dihapus, sumber generasinya tetap tersedia.

Final prompt: “Use case: photorealistic-natural. Decorative wide hero background for an Umrah travel operations admin dashboard. Replace the previous Kaaba concept completely with a respectful desert landscape of Qatar, inspired by the low limestone hills and rocky mesas around Zekreet and Ras Abrouq. Realistic Qatar terrain: low golden beige limestone escarpments and wind-shaped rocky hills, sandy desert foreground, warm hazy evening sky. No enormous alpine peaks, no snow, no Kaaba, no mosques, no sacred sites, no buildings, no people. Wide panoramic 3:1 composition, main sculptural rocky hill formations occupy right third, generous deep burgundy negative space on left for HTML text. Elegant subtle maroon/burgundy duotone wash blending into warm sand on right; muted gold details, premium editorial landscape photographic-style illustration. No words, typography, logos, watermark or UI controls.”

## Jalankan ulang
```powershell
$env:PLAYWRIGHT_MODULE_PATH='C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
$env:BROWSER_EXECUTABLE_PATH='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
node tests/admin-visual-browser.mjs
$env:DASHBOARD_QA_OUTPUT='docs/qa/admin-visual-refresh/dashboard-regression'
node tests/dashboard-browser.mjs
node --test tests/*.test.mjs
npm run build
```

Tidak mengubah backend, menambah dependency, push, merge, atau menutup task. Perubahan terkait tetap di checkout fitur yang sedang berjalan; dirty files unrelated dan edit label navigasi eksternal dipertahankan.

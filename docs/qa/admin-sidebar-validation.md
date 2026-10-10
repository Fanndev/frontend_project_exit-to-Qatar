# Validasi navigasi sidebar Super Admin dan Staff

Tanggal: 2026-10-10. Backend acuan: branch `dev`, commit `19c347e`.
Kontrak: `docs/staff-super-admin-access.md` pada repository backend.

## Hasil acceptance criteria

| Kriteria | Hasil FE |
| --- | --- |
| Struktur Super Admin sesuai diagram | Lulus: 15 menu pada empat grup |
| Struktur Staff sesuai diagram | Lulus: 12 menu pada empat grup |
| Route aktif akurat | Lulus, termasuk form/detail, query tambahan, dan variasi case/encoding |
| Sidebar tidak overflow | Lulus pada enam breakpoint, expanded/collapsed/drawer |
| Menu tanpa akses tidak terlihat | Lulus; URL menu khusus Admin juga ditahan sebelum halaman tujuan dirender |

Keputusan pengguna yang tetap berlaku: Blacklist tersedia pada kedua role; Pesan dan
Kesan tetap halaman kosong pada kedua role; Kwitansi satu menu langsung tanpa submenu.
Grup Keuangan Super Admin bisa dibuka/tutup. Staff memiliki Kwitansi dan Refund langsung.

## Kontrak role dan penanganan sesi

Backend mengirim `role: "admin" | "staff"` pada response login, bukan pada flag JWT.
`admin` dipetakan ke navigasi Super Admin; `staff` ke navigasi Staff. Tidak ada subtype
Staff Umum/Hotel/Visa/Exit to Qatar yang berbeda pada kontrak ini; seluruhnya memakai Staff.

FE menyimpan role response login pada `adminSession`, terikat pada access token yang
sama dengan `accessToken`. Refresh mempertahankan role. Logout, expiry, dan API 401
membersihkan sesi. Sesi lama tanpa metadata role, token yang tidak cocok, dan role tidak
dikenal harus login ulang. Flag Django `is_superuser` tidak memberikan akses navigasi.

Guard berada sebelum `Outlet` pada route admin, dengan login tetap di luar guard.
Staff yang membuka `/admin/staffs` beserta turunannya, `/admin/payments`, atau
`/admin/reports?view=receipts` melihat pemberitahuan akses dibatasi. Halaman tujuan tidak
mount dan tidak meminta API. Aturan guard berasal dari konfigurasi menu yang sama.
URL yang tidak dikenal tetap memakai penanganan 404 aplikasi; tidak ada endpoint baru.

Ini pembatasan UI, bukan pengganti otorisasi server. Penyimpanan browser bukan bukti
izin yang dipercaya backend. Pengujian permission API backend sengaja tidak dilakukan.

## Bukti pengujian

- `npm run test:admin-navigation`: filtering kedua role, grup/href, active state,
  shared/denied routes, case dan encoding, serta reports query.
- `npm run test:admin-auth:browser`: form login memakai fixture response kontrak terbaru,
  refresh, logout, denial URL tanpa request halaman tujuan, dan penolakan sesi legacy,
  mismatch, expired, serta unknown role. Regresi search navbar juga memastikan filter
  Jamaah yang sudah dipilih tetap dikirim saat pencarian baru dilakukan.
- `npm run test:admin-sidebar:browser`: kedua role pada 1440x900, 1024x768, 768x600,
  767x600, 375x667, dan 667x375. Fixed position, no horizontal scrolling, lower menu
  reachability, full mobile navigation, keyboard disclosure, active state, icon rail,
  drawer close/control/Escape, serta direct URL tanpa sesi diuji.
- `npm run build`: berhasil. Peringatan Vite: mixed import halaman 404 dan chunk >500 kB.
- ESLint scoped pada navigation feature, auth store/types, layout/router, dan skrip QA: lulus.

Semua browser memakai konteks terisolasi dan intercept API; login fixture tidak mengubah
akun, data, ataupun sesi browser pengguna. Ini QA integrasi kontrak FE, bukan klaim
pengujian akun produksi atau permission API. Isi bisnis halaman tidak masuk cakupan.

## Temuan yang diperbaiki

1. Super Admin salah tampil sebagai Staff karena role response login sebelumnya diabaikan.
2. URL khusus Admin bisa dirender Staff karena belum ada guard role frontend.
3. Search navbar melepas filter Jamaah karena ref berisi nama state UI, bukan nama request
   options. Ref kini memakai mapping `currentFilters()` yang sama dengan filter lainnya.

Tes regresi memperlihatkan kegagalan sebelum perbaikan role, case URL, dan filter search,
lalu lulus setelah perbaikan. Review read-only tidak menyisakan temuan actionable.

## Batasan dan utang di luar task

Lint seluruh repository masih gagal: 675 error dan 29 warning pada snapshot sebelum
perbaikan kecil filter search. Pada file legacy yang ikut disentuh, jumlah error/warning
dibanding HEAD tetap sama: axios 2/0, sidebar primitive 1/0, Dashboard 35/1, customers 88/1.
Tidak dilakukan pembersihan lint seluruh repo pada task sidebar ini.

Laporan Tim dan Laporan Kwitansi menggunakan route laporan yang sama dengan parameter
berbeda. Isi laporan lama belum dipisahkan berdasarkan role; request/komponen finansial
pada halaman bisnis perlu ditangani pada task laporan/dashboard berikutnya. Sidebar dan
guard tidak mengklaim menyelesaikan perubahan konten tersebut.

Graphify diperbarui secara AST-only sesuai aturan proyek. Parser masih melaporkan partial
extraction pada `create_dialog.tsx`, `detail_backup.tsx`, dan `test_api.ts` yang sudah ada.
Metadata/tools lokal dan `agents.md` yang tidak termasuk implementasi sidebar tidak ikut push.

## Reproduksi browser QA

Sediakan Playwright dan browser Edge, lalu jalankan kedua skrip browser terhadap Vite.
`PLAYWRIGHT_MODULE_PATH` dapat menunjuk instalasi Playwright eksternal;
`SIDEBAR_QA_BROWSER_PATH` dapat menunjuk executable browser;
`SIDEBAR_QA_BASE_URL` default `http://127.0.0.1:5173`.

Pengguna sesi lama perlu login ulang sekali untuk menerima role dari backend terbaru.

# Verifikasi frontend Akun & Akses

Tanggal: 10 Oktober 2026.

Task: [FE akun dan ringkasan akses](https://app.clickup.com/t/1100330000019581/z8qu5d2vz3).

## Implementasi

- `/admin/staffs` memiliki panel Akun & Akses dan Kontak Tampilan Web yang terpisah, termasuk navigasi tab dengan keyboard.
- Label role aplikasi `admin` adalah **Super Admin**; `staff` adalah **Staff**. Role otorisasi menggunakan `useAuthStore.role` dari sesi login yang sudah diselaraskan di dev. Flag Django `is_staff`/`is_superuser` dan claim role JWT tidak dipakai untuk memberikan hak kelola akun.
- Ringkasan dua role bersifat read-only. Laporan, profit, dan agregat keuangan dinyatakan khusus Super Admin; enforcement modul keuangan tetap merupakan cakupan [task akses keuangan](https://app.clickup.com/t/z8qu5d2re3).
- Detail/edit hanya ditawarkan ketika role sesi dapat dikenali sebagai `admin` dan target `staff`, sesuai endpoint detail/update yang tersedia. Tidak ada UI perubahan role, penghapusan, atau bulk mutation pada daftar akun.
- Respons array lengkap menggunakan pencarian/filter/pagination lokal atas keseluruhan data yang diizinkan. Respons paginated proyek (`data` + `pagination`) dan DRF (`results` + `count`) menggunakan metadata server; halaman parsial tidak difilter ulang di client dan total tidak ditebak dari panjang halaman.
- `directoryStaffs` berisi hasil daftar terbaru. `staffs` tetap menjadi cache akun untuk kompatibilitas form/detail existing; keduanya dibersihkan pada perubahan sesi atau error. Respons lama tidak boleh menimpa request baru.
- Loading dan error menampilkan jumlah belum tersedia. HTTP 403 membersihkan data akun dan menampilkan akses ditolak; tab kontak publik tetap tersedia.

## Pengujian

Tes memakai HTTP boundary/API tiruan; tidak login dengan kredensial nyata, mengubah akun backend, atau mengirim notifikasi.

| Pemeriksaan | Hasil |
| --- | --- |
| Role tetap, label, dan tidak menggunakan flag Django untuk mengizinkan aksi | Lulus tes logika |
| Total metadata API, query search/role/status/page gabungan | Lulus tes logika dan browser |
| Pagination mempertahankan filter; perubahan filter kembali ke halaman 1 | Lulus tes browser |
| Array lengkap tanpa pagination; jumlah seluruh hasil, bukan satu halaman | Lulus tes logika dan browser |
| Loading, kosong, filter tanpa hasil, 500/retry, dan 403 tanpa data sebelumnya | Lulus tes logika dan browser |
| Respons request terlambat dan pergantian sesi | Lulus tes logika |
| Cache akun di luar halaman/filter tetap tersedia bagi form existing | Lulus tes regresi; gagal sebelum perbaikan |
| Super Admin melihat kedua role; Staff hanya data yang dikembalikan API tanpa aksi kelola | Lulus browser komponen dengan API tiruan; guard dev tetap menolak rute halaman untuk Staff |
| JWT tidak memiliki role; otorisasi memakai role sesi login dev | Lulus tes logika dan browser |
| Tab kontak memakai endpoint kontak; keyboard ArrowLeft/ArrowRight/Home | Lulus tes browser |
| Desktop 1440 px, mobile 375 px, dan tidak ada overflow halaman pada 768 px | Lulus tes browser |
| TypeScript dan lint berkas yang berubah | Lulus |
| Build produksi Vite | Lulus; warning existing mengenai import 404 dan ukuran chunk tetap ada |

Total: 12 tes logika lulus, suite browser lulus, dan review ulang perbaikan cache tidak menemukan isu tersisa pada perbaikan tersebut.

Perintah tes logika:

```powershell
node --test tests/staff-directory.test.mjs
node node_modules/typescript/bin/tsc -b
node node_modules/eslint/bin/eslint.js src/pages/admin/sections/staff/AccountDirectory.tsx src/pages/admin/sections/staff/page.tsx src/utils/staffDirectory.ts src/stores/staffStore.ts src/types/staff.ts
node node_modules/vite/bin/vite.js build
```

Tes browser: `node tests/staff-directory-ui.mjs`. Skenario Super Admin menguji halaman aktual; skenario Staff memverifikasi penolakan guard dev kemudian menguji panel akun melalui harness komponen terpisah. Harness tidak menjadi rute produk dan tidak mengubah aturan guard. Jika Playwright bukan dependency lokal, tentukan `PLAYWRIGHT_MODULE_PATH` ke paket Playwright bawaan runtime. `BROWSER_EXECUTABLE_PATH` dapat menunjuk Chrome yang terpasang. Tes menjalankan Vite lokal pada port 5189, menggunakan API tiruan, memblokir request eksternal, dan menutup server/browser setelah selesai.

Bukti tampilan: [desktop](desktop.png), [Staff mobile](mobile-staff.png), [403](403.png).

## Batasan integrasi yang masih perlu diselesaikan

Backend lokal yang diperiksa belum memenuhi seluruh kontrak pada task:

1. `v1/accounts/views.py` mengembalikan hanya akun `role="staff"` dan mensyaratkan `IsAdmin`. Akun Admin tidak dapat ditambahkan ke hasil oleh frontend; Staff saat ini memperoleh 403.
2. Endpoint daftar tidak mendeklarasikan filter atau pagination. Parameter `search`, `role`, `is_active`, `page`, dan `page_size` pada respons paginated diuji terhadap API tiruan mengikuti konvensi proyek; dukungannya belum terverifikasi pada endpoint akun aktual.
3. Backend login lokal yang diperiksa belum mengembalikan `role` pada respons login. Auth/session pada dev terbaru mensyaratkan respons role aplikasi yang valid. Frontend task memakai role sesi tersebut; kontrak login backend harus diselaraskan agar integrasi server aktual dapat diuji.
4. Endpoint detail/update lokal hanya menerima target Staff. Dukungan pengelolaan target Admin, jika diperlukan, membutuhkan kontrak backend yang eksplisit.
5. Sidebar/guard dari dev terbaru tetap mensyaratkan Super Admin untuk `/admin/staffs`. Akibatnya Staff belum dapat membuka halaman aktual atau tab kontak di rute tersebut. Perubahan kebijakan rute/menu perlu diselaraskan dengan task akses keuangan; guard dan sidebar tidak diubah oleh branch ini.

Karena batasan ini, hasil browser membuktikan perilaku frontend terhadap skenario kontrak, bukan integrasi dua role di server aktual. Task belum layak ditandai selesai end-to-end.

Task dan related task belum dapat dibaca/diperbarui melalui konektor ClickUp karena batas harian MCP telah tercapai. Implementasi memakai spesifikasi yang diberikan pengguna di chat.

## Integrasi branch

Branch `codex/staff-accounts-access` dibuat dari `origin/dev` pada commit `8b6879e`, bukan dari main lokal. Perubahan task memakai role sesi login dev dan membersihkan cache saat token atau role berubah. Tes navigasi dev existing tetap lulus. Build worktree memakai junction dependency lokal; warning path font dapat muncul karena dependency berasal dari drive berbeda. Ini tidak mengubah source atau konfigurasi build produk.

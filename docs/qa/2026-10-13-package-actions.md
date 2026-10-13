# QA — z8qu5d3mpk: Aksi Paket Ringkas

Target `/admin/services`, branch `feat/z8qu5d3mpk-aksi_paket`, basis `origin/dev` `f3aa6b5`.

## Perilaku akhir

Setiap baris/kartu mempunyai tombol **Detail** dan menu **Aksi lainnya** (`⋯`). Menu menyediakan Edit Paket, Lihat Bus (Full saja), Kirim Pesan WhatsApp, Ubah Tahapan, Aktifkan/Nonaktifkan, lalu separator dan Hapus Paket dengan warna peringatan. Badge tahapan dan status bersifat baca saja. Ukuran target aksi 44px, posisi tombol tidak membungkus, menu menggunakan portal Radix sehingga tidak terpotong tabel.

Tahapan berubah lewat dialog pilihan dan tombol Simpan Tahapan. Full dan Visa memakai pilihan resmi `PackageStageTransitionService`. Validasi aktivasi Full tanpa bus yang sudah ada tetap berlaku: opsi Aktifkan nonaktif dengan keterangan untuk menambahkan bus. Pembatalan dialog tidak mengirim request. Saat request sedang diproses, tombol/dialog tidak dapat ditutup atau dikirim berulang. Menu/dialog menghormati reduced motion.

Update tahapan/status hanya mengirim PATCH ke `/api/v1/paket/{id}/` dengan field yang diubah. Hapus memakai DELETE existing. Error server muncul di dialog, termasuk HTTP 409 untuk paket bersejarah. Dialog tetap terbuka saat gagal; toast sukses dan refresh hanya menyusul request yang berhasil. Fallback tahapan lama yang menganggap error store sebagai sukses telah dihapus. Tab/filter dipertahankan ketika daftar direfresh.

Aksi massal mempertahankan tiga pilihan, payload bulk-update dan urutan DELETE existing. Konfirmasi kini menunggu hasil request; kegagalan tidak menutup dialog sebagai sukses. Jika penghapusan sebagian sudah berhasil sebelum item selanjutnya ditolak, UI menyebut jumlah yang selesai, memperbarui daftar, dan menyimpan item yang belum terhapus di dialog.

## Permission dan cakupan backend

Kode backend yang diperiksa: `v1/paket/views.py`, `get_permissions`, `destroy`, dan `update`; `v1/core/permissions.py`; `paket/services.py`. Kontrak saat ini menggunakan **IsAdminOrStaff** untuk create/update/destroy/broadcast. Kedua role tetap memiliki Hapus Paket; tidak menambah aturan Admin-only berdasarkan asumsi atau dokumentasi lama. Menu dan handler memakai sesi role existing yang diverifikasi aplikasi; guest tetap ditolak route guard. Server tetap menentukan otorisasi dan validasi akhir.

Tidak ada perubahan backend, izin baru, arsip/pulihkan, alur WhatsApp/bus, desain form edit/tambah, halaman detail tujuan, atau shared MyTable. Form existing dan modal WhatsApp existing tetap digunakan dengan paket yang dipilih.

## Pengujian acceptance criteria

| Kriteria | Hasil |
| --- | --- |
| Hanya Detail + Aksi lainnya; badge baca saja | PASS — jumlah tombol per baris, klik badge tanpa write |
| Label seluruh aksi, separator/peringatan Hapus | PASS — urutan/label menu dan item destructive |
| Detail/Edit memilih paket yang benar | PASS — URL ID, nilai form, cancel, error save, sukses dan filter search tetap |
| Lihat Bus hanya Full, filter paket dipertahankan | PASS — parameter package/packageName dan menu Visa tanpa Bus |
| WhatsApp paket/jamaah yang dipilih | PASS — modal nama paket, GET jamaah by-paket ID yang benar, Batal tanpa broadcast |
| Tahapan layanan resmi, konfirmasi, sukses/error | PASS — payload ID/field tepat, cancel tanpa request, 400/403 satu request tanpa fallback/sukses palsu, Visa stages resmi |
| Aktif/nonaktif dan validasi bus | PASS — konfirmasi/cancel, 500 dan retry, Full tanpa bus disabled, Visa boleh aktif tanpa bus |
| Hapus, penolakan riwayat, cancel/sukses | PASS — 409 detail server tetap terlihat, data tetap ada, delete sukses refresh |
| Aksi massal tetap tersedia | PASS — tiga label/payload existing, cancel, error dan retry, partial DELETE + 409 mempertahankan item terlindungi |
| Admin/Staff/guest | PASS — Admin desktop, Staff mobile dan mutasi Visa, guest direct URL menuju login tanpa write |
| Keyboard/Escape/portal | PASS — buka lewat ArrowDown, Escape mengembalikan fokus, menu di luar table dan dalam batas viewport |
| Mobile tanpa tumpukan/overflow | PASS — kartu 375px menampilkan layanan, tanggal, badge, Detail dan ⋯; lebar halaman tidak melampaui viewport |
| Filter/tab tetap setelah mutasi | PASS — search tetap setelah edit, Visa tetap dipilih setelah tahapan/status berubah; regresi katalog lulus |

## Hasil dan bukti

- `node tests/package-actions-browser.mjs`: **11/11 PASS**. [Request/hasil](package-actions/browser-results.json).
- `node tests/package-catalog-browser.mjs` dengan `PACKAGE_CATALOG_QA_OUTPUT=docs/qa/package-actions/catalog-regression`: **7/7 PASS**. [Regresi](package-actions/catalog-regression/browser-results.json).
- `node --test tests/*.test.mjs`: **78/78 PASS**.
- `npx eslint src/features/package-catalog`: PASS.
- `npm run build`: PASS; warning existing chunk besar dan impor 404 statis/dinamis.
- `git diff --check`: PASS.

Browser memakai aplikasi React asli dengan fixture HTTP dan mutasi in-memory terisolasi di Vite port 5272. Tidak menghapus/mengubah paket nyata atau database. Response error meniru kontrak backend yang diperiksa, termasuk 409 ProtectedError. Pengujian ini tidak diklaim sebagai QA backend permission atau pengiriman WhatsApp nyata; proses pengiriman dan bisnis backend tetap di luar scope.

Runner memakai Playwright (`PLAYWRIGHT_MODULE_PATH`) dan Edge (`BROWSER_EXECUTABLE_PATH`) jika runtime tidak tersedia dari resolusi default, lalu menutup server/browser QA saat selesai.

Screenshot: [Desktop](package-actions/admin-desktop.png), [Menu](package-actions/admin-menu.png), [Penolakan Hapus](package-actions/delete-rejected.png), [Staff mobile](package-actions/staff-mobile.png).

Temuan di luar scope: form edit dan halaman detail existing masih memakai implementasi/aksi mereka sendiri; task ini hanya merapikan daftar. Endpoint arsip tidak ditambahkan ke menu. Kontrak katalog belum menyediakan kategori Reactivation/LA atau filter gabungan server, sebagaimana dicatat pada QA task katalog sebelumnya.

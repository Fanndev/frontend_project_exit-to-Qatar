# Catatan Staff pada banner dan navbar

Rancangan disetujui owner pada 13 Oktober 2026: tombol kuning pada banner Staff, ikon pesan untuk akses global, dan lonceng khusus pendaftaran.

- `StaffNotesMenu` digunakan kembali oleh navbar dan banner, memakai provider/status baca existing. Tidak membuat cache, endpoint, atau timer tambahan.
- Desktop: tombol di pojok kanan atas banner. Mobile/tablet: tombol di bawah sapaan/deskripsi sehingga tidak menutup teks. Jumlah baru berasal dari server; count gagal tetap unknown dan menu menyediakan retry.
- Membuka menu tidak menandai baca. Membuka isi memakai dialog serta PATCH existing. Setelah count nol, tombol netral tetap membuka riwayat.
- Penekanan animasi 2 × 600ms ketika count pertama dimuat positif atau bertambah; tidak dijalankan jika reduced motion aktif. Tidak mengulang ketika count berkurang.
- Lonceng membuka akses antrean persetujuan serta daftar Jamaah existing. Ini akses pendaftaran, belum feed notifikasi pendaftaran atau badge jumlah karena kontrak feed tersebut belum tersedia dalam fitur ini.
- Preview lama tetap memakai fixture terpisah. Demo port 5198 memakai PostgreSQL QA dan backend 8016; satu catatan contoh dikirim lewat form kepada `qa_team_staff`. Akun/data operasional tidak diubah.

## Verifikasi

- `node tests/team-live-browser.mjs`: 8 alur PASS. Termasuk banner/menu tanpa read, pemisahan lonceng, akses pesan pada Jamaah, tombol netral setelah read, keyboard Enter/Escape, mobile tanpa overflow, kegagalan read/count, form dan recipient retry.
- `node tests/dashboard-demo-browser.mjs`: Super Admin dan Staff PASS; preview, refresh, layout serta batas finance existing tetap bekerja.
- ESLint untuk tiga file TSX terkait PASS; `npm run build` PASS (warning ukuran bundle dan import 404 existing).
- UI nyata QA: kirim catatan Admin, logout/login Staff, tombol 1 catatan baru serta ikon pesan jumlah 1; menu memuat isi/pengirim/waktu dan tetap belum dibaca setelah dropdown saja dibuka. Catatan dibiarkan baru supaya owner bisa mencoba sendiri.
- Bukti fixture: `team-live/browser-fixture-results.json`, `staff-banner-desktop.png`, `staff-banner-mobile.png`; bukti preview dalam `dashboard-demo/`.

Pemeriksaan awal menangkap selector preview yang ambigu setelah ada dua pemicu Catatan Admin. Selector kini memilih ikon navbar secara eksplisit. Satu run yang memakai cache Vite awal kehilangan dialog saat reload; run akhir berurutan dan cache hangat lulus. Tidak mengubah perilaku aplikasi untuk mengatasi masalah harness tersebut.

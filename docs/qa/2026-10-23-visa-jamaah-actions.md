# Visa Only: tabel jamaah dan koreksi laporan

Review owner disetujui 23 Oktober 2026. Sebelum push, branch disinkronkan dengan
`origin/dev` FE `0a11a16`; perubahan formatter keuangan partner dipertahankan.

## Batas perubahan

- Detail Visa schema2 memakai halaman penuh dan tabel jamaah terkini. Tab Belum
  Terbit, Sudah Terbit, dan Periksa Status menggunakan status resmi, bukan nama
  paket. Pencarian/pagination lokal diterapkan setelah seluruh halaman sumber dibaca.
- Checkbox hanya tersedia untuk tahap `visa_processing`. Konfirmasi memakai
  endpoint `visa-issued` existing, tanggal eksplisit dan durasi; batal tidak
  menulis data. Kegagalan parsial mempertahankan input dan hanya mengulang yang gagal.
- Setoran Al Hatim/Al Mudhef adalah dua jumlah manual tersimpan, bukan jumlah
  visa terbit atau hasil penjumlahan kedua kelompok. Badge memakai token aplikasi.
- Edit Data laporan mengirim PATCH ID yang sama: dua setoran dan catatan, dengan
  nilai sebelumnya untuk deteksi konflik. Tidak membuat laporan baru, mengganti
  pemilik/paket/format, atau memperbarui snapshot sumber historis.
- Detail jamaah memakai endpoint edit existing dengan whitelist nama, paspor,
  telepon, nomor visa dan dokumen. Tidak mengirim status melalui edit biasa.
- Dialog portalled menghentikan submit bubbling; form editor juga menolak submit
  dari form lain. Mutasi jamaah tidak boleh membuat POST laporan tanpa sengaja.
- Salinan/unduhan laporan tetap menggunakan data tersimpan; tabel jamaah adalah
  data operasional terkini. Salinan menyertakan kelompok status belum diketahui
  dan tidak menggunakan tanggal laporan sebagai tanggal keberangkatan palsu.

## Verifikasi setelah pull dev

| Pemeriksaan | Hasil |
| --- | --- |
| Seluruh unit `tests/*.test.mjs` non-browser | 238 pass |
| `tests/team-report-editor-browser.test.mjs` | 29 pass |
| `npm run build` | Pass; warning chunk besar dan mixed import 404 existing |
| ESLint seluruh TS/TSX yang berubah | Pass |
| BE laporan/Visa/koreksi | 34 pass pada PostgreSQL lokal terisolasi |

Browser mencakup batal, gagal edit, retry parsial, pembaruan badge/list, satu
PATCH tanpa POST laporan baru, sesi, clipboard gagal, keyboard, serta layout
375/768/1024/1440. Ini bukan klaim seluruh suite browser aplikasi lulus.
Pengujian otomatis browser memakai fixture API; runtime nyata PostgreSQL dan
akun demo existing juga telah ditampilkan untuk review owner. Database demo
tidak di-reset. Tidak ada dependency atau migration fitur baru.

Catatan suite BE global dan kontrak PATCH ada di repository backend:
`docs/qa/2026-10-23-visa-report-corrections.md` dan `docs/team-reports-api.md`.
Baseline dev dan fitur sama-sama 701 test dengan 52 failure/18 error; seluruh
70 header kegagalan identik. Ini catatan baseline, bukan klaim suite global pass.
Perubahan test Hotel dari checkout partner tidak disertakan dalam commit fitur ini.

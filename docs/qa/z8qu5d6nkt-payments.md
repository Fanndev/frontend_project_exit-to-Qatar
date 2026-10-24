# Pembayaran gabungan - verifikasi lokal 24 Oktober 2026

Task: [Gabungkan Kwitansi ke Pembayaran dengan Tabel Ringkas](https://app.clickup.com/t/z8qu5d6nkt).
Perubahan hanya di frontend. Tidak ada perubahan BE, dependency, migration, data aplikasi utama, provider, push atau data ClickUp.

Hasil akhir:

- 59 test unit/regresi terkait lulus, termasuk test izin navigasi Pembayaran yang terfokus.
- 16 test browser dengan respons sintetis lulus: loading/empty/error/403/retry, filter, keyboard/fokus, pagination, status, sesi berubah, serta unduhan gagal/tertunda.
- 85 pemeriksaan integrasi browser + HTTP Django/PostgreSQL aktual lulus tanpa mock payload API.
- 8 PDF yang disimpan browser identik byte-per-byte dengan respons HTTP BE; header MIME, filename server, signature, EOF, struktur PDF, nomor invoice, jamaah, status, mata uang dan nominal terverifikasi.
- Build frontend lulus. Peringatan bundler tentang ukuran chunk dan impor 404 tetap ada.

| Acceptance criteria | Bukti |
| --- | --- |
| Menu Kwitansi hilang, route lama tetap membuka invoice yang tepat | Test navigasi terfokus, browser redirect, serta route detail legacy melalui BE aktual; filter dan halaman tetap tersimpan setelah detail ditutup. |
| Satu daftar enam kolom, sumber lapangan tetap terpisah | Tabel aktual berisi 10 baris; seluruh 24 catatan server ditelusuri di tiga halaman tanpa identity ganda. Dua laporan yang menautkan payment sama tetap satu payment. |
| Tagihan belum dibayar dan status pembayaran terpisah | Nilai transaksi tagihan null, dua cicilan bernominal sama tetap dua baris, failed tidak berubah sukses walaupun invoice berstatus lunas. |
| Search/filter/pagination di server | Request page_size=10 aktual; pencarian uraian menemukan dua sumber yang berbeda. Unit/browser menguji pemisahan filter daftar dari filter ringkasan/ekspor. |
| Detail, riwayat, petugas, paket dan sumber dapat ditelusuri | Tautan asal membuka laporan asli lewat API aktual. Pembayaran tunai, tenggat, verifikasi transfer, pembatalan dan pengajuan refund dijalankan pada invoice sintetis. |
| PDF BE pending/DP/lunas dan error tidak disimpan sebagai PDF | Admin dan staff mengunduh pending/DP/lunas; tambahan refund/unresolved diuji oleh admin. Delapan file diperiksa dengan parser PDF strict. Respons JSON/HTML/401/403 dan sesi berubah ditolak oleh test unit/browser. |
| Staff tidak meminta agregat global | Catatan network browser staff tanpa finance-transactions/summary/export; HTTP langsung mengonfirmasi 403. Invoice operasional tetap terbaca; laporan/referensi staff lain disembunyikan server. |
| Rincian keuangan dan coverage tetap tersedia | Ringkasan SAR/IDR diperiksa terhadap jumlah server; legacy partial, saldo kas unresolved, dana operasional, refund dan pengeluaran tetap terpisah. Ekspor XLSX aktual memakai endpoint transaksi lama. |
| Responsif dan aksesibel | Geometri DOM diperiksa pada 360/768/1024/1440 px untuk admin dan staff. Test browser memeriksa tidak ada overflow horizontal/scroll internal tabel, nama panjang, tombol berlabel, Escape, fokus kembali dan keyboard. |
| Batas scope | Tidak ada tab sumber baru, dependency atau perubahan BE. Screenshot, Bruno, MR dan activity ClickUp dikecualikan sesuai instruksi langsung pengguna. |

Pengujian aktual menemukan modal lama menawarkan DP tunai, sementara BE hanya mengizinkan pelunasan tunai. FE kini memilih pelunasan dan menonaktifkan DP untuk metode cash; kebijakan BE tidak diubah. Jalur transfer IDR tetap memakai flow existing.

Runner yang dapat diulang:

```powershell
# Gunakan Playwright yang sudah tersedia, tanpa menambah dependency proyek.
$env:PLAYWRIGHT_MODULE_PATH = '<direktori Playwright existing>'
./scripts/test-payment-records-real.ps1
# Gunakan Python bundled yang menyediakan pypdf untuk pemeriksaan isi/struktur.
python tests/validate-payment-records-pdfs.py '<folder Evidence yang dicetak runner>'
```

Runner membuat database PostgreSQL kosong dengan nama QA yang dikunci, network internal khusus DB, HTTP terikat 127.0.0.1, mount BE read-only, dan menolak database nonkosong. Kredensial aplikasi tidak dimuat; pengiriman Celery/notifikasi dan request provider diblokir. Container/network sementara dihapus pada finally, termasuk saat gagal. Layanan aplikasi utama tetap berjalan.

Bukti run yang lulus ada di `.qa_runtime/payment-records-a3e12565/results.json`, `pdf-validation.json`, delapan file PDF dan `real-transactions.xlsx` (semuanya lokal, ignored). Fixture/token sintetis di direktori runtime tidak masuk commit. Pengujian ini membuktikan integrasi lokal; bukan bukti deployment/produksi atau pengiriman provider.

Kendala di luar scope: `npm run test:admin-navigation` masih gagal pada label lama `Laporan Tim` versus label aplikasi `Tugas & Laporan Tim`. Kegagalan yang sama sudah direproduksi sebelum implementasi task; tidak diperbaiki sesuai batas scope. Test izin/navigasi Pembayaran yang terfokus lulus.

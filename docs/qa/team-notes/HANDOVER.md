# Catatan lapangan tim — frontend preview

Owner menyetujui dashboard bergaya Notes pada route tim existing. Catatan bebas tetap dapat disimpan tanpa transaksi. Jika ada transaksi, mata uang IDR dan SAR dipisahkan tanpa konversi. Tidak ada CSV; dua tombol PDF menunggu implementasi backend.

## UI dan demo
- `/admin/reports?view=team&tab=notes`: ringkasan uang masuk, keluar, selisih catatan per mata uang, filter tanggal/Staff/kategori/pencarian, notes grid, detail dan composer.
- Staff membuat catatan sendiri; Admin membaca seluruh contoh laporan tim. Tidak ada edit/delete atau alur approval baru pada tahap ini.
- Staff bisa menambahkan beberapa transaksi opsional: jenis masuk/keluar, kategori air minum/tip sopir/konsumsi/transportasi/dana operasional/lainnya, mata uang, nominal.
- Default tab adalah Catatan Lapangan. Tugas existing tetap di `tab=tasks`; notifikasi hero/navbar langsung membuka tab itu.
- Dua tombol `Download PDF Uang Masuk` / `Download PDF Uang Keluar` disabled dengan pesan tetap bahwa backend belum menyediakan PDF. Tidak ada fetch ke endpoint PDF yang ditebak atau file palsu.
- Main app tidak memanggil transport demo; data belum tersedia ditampilkan sebagai `—`, bukan nol sukses palsu. Staff tidak meminta laporan pendapatan perusahaan.

Demo menyimpan notes pada sidecar bertanda `synthetic-team-notes`, terpisah dari tugas. Handler lokal memilih author dari actor, bukan payload; Staff GET hanya mengembalikan author900002, Admin GET mengembalikan seluruh fixture. Semua `/api/*` nyata tetap read-only. Ini bukan pengujian permission backend bisnis.

## Kebutuhan backend
1. Daftar/detail/create catatan dengan author dari sesi server; scope Staff sendiri vs Admin seluruh tim sesuai kontrak akhir.
2. Judul, teks biasa, tanggal catatan, konteks paket/perjalanan opsional, author dan timestamp. Transaksi boleh kosong.
3. Jenis uang masuk/keluar, kategori, currency enum IDR/SAR dan nominal presisi tetap. Demo memakai integer minor units; adapter FE perlu mengikuti kontrak nominal backend yang disepakati, bukan menganggap shape demo final.
4. Ringkasan penuh sesuai filter, bukan penjumlahan halaman pertama jika list dipaginasi. IDR/SAR tidak digabung/dikonversi. Selisih catatan bukan profit perusahaan.
5. PDF uang masuk dan PDF uang keluar; filter periode, author, kategori dan mata uang mengikuti UI serta permission server. Header Content-Type/application/pdf dan filename/Content-Disposition diperlukan. FE nanti perlu loading/download error dan tidak menganggap response JSON error sebagai PDF.

## QA
56 unit tests pass (dua baru memverifikasi minor-unit exactness, pemisahan currency, notes kosong transaksi, nominal invalid dan malformed responses). Empat browser checks baru pass: currency/PDF unavailable, Staff save notes biasa/multi-currency → Admin, filter/search/tab preservation/mobile, ownership and invalid money, no client errors. Enam task/stay flow checks existing dan14 visual checks utama pass; build serta focused lint pass. Evidence: `browser-results.json`, `admin-desktop.png`, `staff-mobile.png`; log build/unit lokal tidak dipublikasikan otomatis.

Review independen: tidak ada Critical/Important. Minor ditunda: payload JSONnull pada demo handler menghasilkan503, bukan400 (tidak mengubah data); tabs memiliki Tab/Enter tetapi belum roving focus/arrow keys. Transport/backend nyata, PDF rendering dan note edit/delete tidak diklaim selesai.

```powershell
node scripts/seed-dashboard-demo.mjs --date 2026-10-12
# restart kedua preview untuk memuat seed baru
node scripts/preview-dashboard-demo.mjs --role admin --port 5198
node scripts/preview-dashboard-demo.mjs --role staff --port 5199
node --test tests/*.test.mjs
node tests/team-notes-browser.mjs
```

Database, akun nyata dan backend tidak diubah. Perubahan UI, demo, pengujian, dan handover ini termasuk dalam branch `feat/z8qu5d2u07-dashboard_operasional`; integrasi backend dan download PDF belum tersedia.

# z8qu5d4v3y — Hotel: input berulang dan salinan tersimpan

18 Oktober2026; FE base dev4a54c6e; BE base dev e277f96.
Branch kedua repo `feat/z8qu5d4v3y-form-hotel-stay-penghuni`.

## Implementasi dan keputusan

- Staff berformat Hotel langsung memakai editor Hotel; Admin memilih format Hotel
  dari kontrol existing. Dua role RBAC tetap, tidak ada role baru.
- Kamar Baru: hotel/nomor/kasur/kapasitas orang eksplisit/periode sewa. Tambah
  Penghuni Kamar Existing: cari rental server berpagination, lihat nama/tanggal
  lama read-only, isi hanya penghuni baru. Bukan update seluruh kamar/stay lama.
- Jumlah input nama mengikuti orang baru, bukan kasur. Awal stay wajib, akhir
  opsional: backend menetapkan90hari atau menerima tanggal eksplisit individual.
  FE tidak menghitung atau menjadi sumber kebenaran durasi.
- BE perluasan minimal yang disetujui: `POST /api/v1/admin/reports/hotel/submissions/`
  menyimpan operasi dan snapshot Hotel2 secara atomik, tanpa paket generik.
  Migration0008 wajib sebelum FE baru digunakan. Kontrak di backend
  `docs/hotel-stays-api.md`; payload existing tidak mengirim metadata lama.
- Sukses: tetap compose, kosongkan seluruh laporan, fokus field Hotel pertama,
  toast polite. Hasil Simpan Terakhir terpisah menyimpan snapshot, copy dan ekspor.
  Gagal: input tetap, field error/ringkasan fokus, tidak ada sukses palsu.
- UUID retry RAM per payload, tidak membuat UUID baru untuk retry input identik.
  Pending save Hotel dan format lain punya slot terpisah; pergantian akun
  menghapus RAM/menolak callback terlambat. Tidak menyimpan nama di localStorage.
- Snapshot hasil mencakup seluruh penghuni rental terpilih (lama+baru), jumlah
  baru terpisah; salinan per kamar tidak mencakup kamar lain. Hasil terakhir
  diganti saat save berikutnya; laporan lama tersedia melalui detail.

## Matriks expected / actual

| Kasus | Bukti / hasil | Status |
| --- | --- | --- |
| Invalid lalu save sukses | Field error, nama tetap; UUID sama saat retry, form bersih hanya setelah201 | PASS |
| Clipboard gagal setelah save | Pesan tersimpan/belum tersalin; Salin Lagi tanpa POST, data final server | PASS |
| Dua kamar + save berikutnya | Copy per kamar terisolasi; ringkasan terakhir berganti; detail lama tetap bisa disalin | PASS |
| Existing rental | Hanya rental_id/people/occupants dikirim; nama lama read-only | PASS |
| Kurangi orang dengan nama/tanggal | Konfirmasi; Batal mempertahankan input | PASS |
| Ganti jenis input, hanya nomor terisi | Konfirmasi tetap muncul; Batal mempertahankan nomor | PASS |
| Format dicabut / akun gagal diverifikasi | Input tidak hilang; tidak POST; retry akun tersedia | PASS |
| Back/reopen ketika simpan pending | Satu POST, tidak tiba-tiba buka dialog format lain | PASS |
| Pergantian sesi / ownership operasi | Slot Hotel/standard terpisah; akun baru tidak menerima promise akun lama | PASS |
| Desktop/mobile/keyboard |375/768/1024/1440 dan720x450 setara layout200%; fokus/footer editor terlihat | PASS editor |
| JWT + BE/PostgreSQL nyata | Lama80 + baru90/90, rental tetap, reset, clipboard native, PDF/XLSX | PASS |

## Perintah dan hasil

Verifikasi ulang setelah permintaan pull dev: FE tetap4a54c6e (Already up to date),
BE fast-forward ke84e9bf8 tanpa konflik implementasi. Tes BE laporan/akun/opsi Visa
**182PASS**, migration check tidak mendeteksi perubahan; unit Hotel/ownership/copy
FE **8PASS**. Tidak ada perubahan source FE saat sinkronisasi. Suite penuh BE
yang disebut di bawah adalah hasil sebelum pull, bukan klaim hasil penuh dev baru.

- `node --test` seluruh unit `tests/*.test.mjs` non-browser/handover: **124PASS**.
  Target laporan/editor/Hotel: **34PASS**. Tidak ada npm test global pada repo.
- `node --test --test-concurrency=1 tests/hotel-editor-browser.test.mjs tests/team-report-editor-browser.test.mjs`:
  **27PASS (7Hotel +20regresi format lain)**, tidak skip. Test lama generik dipindah
  ke Full Paket karena Hotel kini flow berbeda; dinamika kamar/nama dicakup runner Hotel.
- `tsc -b && vite build`: PASS, warning chunk existing>500kB tetap.
- ESLint seluruh file TS/TSX yang berubah: PASS.
- `npm run test:hotel:real`: opt-in HOTEL_QA_ISOLATED=1, HOTEL_QA_BACKEND localhost
  QA8097, HOTEL_QA_USERNAME qa-hotel-*, HOTEL_QA_PASSWORD; Playwright path eksternal.
  Tidak intercept API; login JWT nyata, satu kamar masuk10hari lalu +append2hariini,
  snapshot80/90/90; clipboard native dan file signatures PDF/XLSX;375/1440px PASS.
- BE `reports v1.accounts.tests`: **177PASS** di PostgreSQL15 terisolasi port52893.
  BE suite penuh486tests tetap49FAIL+1ERROR identik baseline task sebelumnya;
  detail nama dan klasifikasi di BE `docs/qa/z8qu5d4v3y-hotel-input.md`.

Bukti lokal ignored `.qa_runtime/z8qu5d4v3y-{all-unit,browser-final,build,lint,real}.log`;
gambar `.qa_runtime/z8qu5d4v3y/form-*.png` dan `z8qu5d4v3y-real/saved-*.png`.
Real report IDs d0da407e-03ec-4ac5-8206-8fbb307a8092 dan
4fe5401c-0479-438a-835c-75670f069e60, rental1, hanya di database QA.

## Temuan/batas yang tidak disembunyikan

- Pada768px, tombol profil navbar shell existing melebar8px di luar viewport.
  Tidak ada elemen editor Hotel yang melebar. Bukan diperbaiki lewat clipping
  atau redesign global di task ini; perlu tindak lanjut shell terpisah.
-720x450 menguji reflow setara200% pada1440x900, bukan klaim tes browser zoom native.
  Screen reader memakai markup/status live existing; tidak diuji manual memakai pembaca layar OS.
- Kamar tanpa kapasitas eksplisit ditampilkan dengan kondisi jelas dan tidak bisa
  ditambah penghuni sampai kapasitas diatur melalui pengelolaan backend existing.
- Ini bukan checkout, perpanjangan, UI pindah penghuni, atau edit laporan tersimpan.
  Snapshot Hotel1/legacy tetap sesuai versi lama, tidak diisi tanggal tebakan.
- Refresh browser penuh tidak menyimpan draft/receipt di disk. Jika hasil POST
  tidak diketahui setelah reload, cek daftar/detail sebelum input baru; retry UUID
  otomatis hanya dipertahankan dalam sesi SPA, bukan durable server draft.

Review independen sebelum handoff: pemisahan pending save dan konfirmasi semua
isian diperbaiki setelah tes RED; tidak ada blocker BE baru. Database presentasi
dan checkout partner tidak diubah. Merge ke dev tetap dilakukan pemilik repositori;
push branch dilakukan setelah persetujuan pengguna. Cache, log lokal dan graph
hasil generate tidak dimasukkan ke commit fitur.

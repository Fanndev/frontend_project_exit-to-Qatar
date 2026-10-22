# QA — z8qu5d453h: Workspace Daftar Laporan Tim

Tanggal: 15 Oktober 2026. Base: `origin/dev` (`b2e7bf3`).
Branch: `feat/z8qu5d453h-workspace-laporan-tim`.

## Batas implementasi

- Daftar live memakai API existing, bukan demo/localStorage sebagai sumber laporan.
- Desktop: tabel. Mobile/tablet: kartu ringkas. Aksi Buka dan Lainnya (salin tautan / buka tab baru).
- Filter `search`, `package_id`, `report_type`, `date_from`, `date_to`, dan `author_id` khusus Admin dikirim ke server dengan pagination. Paket dipilih berdasarkan ID resmi; pencarian pilihan paket hanya nama sesuai kontrak backend.
- URL menyimpan filter, halaman, detail `report`, dan editor `compose=1`. Tanggal laporan terpisah dari waktu dibuat.
- Detail terstruktur membaca snapshot tersimpan tanpa menghitung ulang nominal atau mengambil sumber paket terkini. Laporan legacy tetap terbaca.
- Editor existing dipertahankan. Form lima format, formatter WhatsApp, unduhan, perubahan backend, dan redesign navbar/sidebar tidak termasuk task ini.

## Hasil verifikasi

| Acceptance criteria | Hasil / bukti |
| --- | --- |
| Admin filter penulis; Staff hanya menerima laporannya | PASS pada fixture kontrak; request Staff tidak membawa `author_id`, ID laporan Staff lain menghasilkan 404. Pembatasan server tidak diganti filter client. |
| Filter tanggal laporan, bukan waktu dibuat | PASS; fixture `report_date=2026-10-12`, `created_at=2026-10-14`, parameter tanggal dan kolom ditampilkan terpisah. |
| Filter gabungan, chip individual, reset, pagination | PASS; search + paket + jenis + penulis + rentang tanggal dikirim bersama. Filter mengembalikan halaman pertama, total mengikuti API. |
| Daftar–detail–editor dan konteks kembali | PASS; deep link/detail reload, batal tanpa POST, gagal simpan tetap di form, sukses mempertahankan filter/halaman dan tidak prepend/duplikasi baris. |
| Loading / kosong / hasil kosong / error / tanpa akses | PASS; tidak ada hitungan nol atau daftar kosong sukses ketika request gagal/pending. Retry tersedia. URL halaman tidak tersedia menyediakan kembali ke halaman pertama tanpa menghapus filter. |
| Keyboard dan 375–1440 px | PASS untuk workspace di 375, 768, 1024, 1440 px: filter, menu portal, Escape, fokus picker/Apply/chip, kartu/tabel. Temuan navbar existing di bawah tetap terpisah. |
| Isolasi akun dan respons terlambat | PASS; respons filter lama sengaja ditahan, lalu dilepas setelah filter berikutnya. Pergantian identitas saat request pending tidak memunculkan laporan akun lama. Memakai remount/abort provider existing dan pemeriksaan kepemilikan query/session. |

Pengujian browser adalah integrasi FE dengan fixture HTTP mengikuti kontrak backend, **bukan** bukti QA server/PostgreSQL nyata. Tidak ada akun atau database yang diubah. Verifikasi dengan server development nyata tetap perlu dilakukan saat integrasi/release.

## Runner

```powershell
npm run test:team-reports:unit
# Playwright tersedia dari runtime QA; tidak menambah dependency aplikasi.
$env:PLAYWRIGHT_MODULE_PATH='C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
$env:BROWSER_EXECUTABLE_PATH='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
npm run test:team-reports:browser
# Seluruh test discovery existing (termasuk browser feedback/handover):
$testFiles=Get-ChildItem tests -Filter '*.test.mjs' | ForEach-Object { $_.FullName }
node --test $testFiles
npm run build
```

Browser runner menjalankan aplikasi Vite sebenarnya, menutup server/browser setelah tes, dan menyimpan hasil/request (tanpa token) serta screenshot sintetis pada `.qa_runtime/report-workspace/` yang tidak masuk Git.

## Temuan di luar scope

1. Navbar shared existing pada lebar 768 px: tombol akun keluar sekitar 8 px di sisi kanan ketika sidebar desktop dan pencarian navbar tampil bersamaan. Direproduksi juga pada tab Catatan untuk Staff tanpa daftar laporan. Kontrol workspace sendiri tidak overflow. Tidak diubah karena redesign global/navbar di luar scope.
2. `npm ci --ignore-scripts` baseline gagal: manifest dan lockfile existing belum sinkron (antara lain qrcode.react/react-quill-new/quill). Tidak mengubah dependency/lockfile; verifikasi menggunakan dependency lokal existing melalui junction worktree. Jangan menjalankan `npm ci` terhadap junction yang menunjuk node_modules checkout utama.
3. `npm run lint` global masih gagal dengan 628 masalah existing (603 error, 25 warning), termasuk `create_dialog.tsx`, `detail_backup.tsx`, `test_api.ts` yang terdeteksi biner serta `no-explicit-any`/hooks pada file di luar perubahan. Lint semua file source/test task ini bersih.
4. Build masih memberi peringatan ukuran chunk dan import statis/dinamis halaman 404 existing; build berhasil. Tidak menambah dependency atau refactor bundling.
5. Suite browser existing mencetak peringatan akses font Vite (`fs.allow`) akibat junction dependency. Semua tes tetap lulus; runner baru mengizinkan path dependency yang telah di-resolve tanpa mengubah konfigurasi Vite global.

## Ringkasan eksekusi

- Unit khusus tim: 14/14 PASS (6 baru, 8 existing).
- Seluruh `tests/*.test.mjs`: 146/146 PASS.
- Browser workspace: 9 kelompok PASS, tidak ada exception runtime browser.
- `npm run build`: PASS. Lint file task: PASS; lint global: FAIL existing seperti dicatat di atas.
- Review read-only menemukan pemulihan halaman dan fokus keyboard; keduanya diperbaiki dengan regresi browser dan diverifikasi ulang reviewer.

Kesimpulan: implementasi FE siap ditinjau. Jangan menyatakan seluruh integrasi server atau kebersihan lint repository selesai berdasarkan fixture ini; temuan di luar scope tetap terbuka.

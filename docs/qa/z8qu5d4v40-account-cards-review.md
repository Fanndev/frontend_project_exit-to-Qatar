# Review z8qu5d4v40 — Card akun dan cakupan unduh

Tanggal: 19 Oktober 2026 (Asia/Singapore).
Branch lokal: `feat/z8qu5d4v40-filter-laporan-card-akun`.
Base `8204cce`; perubahan implementer semula belum di-commit. Saat review tidak pull, pindah branch, commit, push, merge, atau mengubah status ClickUp.

## Acuan

Task ClickUp `[FE] Filter Laporan Super Admin dengan Card Akun dan Unduh per Format` dibaca langsung, termasuk acceptance criteria. Kontrak backend `docs/team-reports-api.md` (worktree backend-account-report-format), revisi akun-format: direktori `accounts/users/?role=staff`, pagination existing; detail akun berupa objek DRF; `author_id` berdasarkan ID dan `report_type` berdasarkan format laporan tersimpan, bukan penetapan akun terkini.

## Temuan dan perbaikan

| Prioritas | Patch awal | Koreksi |
| --- | --- | --- |
| P1 | Semua card selain yang aktif `tabIndex=-1`, tetapi tidak ada navigasi keyboard tablist. | Tombol filter native dengan `aria-pressed`; semua dapat dicapai Tab/Enter/Space. Dipilih tetap memakai teks dan ikon. |
| P1 | Direktori hanya memuat halaman 1; akun di halaman berikutnya tidak dapat dipilih dan URL langsung kehilangan identitas. | Pencarian/pagination server untuk card Staff, termasuk akun nonaktif dengan riwayat. Lookup ID terpisah untuk konteks URL; hasil dibatasi owner API dan query, bukan state array sesi sebelumnya. |
| P2 | Dropdown Staff lama masih tampil, sehingga ada dua jalur pemilih akun dengan aturan filter berbeda. | Hapus jalur author picker di filter laporan; card menjadi satu pemilih akun. Chip tetap menunjukkan akun/ID. AccountPicker catatan Staff tidak diubah. |
| P2 | Nama/format `truncate`, state akun kosong tidak ditampilkan, format null disebut Umum. | Label wrap pada card; kosong/error/loading/retry eksplisit; null = Belum ditetapkan, omission = Format belum tersedia. Format tidak dikenal ditolak parser. |
| P2 | Cek visual lanjutan menemukan tombol mewarisi `white-space: nowrap` dan `inline-flex` dari CSS global, sehingga nama panjang tetap meluber meskipun batas tombol aman. | Assertion browser memeriksa scrollWidth teks dan direproduksi gagal pada 375 px; card diberi block, w-full, whitespace-normal lokal. Tidak mengubah stylesheet global. |
| P2 | Memilih format Hotel setelah format paket sebelumnya dapat mempertahankan package_id yang menyembunyikan hasil. | Pergantian format membersihkan filter paket tidak relevan serta reset halaman; pencarian dan tanggal umum tetap dipertahankan. |
| P2 | Banner mengklaim historis terjaga tanpa jalur yang jelas; ekspor menamai format akun saat ini meskipun filter berubah. | Banner membedakan format akun dan format filter tersimpan, menyediakan Semua format tersimpan akun ini. Scope ekspor memakai filter aktual; detail memakai snapshot penulis/jenis/tanggal tersimpan. |
| P2 | Tabel/kolom tidak menyesuaikan Hotel, Lapangan 2 dan Full Paket. | Ringkasan read-only snapshot per format; Lapangan 1 memakai renderer existing; mixed-format/legacy/Visa historis tetap renderer umum tanpa konversi data. Jumlah tidak dihitung dari nama yang mungkin terpotong. |
| P2 | Menu unduh panjang berisiko keluar layar, retry berukuran kecil, batas tanggal terbuka disebut Sekarang. | Menu wrap berbatas viewport; retry 44 px; batas tanggal terbuka dijelaskan apa adanya. Satu laporan vs semua halaman tetap eksplisit. |

## Bukti pengujian

- Baseline klaim implementer direproduksi: `npm run test:team-reports:unit` **29/29 lulus**, tetapi empat tes baru implementer hanya menguji parsing/helper, bukan card DOM atau alur UI.
- Red sebelum koreksi: SSR menemukan card tidak dapat di-Tab, state kosong hilang, format tidak dikenal diterima; uji API menemukan sumber direktori belum ada. Browser mereproduksi Tab melewati card menuju pencarian. Tes tabel Hotel gagal menemukan kolom Hotel/kamar sebelum renderer ditambahkan.
- Setelah koreksi, targeted unit/SSR/API **17/17 lulus**; seluruh suite unit FE **144/144 lulus**.
- Browser baru **4/4 lulus**: dua akun Hotel berbeda ID, role=staff direktori, akun halaman 2 dan reload ID, 375/768/1024/1440 px, filter paket/page reset, histori lintas format, cakupan ekspor dan retry, error/kosong/null-format, response A tertunda setelah B, Staff tanpa direktori/author query.
- Screenshot `.qa_runtime/z8qu5d4v40/cards-{375,768,1024,1440}.png`.
- Type-check dan build produksi lulus; warning chunk besar dan import 404 existing tetap ada. Lint dan regresi browser final dicatat saat handoff.
- Putaran regresi pertama 31/33: tes unduh masih menunggu role=status untuk kegagalan yang kini memakai role=alert; locator diperbarui tanpa menghapus assertion kegagalan/request. Tes Back/discard juga sempat timeout mencari dialog; kedua skenario lulus saat diuji ulang terpisah tanpa perubahan editor. Kestabilan suite final tetap diperiksa, kegagalan awal tidak disembunyikan.
- Review independen read-only: tidak ada temuan actionable Critical/Important/Minor pada diff yang diperiksa; targeted 17 unit lulus secara independen.
- Verifikasi final tree: seluruh unit FE **144/144**, browser terkait **33/33** (207,2 detik: empat card akun + tujuh Hotel + 22 editor), build produksi dan lint delapan file produk terkait lulus. `git diff --check` lulus. Cek visual screenshot terbaru memastikan nama panjang benar-benar wrap, bukan hanya batas card aman.
- Suite Hotel tetap mencatat overflow shell existing 8 px pada 768 px, di luar editor/card ini; tidak diubah sebagai redesign global.

Perintah browser: `node --test --test-concurrency=1 tests/admin-account-cards-browser.test.mjs tests/team-report-editor-browser.test.mjs tests/hotel-editor-browser.test.mjs`, dengan `PLAYWRIGHT_MODULE_PATH` mengarah runtime Playwright desktop dan Edge terpasang. Unit semua `.test.mjs` non-browser/non-handover dijalankan melalui `node --test`; suite task juga tetap terjangkau `npm run test:team-reports:unit`.

## Batas verifikasi

Browser memakai React/Vite nyata dengan response fixture sesuai kontrak; font Google eksternal diisolasi, memakai font lokal/fallback. File ekspor fixture hanya membuktikan cakupan request, download/retry dan penanganan error, **bukan isi PDF/Excel hasil backend**. Integrasi PostgreSQL, permission server langsung dan PDF/Excel nyata tidak dijalankan dalam review FE ini. Tidak mengubah backend/database, dua role RBAC, format baru Visa/Full Paket, snapshot historis, atau akses antarsesama Staff.

Saat handoff review, perubahan masih lokal. Pengguna kemudian menyetujui commit dan push branch fitur setelah verifikasi terakhir; tidak termasuk merge ke dev. Pemeriksaan remote pra-push menunjukkan origin/dev `eff8a87` hanya menambahkan merge task Lapangan 1 dengan tree identik terhadap base `8204cce`. File lokal unrelated tidak disertakan. Backend dan status task ClickUp tidak diubah.

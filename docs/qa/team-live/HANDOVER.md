# Integrasi Laporan Tim dan Catatan Staff — 13 Oktober 2026

## Implementasi

Route existing `/admin/reports?view=team` menggunakan dua tab: **Laporan Tim** (`tab=notes`) dan **Catatan untuk Staff** (`tab=tasks`). Deep link `task=<uuid>` tetap membuka catatan. AdminTopbar existing membuka isi langsung dari halaman aktif.

- Laporan: authenticated API, form manual, validasi trim/120/8000/120/tanggal, author dari server, pencarian/rentang tanggal/pagination server, filter penulis khusus Admin, detail dan retry.
- Catatan: Admin memilih satu akun Staff aktif dari API akun dengan pencarian/pagination. Staff hanya menerima catatan miliknya; Admin hanya melihat kiriman sendiri.
- Header/riwayat/detail memakai satu provider berisi entitas/status baca. GET detail tidak menandai baca; setelah isi terpasang di dialog, PATCH read lalu refetch count. Count gagal menjadi unknown, bukan nol. Lock baca per ID mencegah interaksi cepat melewatkan catatan kedua.
- Poll 45 detik ketika terlihat, refresh saat focus/visibility, AbortController dan session fence saat logout/pergantian akun/unmount. Response GET lama tidak membalik read_at yang sudah dikonfirmasi.
- Produksi tidak memakai endpoint demo. Transaksi/PDF/deadline/complete hanya tetap ada di preview terpisah. Tidak menambah dependency proyek atau mengubah backend/role/finance.
- Komponen baru memakai token visual existing, tombol minimal 44px, text wrapping, Radix dialog, dan tab keyboard. Skill ui-ux-pro-max dipakai untuk state aksesibel dan keterbacaan.

## Backend dan data QA

Backend `dev` fast-forward ke **428455deaa9e4de68925c916dcdbb041cc3bb5b5**. Cache Graphify lokal tetap aman di stash `a567931ba6c3d350eafe082bacc03d2c2b84b862` (`stash@{0}`); tidak dihapus atau diaplikasikan ke versi remote yang berbeda.

API nyata diuji pada export commit tersebut, PostgreSQL **15.19**, database disposable `qa_team_run2` dalam container khusus `exit-team-qa-20261013`, port lokal `61360`. Akun/laporan/catatan seluruhnya fixture sintetis; database development dan akun nyata tidak diubah. Migrations termasuk `reports/0002_team_report` dan `0003_staff_note` diterapkan di QA. Backend QA port `8016`; fixture browser memakai FE `5266` dengan proxy nyata. Tidak ada mock response dalam pengujian integrasi ini.

## Bukti pengujian

| Pemeriksaan | Hasil |
| --- | --- |
| Node unit suite (`node --test tests/*.test.mjs`) | 70 lulus |
| Backend TeamReport/StaffNote API + migration tests | 39 lulus, PostgreSQL |
| Browser fixture: gagal simpan, gagal read/count + retry, pilihan akun, rapid switching, retry halaman akun hilang | 7 alur lulus |
| Browser API nyata: laporan, recipient pagination, header 3 halaman, persistence/deep link, polling, isolation/denials | 6 alur lulus |
| Regresi preview catatan lapangan/transaksi | 4 alur lulus |
| Lint file terkait | Lulus |
| Production build | Lulus; warning bundle besar dan import 404 statis/dinamis existing |

Bukti terstruktur: `real-results.json` (request/response fixture nyata, tanpa token/password), `browser-fixture-results.json`, serta screenshot desktop/mobile di folder ini. Isolasi sesi/late response juga ditest di `tests/team-session.test.mjs`.

Pengujian awal browser mendeteksi lock baca global yang melewatkan catatan kedua jika PATCH pertama masih berjalan. Test reproduksi gagal terlebih dahulu, lalu lulus setelah lock diubah per ID. Pengujian polling pertama terinterupsi reload Vite saat modul lain dioptimasi; run final dengan halaman terlihat dan indikator count lulus tanpa perubahan interval produksi.

## Menjalankan ulang integrasi nyata

1. Buat folder sementara bernama `exit-team-qa-<id>`, export backend commit teruji dengan `git archive` ke subfolder `backend` (jangan gunakan database development).
2. Jalankan PostgreSQL 15 pada container khusus, bind `127.0.0.1:61360:5432`, database baru `qa_team*`, user `postgres`, password fixture `isolated_team_qa_only`.
3. Set `TEAM_QA_ROOT` ke folder sementara; `TEAM_QA_DATABASE` jika nama bukan `qa_team`; opsional `TEAM_QA_DB_PORT`.
4. Dengan Python venv BE, jalankan `scripts/qa_team/run.py seed`. Seeder hanya menerima database kosong dan tidak menghapus akun existing.
5. Jalankan `scripts/qa_team/run.py runserver 127.0.0.1:8016 --noreload`.
6. Set `PLAYWRIGHT_MODULE_PATH` dan `BROWSER_EXECUTABLE_PATH` sesuai instalasi lokal, lalu `node tests/team-live-real.mjs`. Test melakukan login API nyata, lalu memakai token tersebut untuk session browser.
7. Run baru memerlukan database fixture baru karena test memang membuat laporan/catatan. Jangan seed ulang akun nyata. Hentikan hanya helper/container QA milik run tersebut setelah selesai; simpan bukti lebih dahulu.

Backend tests: `scripts/qa_team/run.py test v1.reports.tests_team_reports v1.reports.tests_staff_notes reports.tests_team_report_migration reports.tests_staff_note_migration --noinput`.

## Batas dan keputusan

Review independen menyetujui integrasi tanpa temuan Critical/Important. Satu temuan Minor tentang retry halaman akun yang sudah hilang diperbaiki sesuai instruksi task untuk langsung menangani temuan terkait: retry kembali ke halaman pertama tanpa menghapus pilihan penerima. Regresi browser gagal sebelum perubahan dan lulus sesudahnya. Tidak ada temuan review tersisa.

Area yang tidak dinilai reviewer ditetapkan sebagai berikut: perubahan kotor unrelated tetap tidak disentuh (risiko regresinya berada di task asal); backend diverifikasi terhadap kontrak dan 39 tes tanpa mengubah implementasinya (bug di luar cakupan memerlukan task BE); build/lint serta handover diverifikasi implementer, sedangkan deployment tetap belum dilakukan (integrasi lokal tidak menjamin konfigurasi deployment).

- Halaman `5198` tetap preview demo. Integrasi live perlu server normal dengan backend yang sudah menerapkan dua migration reports baru; tidak mengaktifkan database/akun produksi.
- Scope pengujian isi bisnis dashboard/jamaah dan endpoint keuangan tidak diperluas. Header pada halaman tersebut diuji dengan API nyata.
- Instruksi owner **implementasi** dipakai untuk lanjut dari rancangan tanpa meminta persetujuan rencana ulang; risiko keputusan ini hanya penyesuaian rencana jika owner menghendaki urutan berbeda.
- Tidak ada push atau merge untuk task ini. Perubahan disimpan pada branch fitur existing.

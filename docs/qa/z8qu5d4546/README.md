# QA — Laporan terstruktur, WhatsApp, ekspor, Catatan Staff

Task: **z8qu5d4546** · eksekusi 16 Oktober 2026 · status **NOT READY TO CLOSE**.

Dokumen ini merekam baseline QA sebelum perbaikan: ditemukan blocker integrasi Paket yang mencegah pembuatan laporan lewat editor untuk kedua role. Setelah mendapat izin pengguna, blocker FE tersebut diperbaiki dan diuji ulang; lihat [hasil retest](RETEST.md). Backend tidak diubah. Status keseluruhan belum sign-off karena temuan layar dan pemeriksaan manual masih tersisa.

Verifikasi terbaru sebelum push, termasuk suite FE 191/191 dan satu kegagalan timing awal yang tetap dicatat: [PUSH-VERIFICATION.md](PUSH-VERIFICATION.md). Update visual yang disetujui owner: [VISUAL-WAVE-CARDS.md](VISUAL-WAVE-CARDS.md).

## Versi dan lingkungan

- FE: `60c9fca72b88f7c8951210e484d31748888023f7` (origin/dev saat pengujian); branch QA `feat/z8qu5d4546-qa-laporan-terstruktur`.
- BE: `8e6a446e330633b8382d598bbde66aa41230891b` (origin/dev), dijalankan dari arsip Git bersih. Checkout backend partner tidak diubah.
- PostgreSQL **15.19**, database terpisah `qa_team_z8qu5d4546_run2`; backend loopback port 8017, Vite QA 5304, Edge headless Windows.
- Empat akun sintetis: dua Admin, dua Staff. Password/JWT/preview token tidak disertakan dalam bukti. Tidak memakai akun produksi, endpoint produksi, maupun database development utama.
- Throttle dinonaktifkan hanya di settings QA; cache/media terisolasi; email/WhatsApp/payment provider tidak diaktifkan. Ini bukan tes throttle maupun penetration test seluruh aplikasi.
- Kontrak bisnis baseline: `docs/team-reports-api.md`, `docs/staff-notes-api.md`, dan spesifikasi terstruktur 2026-10-15 di BE pada commit di atas. Tidak menambahkan rumus bisnis atau field berdasarkan tebakan. Kesesuaian persis dengan contoh pesan WhatsApp asli klien masih memerlukan review owner karena contoh asli tidak tersedia dalam checkout QA.

## Hasil eksekusi

| Lapisan                               | Hasil                             | Batas bukti                                                                             |
| ------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------- |
| Suite BE laporan/notes/migrasi/ekspor | **107 pass**                      | Django tests pada PostgreSQL; bukan seluruh suite backend                               |
| Suite FE existing                     | **187 pass**                      | Unit dan browser dengan response fixture; bukan bukti seluruh integrasi nyata           |
| Probe HTTP/JWT nyata                  | **39 pass**                       | Lima format, dua role, invalid, filter, isolasi, snapshot, stale source                 |
| Request/response tambahan             | **25 sesuai expected**            | Error field, list lintas akun seluruh halaman, ekspor kosong, dan bentuk response Paket |
| Pemeriksaan file                      | **25 pass**                       | PDF/XLSX nyata, typed cells, isi historis, seluruh hasil filter                         |
| Browser FE → BE nyata                 | **44 pass / 6 fail observations** | Tidak semua observasi gagal adalah bug berbeda; lihat temuan di bawah                   |

Bukti: [API results](evidence/api-results.json), [request/response](evidence/request-response-evidence.json), [browser results](evidence/browser-results.json), [file checks](evidence/file-results.json), [FE log](evidence/frontend-tests.txt), [BE log](evidence/backend-tests.txt).

Jumlah di atas tidak dijumlahkan sebagai satu test suite. Kesalahan awal harness (proxy, watcher Windows, CRLF clipboard, menunggu animasi menu, assertion substring tahun) telah dibedakan dari bug produk dan tidak masuk temuan produk final.

## Temuan

### QA-4546-01 — P1 — Paket tidak termuat di editor dan pemilih filter

**Actual:** Staff punya lima penugasan aktif, namun editor hanya menampilkan “Pilih paket” dan “Layanan gagal memuat data.” Admin mengalami kegagalan katalog juga. Dialog Paket pada filter daftar menampilkan “Respons layanan tidak valid. Coba lagi.” Retry tidak menyelesaikan mismatch bentuk response.

**Reproduksi:**

1. Login Staff dengan penugasan aktif paket/format.
2. Buka `/admin/reports?view=team&tab=notes&compose=1`.
3. `GET /api/v1/admin/reports/report-assignments/` sukses 200 dengan envelope `status/data/pagination`.
4. `GET /api/v1/paket/1/` sukses 200 sebagai objek Paket langsung, tanpa `status/data`.
5. Editor `editorApi.catalog()` memasukkan objek tersebut ke `readData()`, yang mewajibkan `status === true`. Tidak ada pilihan Paket, sehingga seluruh happy path save–copy dari editor terblokir.
6. Pada Admin, `GET /api/v1/paket/` berupa array langsung. `allPages()/readPage()` mengharapkan envelope paginasi. Pemilih Paket pada filter memakai asumsi yang sama.

**Expected:** adapter mengonsumsi kontrak Paket resmi dengan benar tanpa memalsukan envelope atau menghitung daftar terpotong sebagai keseluruhan.

**Lokasi investigasi:** `src/features/team-notes/report-editor/editorApi.ts` (`catalog`), `src/features/team-notes/teamApi.ts` (`packages`), `teamData.ts` (`readData/readPage`). BE `TravelPackageViewSet` tidak mengatur pagination class dan memakai retrieve DRF bawaan; settings QA tidak mengubah aturan pagination/renderer ini.

**Dampak:** lima format tidak bisa dibuat lewat UI nyata; filter Paket tidak bisa dipilih dari dialog. API laporan langsung tetap bekerja. Ini satu akar masalah dengan beberapa jalur terdampak, bukan tiga bug terpisah.

**Bukti:** [editor Staff](evidence/staff-editor-contract-blocker.png), [pemilih filter](evidence/package-filter-contract-blocker.png), bentuk response pada [HTTP evidence](evidence/request-response-evidence.json). Jangan menutup dengan hanya mengubah fixture frontend agar tes kembali hijau.

### QA-4546-02 — P2 — Overflow navbar global pada tablet

Pada viewport 768 px, document width **776 px**. Elemen profil `AAdmin` berakhir di x=776.03. Terlihat pada daftar dan shell editor; isi notes tetap berada dalam viewport.

[Geometry evidence](evidence/overflow-768.json). Ini regresi shell/navbar global, dilaporkan untuk task terpisah sesuai out of scope; tidak diperbaiki di QA laporan.

### QA-4546-03 — Pending — Zoom native 200% dan pengujian manual

Simulasi **CSS zoom 200%** menghasilkan overflow. Ini hanya bukti reflow tambahan, **bukan** bukti browser zoom native 200%. Browser zoom native, screen reader aktual, paste manual ke aplikasi WhatsApp, dan membuka dengan aplikasi Microsoft Excel belum diverifikasi. Jangan beri status lulus pada pemeriksaan tersebut. Keyboard/menu, native clipboard Windows, parser PDF/openpyxl serta import/render workbook telah diuji, tetapi bukan pengganti semua pemeriksaan manual ini.

## Data uji dan expected/actual per format

Semua nama dan nilai berikut sintetis. Seluruh create/invalid dilakukan untuk **Admin dan Staff** melalui HTTP nyata.

| Format                | Happy path dan expected                                                                                                 | Invalid dan actual                                                                                     | Status                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Hotel                 | Kamar 101: 2 kasur, 3 orang/nama; kamar 202: 4 kasur, 2 orang/nama. Hasil 2 kamar / 5 orang / 6 kasur                   | Menghapus satu nama tanpa mengurangi orang → 400 `report_data`, bukan menyamakan kasur dengan penghuni | API PASS; UI create BLOCKED QA-01                                 |
| Visa                  | 137 `visa_processing` belum terbit, 3 terbit dikecualikan, 2 status tidak dikenal dilaporkan terpisah                   | Ringkasan kegiatan kosong → 400 field error                                                            | API PASS; UI create BLOCKED QA-01                                 |
| Exit Qatar/Full Paket | 74 jamaah populasi layanan terkait, 10 check-in dari server; activity/follow-up tersendiri                              | Ringkasan kegiatan kosong → 400 field error                                                            | API PASS terhadap schema final tersimpan; UI create BLOCKED QA-01 |
| Lapangan 1            | 2 bus aktif nyata; Air 2×15 SAR, tip 2×10 SAR, eSIM 7×2 SAR (bukan seluruh jamaah), Transport 4×5000 IDR                | Kuantitas boolean ditolak 400; selisih tanpa penjelasan ditolak 400                                    | API PASS; UI create BLOCKED QA-01                                 |
| Lapangan 2            | 216 jamaah, nama unik per ID; subtotal = jumlah nama, total = seluruh subtotal; varian kosong tetap 0, unknown bucket 2 | Manifest buatan client ditolak 400; nama varian milik paket lain tidak bocor                           | API PASS; UI create BLOCKED QA-01                                 |

Saldo terverifikasi: SAR total **64.00**, dana 100+20, sisa **56.00**, uang fisik55, selisih **-1.00** dengan penjelasan. IDR total **20000.00**, dana50000, sisa **30000.00**; uang fisik kosong tetap `null`, bukan nol. SAR/IDR tidak digabung/di-FX. Tarif adalah input kasus ini, bukan tarif default seluruh paket.

Seed memakai 216 jamaah untuk melampaui ukuran halaman API. Ini fixture sumber langsung, bukan registrasi bisnis/invoice; kapasitas pada bus sengaja bukan objek pengujian aturan registrasi. Tidak menyimpulkan validasi kuota registrasi dari fixture ini.

## Acceptance matrix

| Kriteria                                                                | Hasil dan bukti                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lima format happy/invalid, pemetaan format                              | API dua role PASS (39 checks +25 evidence cases); mapping/snapshot tests termasuk suite107. Create dari UI nyata BLOCKED QA-01. Tidak menyatakan keseluruhan kriteria lulus                                                                                                                |
| Staff tidak baca/ekspor laporan orang lain/pesan salah penerima         | Real GET/ID PDF/ID XLSX →404, query `role=admin` tidak meningkatkan akses; author filter Staff →403. Admin tidak bisa membuka catatan Admin lain; guest401. PASS untuk jalur yang diuji                                                                                                    |
| Hotel >1 kamar dan pengurangan penghuni                                 | API 2 kamar PASS; konfirmasi penurunan nama/format, cancel preserve input diuji dalam browser fixture187. UI nyata terblokir; perlu retest                                                                                                                                                 |
| Biaya multi bus/penerima, mata uang, saldo                              | Expected di atas cocok dengan result server dan numeric cells ekspor. PASS API; UI nyata terblokir                                                                                                                                                                                         |
| Manifest lebih dari satu halaman/unknown/empty                          | Visa137 dan Lapangan2 216 lengkap; varian unknown2 dan empty0, subtotal cocok nama. PASS API/detail/export                                                                                                                                                                                 |
| Snapshot tetap setelah sumber diubah                                    | Nama Paket/harga/semua harga varian/nama jamaah sumber diubah hanya dalam DB fixture. Detail lima format identik; text PDF dan nilai+tipe semua cells XLSX sebelum/sesudah identik. Salinan historis Visa masih nama lama137, bukan SOURCE CHANGED. PASS                                   |
| Save gagal mempertahankan isian; clipboard setelah save tanpa duplicate | Browser fixture PASS untuk save fail/double submit/clipboard fail setelah201. Browser nyata: copy saved report gagal → fallback pilih teks + Salin Lagi sukses, POST count tidak bertambah. **Belum** membuktikan save201→clipboard-fail dari form nyata karena QA-01; perlu retest        |
| PDF/Excel satu/hasil filter lengkap                                     | API semua5format; UI single Hotel PDF dan all-filter Excel. 28legacy masuk file walau query page2/page_size1. PDF bounds check semua halaman PASS; PDF gabungan13halaman (Hotel200nama) dirender halaman1/8/13, konteks/header lanjutan terbaca. PASS parser/render; native Office pending |
| Responsive375/768/1024/1440, keyboard/fokus/footer                      | Daftar dan notes diuji nyata di4lebar. Overflow768 berasal navbar QA-02. Editor nyata hanya shell (form terblokir); form penuh/error focus diuji fixture. Keyboard Buka dengan Enter, Escape menu, return filter PASS. Native zoom200 pending; CSS200 gagal, bukan native proof            |
| Legacy dan komunikasi satu arah                                         | 28legacy terbaca, filter/ekspor lengkap. Staff baca inline tanpa composer; Admin kirim pesan nyata201, cancel tidakPOST; nama pengirim/penerima/read_at ikut response, bukan “selesai”. PASS jalur yang diuji                                                                              |
| Isolasi sesi/cache/request                                              | Unit/browser fixture pergantian sesi dan pending request PASS; API JWT lintas akun nyata ditolak. Pergantian akun UI nyata dengan request sedang berjalan masih perlu retest/manual; tidak diekstrapolasi dari membuka context browser terpisah                                            |

## Bukti visual file dan UI

- [Daftar desktop](evidence/list-1440.png), [notes mobile](evidence/notes-375.png).
- [Editor mobile](evidence/editor-375.png) adalah **shell terblokir**, bukan bukti form penuh responsif.
- [PDF awal](evidence/pdf-first.png), [halaman lanjutan](evidence/pdf-continuation.png), [halaman akhir](evidence/pdf-last.png), [jumlah halaman](evidence/pdf-pages.json).
- [Workbook diimpor/render read-only](evidence/workbook-preview.png). File asli tidak diubah/diekspor ulang oleh pemeriksa. [Sheet inspection](evidence/workbook-inspect.ndjson).

## Menjalankan ulang (opt-in, database disposable saja)

Harness tidak masuk glob `*.test.mjs` agar tidak menyentuh DB tanpa pilihan eksplisit. Runner nyata tersedia melalui `npm run test:team-reports:real`.

1. Siapkan PostgreSQL QA terpisah dan database kosong bernama `qa_team_z8qu5d4546_<suffix>`; jangan development/production. Lihat guard/settings `scripts/qa_team/settings.py` dan `structured_settings.py`. Seed menolak database non-QA atau yang sudah berisi user; tidak menghapus akun existing.
2. Buat folder `.qa_runtime/exit-team-qa-<suffix>/backend` dari `git archive <BE-tested-commit>`; gunakan backend bersih, bukan dirty checkout partner. Set `TEAM_QA_ROOT` absolut, `TEAM_QA_DATABASE`, `TEAM_QA_DB_PORT` (61360 pada run ini), `PYTHONIOENCODING=utf-8`.
3. Dengan Python venv BE yang memiliki requirements: `python scripts/qa_team/structured_run.py seed` lalu `python scripts/qa_team/structured_run.py runserver 127.0.0.1:8017 --noreload`.
4. Pada terminal lain dengan env sama: `python scripts/qa_team/structured_api.py`. **Probe ini mengubah sumber fixture secara sengaja** dan membuat10laporan. Jalankan sekali per database bersih, bukan seed berulang di database yang sama. `structured_evidence.py` dapat menangkap request invalid/error tambahan tanpa membuat laporan baru.
5. Set `PLAYWRIGHT_MODULE_PATH` ke Playwright tersedia dan `BROWSER_EXECUTABLE_PATH` ke Edge/Chromium. Jalankan `npm run test:team-reports:real`. Tidak memalsukan response backend; clipboard denial/transport abort merupakan failure injection yang ditandai. Exit1 saat ada failed observations adalah expected sampai temuan dibereskan.
6. Dengan Python document runtime (`pypdf/openpyxl/pdfplumber`), jalankan `python scripts/qa_team/structured_files.py`. Opsional `node scripts/qa_team/structured_workbook.mjs` untuk import/render read-only via bundled artifact-tool.
7. BE targeted suite: `python scripts/qa_team/structured_run.py test reports.tests_team_report_exports reports.tests_structured_reports reports.tests_structured_report_migration v1.reports.tests_team_reports v1.reports.tests_staff_notes reports.tests_team_report_migration reports.tests_staff_note_migration --noinput --verbosity=1`.
8. FE baseline: `node --test tests/*.test.mjs` dengan Playwright/Edge tersedia. Tidak ada dependency baru yang di-install untuk QA ini.

Runtime/artifact lengkap berada di `.qa_runtime/exit-team-qa-z8qu5d4546-20261016` (ignored); fixture credentials hanya di sana. Database `qa_team_z8qu5d4546` adalah percobaan seed pertama yang gagal karena fixture visa_status null; **bukan** bug produk dan tidak digunakan untuk probe nyata. Database run2 sukses. Kedua DB disposable dibiarkan untuk investigasi, bukan dihapus diam-diam. Tidak menghentikan container PostgreSQL/Redis milik pengguna.

## Retest sebelum close

Server QA sementara (8017) dan Vite harness (5304) telah dihentikan setelah pemeriksaan. Server development pengguna dan container database tidak dihentikan.

Perbaiki QA-01 dalam task implementasi, lalu jalankan lima format lewat UI nyata untuk kedua role, error save+retry,201→clipboard denial tanpa duplicate, perubahan konteks Hotel, filter Paket/Staff gabungan, dan session switch pending request. Triage QA-02 di task shell terpisah. Lengkapi native zoom200/screen reader/paste WhatsApp/Office dan review template owner. Jangan close hanya berdasarkan suite fixture yang hijau.

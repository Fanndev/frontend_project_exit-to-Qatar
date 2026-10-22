# Retest perbaikan integrasi Paket

16 Oktober 2026 · task `z8qu5d4546` · branch `feat/z8qu5d4546-qa-laporan-terstruktur`.

**QA-4546-01: fixed dan terverifikasi di worktree lokal.** Perbaikan disertakan pada branch fitur untuk review; belum deploy. Status QA keseluruhan masih **NOT READY TO CLOSE**; temuan layar dan pemeriksaan manual pada baseline tidak dihapus.

## Perubahan yang diizinkan

Pengguna menyetujui perbaikan blocker Paket dan retest. Perubahan produk dibatasi ke tiga file FE:

- `teamData.ts`: adapter khusus Paket untuk detail objek langsung dan list array lengkap; tetap mendukung envelope dengan pagination yang valid.
- `report-editor/editorApi.ts`: katalog Staff membaca detail Paket resmi dan tetap mengambil hanya ID penugasan aktif; katalog Admin memakai adapter list Paket.
- `teamApi.ts`: pemilih Paket pada filter menggunakan adapter yang sama.

Parser laporan/notes, validasi sumber, JWT, pembatasan sesi, backend, navbar, dan aturan bisnis tidak diubah. Tidak ada dependency baru. Array dari endpoint Paket yang memang tidak dipaginasi tidak dipotong mengikuti `page_size` permintaan; error/malformed response tidak diubah menjadi daftar kosong sukses.

## Bukti red → green

Sebelum perubahan produk, `node --test tests/team-session.test.mjs` menghasilkan 4 pass / 3 fail:

1. Detail Paket native pada katalog Staff → “Layanan gagal memuat data.”
2. Katalog Admin berupa array lengkap → response tidak valid.
3. Pemilih Paket berupa array native → response tidak valid.

Setelah perubahan: **7/7 pass**. Tes memastikan seluruh125paket tetap terbaca meski permintaan `page_size=100`, list kosong benar-benar kosong, response gagal/malformed ditolak, semua halaman penugasan dipakai, dan request sesi lama tetap diblokir.

## Verifikasi terbaru

| Pemeriksaan                                                                            | Hasil                                              |
| -------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Suite FE seluruh `tests/*.test.mjs`, dijalankan terpisah dengan `--test-concurrency=1` | **189 pass / 0 fail**, exit0                       |
| TypeScript `tsc -b`                                                                    | PASS, exit0                                        |
| Vite production build                                                                  | PASS, exit0; warning ukuran chunk >500kB tetap ada |
| Browser FE → HTTP/JWT/PostgreSQL nyata                                                 | **70 pass / 3 failed observations**                |

Bukti: [suite FE](evidence/frontend-retest-isolated.txt), [hasil browser](evidence/browser-retest-results.json), [build](evidence/build-retest.txt), [pemilih Paket setelah fix](evidence/package-filter-working.png).

Run suite bersamaan dengan build dan browser nyata sempat gagal pada `feedback-internal-browser.test.mjs` (watcher Windows EBUSY pada file unduhan), `malformed or non-201 acknowledgements never claim successful storage` (timeout), serta `successful keyboard handover focuses its recorded status even when the follow-up GET fails` (timeout). [Log run tersebut](evidence/frontend-concurrent-retest.txt) dipertahankan; tidak disembunyikan. Rerun seluruh suite secara terpisah/sekuensial lulus189/189 tanpa mengubah fitur feedback/visa. Beberapa harness existing masih mengeluarkan warning font Vite di luar allow-list worktree; ini bukan bukti visual font production dan tidak diperbaiki pada task ini.

## Alur nyata yang sekarang lulus

- Katalog Staff dan Admin termuat dari response Paket asli, bukan envelope yang dibuat oleh mock.
- Staff menyimpan Hotel dua kamar dengan jumlah nama mengikuti orang; pembatalan pengurangan penghuni dan perubahan format mempertahankan isian.
- Submit Hotel invalid memfokuskan error summary dan tidakPOST.
- Transport POST yang sengaja diabort mempertahankan nama/isian. Retry diterima server201.
- Clipboard yang sengaja ditolak setelah201 menampilkan “laporan tersimpan, pesan belum tersalin”; Salin Lagi memakai hasil tersimpan tanpa POST kedua.
- Staff menyimpan Visa, Full Paket, Lapangan1 (SAR/IDR terpisah), dan Lapangan2 dari sumber backend lengkap.
- Admin menyimpan seluruh lima format; `author` hasil response cocok dengan identitas Admin server.
- Pemilih Paket pada daftar menampilkan pilihan nyata, bukan error response.
- Salinan lima format historis tetap memakai snapshot untuk kedua role; Hotel per kamar tetap berkonteks paket/tanggal. Native clipboard Windows sesuai textarea setelah normalisasi LF/CRLF.
- Download Hotel PDF, semua28legacy hasil filter ke Excel, kembali ke daftar mempertahankan filter, serta keyboard Enter/Escape menu tetap bekerja.
- Catatan satu arah tetap bekerja; Staff tidak mendapat composer, Admin dapat kirim dan batal tidakPOST.

Data browser tetap database disposable `qa_team_z8qu5d4546_run2`, BE commit `8e6a446e330633b8382d598bbde66aa41230891b`, FE baseline `60c9fca72b88f7c8951210e484d31748888023f7` + diff perbaikan lokal. Set `TEAM_QA_BROWSER_PHASE=browser-retest` untuk menjaga bukti baseline terpisah.

## Yang belum selesai

Tiga observasi gagal bukan kegagalan integrasi Paket lagi:

1. Lebar document daftar pada viewport768px masih776px karena tombol profil navbar global.
2. Shell editor menunjukkan overflow navbar yang sama pada768px.
3. Simulasi CSS zoom200% masih overflow; **bukan** pengujian zoom browser native200%.

Tidak menganggap screenshot shell editor sebagai bukti semua field form pada mobile. Pemeriksaan native zoom200%, screen reader aktual, paste manual WhatsApp, native Office, seluruh form terisi pada semua breakpoint, serta pergantian akun UI nyata saat request tertunda tetap mengikuti daftar retest baseline. Tidak menandai seluruh acceptance criteria selesai hanya karena blocker utama sudah diperbaiki.

Tidak mengubah navbar atau kontrak backend tanpa scope baru. Server QA8017 dihentikan sesudah retest; container/database dan server development pengguna tidak dihentikan. Fixture DB tidak dihapus agar bukti bisa ditelusuri.

# Review Lapangan 1 — z8qu5d453n

Tanggal: 18 Oktober 2026. Branch lokal `feat/z8qu5d453n-lapangan-1-revisi`.
Base: 8639a37 (`origin/dev` saat review). Empat file perubahan AI awal belum di-commit; review/perbaikan tetap di branch tersebut. File untracked unrelated tidak diubah/disertakan.

## Kesimpulan awal

Klaim 15 tes editor dan 25 tes laporan lulus dapat direproduksi, tetapi belum membuktikan penerimaan UI. Tidak ada test tambahan pada patch AI awal untuk integrasi default template, daftar Lapangan 1, atau kasus uang fisik null.

| Prioritas | Temuan pada patch awal | Perbaikan |
| --- | --- | --- |
| Penting | `newDraft(kind)` dan `dirtyDraft(kind)` ditambahkan tetapi caller editor tetap tanpa `kind`; sembilan item tidak muncul. | Inisialisasi dan reset konteks memakai format yang benar; dirty check memakai baseline format tanpa mengganti draft tersimpan. |
| Penting | Tarif contoh dan kuantitas bus/bakhsis 1 menjadi nilai draft universal. | Semua kuantitas/tarif manual kosong. Contoh ditampilkan sebagai hint, tidak dimasukkan otomatis ke payload. Mata uang hint tidak mengikuti perubahan currency secara keliru. |
| Penting | Daftar tidak diubah: belum ada bus/jamaah dan total SAR/IDR. | Renderer daftar khusus jika hasil berisi Lapangan 1: lima kolom desktop, kartu mobile, reuse Buka/Lainnya, pagination/filter/API existing. Total hanya `result.currencies.*.expenses_total`. |
| Penting | `cash_on_hand=null` diganti dengan `remaining` lalu diberi label uang real/fisik. | Uang real hanya dari `cash_on_hand`; null berarti Tidak dicatat. Remaining tampil terpisah dengan label sisa hitungan. |
| Penting | Fallback bus mengarang BUS ABU ZIAD atau memakai ID database sebagai nomor bus. | Nomor bus dari snapshot selected_bus/package.bus; cakupan semua bus atau identitas tidak tersimpan ditandai eksplisit. |
| Penting | IDR-only masih memakai path saldo indeks 1, SAR selalu indeks 0; penjelasan selisih IDR tidak tersedia. | Indeks mengikuti currencies yang digunakan dengan urutan payload existing; penjelasan SAR/IDR tersedia. Input menggunakan aria-invalid/describedby dan error link existing. |
| Penting | Tabel lebar memerlukan scroll horizontal dan input raw menghilangkan koneksi error serta touch target existing. | Satu tabel semantik lima kolom, reflow dua kolom pada layar sempit; reuse EditorInput/EditorSelect dan input basis berlabel dengan datalist. Tidak membuat form-builder atau dependency baru. |
| Sedang | Format uang menjadi `26.001.25` dan diulang `(SAR 26.001.25)` hanya agar tes lama lulus. | Formatter desimal string exact `26.001,25 SAR`, tanpa Number/konversi kurs/penjumlahan snapshot. Ekspektasi tes diperbarui sesuai format pengguna. |
| Kecil | Tanggal keberangkatan hilang pada cabang form baru. | Tanggal paket ditampilkan read-only, terpisah dari tanggal laporan dan waktu dibuat. |

## Kontrak yang dipertahankan

Rujukan: backend `docs/team-reports-api.md`, bagian pengeluaran dan saldo.

- `quantity` integer 1–1.000.000; harga nonnegatif maksimal dua desimal; nilai nol harus eksplisit.
- Tepat satu saldo per mata uang expense yang dipakai, SAR/IDR terpisah. Tidak menambah formula saldo atau API baru.
- Rumus preview existing tetap provisional; saved copy/list hanya memakai hasil tersimpan server.
- Author, format akun, permission paket, source preview token dan penanganan source conflict tetap memakai jalur existing.
- Tidak mengubah data historis, Full Paket/Lapangan 2, backend/database, otomatisasi WhatsApp atau akses lintas akun.
- Laporan legacy/mixed-format memakai daftar umum existing; tidak memaksa data non-Lapangan ke tabel biaya.

## Bukti verifikasi

- Baseline sebelum perbaikan: dua perintah yang diklaim AI memang lulus 15 dan 25 tes.
- Regresi baru pure/SSR diamati gagal lebih dulu: default tarif/quantity, bus fiktif, uang fisik fallback, desimal, currency error dan hint salah mata uang. Enam kasus kemudian lulus.
- Seluruh suite unit FE setelah patch: **135/135 lulus**.
- Uji browser fokus: Staff langsung sembilan item, kuantitas/tarif kosong, keyboard/error summary, input 375/768/1024/1440 px; Admin input manual beda satuan dan saldo terpisah; daftar lima kolom berisi stored totals serta kartu 375 px.
- Build produksi dan lint pada file produk berubah lulus. Warning chunk besar/import 404 existing tidak diubah.
- Regresi browser final: **29/29 lulus** (22 editor termasuk dua kasus review Lapangan 1, tujuh Hotel). Perintah: `node --test --test-concurrency=1 tests/team-report-editor-browser.test.mjs tests/hotel-editor-browser.test.mjs` dengan `PLAYWRIGHT_MODULE_PATH` runtime Playwright dan Edge. Putaran sebelumnya 28/29 karena timeout locator salin per kamar Hotel; kasus tersebut lulus saat dijalankan sendiri, lalu seluruh suite lulus tanpa mengubah kode/tes Hotel. Timeout awal tetap dicatat sebagai ketidakstabilan tes, bukan disembunyikan.
- Pemeriksaan visual screenshot: `.qa_runtime/report-editor/field1-form-{375,768,1024,1440}.png`, `field1-list-desktop.png`, `field1-list-mobile.png`. Tidak ada input/kontrol Lapangan 1 terpotong pada lebar yang diuji.
- Review read-only tambahan tidak menemukan Critical/Important setelah koreksi; dua detail kecil (hint currency dan tanggal keberangkatan) telah diperbaiki serta diuji ulang.
- Browser menggunakan fixture response kontrak, bukan klaim integrasi live PostgreSQL untuk task review ini. Paste manual WhatsApp/live backend tidak diverifikasi pada review lokal ini.
- Pada pemeriksaan pra-push, satu putaran browser 28/29: screenshot tes responsif timeout ketika menunggu font (7 detik), bukan kegagalan assertion form/API. Putaran berikutnya juga mengalami timeout screenshot Hotel/list dan dihentikan. CSS aplikasi existing mengimpor Google Fonts eksternal. Setup kedua suite fixture kemudian memblokir hanya request Google Fonts dan memakai font lokal/fallback; kode produk, timeout dan assertion tidak diubah. Ketiga kasus screenshot terkait lulus 3/3 setelah isolasi. Screenshot fixture tidak membuktikan tampilan font Google pada koneksi nyata; pemeriksaan visual brand live tetap terpisah.
- Verifikasi pra-push terakhir setelah isolasi font: seluruh suite editor/Hotel **29/29 lulus** (174,4 detik), seluruh unit FE **135/135 lulus**, build dan lint file produk terkait lulus. Tidak ada perubahan kode produk setelah verifikasi tersebut.

## Catatan di luar scope

- Suite Hotel mencatat overflow shell existing 8 px pada 768 px, di luar editor Hotel/Lapangan 1. Tidak merombak layout global sebagai bagian review ini.
- Warning build chunk besar dan import statis/dinamis 404 existing tetap ada; tidak ada error build.

Saat handoff review, perubahan belum commit/push/merge. Pengguna kemudian menyetujui commit dan push branch fitur setelah perbaikan; tidak termasuk merge ke dev. Hanya file produk, tes, dan catatan QA terkait Lapangan 1 yang disertakan; file lokal unrelated tetap dipertahankan.

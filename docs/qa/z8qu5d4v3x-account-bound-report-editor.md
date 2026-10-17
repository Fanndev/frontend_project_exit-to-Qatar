# z8qu5d4v3x — Format akun dan editor laporan Staff

Tanggal: 17 Oktober 2026. Base frontend: `origin/dev` (`5d37fb2`).
Branch: `feat/z8qu5d4v3x-format-laporan-akun-staff`.

## Implementasi dan batas kontrak

- Super Admin menetapkan `hotel`, `field_1`, `field_2`, `full_package`, atau null melalui form akun existing. Update harus dikonfirmasi response server sebelum UI menyatakan berhasil. Format tidak mengubah role.
- Editor membaca identitas dan format dari `GET /api/v1/accounts/me/`, memvalidasi ID/role/aktif, dan memeriksa ulang sebelum POST. Penugasan aktif memberi akses paket; metadata `assignment.report_type` tidak memilih form.
- Staff langsung mendapat form yang ditetapkan, dengan nama/format read-only. Header besar, bagian Konteks laporan, dan dropdown format dihapus. Admin memilih empat kartu ringkas untuk membuat laporan sebagai dirinya sendiri.
- Ringkasan judul/keberangkatan menjadi detail yang dapat dibuka lewat keyboard. Uji regresi memastikan input bisnis pertama Hotel tetap masuk layar awal 375×812 setelah paket dipilih, bukan terdorong oleh informasi konteks sekunder.
- Paket/tanggal/bus tetap berada dalam area form. **TeamReport saat ini masih mewajibkan paket pada keempat format.** Workspace Hotel operasional tanpa paket adalah kontrak terpisah, tidak dipaksakan ke penyimpanan laporan ini.
- Perubahan format, pencabutan format, dan kegagalan pemeriksaan akun memblokir save tanpa menghapus draft. Mengikuti penetapan baru memerlukan konfirmasi jika ada isian. Data sementara hanya di memori dan diisolasi per sesi.
- Tidak ada perubahan backend, role/permission, database presentasi, formatter historis, atau template bisnis. Pembuatan Visa tetap pending; riwayat Visa/legacy tetap terbaca.

## Hasil per acceptance criteria

| Kriteria | Bukti / hasil |
| --- | --- |
| Admin melihat/menyimpan format, Staff tanpa kontrol | Unit parser/store dan browser akun: update, cancel, reload, konfirmasi server, penolakan Staff. PASS. |
| Staff langsung ke form akun | Browser: form Hotel tampil sebelum memilih paket, tidak ada dropdown format, metadata grant berbeda tidak mengganti form. PASS. |
| Header ringkas, tanpa konteks/hero generik | Browser dan inspeksi screenshot mobile: identitas + format + status simpan tetap terbaca. PASS. |
| Paket bukan wizard awal semua form | Form manual langsung tersedia; paket tetap field wajib kontrak. Full Paket/Lapangan memakai bus nyata dan sumber backend existing. PASS. |
| Null, mismatch, loading/error | Browser: null tanpa fallback atau request katalog; perubahan sebelum POST membatalkan save; rejection server setelah preflight mempertahankan isian dan memuat penetapan terbaru; retry pemeriksaan akun. PASS. |
| Isolasi akun dan riwayat | Unit/session dan browser: request lama ditolak, draft lama dibersihkan saat login lain; parser/formatter laporan tersimpan tidak mengikuti penetapan akun baru. PASS. |
| Tanggung jawab terpisah | Parser format bersama, API guarded, hook pemeriksaan identitas, kerangka editor, form khusus dan formatter existing tetap terpisah. Review independen: tidak ada temuan actionable. |
| Desktop/mobile/keyboard | Browser pada 375/768/1024/1440 px, tab Isi/Pratinjau, kontrol manual, error summary/field link, konfirmasi/cancel, dan footer. PASS. |

## Verifikasi

- Semua unit non-browser: **121 pass, 0 fail** (baseline 116 pass).
- Suite browser editor: **21 pass, 0 fail**, termasuk regresi save/copy/download, snapshot final, kegagalan clipboard/API, pencegahan POST ganda, pemulihan draft dan sumber kedaluwarsa.
- Browser akun: **PASS**, termasuk penetapan Hotel, cancel, persist/reload, role tetap Staff, Visa tidak tersedia, dan regresi account management.
- TypeScript + production build: **PASS**. Peringatan bundle besar/dynamic import existing tetap dicatat, tidak direfactor di task ini.
- Lint file produk yang diubah: **0 error, 0 warning**. Lint global belum bersih pada file di luar perubahan task dan artefak QA existing; tidak diperluas menjadi cleanup global.
- Review kode independen: tidak ada temuan actionable; reviewer menjalankan 48 pengujian terfokus dengan hasil lulus.

Pada pengulangan suite, satu assertion fokus sempat membaca `activeElement` sebelum callback `requestAnimationFrame` editor berjalan. Tes diperbaiki agar menunggu kondisi field benar-benar terfokus (tanpa sleep dan tanpa melemahkan assertion); skenario terfokus dan suite penuh kemudian dijalankan ulang. Tidak ada perubahan perilaku fokus produk untuk menutupi kegagalan tes.

Pengujian browser menggunakan fixture HTTP berbentuk kontrak backend terbaru dari `docs/account-role-management.md` dan `docs/team-reports-api.md` pada backend. **Tidak mengklaim pengujian end-to-end terhadap database/backend hidup pada putaran FE ini.** Deployment membutuhkan backend penetapan format akun (`z8qu5d4v3p`) beserta migrasinya.

## Menjalankan ulang

```powershell
$taskTests = Get-ChildItem tests -Filter '*.test.mjs' | Where-Object { $_.Name -notmatch 'browser' } | ForEach-Object { $_.FullName }
node --test @taskTests
node --test tests/team-report-editor-browser.test.mjs
node tests/staff-account-browser.mjs
node node_modules/typescript/bin/tsc -b
node node_modules/vite/bin/vite.js build
```

Browser membutuhkan Playwright yang sudah tersedia pada runtime (gunakan `PLAYWRIGHT_MODULE_PATH` bila tidak berada di node_modules proyek) dan Edge atau `BROWSER_EXECUTABLE_PATH`. Tidak ada dependency baru.

Bukti lokal yang tidak dipush: `.qa_runtime/z8qu5d4v3x-*.log`, `.qa_runtime/report-editor/`, `.qa_runtime/z8qu5d4v3x-account/`.

# QA pengelolaan akun — z8qu5d2vz5

Tanggal verifikasi: 10 Oktober 2026. Card: [ClickUp z8qu5d2vz5](https://app.clickup.com/t/z8qu5d2vz5).

**Status fitur: belum memenuhi acceptance criteria.** QA menemukan empat masalah integrasi FE. Tidak ditemukan bypass otorisasi server pada jalur yang diuji. Branch QA hanya menambah runner, evidence, dan dokumentasi; tidak memperbaiki kode produk.

## Versi dan lingkungan

- FE yang diuji: `852cbda71c0d114bec69dd43aebefba8cd40bd7b`, mencakup card daftar z8qu5d2vz3 dan form z8qu5d2vz4. Base ini belum digabung ke FE dev saat QA dimulai.
- BE yang diuji: `6090be2eb27e0d7ca67577f8aeb470145e46e300`, branch pengelolaan akun role admin/staff. Isi kode sama dengan BE dev `4a594790` saat pemeriksaan.
- PostgreSQL **18.6**, native Windows, cluster privat di `.qa_runtime/pgdata`, listen `127.0.0.1:55435`; tidak mengakses database development yang sudah ada atau produksi.
- API suite memakai `test_qa_accounts_z8qu5d2vz5`, dibuat/dihapus Django. Browser memakai `qa_accounts_z8qu5d2vz5` dengan 36 akun sintetis `qa_ui_*` sebelum probe.
- Python 3.14.6, Django 5.2.15, SimpleJWT 5.5.1, psycopg2 2.9.12; Chrome/Playwright dengan viewport 1440×1000 dan 375×812.
- `.env` development tidak dimuat. Media memakai direktori temporer, cache LocMem per proses, throttle diisolasi antar tes/konteks. Login browser memakai IP loopback berbeda per konteks untuk menghindari throttle 5/min tanpa mengubah otorisasi.
- JWT diterbitkan login server nyata; response API tidak dimock. Probes browser memeriksa header attestasi database/run sebelum mutasi. Hanya akun fixture yang dibuat/diubah.
- Password hasher MD5 khusus QA mempercepat fixture; validator password produk tetap aktif. Pengujian ini tidak menguji kekuatan hasher produksi.

## Hasil eksekusi

| Run | Hasil | Evidence |
| --- | --- | --- |
| API native + tambahan, bersama | 29 test methods PASS, 0 fail/error/skip | BE `api-combined.json`, `api-combined.log`, `requests-combined.jsonl` |
| API native, terpisah | 15 PASS | BE `api-native.json`, `api-native.log` |
| API tambahan, terpisah | 14 PASS | BE `api-new.json`, `api-new.log`, `requests-new.jsonl` |
| API concurrency, sendiri | 1 method PASS, 3 pasangan mutasi serentak | BE `api-case.json`, `api-case.log`, `requests-case.jsonl` |
| Regresi unit FE dengan fixture/mock | 28 PASS | [frontend-unit.log](frontend-unit.log) |
| Browser FE–BE dengan PostgreSQL/JWT nyata | 5 PASS, 7 FAIL, 1 BLOCKED; exit code 1 | [browser-real.json](browser-real.json), [request/response](browser-real-requests.json), [log](browser-real.log) |

Record subtest di JSON API lebih banyak daripada jumlah test methods. JWT/password pada evidence direduksi. Field `case` menghubungkan request dengan probe/test; penghitungan no-write browser memakai event request saat dikirim, bukan response setelah selesai.

Evidence BE berada di repo `project-exit-to-Qatar`, `docs/qa/z8qu5d2vz5/`, branch `test/z8qu5d2vz5-qa_pengelolaan_akun`. Evidence browser/unit dan runner berada di repo FE pada branch yang sama.

## Matriks acceptance criteria

Nomor mengikuti urutan acceptance criteria card QA.

| AC | Status | Verifikasi dan batas coverage |
| --- | --- | --- |
| 1. Super Admin mengelola kedua role | FAIL | API `/users/` create/update/detail/delete lulus. UI-01/03/04 gagal: directory, create Admin, detail/edit Admin. |
| 2. Staff operasi Staff tanpa eskalasi/mengelola Admin | FAIL | API CRUD Staff lulus; payload role/admin flags ditolak atau diabaikan aman. `/users/` 403, Admin melalui `/staff/{id}/` 404. UI-05 diblokir guard sehingga operasi Staff melalui UI belum dapat dijalankan. |
| 3. Guest ditolak; kontak publik tetap | PASS | API management 401, public contacts 200; UI-06 menampilkan kontak dan mengarahkan guest management ke login. |
| 4. Invalid role/duplikat/password kosong/not-found | PARTIAL | API field errors 400 dan unknown account 404 lulus. UI-07/08 memverifikasi password create dan duplikat. Invalid-role/server 403/last-admin melalui form nyata belum dapat diverifikasi penuh karena endpoint/guard FE. |
| 5. Cancel tanpa perubahan; gagal tanpa sukses/navigasi palsu | PASS | UI-08 input dipertahankan setelah 400. UI-09 memeriksa no-write sebelum konfirmasi, setelah dialog muncul, dan setelah Escape; canonical API masih active. |
| 6. Direct URL/reload akun yang benar | FAIL | UI-07 Staff detail/edit/reload lulus untuk Super Admin. UI-04 Admin ada di server tetapi FE mendapat 404. |
| 7. Super Admin aktif terakhir dan concurrency/bulk | PASS pada jalur tersedia | PATCH demote/disable, PUT, DELETE ditolak 400 ketika terakhir. Tiga pasangan concurrent demote/disable/delete menyisakan tepat satu Admin aktif. Bulk endpoint tidak tersedia (404); collection PATCH 405, bukan implementasi bulk yang diuji. |
| 8. Nonaktif login/request ditolak; sesi downgrade selaras | FAIL | API old token dan login inactive 401; token downgrade langsung kehilangan `/users/` (403), `/me/` role baru. UI-11/12 menyimpan role/token lama; UI-13 self identity tidak cocok. |
| 9. Permission bersumber dari server | PASS pada API | Role DB dipakai meskipun Django flags, query/header role, atau klaim JWT bertanda tangan diubah oleh test. Staff tetap ditolak. Browser memakai JWT login asli tanpa injeksi role. |
| 10. Suite bersama/terpisah, cache/throttle/media terisolasi, runner terjangkau | PASS | Entry point `qa_accounts.py` dengan explicit labels; native/new/combined/case dijalankan. Real JWT, LocMem dan media QA diverifikasi oleh test. |
| 11. Browser response nyata dan hasil PostgreSQL dicatat | PASS untuk metode pengujian | Seluruh 13 probe memakai Django API dan PostgreSQL nyata; tidak ada response fixture browser. Filter/pagination UI (UI-02) BLOCKED oleh parsing JWT. |
| 12. Hasil dan temuan tersedia sebelum ditutup | PASS untuk dokumentasi | Matrix, hasil mesin, request/response, screenshot, dan empat temuan tersedia. Fitur tetap belum layak ditutup sebagai berhasil. |

Loading directory teramati tanpa request akun (UI-01). Mobile form/detail dan navigasi Tab/Enter/Space/Escape lulus (UI-10); dialog mengembalikan fokus ke Simpan. Mobile directory/tab kontak internal, empty/no-result/error-retry directory, Staff form, konfirmasi role Admin, dan last-admin UI belum terverifikasi dengan API nyata karena blocker di bawah. Mock/unit yang lulus tidak digunakan untuk menyatakan coverage integrasi tersebut lulus.

## Temuan yang belum diperbaiki

### QA-01 — P1: Format user_id JWT nyata ditolak/tidak dinormalisasi

SimpleJWT 5.5.1 menerbitkan `user_id` berupa string. `src/utils/staffDirectory.ts:19` hanya menerima number sehingga directory tidak pernah meminta data. `src/stores/authStore.ts:32,85` menyimpan ID string; pemeriksaan strict `account.id !== current.userId` pada baris 53 gagal terhadap ID numerik model.

Reproduksi: login fixture Admin melalui UI → `/admin/staffs` tetap loading; UI-01 gagal. UI-13 membandingkan identity authStore dengan `/me/` dan gagal. Dampak: daftar/filter terhambat dan penyelarasan akun sesi sendiri berisiko terlewat. Bukti: [directory loading](real-admin-list.png), UI-01/02/13, request/response nyata.

### QA-02 — P1: FE Super Admin memakai endpoint Staff

`src/stores/staffStore.ts:34,55,150` memakai `/accounts/staff/` untuk list/detail/create/update semua role. Kontrak BE menyediakan `/accounts/users/` untuk Super Admin; `/staff/` sengaja hanya mengelola role Staff.

Reproduksi: pilih Super Admin pada create → POST `/staff/` 400 dengan error role. Buka detail Admin existing → GET `/staff/{id}/` 404, sementara `/users/{id}/` 200. Bukti: UI-03/04, [create error](real-admin-create-error.png), [Admin detail 404](real-admin-detail-404.png). Setelah QA-01 diperbaiki, endpoint list ini masih tidak akan menampilkan kedua role.

### QA-03 — P1: Guard menolak seluruh halaman akun Staff

`src/features/admin-navigation/navigation.ts:78` membatasi `/admin/staffs` ke `super_admin`, sementara kontrak BE mengizinkan Staff CRUD akun Staff. Login Staff → halaman menampilkan akses dibatasi; GET `/staff/` langsung dengan token yang sama 200.

Bukti: UI-05 dan [guard Staff](real-staff-guard.png). Staff tidak dapat menggunakan operasi akun yang diizinkan melalui UI. Server tetap menolak akses Admin.

### QA-04 — P2: Reload tidak menyelaraskan role/status sesi dengan server

`src/stores/authStore.ts:100` (`checkCredential`) memuat token/role lokal tanpa meminta `/me/`. Supervisor menurunkan role Admin; reload form masih menyimpan role Admin dan kontrol role. Supervisor menonaktifkan Staff; token ditolak server, tetapi membuka route yang ditolak guard tidak menghapus sesi lokal karena tidak ada request autentikasi.

Bukti: UI-11/12, [role stale setelah downgrade](real-downgrade-stale-role.png), `/me/` dan mutation response. Tidak ditemukan bypass server: request dengan token downgrade/nonaktif sudah 403/401. Defect ini mengenai UI dan state sesi lokal; data sensitif/semua halaman lain di luar scope tidak dinyatakan telah diuji.

## Tindak lanjut

Perbaiki QA-01–QA-04 pada card implementasi terkait, lalu jalankan ulang suite browser nyata dan lengkapi coverage UI yang masih blocked/partial. Pertahankan hasil gagal sebagai bukti baseline; jangan menutup acceptance fitur berdasarkan 28 mock/unit tests yang lulus.

Panduan reproduksi tersedia di [RUN.md](RUN.md). Cluster/API QA dijalankan hanya selama pengujian dan dihentikan setelah pengambilan evidence.

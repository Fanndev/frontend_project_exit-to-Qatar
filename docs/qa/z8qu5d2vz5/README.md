# QA pengelolaan akun — z8qu5d2vz5

Verifikasi akhir: **11 Oktober 2026**. Card: [QA Validasi Pengelolaan Akun dan RBAC Admin/Staff](https://app.clickup.com/t/z8qu5d2vz5).

**Semua acceptance criteria akun terverifikasi pada jalur yang tersedia.** Lima temuan integrasi, termasuk sesi antar-tab, sudah diperbaiki. Tidak ada temuan akun yang masih terbuka atau probe browser yang blocked. Pengujian menggunakan fixture sintetis, tanpa akun nyata atau produksi.

## Kebijakan owner terbaru — 11 Oktober 2026

Pengelolaan akun sekarang **khusus Super Admin**. Staff tidak melihat menu Staff & Akses dan tidak dapat membuka daftar/form/detail akun, termasuk URL langsung/reload. API `/staff/` dan `/users/` menolak seluruh CRUD Staff dengan 403, termasuk akun sesi sendiri. `/me/` tetap tersedia bagi Staff aktif; kontak publik mengikuti akses existing. Aturan ini menggantikan izin CRUD Staff yang tercatat pada baseline sebelumnya.

## Hasil

| Verifikasi | Hasil | Bukti |
| --- | --- | --- |
| API native + tambahan, bersama | 29 test methods PASS; 0 fail/error/skip | [JSON](api-combined.json), [log](api-combined.log), [request/response](requests-combined.jsonl) |
| API native, terpisah | 15 PASS | [JSON](api-native.json), [log](api-native.log) |
| API tambahan, terpisah | 14 PASS | [JSON](api-new.json), [log](api-new.log), [request/response](requests-new.jsonl) |
| Concurrency, terpisah | 1 method PASS; 3 pasangan mutasi serentak | [JSON](api-case.json), [log](api-case.log), [request/response](requests-case.jsonl) |
| Unit akun FE | 42 PASS | [log](frontend-unit.log) |
| Browser FE–BE nyata | **25 PASS, 0 FAIL, 0 BLOCKED** | [JSON](browser-real.json), [log](browser-real.log), [request/response](browser-real-requests.json) |
| Fixture komponen akun/directory | PASS; Staff ditolak tanpa request, termasuk harness yang melewati guard | [form](account-component-browser.log), [directory](directory-component-browser.log) |
| Regresi navigasi/auth/sidebar | Konfigurasi navigasi, login/refresh/logout dan akses role diverifikasi | [auth](auth-browser.log), [sidebar](sidebar-browser.log) |
| TypeScript + production build | PASS; warning ukuran chunk >500 kB masih ada | [log](build.log) |

JSON API memuat record subtest selain jumlah test methods. `*-red.log` mencatat regresi yang sengaja dijalankan sebelum perbaikan; bukan hasil akhir. [Baseline sebelum perbaikan](https://github.com/Fanndev/frontend_project_exit-to-Qatar/blob/e7e42517a1fe6fc01e1d9c600f2e64fb9cbd4fb7/docs/qa/z8qu5d2vz5/README.md) mencatat 5 browser PASS, 7 FAIL, 1 BLOCKED.

## Matriks acceptance criteria

| AC | Status | Verifikasi |
| --- | --- | --- |
| 1. Super Admin mengelola kedua role | PASS | API `/users/`; UI-01/03/04/07/15: daftar dua role, create, detail/edit/reload, promotion/downgrade dengan konfirmasi dan persisted role. |
| 2. Staff tidak dapat mengelola akun apa pun | PASS | JWT Staff mendapatkan 403 untuk list/create/read/update/delete pada `/staff/` dan `/users/`, termasuk akun sendiri dan payload manipulasi; UI-05/14/15: menu tersembunyi, direct URL/reload list/form/detail ditolak, destination API tidak dipanggil. |
| 3. Guest ditolak; kontak publik tetap | PASS | Management 401; public contacts 200 dan terlihat pada UI-06. Guest UI management diarahkan ke login. |
| 4. Invalid role, duplikat, password create kosong, not-found | PASS | API invalid-role/duplikat/password 400, unknown 404; form menyediakan tepat dua pilihan role; UI-07/08/14/23 memverifikasi required password, field error/input, forbidden target dan not-found/retry. |
| 5. Cancel tanpa perubahan; gagal tanpa sukses/navigasi palsu | PASS | UI-08/09/16: duplicate dan last-admin mempertahankan input; no-write diperiksa sebelum dialog, saat dialog dan setelah Escape; canonical status tetap active. |
| 6. Direct URL/reload akun benar | PASS | UI-04/07/14/15/23 untuk Admin dan Staff, termasuk fresh edit fields dan tidak memakai data akun lain ketika 404. |
| 7. Admin aktif terakhir + concurrency/bulk | PASS pada jalur tersedia | PATCH demote/disable, PUT dan DELETE dilindungi; tiga pasangan concurrent demote/disable/delete menyisakan satu Admin aktif. UI-16 menampilkan penolakan field. Bulk endpoint tidak tersedia (404); collection PATCH 405, sehingga bulk N/A. |
| 8. Nonaktif/downgrade mencabut akses sesi | PASS | API inactive login/old-token 401; downgrade old-token `/users/` 403 dan `/me/` role terbaru. UI-11/12/20/22: reload, live 403, self downgrade, deactivation oleh Super Admin, inactive login dan penghapusan sesi/cache. |
| 9. Permission bersumber dari server | PASS | Role DB tetap berlaku meskipun Django flags, header/query role atau klaim JWT signed diubah oleh test. Browser memakai login server asli. |
| 10. Suite bersama/terpisah, isolation dan runner QA | PASS | Explicit labels `qa_accounts.py`; PostgreSQL, media temporer dan cache LocMem diuji. Native/new/combined/case dijalankan dan hasil disimpan. |
| 11. Browser response nyata + hasil PostgreSQL | PASS | 25 probe nyata, tanpa response mocking; DB/run diikat melalui attestasi header dan manifest. Filter/pagination kini mencapai server dan jumlah menggunakan total API. |
| 12. Hasil/temuan sebelum penutupan | PASS | Matrix, request/response, screenshot, baseline dan hasil akhir tersedia. Semua temuan awal dan stale-tab preflight resolved. |

## Perbaikan yang diuji

- **QA-01 resolved:** ID JWT string dinormalisasi menjadi number, menolak identity invalid. Directory dan self-account synchronization kini bekerja dengan token SimpleJWT nyata.
- **QA-02 resolved:** Super Admin memakai `/users/` untuk list/detail/create/update/delete; Staff memakai `/staff/`. Default role create Admin tetap eksplisit `staff` jika pilihan tidak dikirim caller.
- Shared store menolak seluruh operasi non-Admin sebelum HTTP, termasuk loader akun pada dashboard Staff; unit dan UI-05 memverifikasi nol request management. Fixture komponen juga memverifikasi nol rows/fields/request ketika harness melewati route guard.
- **QA-03 superseded oleh keputusan owner terbaru:** navigasi dan guard menolak seluruh halaman akun Staff; helper aksi tidak memberikan izin Staff. Alias API legacy ikut memakai permission Super Admin. Tes legacy CRUD kini memakai actor Super Admin, sedangkan tes JWT Staff menolak semua operasi termasuk akun sendiri.
- **QA-04 resolved:** Guard memverifikasi `/me/` sebelum destination dipasang. 403 sesi saat ini memicu revalidasi; 401 request lama tidak menghapus login baru. Role/status terbaru menghapus cache akun yang tidak lagi diizinkan.
- Navigasi Back A→B→A menunggu pemeriksaan baru, sementara perubahan query pada pathname yang sama mempertahankan filter halaman. UI-21 menahan transport `/me/` dan memeriksa tidak ada flash detail sebelum release.
- Pergantian token/role/identity lintas tab direkonsiliasi; sukses/gagal `/me/` lama dan respons mutasi akun sendiri tidak menimpa/menghapus sesi baru di storage. UI-24 memakai login UI nyata di tab kedua saat request tab pertama tertunda; regresi unit juga mencakup respons downgrade/deactivation lama dan perubahan role dengan token sama.

- **QA-05 resolved:** storage event menyelaraskan sesi dan menghapus cache tab idle. Preflight sebelum refresh/detail/save/delete dan interceptor Axios memeriksa pasangan token/role yang tersimpan; request stale dibatalkan sebelum HTTP, dengan Bearer snapshot pada mutasi. UI-25 menunda event storage untuk membuktikan tab Admin lama tidak dapat membaca `/users/` atau mengirim mutasi setelah tab kedua login Staff; halaman berakhir pada akses dibatasi dan cache akun kosong. Tiga regresi baru mencakup idle logout, refresh dan form stale.

## Lingkungan dan bukti

- FE base sebelum perbaikan: `852cbda71c0d114bec69dd43aebefba8cd40bd7b`; mencakup card z8qu5d2vz3 dan z8qu5d2vz4. BE product base: `6090be2eb27e0d7ca67577f8aeb470145e46e300`. Kode produk BE tidak perlu diubah.
- Latest `dev` sudah dipull tanpa konflik ke kedua checkout QA: FE `800ecc1` (merge HEAD `7c1c22e`), BE `4a59479` (merge HEAD `2947815`). Perbaikan lama dan baru berada di branch QA untuk merge manual ke `dev`; belum merupakan deployment produksi.
- `backend_commit` pada report browser berasal dari manifest seeder fixture (`2947815`); runtime BE terbaru dibuka ulang dari base `a08f337` tanpa mengganti fixture atau ID akun. Fingerprint source mencatat base runtime dan hash perubahan permission yang diuji.
- Kedua repo memakai branch `test/z8qu5d2vz5-qa_pengelolaan_akun`. FE menjalankan tes pada working tree perbaikan; `frontend_commit` pada JSON merekam HEAD saat eksekusi. [Fingerprint source](source-files.json) mengikat hasil dengan file yang diuji dan commit perbaikan.
- PostgreSQL **18.6** native Windows, cluster privat `.qa_runtime/pgdata` di loopback `127.0.0.1:55435`. API suite memakai `test_qa_accounts_z8qu5d2vz5` yang dibuat/dihapus Django; browser memakai `qa_accounts_z8qu5d2vz5` dengan 36 fixture awal `qa_ui_*`.
- Python 3.14.6, Django 5.2.15, SimpleJWT 5.5.1, psycopg2 2.9.12. Chrome/Playwright: browser akun 1440×1000 dan 375×812; regresi sidebar memeriksa enam viewport per role.
- Dotenv development tidak dimuat; cache LocMem/media temporer per proses, email memory dan provider keys kosong. MD5 hasher hanya pada settings QA; validator password produk tetap digunakan.
- Runtime QA Windows memakai backlog koneksi 128 pada entry point browser saja. Burst 80 koneksi membuktikan backlog bawaan 10 menolak 50 koneksi TCP; setelah koreksi semua koneksi mendapat response HTTP (termasuk throttle 429 yang tetap berlaku). [Bukti transport](qa-transport.json).
- JWT/password pada evidence direduksi. Case IDs dicatat saat request dimulai. UI-18 sengaja memutus transport untuk error/retry; UI-21/24 menahan transport lalu meneruskan request asli. Tidak ada payload response palsu. Context browser ditutup per probe.
- Loading/count, combined filter/page reset, no-result, retry, desktop/mobile form/detail/dialog, keyboard Tab/Space/Enter/Escape, serta tab kontak publik telah diperiksa. True empty directory tanpa filter tidak dapat terjadi bagi akun yang masih aktif/diizinkan karena akun sesi sendiri termasuk daftar; normalizer empty-response tetap ditutup regresi unit.

Screenshot terbaru: [daftar Admin](real-admin-list.png), [detail Admin](real-admin-detail.png), [penolakan Staff](real-staff-access-denied.png), [penolakan Staff mobile](real-staff-access-denied-mobile.png), [form mobile](real-mobile-form.png), [kontak mobile](real-mobile-public-contacts.png), [last-admin rejection](real-last-admin-rejected.png). Screenshot lama dengan nama `*-error`/`*-404`/`*-guard` adalah baseline dan dapat dibandingkan melalui riwayat Git.

Panduan reproduksi: [RUN.md](RUN.md). Tidak ada pengujian produksi, deployment, perubahan akun nyata, atau merge ke dev otomatis.

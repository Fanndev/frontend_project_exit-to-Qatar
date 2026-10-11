# QA tambah/edit/detail akun — z8qu5d2vz4

Tanggal: 10 Oktober 2026.

Branch: `feat/z8qu5d2vz4-tambah_edit_detail_akun`.

## Perubahan

- Form memakai username, email, password, status aktif, dan dua role tetap. Kontrol role hanya tampil untuk Super Admin; request Staff tidak menyertakan role dan tidak dapat menarget akun Admin untuk mutation.
- Akses form tambah disediakan melalui tombol Tambah Akun. Tabel/filter akun tidak diubah.
- Edit/detail selalu GET `/api/v1/accounts/staff/{id}/`, termasuk direct URL dan refresh. Respons lama, ID berbeda, serta data dari sesi sebelumnya tidak dipakai untuk fallback.
- Password create wajib. Password kosong saat edit tidak dikirim dalam PATCH. Password yang tidak sengaja dikembalikan API tidak dimasukkan ke cache atau form.
- Role/status yang berubah memerlukan konfirmasi akun target, nilai baru, dan dampaknya. Pembatalan/escape tidak mengirim request atau menghapus input.
- Store mengembalikan hasil `ok`/failure dan field errors. UI hanya menampilkan sukses dan berpindah halaman setelah respons valid serta role/status yang diminta terkonfirmasi; respons 200 yang mengabaikan role/status ditampilkan sebagai kegagalan penerapan.
- Konkurensi submit dijaga oleh lock form dan store. Kegagalan refresh atau lookup detail dalam sesi yang sama membersihkan cache tanpa membuka lock mutation yang masih berjalan.
- GET/PATCH akun sendiri yang dikonfirmasi server menyelaraskan role sesi. Deaktivasi menghapus sesi; perubahan role/status atau token membersihkan cache sensitif. Respons create tidak boleh mengubah akun sesi existing. Kegagalan penyimpanan role sesi mengakhiri sesi agar akses lama tidak bertahan.
- Pesan validasi field, 403, 404, dan penolakan last-admin ditampilkan tanpa navigasi sukses palsu.

## Bukti pengujian

Tes HTTP/browser menggunakan API tiruan dan akun fiktif; tidak mengubah data backend/ClickUp nyata.

| Skenario | Pemeriksaan |
| --- | --- |
| Create dua role oleh Super Admin; role Staff tidak dikirim saat mutation Staff | Unit dan browser |
| Role escalation/target Admin oleh Staff ditolak sebelum PATCH/POST | Unit |
| Password create wajib; edit kosong tidak mengirim password/id | Unit dan browser |
| Direct URL/refresh detail dan edit; cache stale tidak menjadi fallback | Unit dan browser |
| Konfirmasi role/status, target dan dampak, batal/escape tanpa request | Browser |
| Validasi field/API gagal mempertahankan input/password tanpa sukses atau perpindahan | Unit dan browser |
| Save ganda; refresh gagal/detail 404 saat save pending | Unit; tombol dan submit programatik di browser |
| Last-admin, 403, 404, retry, role yang diabaikan server | Unit dan browser |
| Own downgrade/deactivation, reload role baru, akses/data lama dicabut | Unit dan browser |
| Sesi berubah selama mutation dan storage sesi gagal | Unit |
| Keyboard dan mobile 375 px tanpa overflow | Browser |
| Navigasi dev existing, TypeScript, lint berkas berubah, build | Pemeriksaan tooling |

Jumlah tes logika/regresi: 28 lulus (16 flow akun baru + 12 daftar akun existing). Tes browser flow akun lulus. Review menemukan satu regresi lock pada lookup 403/404; tes tambahan gagal sebelum perbaikan dan lulus setelahnya.

Perintah:

```powershell
node --test tests/staff-account-flow.test.mjs tests/staff-directory.test.mjs
node scripts/test-admin-navigation.mjs
node node_modules/typescript/bin/tsc -b
node node_modules/vite/bin/vite.js build
node tests/staff-account-browser.mjs
```

Tes browser memakai `PLAYWRIGHT_MODULE_PATH` jika Playwright berasal dari runtime eksternal dan `BROWSER_EXECUTABLE_PATH` jika memakai Chrome terpasang. Server tes berjalan pada port 5190, memblokir request eksternal, dan ditutup setelah pengujian.

Bukti tampilan: [edit desktop](edit-desktop.png), [dialog konfirmasi](confirmation.png), [error validasi](validation-error.png), [form Staff mobile](staff-mobile.png).

## Batasan integrasi server

Backend lokal yang dibaca masih mempunyai:

1. `StaffSerializer.role` read-only, create selalu menghasilkan Staff. Frontend mendeteksi jika role Admin yang diminta tidak diterapkan; dukungan membuat/mengubah kedua role perlu diselaraskan di backend.
2. Daftar/detail/mutation akun mensyaratkan `IsAdmin` dan queryset detail hanya berisi Staff. Staff saat ini tidak memperoleh izin mutation; target Admin dapat menghasilkan 404 walaupun akun ada.
3. Belum ada aturan last-admin dalam endpoint lokal. Frontend menampilkan penolakan server dan tidak menebak jumlah Admin dari daftar/pagination; constraint tersebut harus ditegakkan backend.
4. Login lokal yang dibaca belum mengembalikan role aplikasi yang disyaratkan auth/session dev. Branch ini mengikuti sumber role sesi login dev dan tidak menambahkan endpoint autentikasi baru.
5. Guard/sidebar dev tetap membatasi rute akun untuk Super Admin. Test Staff memverifikasi guard produk tersebut lalu menguji komponen form melalui harness QA; harness tidak menjadi rute produk.
6. Sinkronisasi pencabutan akses berlaku ketika menerima respons akun sendiri yang terverifikasi atau 401. Tidak ada endpoint profil/current-user atau mekanisme push/polling pada kontrak yang tersedia untuk mendeteksi revokasi eksternal secara real-time sebelum request berikutnya.

Karena itu hasil ini membuktikan frontend terhadap kontrak/skenario tiruan, bukan integrasi seluruh acceptance criteria pada server aktual. Card belum layak dinyatakan selesai end-to-end sampai kontrak backend dan kebijakan rute Staff diselaraskan.

Branch dimulai dari commit card daftar akun `d8d44ce`, karena commit itu belum ada pada `dev` saat pengerjaan dimulai. Build worktree memakai junction dependency yang sudah tersedia; warning path font dapat muncul karena dependency berada pada drive lain, disertai warning import 404/ukuran chunk existing. Tidak ada perubahan konfigurasi build untuk mengatasi layout dependency QA tersebut.

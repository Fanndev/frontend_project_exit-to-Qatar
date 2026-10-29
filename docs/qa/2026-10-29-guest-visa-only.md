# Guest Visa Only — verifikasi 29 Oktober 2026

## Lingkup perubahan

Registrasi Visa Only memakai service terpisah `src/services/visaOnlyRegistration.ts`, melalui `publicApi` dan `POST /v1/jamaah/register-visa-only/`. FormData dibangun dengan allowlist eksplisit; HTTP client menentukan boundary multipart. Registrasi umum dan Full Package tetap menggunakan `useJamaahStore.createData` dengan endpoint `/v1/jamaah/`.

Form guest mempunyai tiga tahap: paket/mata uang/NIK asli, biodata/paspor, lalu jadwal/tiket. Katalog varian dimuat ulang dari API publik. Hanya varian Visa Only aktif yang bisa dipilih. Tarif memakai field mata uang eksplisit, tanpa konversi atau fallback harga legacy; Hotel Aziziyyah default tidak dipilih. Harga hotel kosong/nol dan tarif dasar yang tidak tersedia memblokir pengiriman. Invoice server tetap menjadi acuan final.

Tanggal dan jam penerbangan ditafsirkan dalam zona IANA pilihan. Resolusi memakai Intl dengan pemeriksaan perubahan offset; jam DST ambigu atau tidak tersedia ditolak. Batas 120 jam dihitung dari jam submit pada tanggal pengajuan, mengikuti aturan `visa_schedule.py`, bukan selisih tanggal kalender atau zona browser. Backend tetap merupakan validator akhir.

Respons harus HTTP 201 dengan invoice dan token yang valid sebelum disimpan melalui booking store. Invoice lama dari alur lain tidak dipakai untuk mengalihkan pengguna. Registrasi sukses disimpan sebagai receipt pada sesi yang sama sehingga kembali dari pembayaran tidak mengirim registrasi kedua. Permintaan bersamaan ditolak dan respons terlambat tidak mengganti booking yang sudah berubah. Token hanya disimpan mengikuti pola booking dalam memori dan dikirim sebagai X-Registration-Token saat pembayaran; tidak ditaruh dalam URL/log.

## Hasil pemeriksaan

- `pnpm run build`: berhasil, termasuk TypeScript. Vite masih memberi peringatan ukuran chunk dan import 404 statis/dinamis yang sudah ada.
- ESLint terarah pada halaman, service, tipe, dan util Visa Only: lulus.
- `node --test tests/visa-only-registration.test.mjs tests/guest-currency-payment.test.mjs tests/guest-currency-view.test.mjs`: 30 tes lulus.
- Cakupan tes baru: allowlist endpoint/multipart, dokumen, tarif SAR/IDR/hotel, IANA dan DST, 120 jam penuh, tanggal pengajuan/lahir/paspor, HTTP 201, invoice/token pembayaran, penolakan backend, pengiriman ganda, perubahan booking, serta regresi endpoint Full Package.
- Docker backend: `form.tests_private_visa_registration`, `form.tests_visa_schedule`, `form.tests_currency_registration`: 60 tes lulus dengan origin produksi ditambahkan sementara di proses pengujian. Database test dibuat dan dihancurkan oleh Django.
- Run pertama pada `config.demo_settings` asli: 59/60 lulus. `test_registration_token_header_is_allowed_for_browser_preflight` gagal karena test memakai origin `https://exitbymisykat.com`, sedangkan demo settings hanya mengizinkan localhost. Dengan origin tersebut diizinkan pada settings proses test saja, 60/60 lulus. Tidak ada file/backend settings yang diubah. Frontend tetap memakai proxy same-origin `/api`.
- Endpoint backend lokal merespons OPTIONS HTTP 200.

## Uji browser

Uji memakai halaman dan service frontend sebenarnya dengan API fixture HTTP lokal dan data sintetis, tanpa menulis pendaftaran/pembayaran ke database demo atau mengirim notifikasi nyata.

1. Booking awal berisi invoice Full Package berbeda: halaman tetap menampilkan formulir Visa Only, tidak mengalihkan ke invoice lama.
2. IDR + hotel tanpa tarif: penjelasan tampil dan tombol lanjut terblokir. SAR + hotel menampilkan tarif dan penjumlahan desimal yang tepat.
3. WEBP ditolak untuk foto paspor; PNG dan tiket PDF diterima. Kontrol unggah dibuka melalui tombol dan file chooser.
4. Form lengkap dikirim sebagai multipart dengan boundary, hanya 22 field allowlist. Offset `+03:00` konsisten dengan `Asia/Riyadh`.
5. HTTP 400 menampilkan pesan flight_number per field; HTTP 503 menampilkan kegagalan layanan. Seluruh data dan file tetap terisi pada kedua kegagalan.
6. HTTP 201 membuka invoice yang diberikan server. Total server sengaja berbeda dari estimasi dan halaman pembayaran menampilkan total server. Pilihan pembayaran menerima X-Registration-Token yang benar; token tidak muncul pada URL.
7. Tombol kembali menampilkan receipt dan tombol lanjut pembayaran, tanpa mengirim registrasi lagi.
8. Pada viewport 390×844, tahap identitas dan jadwal bisa digunakan, input tanggal dan navigasi diuji lewat keyboard, serta tidak ada overflow horizontal.

## Batasan

- Browser memakai fixture agar tidak membuat data operasional atau mengirim notifikasi. Backend sesungguhnya diuji melalui suite Django pada database test terisolasi, bukan registrasi manual ke database demo.
- Token mengikuti booking store yang sudah ada (memori). Reload penuh/direct link tanpa sesi pemilik tetap memerlukan bantuan operator di halaman pembayaran. Perubahan ini tidak menambahkan penyimpanan token di localStorage.
- Jam server adalah keputusan final. Perbedaan jam perangkat dan server atau perubahan tarif setelah katalog dimuat dapat menghasilkan penolakan backend; pesan per field dipertahankan dan form tidak dikosongkan.
- Tidak ada perubahan backend, dependency aplikasi, commit, atau push pada pekerjaan ini. Perubahan lokal sebelum pekerjaan tetap dipertahankan.

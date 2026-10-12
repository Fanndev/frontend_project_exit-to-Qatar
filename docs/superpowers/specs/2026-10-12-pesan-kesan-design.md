# Pesan dan Kesan Jamaah — desain frontend

Tanggal: 12 Oktober 2026. Status: spesifikasi dan rencana disetujui owner; implementasi frontend preview diuji. Integrasi backend/WhatsApp nyata belum tersedia. Bukti dan batas implementasi: `docs/qa/feedback/HANDOVER.md`.

## Tujuan dan keputusan owner

Jamaah yang sudah selesai perjalanan menerima link form umum melalui WhatsApp dari sistem. Mereka memberikan rating dan pesan/kesan tanpa membuat akun. Seluruh masukan masuk ke halaman Pesan dan Kesan; komentar terbaik dipilih Super Admin untuk testimoni website, bukan otomatis dipublikasikan.

Alur yang disepakati: link umum → nomor invoice → verifikasi WhatsApp terdaftar → form → masukan internal → pilihan Super Admin → testimoni publik dengan persetujuan jamaah.

Pekerjaan sekarang frontend-first, mengikuti pendekatan preview terpisah pada dashboard dan catatan tim. Penyimpanan nyata, WhatsApp, verifikasi, dan otorisasi bisnis adalah integrasi backend berikutnya; tidak boleh diklaim bekerja hanya karena demo UI berhasil.

## Konteks kode yang sudah diperiksa

- `src/pages/admin/sections/feedback/page.tsx` adalah placeholder kosong dengan AdminLayout.
- `/admin/feedback` sudah terdaftar dan tersedia pada navigasi kedua role.
- `src/pages/guest/Home.tsx` memiliki bagian testimoni statis. Bagian guest lain tidak perlu di-redesign.
- Belum ditemukan kontrak feedback pada pencarian source backend `v1` dan `config`; sebelum integrasi nyata, tim FE harus membaca kontrak final backend, bukan menebak endpoint.

## Batas pekerjaan

Dalam tahap FE: UI form jamaah, daftar/filter/detail masukan admin, pemilihan dan pembatalan pilihan testimoni, tampilan testimoni terpilih pada preview, fixture terisolasi, pengujian, serta handover integrasi.

Di luar tahap ini: backend/migrasi/database, pengiriman pesan WhatsApp nyata, OTP nyata, perubahan role/sidebar, upload foto/video, edit isi komentar oleh admin, balasan komentar, analisis sentimen otomatis, ekspor, serta redesign guest di luar bagian testimoni.

Route guest yang diusulkan untuk link umum adalah `/pesan-dan-kesan`. Tidak membawa nomor invoice, telepon, nama, atau OTP dalam URL. Route ini tidak membutuhkan login admin. Registrasi route ini merupakan bagian fitur baru, bukan perubahan fondasi route guard.

## Form jamaah

Halaman ringan, mobile-first, dengan logo dan warna brand existing; satu kolom dan label terlihat. Form dibagi menjadi langkah yang jelas:

1. Identifikasi: input nomor invoice. Pesan menjelaskan bahwa kode verifikasi nantinya dikirim ke WhatsApp terdaftar, tanpa meminta pengguna menentukan nomor tujuan sendiri.
2. Verifikasi: kode dan tombol verifikasi, kirim ulang dengan cooldown dari server, serta kembali untuk memperbaiki invoice. Tidak mengungkap nama/nomor telepon sebelum otorisasi yang memadai. Respons tidak membedakan invoice milik orang lain secara berlebihan.
3. Masukan: konteks jamaah/perjalanan read-only dari sesi yang sudah diverifikasi; rating 1–5 wajib, pesan/kesan wajib, dan checkbox persetujuan publikasi opsional yang default-nya tidak dicentang. Menolak persetujuan tetap boleh mengirim masukan internal.
4. Selesai: ucapan terima kasih dan penjelasan bahwa masukan diterima, bukan otomatis tampil di website.

Batas UI awal: pesan 10–2000 karakter setelah trim; rating harus integer 1–5. Backend wajib memvalidasi lagi dan kontrak final menjadi sumber batas. Tidak merender HTML dari teks pengguna. Enter dan keyboard dapat mengoperasikan rating; pilihan rating memiliki nama yang dapat dibaca screen reader.

State: belum diverifikasi, verifikasi diproses/gagal/kedaluwarsa, perjalanan belum selesai, sudah pernah mengirim, form aktif, sedang mengirim, gagal, dan berhasil. Kegagalan tidak membuang teks atau menampilkan sukses. Tombol mutasi terkunci selama request dan sukses hanya mengikuti response valid.

## Halaman Pesan dan Kesan admin

Gunakan AdminLayout dan token tema existing. Header ringkas, ringkasan jumlah masukan/menunggu tinjauan/testimoni terpilih jika response menyediakan total, lalu pencarian dan filter paket, rating, serta status tinjauan/publikasi. Hitungan pada integrasi berpaginasi harus berasal dari server, bukan halaman pertama.

Daftar menampilkan nama internal jamaah, paket, tanggal, rating, cuplikan komentar, persetujuan publikasi, dan status. Desktop menggunakan cards/list yang mudah dibaca; mobile reflow tanpa scroll horizontal. Detail membuka isi lengkap, konteks perjalanan, persetujuan dan tindakan yang relevan.

Staff dapat membaca masukan untuk evaluasi; tidak melihat kontrol publikasi. Super Admin dapat menandai sudah ditinjau serta memilih/melepas testimoni. Ini kontrak akses yang diusulkan untuk backend, bukan permission yang diberikan hanya oleh frontend.

Teks asli tidak diedit agar testimoni tidak mengubah maksud jamaah. Masukan rating rendah tetap tersedia secara internal. Tidak ada penghapusan komentar atau pengelompokan otomatis positif/negatif. Rating hanya membantu filter; pilihan terbaik tetap keputusan manusia.

Memilih testimoni memerlukan persetujuan jamaah dan konfirmasi dengan preview tampilan publik. Nama publik menggunakan format terbatas, misalnya nama depan dan inisial; tidak memuat telepon, invoice, paspor, KTP, atau rincian privat perjalanan. Review sebelum terbit memperingatkan admin agar tidak memilih teks yang mengandung data pribadi. Melepas testimoni tidak menghapus masukan internal.

State daftar/detail: loading, kosong, filter tanpa hasil, gagal dengan retry, mutasi berlangsung/gagal/berhasil. Pembatalan konfirmasi tidak mengubah data. Request gagal mempertahankan detail dan status sebelumnya.

## Testimoni publik

Hanya DTO publik yang telah disetujui server boleh tampil: ID publik, nama tampilan terbatas, label layanan yang tidak sensitif, rating, dan teks asli. Backend harus menyaring publikasi dan persetujuan sebelum mengirim response; browser guest tidak mengunduh seluruh daftar internal lalu menyaringnya sendiri.

Pada preview, testimoni yang dipilih menggantikan contoh statis hanya di bagian testimoni homepage. Pada aplikasi utama, perubahan sumber testimoni nyata ditunda sampai kontrak tersedia; jangan menganggap contoh statis existing sebagai ulasan terverifikasi dari fitur ini. Tidak ada auto-carousel/animasi baru yang diperlukan.

## Pemisahan demo dan integrasi nyata

Fixture seluruhnya sintetis dan diberi label DATA DEMO. Namespace handler lokal khusus feedback; tidak ada proxy/mutasi ke `/api/*` nyata dan tidak ada database yang disentuh. Jalur preview form guest harus dibuka tanpa injeksi sesi admin.

Demo menunjukkan verifikasi menggunakan kode contoh yang dinyatakan secara eksplisit, bukan mengklaim mengirim WhatsApp. Setelah mengirim, masukan sintetis terlihat di preview admin. Pilihan publikasi terisolasi dapat diperlihatkan pada homepage preview. Server demo memilih role dari konfigurasi runtime; payload tidak boleh menentukan role, author, atau hak publikasi.

Aplikasi utama tanpa kontrak menampilkan layanan belum tersedia dan menonaktifkan submit/verifikasi/publikasi nyata. Jangan memanggil endpoint dugaan, menunjukkan nol sebagai data berhasil, atau fallback menyimpan masukan nyata dalam localStorage. Adapter transport feedback terpisah dari komponen UI supaya kontrak final dapat dihubungkan tanpa mengubah seluruh halaman.

## Kebutuhan backend untuk handover

- Pemicu pengiriman link umum setelah perjalanan selesai; status selesai harus ditentukan server, tidak ditafsirkan FE hanya dari tanggal keberangkatan.
- Verifikasi invoice dengan OTP WhatsApp tujuan yang berasal dari data server; expiry, cooldown, throttle, dan batas percobaan. Verifikasi menghasilkan sesi/token terbatas untuk feedback, bukan akses login admin.
- Server membuktikan keterkaitan jamaah/pendaftaran dan kelayakan. Satu feedback per pendaftaran, termasuk perlindungan request ganda/serentak. Invoice saja bukan bukti kepemilikan.
- Create feedback tidak mempercayai jamaah ID, role, atau status publikasi dari payload. Consent tersimpan; publikasikan hanya jika consent valid, dan pencabutan consent harus menghentikan publikasi.
- Daftar/detail/filter/pagination internal untuk role yang diizinkan; tindakan tinjauan/publikasi khusus Super Admin dengan otorisasi server pada setiap request.
- DTO publik terpisah dengan hanya data yang boleh ditampilkan; error validation, unauthorized, expired, already submitted dan unavailable mempunyai kontrak yang dapat dipetakan UI.

Nama endpoint, field wire-format, status perjalanan yang tepat, serta format token tidak ditetapkan oleh dokumen FE ini. Semua integrasi nyata menunggu dokumentasi backend dan verifikasi kontrak; frontend hanya menyiapkan model tampilan dan transport preview.

## Kriteria pengujian sebelum handoff FE

- Form desktop/mobile, keyboard/rating/consent, karakter kosong/tidak valid, kode salah/kedaluwarsa, perjalanan belum selesai, duplicate, loading, failure/retry, sukses.
- Demo submit tanpa consent masuk daftar internal namun tidak dapat dipilih untuk publikasi; consent tidak pernah dicentang otomatis.
- Admin/Staff daftar/detail/search/filter; Staff tidak memiliki tindakan publikasi dan mutasi langsung pada handler demo ditolak.
- Cancel konfirmasi tidak mengubah pilihan; kegagalan request tidak mengubah status atau menampilkan sukses.
- Preview guest hanya menampilkan testimoni terpilih dan berconsent; melepas pilihan menghilangkannya; DTO tidak mengandung identitas privat.
- Tidak ada mutasi real API, WhatsApp atau database dari demo. Aplikasi utama tidak memakai fixture sebagai data asli.
- Build, unit test relevan, browser test 375/768/1440px dan regresi navigasi/team/dashboard; hasil dan batas integrasi dicatat.

## Review spesifikasi

Scope dipisahkan antara UI/demo yang dapat dikerjakan sekarang dan fitur server yang belum tersedia. Tidak ada publikasi otomatis, janji OTP nyata, atau klaim bahwa permission FE membuktikan keamanan backend. Tahap selanjutnya setelah persetujuan dokumen ini adalah rencana implementasi, kemudian implementasi dan QA.

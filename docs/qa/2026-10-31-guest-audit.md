# Audit Guest — 31 Oktober 2026

Hasil: belum semua bagian siap produksi. Fitur inti yang diperiksa berjalan setelah perbaikan, tetapi masih ada data demo, integrasi yang belum tersedia, risiko privasi manifest publik, dan pengujian transaksi yang belum dilakukan.

Audit memakai aplikasi riil http://localhost:5173 dengan backend Docker WSL. Port 5299 hanya fixture e-ticket dengan data sintetis; port 5297/5298 dari sesi QA lama bukan aplikasi utama. Tidak melakukan pembayaran nyata, mengirim WhatsApp, mengunggah dokumen pribadi, mereset Git, atau menjalankan seed ulang.

## Cakupan halaman

| Halaman | Verifikasi / hasil |
| --- | --- |
| `/` | Render, navigasi, kartu informasi; tautan admin diperbaiki. Testimoni dan sebagian angka/copy pemasaran masih statis. |
| `/jadwal-bus` | Keempat kategori diuji. API menyediakan 1 Full Package, 1 Visa Only, 1 Reactivation, dan 0 LA. Popup Full Package diuji melalui keyboard; data armada dan manifest menggunakan API. |
| `/infoterkini` | Pencarian tanpa hasil, reset filter, dan pemisahan kategori berjalan. API mengirim 3 informasi demo. |
| `/infoterkini/:id` | Artikel nyata ID 3 terbuka; ID 999999 menampilkan kesalahan dan tombol coba lagi. Foto/rincian yang kosong dijelaskan sebagai belum tersedia. |
| `/calculator` | Hitung mandiri valid dan durasi nol, jadwal resmi dari API, serta UI tracker diperiksa. Jadwal 29 Oktober ditampilkan telah lewat 2 hari; tidak lagi dianggap bukti rombongan benar-benar berangkat. |
| `/lacak-visa` | Alias halaman tracker dapat dibuka. |
| `/kontak` | Data kontak publik, tautan kontak, chat menu melalui backend, dan tampilan ponsel diperiksa. Tidak mengirim pesan ke petugas. |
| `/register` | Halaman dan kondisi awal dibuka; kontrak registrasi umum diuji otomatis. Paket Full Package demo yang telah ditutup tidak dipaksa dibuka untuk transaksi. |
| `/daftar-visa` | Halaman/tahap awal dibuka; regresi endpoint khusus, payload, validasi, mata uang, dan keberhasilan menuju pembayaran diuji otomatis dengan HTTP tiruan. Tidak membuat pendaftaran riil baru. |
| `/invoice-detail` | Akses tanpa sesi/invoice pemilik menampilkan penjagaan akses. |
| `/visa-payment/:id` | Akses tanpa konteks pemilik diuji; kontrak token/invoice diuji otomatis. |
| `/package-payment/:invoice` | Invoice tanpa konteks pemilik ditolak oleh UI; kontrak pembayaran diuji otomatis. |
| `/payment-status` | Tanpa konteks kembali ke katalog. Cabang gateway QRIS lama belum dibuktikan dengan transaksi provider. |
| `/check-in` | Tanpa sesi menampilkan tiket tidak ditemukan. Fixture memakai komponen asli membuktikan QR lokal, pembuatan PNG, dan pemblokiran tiket belum lunas. |
| `/tentang-kami` | Render dan tampilan ponsel diperiksa. Konten profil merupakan konten editorial statis. |
| `/refund` | Halaman/FAQ dan pembentukan format pengajuan ditinjau. Fitur saat ini menyiapkan pesan WhatsApp, bukan membuat record refund melalui API. Penanganan kegagalan clipboard diperbaiki. |
| `/pesan-dan-kesan` | Kondisi tanpa undangan diperiksa; resolver token dan kontrak pengiriman feedback diuji otomatis. Tidak mengirim feedback riil. |
| `/testc` | Ditemukan halaman percobaan editor. Kini route dibatasi ke mode development dan tidak dipasang dalam build produksi. |

Pemeriksaan responsif awal pada lebar 390 × 844 mencakup beranda, kalkulator, register, daftar visa, katalog, informasi, kontak, tentang kami, refund, dan feedback. Tidak ditemukan overflow horizontal dokumen pada sepuluh halaman tersebut. Ini bukan bukti bahwa seluruh modal dan setiap tahap form telah diuji pada semua ukuran layar.

## Masalah yang diperbaiki

1. Tracker tidak lagi membuat periode 90 hari ketika tanggal penyelesaian atau akhir masa tinggal belum valid. Periode paket dipisahkan dari tanggal berlaku visa resmi; penanda tahap selesai/tidak diketahui dan aksesibilitas progres diperbaiki.
2. Jam tracker bergerak mengikuti waktu server dengan waktu berjalan browser; tidak membeku pada `server_time` awal.
3. Guest sebelumnya meminta pengaturan dari endpoint admin dan mendapat HTTP 401. Ditambahkan endpoint publik dengan daftar field terbatas: `COMPANY_WA`, `ADMIN_WA`, dan `visa_default_active_days`. Endpoint admin tetap terlindungi; tidak membuka seluruh konfigurasi.
4. Pembacaan kontak menggunakan `publicApi`, menangani respons tidak valid, dan membuang kontak lama ketika pengambilan gagal.
5. E-ticket memakai QR lokal, bukan mengirim token ke layanan pembuat QR eksternal. Simpan Tiket terhubung ke generator PNG. Kesesuaian paket, invoice pemilik, pembayaran lunas, status, dan token diperiksa sebelum QR/unduhan/bagikan diaktifkan. Informasi yang dibagikan tidak menyertakan token.
6. Chat kontak memakai POST `/v1/chatbot/` yang sudah ada. Percakapan contoh dan jawaban buatan frontend dihapus; ada pembatasan pengiriman ganda, pembatalan request, dan pesan kegagalan. Menghapus riwayat membatalkan request yang masih berjalan. Scroll dibatasi ke panel chat.
7. Popup katalog tidak lagi menampilkan lima penumpang contoh ketika data kosong, mengalokasikan bus secara selang-seling, memberi kursi `1A`, atau memakai kapasitas tetap 48/49. Kapasitas demo aktual adalah 34 per bus; okupansi 2 + 3 = 5 dari total 68. Filter bus mengikuti nomor bus aktual.
8. Koordinator dan jam keberangkatan yang tidak tersedia tidak lagi disajikan sebagai penugasan/jam pasti. Foto diberi keterangan ilustrasi; rute statis diberi keterangan layanan umum.
9. Tautan admin `/login` yang salah diarahkan ke `/admin/login`. Beberapa tautan bantuan dengan nomor placeholder diarahkan ke halaman Kontak.
10. Kalkulator menolak durasi di luar 1–365 hari dan pecahan; label input terhubung ke field. Badge “SEGERA” pada fitur jadwal yang sudah bekerja dihapus. Tanggal lewat tidak lagi diklaim sebagai bukti keberangkatan aktual atau awal visa 90 hari.
11. Catatan khusus Full Package ternyata belum memiliki field backend dan sebelumnya tidak terkirim. Input sementara dinonaktifkan dengan arahan menghubungi admin; fitur penyimpanan catatan belum diimplementasikan.
12. Kartu destinasi dan kartu paket dapat diakses melalui keyboard. Tombol kembali e-ticket memakai elemen button. Kegagalan salin format refund tidak lagi menampilkan sukses palsu.

## Temuan yang masih memerlukan tindak lanjut

| Prioritas | Temuan / dampak |
| --- | --- |
| Tinggi | GET publik `/api/v1/jamaah/all-with-visa/` tanpa login mengirim `passport_number` lengkap pada data demo yang diperiksa. UI kini menyamarkannya, tetapi respons API tetap mengandung nilai lengkap. Perlu pembatasan/redaksi serializer publik dan pengujian akses admin versus guest sebelum memakai data pribadi produksi. |
| Tinggi | Testimoni normal di beranda masih statis. Backend tidak memiliki endpoint publik kurasi testimoni yang diharapkan komponen preview. Tidak menghubungkan guest ke endpoint feedback internal sebagai pengganti. |
| Sedang | Tiga artikel dari seed berisi konten demo, foto kosong, dan beberapa rincian kosong. Ini kekurangan data sumber; UI fallback berfungsi. Penggantian dengan konten resmi perlu dilakukan melalui pengelolaan data. |
| Sedang | Sebagian rute/titik kumpul, hotline, jam layanan, badge online, statistik pemasaran, dan tautan sosial masih berasal dari kode. Instagram/TikTok footer menuju beranda platform, bukan profil usaha. Nilai resmi perlu dikonfirmasi; tidak mengarang akun/nomor baru. Endpoint pengaturan publik saat audit mengembalikan objek kosong karena ketiga pengaturan tersebut belum diisi. |
| Sedang | Nama produk belum konsisten: katalog/footer menyebut Visa Umrah, sedangkan hero pendaftaran menyebut e-visa transit Qatar. Perlu penyelarasan dengan produk yang benar. |
| Sedang | Catatan khusus belum disimpan oleh backend. Field tidak dikirim ke serializer sebagai field tidak dikenal. Diperlukan kontrak penyimpanan sebelum dapat diaktifkan kembali. |
| Sedang | Cabang QRIS gateway lama di `PaymentStatusPage` masih memiliki penghitung polling ganda, AbortController yang tidak diteruskan ke client, dan pemakaian status lama saat cek manual. Belum diubah dalam audit ini; alur provider tersebut memerlukan pengujian terpisah. Tidak menganggapnya lulus karena halaman tanpa sesi bisa dibuka. |
| Sedang | Manifest mengambil halaman pertama dengan page_size 100. Data paket yang diuji masih di bawah batas ini; pagination manifest besar belum diselesaikan. |
| Rendah | Bookmark artikel hanya tersimpan dalam state halaman. Refund merupakan helper pengajuan via WhatsApp. Keduanya belum merupakan penyimpanan/pengajuan backend penuh. |
| Rendah | Build memperingatkan chunk vendor sekitar 952 kB sebelum gzip. Build lulus; optimasi pemisahan bundle masih dapat dikerjakan. |

Data katalog publik yang mengembalikan tiga paket tidak otomatis berarti lima dari delapan paket seed hilang: katalog guest mengikuti paket yang dipublikasikan/aktif, bukan seluruh daftar admin.

## Pengujian dan bukti

- Baseline: 103 tes frontend, 97 lulus dan 6 gagal pada tracker setelah perubahan UI.
- Hasil akhir: **108/108 tes frontend lulus**, mencakup tracker, e-ticket, manifest, chat, Visa Only, koreksi guest, currency/payment, destination, feedback, dan katalog/tarif.
- **2/2 tes backend public settings lulus** pada database test terisolasi; database test dihapus oleh Django setelah selesai.
- **`pnpm run build` lulus**, termasuk `tsc -b`. Peringatan ukuran chunk dicatat di atas.
- ESLint empat utility/service yang ditambahkan atau diubah lulus. Pemeriksaan whitespace pada file yang disentuh juga lulus. Tidak mengklaim lint seluruh repository telah bersih.
- HTTP nyata: paket/informasi/kontak/bus/manifest/public settings HTTP 200; pengaturan admin tanpa login tetap HTTP 401; chatbot menu mengembalikan respons backend.
- PNG e-ticket sintetis berukuran sekitar 2,6 MB berhasil dihasilkan dari canvas dan diperiksa visual. Tombol simpan menampilkan status siap diunduh. Event download pada browser pengujian mengalami timeout; hasil PNG diambil melalui instrumentasi fixture. Lokasi akhir penyimpanan file oleh browser/OS pengguna tidak diverifikasi.
- Screenshot dan PNG: `C:\Users\maula\OneDrive\Dokumen\ChatGPT\Project Exit Catar\guest-audit-desktop-fleet-20261031.png`, `guest-audit-mobile-eticket-20261031.png`, `guest-audit-eticket-20261031.png`.
- Log terarah tersedia di `.qa_runtime/guest-audit/`: `tests-final.log`, `build-final.log`, `backend-settings.log`, dan `lint.log`.

Tidak dilakukan transaksi pembayaran nyata, unggah bukti pembayaran ke provider, registrasi dengan data pribadi riil, pengiriman WhatsApp, submit feedback riil, atau pengujian semua fitur dalam server produksi. Pengujian kontrak tiruan tidak menggantikan UAT transaksi pada lingkungan staging yang disiapkan khusus.

## File yang disentuh pada audit ini

Frontend:
- `src/app/router.tsx`
- `src/pages/guest/{Home,InfoTerkini,CalculatorPage,Kontak,RegisterPage,RefundPage,CheckInPage,JadwalBus}.tsx`
- `src/components/guest/GuestTrackerOverview.tsx`
- `src/stores/{settingsStore,staffContactStore}.ts`
- `src/utils/{guestTracker,guestTicket,guestManifest}.ts`
- `src/services/guestSupport.ts`
- `tests/guest-{tracker,ticket,manifest,support}.test.mjs`
- Dokumen audit ini.

Backend:
- `v1/core/views.py`
- `v1/core/urls.py`
- `v1/core/tests_public_settings.py`

Backend hanya ditambah endpoint pengaturan publik yang terbatas dan tesnya untuk mengatasi permintaan guest yang sebelumnya selalu HTTP 401. Perubahan endpoint ini perlu ikut dideploy bersama frontend. Tidak ada perubahan skema database atau seed.
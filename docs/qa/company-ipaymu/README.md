# Audit frontend Exit By Misykat — 13 November 2026

Perubahan lokal untuk menyamakan pengelola, memperjelas informasi sebelum pendaftaran, dan mempersiapkan pemeriksaan merchant. Belum dipush atau dideploy. Laporan ini tidak menyatakan akun iPaymu disetujui atau metode iPaymu aktif.

## Keputusan pengelola yang digunakan

- Brand: Exit By Misykat. Pengelola: **PT LENTERA MAKKAH MADINAH**. Pengelola mengonfirmasi Misykat Group berada di bawah PT ini dan identitas sebelumnya salah. Nama publik disederhanakan menjadi brand dan nama legal tersebut.
- Kantor terdaftar: Jalan Raya Kopang, Desa Kopang Rembiga, Kecamatan Kopang, Kabupaten Lombok Tengah, Nusa Tenggara Barat 83553, Indonesia.
- Layanan pelanggan: support@exitbymisykat.com dan +62 878-2411-1114, https://wa.me/6287824111114.
- Refund: **100% dari pembayaran yang diterima, tanpa biaya pembatalan dan tanpa batas pengajuan; dikembalikan pada hari pengajuan, paling lambat 1×24 jam sejak pengajuan melalui kontak resmi**. Ini menggantikan informasi lama 3–5 hari kerja, potongan berdasarkan hari keberangkatan, serta komponen non-refundable.
- Perubahan refund di sini adalah informasi frontend berdasarkan konfirmasi pengelola. Pelaksanaan pengembalian uang oleh petugas, bank, dan backend belum diuji dalam pekerjaan ini.

## Temuan dan perbaikan

1. `company.ts` masih menunjuk PT Nuris dan alamat Aceh. Identitas diganti berdasarkan instruksi pengelola. Footer, Tentang Kami, kebijakan, Kontak, dan informasi pendaftaran memakai pengelola yang sama. Logo Exit By Misykat dipertahankan. Metadata bahasa Indonesia dan data terstruktur organisasi diperbarui; judul halaman mengikuti halaman publik.
2. Kontak perusahaan semula hanya berada di footer. Sekarang ada blok dalam isi Kontak, terpisah dari admin dan petugas lapangan. Kontak admin yang sudah ada dipertahankan; nomor lapangan internasional yang ditulis langsung di kode tanpa bukti aktif diganti dengan petunjuk memperoleh kontak petugas jadwal melalui kanal resmi. Tidak dilakukan panggilan atau pengiriman pesan untuk memverifikasi keaktifan nomor.
3. FAQ mendapat tautan `/#faq` dari footer. Penanganan gulir menunggu halaman yang dimuat bertahap agar tautan dari halaman lain tetap mencapai FAQ.
4. Formulir Full Package sebelumnya mencari paket dari halaman pertama daftar API. Paket yang tidak ada di daftar itu menjadi `null`, sehingga ringkasan menampilkan “Jadwal belum tersedia”. Pilihan juga hanya ada dalam memori dan hilang setelah reload. Sekarang katalog membawa `?package=ID`, formulir memuat detail ID itu langsung, memeriksa jenis/ketersediaannya, dan tidak mengganti jadwal otomatis. Varian serta mata uang dipertahankan di URL dan diperiksa terhadap detail terbaru.
5. Visa Only sebelumnya dapat memilih paket pertama ketika konteks hilang. Sekarang harus mengikuti ID jadwal yang dipilih. Penggantian varian menulis ID dan menghapus pilihan mata uang/hotel lama dalam satu pembaruan; pilihan mengikuti URL saat navigasi dan reload. Perubahan pilihan tidak memuat ulang katalog tanpa perlu.
6. Komponen pratinjau di awal kedua formulir menampilkan nama, tanggal, deskripsi cakupan/rute, varian, benefits, tarif SAR/IDR, DP bila tersedia, tambahan hotel Visa Only bila ada tarifnya, ketentuan paket, refund, dan tautan kebijakan sebelum data pribadi diminta. Harga berasal dari API; tidak ada konversi SAR ke IDR atau nominal contoh produksi. Rincian yang belum disediakan API dinyatakan belum dirinci dan diarahkan ke layanan pelanggan.
7. Persetujuan identitas, syarat layanan, dan konfirmasi akhir Full Package sekarang kosong secara default. Visa Only tetap kosong. Tautan kebijakan identitas yang sebelumnya berupa teks kini dapat dibuka tanpa meninggalkan formulir.
8. Refund, syarat, FAQ, dan pratinjau pendaftaran menggunakan ketentuan bersama. Halaman refund mengarah ke nomor resmi perusahaan; generator pesan membuka WhatsApp dan tidak mengirim permohonan otomatis.
9. Privasi diperluas dengan pengelola data, kategori data, tujuan, kelompok penerima, penyimpanan dalam sistem, serta permintaan akses/koreksi/penghapusan melalui kontak resmi. Tidak dibuat lama penyimpanan atau janji penghapusan otomatis yang belum disetujui.
10. Statistik tetap rating 5,0, 100+ keberangkatan, 5.500+ penumpang, dan dukungan 24/7 diganti dengan akses informasi layanan. Tiga testimoni yang ditulis langsung di kode tanpa sumber terverifikasi dihapus dari halaman masukan. Harga tambahan hotel Rp7.500.000, nama hotel umum, dan janji pendampingan/enkripsi yang tidak terbukti diganti dengan informasi mengikuti paket/kebijakan. Tidak ditambahkan klaim izin PPIU, ASITA, visa pasti terbit, kepastian masuk negara tujuan, atau pembayaran terverifikasi.

## Pemeriksaan dokumen dan batas bukti

Dokumen `NIB_3107240058731.pdf` yang disediakan memuat PT LENTERA MAKKAH MADINAH, alamat kantor Jalan Raya Kopang/Kopang Rembiga, kode pos 83553, dan KBLI 79121 Aktivitas Biro Perjalanan Wisata. Nama serta alamat kantor cocok dengan informasi yang diminta. Alamat lokasi usaha pada lampiran adalah Jalan Bung Hatta; website menggunakan **alamat kantor terdaftar**, bukan menyamakan kedua alamat.

Kontak pelanggan menggunakan alamat email/WhatsApp yang ditentukan pengelola; kontak pada NIB berbeda dan tidak diganti dalam dokumen. Pemeriksaan ini membaca salinan dokumen, tidak memverifikasi status terkini melalui OSS. Akta dan SK tersedia sebagai hasil pindai; verifikasi hukum menyeluruh serta autentikasi dokumen tidak dilakukan. NIB tidak diperlakukan sebagai bukti izin PPIU atau keanggotaan ASITA. Tidak ada izin PT Nuris yang dipakai untuk PT Lentera.

Foto dan logo yang sudah ada dipertahankan, tanpa membuat foto atau bukti bisnis baru. Kepemilikan foto, izin publikasi orang dalam foto, tanggal pengambilan, dan klaim dokumentasi tim tetap memerlukan konfirmasi pemilik. Testimoni baru tidak dibuat; pengumpulan/publikasi testimoni harus berasal dari layanan nyata dengan persetujuan yang dapat diperiksa.

## Keputusan pengelola yang masih diperlukan

- Lama penyimpanan per kategori: identitas/dokumen, invoice/pembayaran, kontak, pesan layanan, cadangan; dasar penyimpanan dan pelaksanaan koreksi/penghapusan. Tidak ada angka retensi atau placeholder kebijakan final yang dipasang.
- Ketentuan reschedule: ketersediaan, selisih tarif, biaya jika ada, dan proses persetujuan. Klaim lama “bebas potongan sebelum manifes ditutup” tidak dianggap telah disetujui. Halaman mengarahkan pengguna menghubungi admin.
- Bukti hubungan dengan penyelenggara/mitra berizin dan ruang lingkup layanan visa/perjalanan yang diizinkan. Konfirmasi hubungan Misykat Group dengan PT Lentera sudah diterima; bukti izin/kerja sama penyelenggara belum tersedia.
- Konfirmasi keaktifan kontak admin, penanggung jawab lapangan per jadwal, jam layanan, kepemilikan foto, serta bukti statistik atau pengalaman jika ingin dipublikasikan kembali.

## Kebutuhan backend dan data katalog

- API detail paket sudah menyediakan `description`, `departure_date`, `terms_and_conditions`, varian, `benefits`, serta tarif berdasarkan mata uang. Ini cukup untuk bagian pratinjau yang telah diterapkan.
- Belum ada kontrak terstruktur terpisah untuk rute/cakupan, fasilitas **tidak termasuk**, biaya tambahan umum, persyaratan, dan tenggat pelunasan setiap varian. Tambahkan data yang disetujui pengelola beserta mata uang/nominalnya; frontend tidak menebak komponen tersebut. Pengelola dapat melengkapi deskripsi/ketentuan paket yang ada sementara kontrak rinci disiapkan.
- Pastikan harga IDR benar-benar diisi pada varian yang menerima pembayaran IDR. Tarif legacy tanpa provenance mata uang tidak boleh dianggap IDR. Tidak ada pengisian harga/jadwal/produk sintetis ke backend.
- Bila dibutuhkan bukti persetujuan: backend perlu menyimpan versi kebijakan dan waktu persetujuan secara tepercaya untuk pendaftaran baru. Mengosongkan checkbox frontend bukan bukti pencatatan persetujuan pada server.
- Pastikan operasi refund pada server dan petugas selaras dengan kebijakan baru 100%/1×24 jam. Tidak ada perubahan atau migrasi massal transaksi/invoice historis dalam pekerjaan ini.
- Penerima/prosesor data spesifik, lokasi penyimpanan, retensi/cadangan, dan pelaksanaan penghapusan perlu dikonfirmasi dari konfigurasi operasional. Keberadaan modul WhatsApp/email/pembayaran tidak membuktikan seluruh penyedia aktif di produksi.

## Verifikasi

- **318/318 pengujian unit lulus**. Semua `tests/*.test.mjs` selain kelompok browser/real dijalankan. Dua harness lama diperbaiki batas dependensinya agar dapat menguji tampilan tanpa membundel seluruh aplikasi/CSS; pengujian mata uang memeriksa nominal server dan ketiadaan pemilih mata uang, bukan kata tertentu pada tampilan.
- **10/10 pengujian browser lulus** dengan Edge, desktop 1280×900 dan mobile 390×900. Cakupan: katalog → pratinjau → identitas sintetis → varian → pemilihan pembayaran; kembali/maju; reload; checkbox kosong; FAQ lintas halaman; kontak resmi; halaman kebijakan tanpa login; ID salah/jenis layanan salah; penggantian varian Visa dan mata uangnya.
- Pengujian mereproduksi kondisi paket terpilih tidak ada pada halaman pertama katalog. Uji regresi terpisah juga gagal sebelum perbaikan sinkronisasi varian Visa, lalu lulus sesudahnya.
- Seluruh permintaan `/api/` pada pengujian browser ditangani fixture lokal; semua koneksi di luar situs lokal diblokir. Hanya lookup/kelayakan identitas sintetis yang disimulasikan. Tidak ada endpoint pembuatan jamaah, invoice, atau pembayaran sungguhan dipanggil. Pemilihan pembayaran diuji sampai tampilan, tanpa menyelesaikan pesanan.
- Build TypeScript dan Vite lulus. Peringatan ukuran chunk besar serta impor 404 statis/dinamis masih ada.
- Lint seluruh berkas sumber yang diubah dibandingkan dengan HEAD: awalnya 95 error/2 peringatan. Sisa **52 error/1 peringatan** berada pada kode lama di CalculatorPage dan JadwalBus; rincian akhir ada pada `lint.json`. Komponen baru, konfigurasi, formulir pendaftaran, kebijakan, Kontak, dan Tentang Kami lulus lint.
- `git diff --check` lulus. Tidak ada perubahan model/database, endpoint transaksi historis, ataupun renderer invoice historis.

Log: [unit-tests.txt](./unit-tests.txt), [browser-tests.txt](./browser-tests.txt), [build.txt](./build.txt), [lint.json](./lint.json), [lint-baseline.json](./lint-baseline.json).

Tangkapan layar memakai **data sintetis**, bukan harga/pesanan produksi:

| Tampilan | Desktop | Mobile |
|---|---|---|
| Pratinjau paket | [Pratinjau desktop](./preview-1280.png) | [Pratinjau mobile](./preview-390.png) |
| Formulir lengkap | [Formulir desktop](./register-1280.png) | [Formulir mobile](./register-390.png) |
| Kontak perusahaan | [Kontak desktop](./contact-1280.png) | [Kontak mobile](./contact-390.png) |
| Pilihan pembayaran | [Pembayaran desktop](./payment-1280.png) | [Pembayaran mobile](./payment-390.png) |

## Berkas yang diubah

- `src/config/company.ts`, `src/config/refundPolicy.ts` (baru).
- `index.html`, `src/components/ScrollToTop.tsx`.
- `src/components/guest/Footer.tsx`, `FloatingTrust.tsx`, `PackagePreview.tsx` (baru).
- `src/pages/guest/Home.tsx`, `TentangKami.tsx`, `Kontak.tsx`, `PolicyPage.tsx`, `RefundPage.tsx`.
- `src/pages/guest/JadwalBus.tsx`, `RegisterPage.tsx`, `VisaRegistrationPage.tsx`.
- `src/pages/guest/CalculatorPage.tsx`, `FeedbackPage.tsx` untuk nama publik/klaim/testimoni/kontak.
- `tests/company-booking-browser.test.mjs` (baru), `tests/home-qatar-info.test.mjs`, `tests/guest-currency-view.test.mjs`.
- Folder `docs/qa/company-ipaymu/` untuk laporan, log, dan bukti visual.

## iPaymu: pekerjaan terpisah

Integrasi pembayaran iPaymu, kredensial, callback/webhook, whitelist domain, rekening settlement, pemeriksaan merchant, dan verifikasi akun **tidak dikerjakan**. Metode iPaymu tidak ditampilkan sebagai aktif. Konten frontend yang lebih lengkap tidak membuktikan kelulusan pendaftaran merchant; keputusan pengelola, data katalog, dokumen, dan konfigurasi operasional yang masih terbuka perlu diselesaikan sebelum pengajuan akhir.

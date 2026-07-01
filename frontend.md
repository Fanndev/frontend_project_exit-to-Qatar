# Dokumentasi UI/UX Halaman Tamu (Guest Pages) - Project Exit to Qatar

Dokumen ini menjelaskan hasil analisis visual, tata letak (layout), alur pengguna (user flow), serta aspek pengalaman pengguna (UX) untuk seluruh halaman tamu (guest/public) pada aplikasi frontend **Exit to Qatar**.

---

## 🎨 Tema & Sistem Desain Global

Aplikasi menggunakan palet warna premium dan harmonis yang disesuaikan dengan identitas perjalanan eksklusif:
- **Warna Utama (Primary):** Maroon khas Qatar (`#8A1538` / `#8B1E3F`) melambangkan kesan resmi, kokoh, dan berwibawa.
- **Warna Aksen (Accent):** Emas Premium (`#D4AF37`) memberikan sentuhan kemewahan, kelas satu, dan kualitas tinggi.
- **Latar Belakang (Background):** Dominan putih bersih (`#FFFFFF`) dan abu-abu sangat muda (`#FAFAFA` / `#F8F9FA`) untuk ruang bernapas (whitespace) yang optimal.
- **Tipografi:** Menggunakan font Sans-serif modern dan bersih dengan variasi ketebalan teks (font weight) yang kontras (dari light hingga black/900) untuk hierarki informasi yang jelas.

---

## 📄 Analisis 13 Halaman Tamu (Guest Pages)

### 1. Beranda (Home Page)
- **File:** [Home.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/Home.tsx) | **Route:** `/`
- **Fungsi:** Halaman pendaratan (landing page) utama untuk memperkenalkan layanan Exit to Qatar.
- **Elemen UI:**
  - **Hero Section:** Menggunakan gambar latar kota Doha dengan overlay gradasi maroon gelap. Judul besar bergaya bold dengan aksen teks emas gradasi (*Exit Hemat, Pengalaman Hebat*), subjudul deskriptif, dan dua tombol Call to Action (CTA) berbentuk pill rounded. Di desktop, terdapat widget melayang transparan (glassmorphic) untuk pencarian tiket cepat.
  - **Trust/Stat Bar:** Menampilkan rating bintang 5.0, jumlah penumpang (15k+), dan dukungan CS 24/7 di dalam card putih melayang berskema bayangan halus.
  - **Eksplorasi Qatar (Carousel):** Slider horizontal interaktif untuk menampilkan destinasi pilihan dengan badge rating bintang emas dan navigasi tombol panah yang responsif.
  - **Layanan Pilihan:** Grid 2 kolom yang membandingkan layanan "Full Paket (Bus & Visa)" (aksen maroon) dengan "Visa Saja (Visa Only)" (aksen emas).
  - **Testimoni:** Card penilaian berbentuk bubble-quote dengan foto profil melingkar dari Unsplash.
  - **Call to Action (CTA):** Banner maroon besar di bagian bawah dengan latar belakang gambar samar dan tombol booking kontras tinggi.
- **Aspek UX:** Animasi mikro (`active:scale-95`, transisi hover warna, dan scroll halus pada carousel) membuat antarmuka terasa hidup dan responsif. Pengelompokan informasi sangat terstruktur untuk memandu pengguna langsung ke pemesanan.

### 2. Jadwal & Layanan (JadwalBus.tsx)
- **File:** [JadwalBus.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/JadwalBus.tsx) | **Route:** `/jadwal-bus`
- **Fungsi:** Melihat jadwal keberangkatan bus yang aktif, filter tipe layanan, dan ketersediaan kuota dokumen/kursi.
- **Elemen UI:**
  - **Header Hero & Category Tabs:** Banner maroon dengan search bar melayang terintegrasi serta sistem tab filter client-side: "Semua Layanan", "Full Package", dan "Visa Only" (aksen emas).
  - **Card Kondisional:** Pembedaan visual otomatis berdasarkan flag `has_visa_only`. Jika true, card menggunakan border emas premium, mengubah teks menjadi "Kuota Dokumen/Slot Visa", dan meniadakan denah bus.
  - **Popup Detail (Bottom Sheet):** Menggunakan panel bawah dinamis. Menampilkan manifest nama penumpang `jamaah_name` (`jamaah_id`) & nomor kursi jika Full Paket; menampilkan timeline progress berkas jika Visa Saja.
  - **Resilience:** Mengimplementasikan timeout protection (12 detik) menggunakan `AbortController` pada query API-nya untuk mencegah hang requests.

### 3. Destinasi (Destinasi Page)
- **File:** [Destinasi.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/Destinasi.tsx) | **Route:** `/destinasi`
- **Fungsi:** Katalog tempat wisata menarik di Qatar yang akan dikunjungi selama perjalanan.
- **Elemen UI:**
  - **Header Filter & Search:** Terdapat kolom input pencarian langsung dan tombol drop-down filter di dalam kontainer transparan.
  - **Grid Destinasi:** Tata letak grid 2 kolom dengan card berukuran rasio aspek lebar (panoramic) yang menampilkan gambar destinasi kualitas tinggi, badge rating, ikon pin lokasi, dan tombol "Detail".
  - **Detail Bottom Sheet:** Ketika card diklik, panel meluncur dari bawah menampilkan deskripsi lengkap destinasi, gambar pelengkap, dan integrasi Google Maps (iframe) untuk rute nyata tempat tersebut.
- **Aspek UX:** Penggunaan peta interaktif di dalam detail sheet memberikan nilai tambah yang luar biasa untuk kenyamanan eksplorasi pengguna. Transisi hover zoom pada gambar destinasi memberikan impresi yang sangat premium.

### 4. Kalkulator Visa & Countdown (Calculator Page)
- **File:** [CalculatorPage.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/CalculatorPage.tsx) | **Route:** `/calculator`
- **Fungsi:** Menghitung sisa hari masa aktif visa secara mandiri atau melacak hitung mundur keberangkatan paket tertentu.
- **Elemen UI:**
  - **Tab Switcher:** Tombol pill rounded berlatar putih untuk berpindah antara "Hitung Mandiri (Visa)" dan "Keberangkatan Paket".
  - **Form Parameter (Sisi Kiri):** Berisi input tanggal (keberangkatan) dengan ikon kalender, durasi hari, atau dropdown seleksi paket aktif.
  - **Hasil Visual (Sisi Kanan):** Progress bar melingkar (Circular SVG Progress) dengan angka hari besar di tengahnya. Warna lingkaran dan card notifikasi di bawahnya berubah dinamis sesuai status keamanan hari:
    - **Aman (hijau):** >30 hari tersisa.
    - **Peringatan (kuning):** 11 - 30 hari tersisa.
    - **Bahaya (merah):** ≤10 hari tersisa.
    - **Expired (abu-abu):** <0 hari (sudah lewat batas).
- **Aspek UX:** Desain indikator warna dinamis ini sangat intuitif. Pengguna langsung menyadari tingkat urgensi masa aktif visa mereka tanpa harus membaca teks penjelasan yang panjang.

### 5. Kontak (Kontak Page)
- **File:** [Kontak.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/Kontak.tsx) | **Route:** `/kontak`
- **Fungsi:** Menyediakan saluran komunikasi bantuan bagi jamaah.
- **Elemen UI:**
  - **Misykat AI Bot Widget:** Simulasi antarmuka chat interaktif dengan bot kecerdasan buatan, lengkap dengan bubble chat percakapan contoh harga tiket dan tombol kirim emas.
  - **Live Support Card:** Foto profil admin nyata (Kak Sinta) dengan indikator online hijau aktif dan tombol WhatsApp langsung.
  - **Hotline & Email Cards:** Informasi telepon darurat kantor pusat (+966) dan alamat email support.
- **Aspek UX:** Desain chat widget yang modern memberikan kenyamanan psikologis bahwa bantuan dapat diperoleh dengan mudah dan cepat.

### 6. Pendaftaran Paket Umroh (Register Page)
- **File:** [RegisterPage.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/RegisterPage.tsx) | **Route:** `/register`
- **Fungsi:** Alur pendaftaran 2-langkah + pemilihan pembayaran untuk pendaftaran paket umroh (Full Paket).
- **Elemen UI & UX Steps:**
  - **Stepper Progress:** Garis pembagi di bagian atas menunjukkan status pengisian formulir (Langkah 1, 2, 3).
  - **Langkah 1 (Verifikasi Identitas):** Area drag-and-drop / klik untuk mengunggah foto KTP dan input nomor NIK (16 digit) dengan validasi format angka.
  - **Langkah 2 (Lengkapi Data):** Form isian detail mencakup Nama, WA, Email, Domisili, Pekerjaan, Jenis Kelamin (tombol pill seleksi), Tempat & Tanggal Lahir, Nomor Paspor, Alamat Indonesia, Kontak Darurat, dan unggahan Foto Paspor (wajib).
  - **Langkah 3 (Metode Pembayaran):** Memilih jenis pembayaran DP/Lunas melalui:
    1. **Payment Gateway (Midtrans):** QRIS atau Virtual Account otomatis.
    2. **Transfer Manual:** Daftar rekening tujuan dengan tombol salin nomor rekening instan.
    3. **Cash:** Instruksi pembayaran tunai di kantor cabang.
  - **Layar Status Pembayaran & Sukses:** Tampilan QR code dinamis (dari QRServer API menggunakan QR string Midtrans) untuk pembayaran QRIS, nomor VA lengkap dengan tombol salin untuk Virtual Account, form unggahan bukti transfer untuk transfer manual, serta struk ringkasan transaksi berlatar belakang hijau sukses.
- **Aspek UX:** Sangat baik dalam menangani input yang panjang dengan membaginya menjadi beberapa langkah sehingga tidak membebani memori kognitif pengguna. Tombol salin satu-klik pada nomor rekening/VA mencegah kesalahan ketik pengguna.

### 7. Pendaftaran Visa Saja (Visa Registration Page)
- **File:** [VisaRegistrationPage.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/VisaRegistrationPage.tsx) | **Route:** `/daftar-visa`
- **Fungsi:** Alur pendaftaran mandiri khusus untuk pengurusan dokumen Visa Qatar saja (tanpa transportasi bus).
- **Elemen UI & UX:**
  - Memiliki struktur visual dan fungsionalitas stepper yang serupa dengan `RegisterPage.tsx` (unggah KTP, data diri lengkap, unggah paspor, dan pemilihan pembayaran).
  - Bedanya terletak pada form Langkah 1 yang memiliki dropdown seleksi paket keberangkatan untuk disinkronkan dengan visa, dan menampilkan informasi biaya khusus visa serta minimal DP visa terkait.
- **Aspek UX:** Konsistensi antarmuka dengan halaman registrasi paket memudahkan pengguna yang sudah terbiasa dengan salah satu alur pendaftaran.

### 8. Pembayaran Invoice Paket (Invoice Detail Page)
- **File:** [InvoiceDetailPage.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/InvoiceDetailPage.tsx) | **Route:** `/invoice-detail`
- **Fungsi:** Halaman detail penagihan untuk menyelesaikan pembayaran sisa tagihan atau DP paket.
- **Elemen UI:**
  - **Invoice Summary Card:** Desain premium dengan background aksen lingkaran maroon transparan, menampilkan total tagihan berukuran besar, nama jamaah, nama paket, dan badge status pembayaran berwarna oranye kontras.
  - **Pilihan Nominal:** Dua tombol seleksi besar untuk memilih antara "Bayar Lunas" (menampilkan sisa tagihan) atau "Bayar DP" (menampilkan minimal nominal DP).
  - **Pilihan Metode:** Opsi pilihan cara membayar (Payment Gateway Midtrans vs Transfer Bank manual).
  - **Seksi Transfer Bank:** Menampilkan petunjuk transfer ke rekening BSI PT Misykat Tour & Travel, tombol salin, input nominal pembayaran, dan area unggah bukti transfer.
- **Aspek UX:** Desain ringkas dan langsung fokus pada angka tagihan. Pemisahan nominal pelunasan dan DP dalam bentuk tombol visual yang besar menghindari kebingungan pembayaran.

### 9. Pembayaran Invoice Visa (Visa Payment Page)
- **File:** [VisaPaymentPage.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/VisaPaymentPage.tsx) | **Route:** `/visa-payment/:id`
- **Fungsi:** Menyelesaikan pembayaran invoice untuk layanan pendaftaran Visa Only.
- **Elemen UI & UX:**
  - Tampilan visual yang mirip dengan `InvoiceDetailPage.tsx`, namun khusus disesuaikan untuk visa pemohon. Menampilkan nomor paspor, nama gelombang wave, dan memilah metode pembayaran antara Transfer Bank Manual, Cash (Bayar di Kantor), dan Payment Gateway Otomatis.
- **Aspek UX:** Menyediakan input nominal manual yang ditransfer pada pilihan transfer bank, membantu admin memverifikasi jika ada kode unik transfer.

### 10. Status Transaksi Pembayaran (Payment Status Page)
- **File:** [PaymentStatusPage.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/PaymentStatusPage.tsx) | **Route:** `/payment-status`
- **Fungsi:** Menampilkan status verifikasi pembayaran real-time.
- **Elemen UI:**
  - Memanfaatkan pooling berkala (setiap 5 detik) ke backend untuk memeriksa status transaksi.
  - Menampilkan 3 jenis status visual:
    1. **Pending (Oranye):** Menampilkan ikon jam pasir/loading dengan teks penjelasan verifikasi admin atau instruksi mobile banking.
    2. **Success (Hijau):** Menampilkan ikon centang sukses besar, ucapan selamat, tombol langsung "Lihat Tiket QR", dan tombol kembali ke beranda.
    3. **Failed (Merah):** Menampilkan ikon silang merah, penjelasan kegagalan, dan tombol langsung terhubung ke WhatsApp Admin.
- **Aspek UX:** Fitur auto-polling membebaskan pengguna dari keharusan memuat ulang (refresh) halaman secara manual untuk melihat perubahan status pembayaran.

### 11. E-Ticket & Check-In (Check-In Page)
- **File:** [CheckInPage.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/CheckInPage.tsx) | **Route:** `/check-in`
- **Fungsi:** Menampilkan tiket elektronik dan barcode QR untuk proses check-in boarding bus di lapangan.
- **Elemen UI:**
  - **Desain Boarding Pass:** Menggunakan konsep potongan tiket bioskop/pesawat klasik dengan bulatan sobekan di sisi kiri-kanan kartu tiket dan garis putus-putus pembatas.
  - **Bagian Atas Tiket:** Detail penumpang, tanggal berangkat, nomor bus yang ditetapkan, grup destinasi, dan nomor kursi.
  - **Bagian Bawah Tiket:** QR code boarding yang dihasilkan dari `qr_token` jamaah, teks peringatan boarding, dan tombol simpan tiket.
- **Aspek UX:** Efek potongan tiket pesawat memberikan nilai estetika yang tinggi dan kesan premium yang nyata. Warna latar belakang maroon solid membantu visual tiket putih di tengah menjadi pusat perhatian utama.

### 12. Tentang Kami (Tentang Kami Page)
- **File:** [TentangKami.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/TentangKami.tsx) | **Route:** `/tentang-kami`
- **Fungsi:** Halaman statis yang memuat profil perusahaan dan filosofi Misykat.
- **Elemen UI:**
  - **Section 1 (Hero):** Menampilkan judul besar tebal dengan slogan "Exit Hemat, Pengalaman Hebat" dan visual landscape ilustrasi Qatar di bagian bawah.
  - **Section 2 (Deskripsi):** Layout 2 kolom di mana sisi kiri memuat judul berukuran besar khas majalah premium (*About Us - Tentang Kami*) dan sisi kanan memuat 3 paragraf teks penjelasan detail dengan warna kontras maroon.
- **Aspek UX:** Layout asimetris dan tipografi besar memberikan kesan artistik dan profesional yang kuat.

### 13. Pusat Refund (Refund Page)
- **File:** [RefundPage.tsx](file:///d:/Website%20Projek/front%20end/frontend_project_exit-to-Qatar/src/pages/guest/RefundPage.tsx) | **Route:** `/refund`
- **Fungsi:** Form pengajuan pengembalian dana (refund) bagi penumpang yang batal berangkat.
- **Elemen UI & UX:**
  - **Header:** Banner maroon cerah berisikan input pencarian di atas form.
  - **Form Box:** Berlatar belakang krem lembut (`#FAF7F2`) dengan header merah muda.
  - **Metode Refund:** Grid 3 kolom interaktif untuk memilih metode pengembalian: Original Payment Method, Store Credit, atau Bank Transfer.
  - **Upload Bukti:** Area drag-and-drop untuk bukti pendukung refund.

---

## 🚀 Checklist Kesiapan Produksi (Production-Ready)

| Kategori | Butir Evaluasi | Status | Tindakan / Catatan |
| :--- | :--- | :---: | :--- |
| **Keamanan** | Rate Limiting (Throttle) Endpoint Publik | ✅ Pas | `/api/v1/jamaah/` sudah menggunakan throttle 5 kali/menit di backend. |
| | Input Sanitization & Validation | ⚠️ Perlu Review | Validasi ukuran berkas upload KTP/Paspor di frontend harus diperketat sebelum menyentuh payload API. |
| **Stabilitas** | Penanganan Network Slowdown / Timeout | ✅ Pas | Query data detail manifest di `JadwalBus.tsx` sudah menggunakan `AbortController` dengan batas aman 12 detik. |
| | Error State & Fallback UI | ✅ Pas | Spinner memuat data dan pesan gagal muat (`AlertCircle`) sudah di-render secara proporsional. |
| **Konsistensi** | Aturan Penamaan Parameter Data | ✅ Pas | Menggunakan key `jamaah_id` dan `jamaah_name` dengan huruf 'h' di akhir di seluruh guest views. |
| **Fungsional** | Alur Kerja Form Refund | ❌ Belum Pas | Section 1 & 2 pada halaman `RefundPage.tsx` hilang, form tidak memiliki input target invoice. |

---

## 🔍 Temuan Isu UI/UX & Rekomendasi Perbaikan

Setelah menganalisis struktur kode di atas, ditemukan beberapa poin krusial yang dapat ditingkatkan demi performa pengalaman pengguna yang lebih sempurna:

1. **Isu Validasi Form Langkah 1 Registrasi:**
   - *Detail:* Pada `RegisterPage.tsx` dan `VisaRegistrationPage.tsx`, pengecekan NIK/KTP dilakukan di awal. Namun, form validasi gambar foto KTP di sisi client hanya mengecek keberadaan file tanpa memverifikasi ukuran file (maksimal unggahan). Jika pengguna mengunggah gambar resolusi tinggi >10MB, ini dapat menyebabkan kegagalan request API tanpa notifikasi error yang ramah.
   - *Rekomendasi:* Tambahkan pengecekan ukuran berkas (file size limit check) sebelum pemanggilan API `preCheck` dilakukan.

2. **Form Refund yang Belum Lengkap (Section 1 & 2 Hilang):**
   - *Detail:* Di dalam file `RefundPage.tsx`, form langsung dimulai pada judul **"3. Additional Details"**, dilanjutkan ke **"4. Upload Evidence"**, dan **"5. Refund Method"**. Bagian input nomor invoice, data diri penumpang, atau pilihan paket (yang seharusnya menjadi Section 1 & 2) tidak tampak dalam kode. Hal ini membuat form refund tidak dapat digunakan secara fungsional.
   - *Rekomendasi:* Implementasikan input nomor invoice dan nama lengkap di bagian awal form refund sebagai Section 1 & 2 sebelum detail alasan refund diisi.

3. **Konsistensi Navigasi Mobile:**
   - *Detail:* Beberapa halaman tamu menggunakan file komponen navbar yang berbeda (`Navbar.tsx` vs `Navigation.tsx` / `components/guest/Navbar` vs `components/guest/Navigation`). Ini berisiko memunculkan inkonsistensi visual pada menu hamburger atau tautan aktif saat transisi antar halaman.
   - *Rekomendasi:* Lakukan refaktor untuk menyatukan seluruh layout navigasi tamu ke satu komponen navbar terpadu.

4. **Status Pembayaran ber-mata uang campuran:**
   - *Detail:* Di `InvoiceDetailPage.tsx`, harga ditampilkan menggunakan mata uang Arab Saudi Riyal (`SR`), sedangkan di `VisaPaymentPage.tsx`, harga ditampilkan menggunakan Rupiah (`Rp`).
   - *Rekomendasi:* Pastikan ada penyesuaian penulisan atau kurs yang jelas jika layanan visa ditargetkan untuk pembayaran dalam Rupiah sedangkan paket perjalanan dalam Riyal, atau diseragamkan demi konsistensi informasi finansial.

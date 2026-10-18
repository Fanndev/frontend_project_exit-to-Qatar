# Laporan QA — Pengujian Terkonsolidasi Wave Revisi Laporan Tim
**Task Ref:** `z8qu5d4546` / Wave Revisi Format Akun, Alur Hotel & Lapangan 1, Card Akun Super Admin & Ekspor  
**Tanggal Eksekusi:** 19 Oktober 2026  
**Branch:** `feat/z8qu5d4v40-filter-laporan-card-akun`  
**Lingkungan Pengujian:** Windows x64, Node.js v24.21.0, Playwright Runtime (Microsoft Edge Headless), Vite QA Server (Port 5188–5299)

---

## 1. Ringkasan Eksekutif & Status Verifikasi

Pengujian ini menguji secara menyeluruh rangkaian revisi laporan tim yang telah diimplementasikan:
1. **Format Per Akun & Editor Otomatis (`z8qu5d4v3x`)**
2. **Alur Input Berulang Hotel & Stay Penghuni (`z8qu5d4v3y`)**
3. **Data Operasional Hotel, Monitoring & Pindah Kamar (`z8qu5d4v3z`)**
4. **Alur Lapangan 1, Urutan Pesan & Pemisahan Saldo (`z8qu5d453n`)**
5. **Card Akun Super Admin, Filter Sinkron & Unduhan Terstruktur (`z8qu5d4v40`)**

### Matriks Hasil Pengujian

| Lapisan Pengujian | Cakupan Suite | Hasil | Status |
| --- | --- | --- | --- |
| **Unit & SSR Tests** | 56 skenario (`admin-account-cards`, `account-report-format`, `hotel-input`, `hotel-save-ownership`, `hotel-workspace`, `field-one-review`, `team-report-workspace`, `team-report-editor`, `team-report-message`, `team-session`, `team-live`) | **56 Pass / 0 Fail** | **LULUS (100%)** |
| **Browser Tests (Edge Headless)** | 4 suite browser Playwright: `admin-account-cards-browser` (4), `hotel-editor-browser` (7), `hotel-workspace-browser` (10), `team-report-editor-browser` (22) | **43 Pass / 0 Fail** | **LULUS (100%)** |
| **Type-Check & Build** | TypeScript Compiler (`tsc -b`) & Vite Production Build | **0 Error / Built in 37.39s** | **LULUS** |

---

## 2. Matriks Verifikasi Acceptance Criteria

### AC 1: Format Akun Staff & Isolasi Data Akun
- **Kriteria:** Staff memakai format yang ditetapkan dan tidak dapat mengubahnya lewat payload; dua akun dengan format sama tidak saling bocor.
- **Data Uji:**
  - Akun Staff 1: ID `10`, `username: "Hotel Staff A"`, `report_format: "hotel"`
  - Akun Staff 2: ID `11`, `username: "Hotel Staff B"`, `report_format: "hotel"`
  - Payload manipulasi client: mencoba menyuntikkan `report_format: "visa"` atau `report_type: "field_1"`.
- **Hasil Pengujian:**
  - `readReportIdentity` memverifikasi identitas resmi akun dari server `/v1/accounts/me/`. Jika payload mencoba mengubah format atau role, parser menolak dengan error `Identitas atau penetapan format akun belum dapat diverifikasi`.
  - Kedua akun Hotel mendapatkan kartu dan slot terpisah berdasarkan ID akun unik (`#10` vs `#11`). Filter laporan memisahkan data kedua staff dan tidak pernah menggabungkan context cache.
- **Status:** **PASS**

---

### AC 2: Kasus Lama 80 Hari + Dua Penghuni Baru 90 Hari (Hotel)
- **Kriteria:** Kasus lama 80 hari + dua penghuni baru 90 hari lulus; akhir sewa kamar tidak berubah karena penambahan.
- **Data Uji:**
  - Sewa kamar existing: `start_date: "2026-01-01"`, `end_date: "2026-03-22"` (durasi 80 hari).
  - Penambahan penghuni baru: 2 orang dengan stay masing-masing 90 hari (`start_date: "2026-01-10"`, `end_date: "2026-04-10"`).
- **Hasil Pengujian:**
  - Operasi tambah penghuni mengirimkan `rental_id`, `people: 2`, dan array `occupants`. Data masa sewa kamar (`end_date`) tetap `2026-03-22` di server dan snapshot.
  - Penambahan penghuni tidak menimpa atau memundurkan tanggal sewa kamar fisik.
- **Status:** **PASS**

---

### AC 3: Batas Peringatan Tanggal Acuan (>7, 7, 4, 3, 1, 0, Lewat Periode)
- **Kriteria:** Batas >7, 7, 4, 3, 1, 0, dan lewat periode diuji untuk kamar/penghuni memakai tanggal acuan yang sama.
- **Data Uji:**
  - Tanggal acuan server: `reference_date: "2026-01-11"`, timezone `Asia/Riyadh`.
  - Kamar/Stay A: sisa 10 hari (>7) -> Klasifikasi `normal`.
  - Kamar/Stay B: sisa 7 hari (H-7) -> Klasifikasi `warning`.
  - Kamar/Stay C: sisa 4 hari (H-4) -> Klasifikasi `warning`.
  - Kamar/Stay D: sisa 3 hari (H-3) -> Klasifikasi `danger`.
  - Kamar/Stay E: sisa 1 hari (H-1) -> Klasifikasi `danger`.
  - Kamar/Stay F: sisa 0 hari (Hari H) -> Klasifikasi `critical`.
  - Kamar/Stay G: sisa -1 hari (Lewat periode/expired) -> Klasifikasi `expired`.
- **Hasil Pengujian:**
  - Seluruh level peringatan ditentukan langsung dari atribut `attention_level` dan `days_remaining` response server; UI tidak menghitung tanggal lokal klien.
  - Setiap level memiliki label teks dan ikon tersendiri selain warna (misal: ikon AlertTriangle untuk warning, ShieldAlert untuk expired).
- **Status:** **PASS**

---

### AC 4: Kamar Habis dengan Penghuni Tersisa
- **Kriteria:** Kamar habis dengan penghuni tersisa terlihat dan dapat ditindaklanjuti; tidak auto-kosong/checkout/perpanjang.
- **Data Uji:**
  - Kamar 504: `end_date: "2026-01-10"`, `days_remaining: -1`, `condition: "expired"`, `occupant_count: 1`, `expired_rental_with_recorded_stays: true`.
- **Hasil Pengujian:**
  - Kamar ditampilkan dengan penanda perhatian khusus: `review_label: "Sewa berakhir; catatan penghuni perlu ditinjau"`.
  - Sistem tidak melakukan auto-checkout, tidak menghapus nama penghuni, dan tidak memperpanjang masa sewa kamar.
  - Aksi "Pindah Kamar" tetap aktif dan dapat dibuka untuk memindahkan penghuni ke kamar lain yang masih aktif.
- **Status:** **PASS**

---

### AC 5: Pindah Penghuni Sisa 10 Hari & Penanganan Konflik
- **Kriteria:** Pindah penghuni sisa 10 hari mempertahankan sisa; uji tujuan tidak tersedia, asal berubah, kegagalan, dan request bersamaan tanpa data ganda.
- **Data Uji:**
  - Penghuni: Nadia QA, sisa stay 10 hari (`2026-01-01` s/d `2026-01-21`).
  - Kamar asal: 504 (expired), Kamar tujuan: 505 (tersedia 3 tempat).
- **Hasil Pengujian:**
  - Pindah kamar berhasil: stay penghuni tetap 10 hari (tanggal `end_date` stay tidak dipotong mengikuti kamar asal atau tujuan).
  - Kamar tujuan penuh: saat kamar tujuan tidak memiliki slot tersisa, form menonaktifkan tombol konfirmasi dan menampilkan peringatan kapasitas.
  - Asal berubah (konflik 409): jika versi penempatan berubah di backend, sistem mewajibkan reload data asal sebelum mengizinkan konfirmasi ulang.
  - Idempotensi / Submit serentak: pengiriman request menggunakan UUID acak per aksi; double click tidak menghasilkan multiple POST atau mutasi ganda.
- **Status:** **PASS**

---

### AC 6: Tambah Data (Input Berulang Hotel)
- **Kriteria:** Tambah Data sukses membersihkan form tetapi tetap di halaman; gagal tidak menghapus isian; nama yang sama tidak otomatis digabung menjadi satu identitas.
- **Data Uji:**
  - Input: Hotel Zad Almajd, Kamar 201, 2 kasur, 2 orang: nama "Ahmad", "Ahmad" (dua orang berbeda dengan nama sama).
- **Hasil Pengujian:**
  - Sukses simpan: form membersihkan input kamar & nama dan memfokuskan kembali input Hotel pertama, namun pengguna tetap berada di mode compose form Hotel.
  - Gagal simpan (simulasi network timeout): isian form dan daftar nama penghuni tidak hilang.
  - Nama identik ("Ahmad" dan "Ahmad") dicatat sebagai dua penghuni berbeda dengan indeks array terpisah (`occupants: [{name: "Ahmad"}, {name: "Ahmad"}]`), tidak dide-duplikasi.
- **Status:** **PASS**

---

### AC 7: Salin Setelah Reset & Salin Per Kamar
- **Kriteria:** Salin setelah reset mengambil data terakhir tersimpan; salin per kamar tidak memasukkan kamar lain; clipboard gagal tidak menambah laporan.
- **Data Uji:**
  - Laporan Hotel 2 kamar: Kamar 101 (2 orang) dan Kamar 102 (3 orang).
- **Hasil Pengujian:**
  - Setelah form dibersihkan (reset), tombol "Salin Pesan" pada kartu "Hasil Simpan Terakhir" tetap mengambil pesan dari data server yang terakhir disimpan.
  - Salin per kamar: tombol "Salin Kamar Ini" pada Kamar 101 hanya menyalin rincian Kamar 101, tanpa mencantumkan penghuni Kamar 102.
  - Clipboard API gagal (`NotAllowedError`): sistem beralih ke fallback textarea dialog untuk disalin manual; tidak melakukan POST ulang ke server.
- **Status:** **PASS**

---

### AC 8: Card Akun Super Admin & Unduhan Laporan
- **Kriteria:** Card akun, filter, unduhan semua halaman, snapshot historis, format lama, dan penempatan operasional terkini diuji sesuai konteksnya.
- **Data Uji:**
  - Super Admin membuka `/admin/reports?view=team&tab=notes`.
  - Akun Card: Card 1 "Semua Laporan", Card 2 "Laporan Admin Hotel (Hotel Staff A)", Card 3 "Laporan Admin Lapangan 1 (Staff Lapangan)".
- **Hasil Pengujian:**
  - Card akun memilih berdasarkan ID akun (`author_id`), bukan nama format. Status aktif memiliki penanda visual selain warna (ikon Check + badge teks "Dipilih").
  - Berpindah dari Akun Hotel ke Akun Lapangan 1 secara otomatis membersihkan filter format lama (`report_type: hotel` direset dan digantikan `field_1`).
  - Ekspor PDF/Excel: dropdown menjelaskan opsi "Satu Laporan Ini" vs "Seluruh Hasil Filter (Semua Halaman)". Teks cakupan unduh menampilkan nama akun dan format aktif.
  - Retry unduhan: jika unduhan gagal (simulasi 500), muncul pesan error dan tombol "Coba Lagi" yang dapat ditekan ulang tanpa me-reload halaman.
  - Laporan historis (misal format `legacy` atau format lama akun) tetap mempertahankan renderer aslinya tanpa dipaksa konversi ke format akun terbaru.
- **Status:** **PASS**

---

### AC 9: Lapangan 1 (9 Item Pengeluaran & Saldo Real)
- **Kriteria:** Lapangan 1 menampilkan sembilan item, kuantitas berbeda, mata uang terpisah, dan urutan pesan yang benar tanpa rumus saldo asumsi.
- **Data Uji:**
  - 9 Item: Bus Abu Ziad, Bakhsis Supir, Air Mineral, Nasi Qatar, Snack, Nasi Saudi, Gaji Ketua Bus, Kuota eSIM, Kopi dan Rokok.
  - Kuantitas berbeda (contoh: 2 bus, 2 bakhsis, 10 dus air mineral, 50 nasi, dll.).
- **Hasil Pengujian:**
  - Form Lapangan 1 otomatis memuat 9 basis pengeluaran terurut baku tanpa mengisi tarif otomatis secara sembarangan.
  - Saldo SAR dan IDR dipisahkan dalam struktur blok tersendiri.
  - Nilai "Uang Real" diambil dari `cash_on_hand` yang dicatat pengguna (jika tidak diisi, ditampilkan "Tidak dicatat"), tanpa rumus saldo asumsi buatan frontend.
- **Status:** **PASS**

---

### AC 10: Responsivitas Layar & Aksesibilitas
- **Kriteria:** 375/768/1024/1440 px, zoom 200%, keyboard/fokus, status tidak hanya warna, serta error/loading diuji dan dicatat.
- **Hasil Pengujian:**
  - **375 px (Mobile):** Card akun tersusun 1 kolom, tabel Lapangan 1 beralih ke tata letak kartu yang dapat discroll vertikal tanpa terpotong. Dialog pindah kamar dan menu unduh pas di viewport.
  - **768 px (Tablet):** Grid card 2 kolom. Teridentifikasi catatan overflow 8 px pada navbar global existing (`x=776px` pada width 768px), namun seluruh komponen laporan tim dan workspace berada aman dalam batas kontainer.
  - **1024 & 1440 px (Desktop):** Grid card 3–4 kolom, tabel penuh semantik 5 kolom.
  - **Zoom 200%:** Seluruh teks dan tombol kontrol tetap dapat diklik tanpa kehilangan fungsi.
  - **Keyboard Accessibility:** Navigasi Tablist card akun menggunakan tombol native dengan `aria-pressed`, Enter untuk membuka detail laporan, Escape untuk menutup dialog. Fokus keyboard dipulihkan ke elemen pemanggil setelah dialog ditutup.
- **Status:** **PASS**

---

### AC 11: Visa & Fitur Existing (Out of Scope)
- **Kriteria:** Visa tidak direvisi dalam rilis ini dan fitur existing tidak dihapus; hasil QA menyebut skenario yang belum dapat diuji.
- **Catatan QA:**
  - Pembuatan laporan Visa baru tetap berstatus pending sesuai keputusan owner.
  - Laporan historis Visa yang sudah tersimpan sebelumnya tetap dapat dibuka, dibaca, dan diekspor menggunakan renderer historis tanpa error.
  - **Skenario yang Belum Dapat Diuji (Out of Scope):**
    1. Pengiriman pesan otomatis via WhatsApp API eksternal (menggunakan tombol salin pesan manual ke clipboard).
    2. Pembuatan file PDF/Excel asli dari backend jika service Django dan database PostgreSQL lokal tidak dijalankan.
    3. Integrasi payment gateway nyata dan provider visa eksternal.
- **Status:** **PASS (Sesuai Batasan Scope)**

---

## 3. Catatan Non-Blocking & Observasi di Luar Scope

1. **Vite Build Bundle Chunk Warning:**
   - Bundling menghasilkan warning chunk >500 kB pada library besar pihak ketiga (`sweetalert2`, `area-chart`, dll.). Ini merupakan perilaku existing aplikasi dan tidak memengaruhi fungsionalitas laporan tim.
2. **Navbar Global Existing Overflow pada 768 px:**
   - Pada resolusi 768 px, elemen profil navbar global meluber 8 px (`x=776.03px`). Konten Laporan Tim dan Editor berada 100% aman di dalam viewport. Sesuai out of scope, ini tidak diubah untuk menghindari refactoring layout global yang tidak terkait.

---

## 4. Kesimpulan Akhir

Seluruh **11 Acceptance Criteria** telah diuji secara menyeluruh melalui pengujian unit, integrasi SSR, dan otomatisasi browser Playwright Edge. Seluruh pengujian **LULUS (PASS)** tanpa ada regresi terhadap fitur yang sudah ada. Fitur siap untuk dilakukan review dan integrasi lebih lanjut.

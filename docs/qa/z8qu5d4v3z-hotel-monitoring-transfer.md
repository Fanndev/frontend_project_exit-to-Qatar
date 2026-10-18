# z8qu5d4v3z — Data Hotel, monitoring dan pindah kamar

Tanggal: 18 Oktober 2026. Branch: `feat/z8qu5d4v3z-monitoring-pindah-kamar-hotel`.
Basis FE: `origin/dev` 78cd238. Tidak ada perubahan produk backend, database presentasi, role, atau snapshot laporan.

## Implementasi dan batas akses

- Tab **Data Hotel** pada Tugas & Laporan Tim, untuk Super Admin dan Staff dengan penetapan akun `hotel`. Penetapan diperiksa lewat endpoint identitas existing dan diperbarui saat window focus. Server tetap sumber otorisasi.
- Data operasional Hotel dipakai bersama sesuai kontrak; tab ini tidak meneruskan `author_id`/filter laporan dan tidak membuka laporan historis Staff lain.
- URL memakai `hotel_*` agar pencarian, tanggal, Hotel, kondisi, perhatian, halaman, dan detail tidak menimpa filter/account context Laporan Tim. Kembali dari detail mempertahankan daftar.
- Tampilan **Periode Kamar** berisi satu baris per periode sewa, bukan satu baris per kamar fisik. Kamar dengan beberapa periode dapat muncul beberapa kali. Ringkasan kamar unik langsung dari server.
- Tampilan **Penghuni** langsung menunjukkan nama cocok, Hotel/kamar, periode terkait, tanggal stay, serta sisa hari. Pencarian otomatis membuka tampilan Penghuni.
- Akhir sewa dan akhir stay bukan hal yang sama. Status dan angka memakai `reference_date`, `timezone: Asia/Riyadh`, `condition`, `attention_level`, dan `days_remaining` dari backend, bukan tanggal perangkat atau rumus FE.
- Kamar expired dengan catatan penghuni mendapat penanda perhatian tertinggi. Tidak dianggap kosong atau diperpanjang otomatis.

## Hasil verifikasi

| Area | Expected dan actual |
| --- | --- |
| Query dan pagination | Filter gabungan dikirim ke API; total dan halaman memakai response server, bukan jumlah baris lokal. Perubahan filter kembali ke halaman 1. |
| Filter berurutan cepat | Hotel tidak hilang saat kondisi/perhatian diubah sebelum render router selesai. Regresi ditemukan lalu diperbaiki dengan komposisi URL terkini. |
| Ringkasan | Jumlah kamar unik dan penghuni ditampilkan terpisah. Bucket perhatian kamar yang overlap tidak dijumlahkan. |
| Batas peringatan | Klasifikasi server normal, H-7/H-3, hari terakhir, dan lewat periode dipetakan ke teks/ikon serta warna; tidak dihitung ulang di FE. |
| Akses | Admin tanpa format Hotel dapat membuka tab. Staff format lain mendapat kondisi tidak berhak dan tidak meminta data Hotel. Pergantian sesi menolak response akun lama. |
| Perubahan penetapan | Window focus memuat ulang identitas; penetapan Hotel baru tampil dan pencabutan tidak mempertahankan data operasional lama. |
| Loading/error/kosong | Response belum ada/gagal tidak menampilkan counter nol atau hasil kosong sukses. Filter/navigasi/retry tetap tersedia. Pencarian kosong hasilnya memiliki pesan tersendiri. |
| Pembatalan | Escape menutup dialog tanpa POST. Fokus kembali ke pemicu; membuka detail dan kembali ke daftar mempunyai fokus yang jelas. |
| Pindah berhasil | Konfirmasi memakai ID asal/tujuan, expected version dan UUID saja. Tidak mengirim perubahan tanggal, nama, role, atau author. Asal/tujuan dan ringkasan di-refetch setelah sukses, tanpa optimisme palsu. |
| Pindah ditolak 400/409 | Pilihan dipertahankan, alasan server ditampilkan dan difokuskan; konfirmasi terkunci sampai asal/tujuan dimuat ulang dan ditinjau lagi. Tujuan yang penuh setelah refresh tidak dapat dikonfirmasi. |
| Hasil request belum pasti | Timeout/503 mempertahankan payload/UUID agar retry tidak menciptakan perpindahan ganda. Tidak ada auto-retry POST. |
| UI responsif | Tabel desktop dan kartu mobile diuji pada 375/768/1024/1440 px serta ruang efektif 720×450 (layout 200%). Dialog tidak overflow; keyboard, Escape, fokus error dan restore fokus diuji. |
| Backend/PostgreSQL nyata | Synthetic JWT Staff Hotel: buat asal expired dan tujuan aktif, cari nama di UI, detail, pilih tujuan, tinjau, konfirmasi. Stay tetap **10 → 10 hari**, tanggal tetap; asal **1 → 0**, tujuan **0 → 1**, tujuan berakhir lebih awal tetap diperingatkan. 375/1440 px lulus. |

Suite unit FE: **129 pass** (termasuk 5 unit/API baru). Backend Hotel API/transfer/service/legacy: **44 pass** pada PostgreSQL QA terisolasi. Build produksi dan lint file yang berubah lulus. Warning chunk Vite besar/import 404 existing tetap ada.

Regresi browser berurutan: **49/49 pass** (9 workspace Hotel, 7 editor Hotel, 20 editor laporan, 13 timeline catatan). Uji keyboard tambahan menemukan menu Lainnya masih terbuka setelah dialog dibatalkan; diperbaiki dengan menutup menu saat memilih aksi dan mengembalikan fokus ke pemicu baris. Suite workspace final: **10/10 pass**, termasuk kasus keyboard tambahan; integrasi PostgreSQL diulang dan lulus (asal periode 4 ke tujuan 5, sisa tetap 10 hari). Satu assertion bounds footer editor lama sempat gagal pada eksekusi paralel; pengulangan terpisah dan suite berurutan lulus. Tidak mengubah form/footer di luar scope untuk mengakali tes.

## Cara menjalankan

Verifikasi pra-push: `git pull --no-rebase origin dev` mengonfirmasi `Already up to date` pada 78cd238. Assertion menu keyboard sempat gagal karena memeriksa DOM sebelum animasi keluar selesai, meskipun `data-state=closed` dan fokus sudah kembali ke pemicu. Reproduksi dengan animasi keluar diperlambat membuktikan race tersebut. Tes kini menunggu menu terlepas dari DOM dan memeriksa `aria-expanded=false`; tidak menambahkan sleep atau mengubah UI produk.

```text
npm run test:hotel-workspace:unit
npm run test:hotel-workspace:browser
npm run build
```

Browser memakai Playwright yang telah tersedia, channel Edge; jika tidak ada modul root, set `PLAYWRIGHT_MODULE_PATH` ke instalasi Playwright lokal.

Integrasi nyata **opt-in**: set `HOTEL_QA_ISOLATED=1`, `HOTEL_QA_BACKEND=http://127.0.0.1:<port>`, `HOTEL_QA_USERNAME=qa-hotel-...`, dan `HOTEL_QA_PASSWORD`, lalu `npm run test:hotel-workspace:real`. Runner membuat data sintetik, tanpa intercept endpoint. Hanya arahkan pada backend/database QA terisolasi. Tanggal fixture mengikuti tanggal acuan backend; bukan aturan bisnis FE.

Bukti lokal (diabaikan Git): `.qa_runtime/z8qu5d4v3z/` berisi screenshot responsive; `.qa_runtime/z8qu5d4v3z-real/requests.json` berisi request/response data sintetik, screenshot desktop/mobile. Tidak ada token/password di bukti.

## Batas kontrak / temuan di luar scope

- Backend menerima **satu** nilai `rental_attention` dan `stay_attention`, bukan union seluruh level perhatian. Empat tombol bucket menerapkan filter masing-masing. Tidak membuat client-side union dari halaman terpotong. Angka headline adalah distinct union server, bukan tombol yang berpura-pura mempunyai filter union.
- Backend tidak menyediakan filter khusus flag expired-with-occupants. Tombolnya jujur berlabel **Lihat semua sewa berakhir**, bukan mengaku hanya memilih kamar berpenghuni.
- Tanggal legacy yang tidak tersedia tidak ditebak; laporan legacy tetap di Laporan Tim, terpisah dari data operasional bertanggal.
- Overflow shell existing 8 px pada 768 px tercatat oleh tes editor existing. Kontrol Hotel tidak overflow. Redesign navbar/sidebar bukan scope task ini.
- Tidak menambahkan checkout, billing, ekspor operasional, editor metadata kamar, audit history UI, atau pengiriman WhatsApp.
- Review read-only kedua: tidak ada Critical/Important tersisa setelah perbaikan revalidasi tujuan dan konfirmasi konflik.

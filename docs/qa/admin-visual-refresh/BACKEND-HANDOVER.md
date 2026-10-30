# Kebutuhan integrasi revisi owner

Status: UI disiapkan, integrasi fitur baru belum tersedia. Tidak ada endpoint/payload baru yang diasumsikan oleh frontend.

## Masa tinggal dan countdown visa
- Owner mengonfirmasi grafik berdasarkan lama tinggal sejak keberangkatan; countdown visa terpisah berdasarkan tanggal akhir visa.
- Agregat server untuk jamaah yang benar-benar masih berada di Saudi, bukan seluruh pendaftar atau lama tinggal berdasarkan tanggal rencana. Backend/owner perlu menetapkan sumber kedatangan dan kepulangan yang otoritatif.
- Kelompok non-tumpang-tindih: 0–20, 21–30, 31–60, 61–80, 81–90, >=91 hari. Jangan menyimpulkan overstay legal hanya dari lama tinggal tanpa melihat izin/visa masing-masing.
- Total populasi, jumlah tiap kelompok, timestamp/timezone, dan daftar countdown terurut sisa hari dengan tanggal berakhir visa. Bedakan expired, hari terakhir, tanggal belum tersedia, dan data kosong.
- Jika daftar paginated, total/grup harus disediakan server; frontend tidak menjumlahkan halaman pertama.

## Monitoring empat layanan
- Agregat jamaah untuk Exit Qatar, Visa Only, Reactivation Visa, Paket LA.
- Perlu mapping kategori resmi; kontrak dashboard sekarang tidak memasukkan kategori tersebut ke baris `active_packages`.
- Hitungan jamaah/status dan paket per layanan harus otoritatif dan tidak membawa agregat keuangan untuk Staff.

## Tugas Staff dan notifikasi headbar
- Sumber tugas tersimpan: identitas tugas, pemberi/Staff penerima, pesan, tujuan/entitas terkait bila tersedia, status, timestamp dan status dibaca.
- Akses harus berdasarkan sesi server, bukan role/penerima yang dikirim frontend.
- Contoh owner: instruksi mengganti harga dari 4 juta menjadi 5 juta. Itu pesan penugasan, bukan perubahan harga otomatis atau pemberian akses baru.
- Dibutuhkan daftar tugas pengguna dan hitungan belum dibaca yang otoritatif sebelum notifikasi headbar menjadi live; aksi menandai dibaca/selesai perlu kontrak tersendiri.

UI saat ini: ring kosong netral, hitungan `—`, kategori dapat dipilih tetapi status belum terhubung, dan headbar menyebut layanan tugas belum tersedia. Tidak ada angka referensi atau contoh tugas yang disamarkan sebagai data nyata.

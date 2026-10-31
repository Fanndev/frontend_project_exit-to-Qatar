# Lacak jamaah — detail, progres, dan masa tinggal

Tanggal pemeriksaan: 30 Oktober 2026.

## Perbaikan dan sumber data

Backend sudah mencatat `TripCompletion.completed_at` dan `duration_ends_at` ketika Full Package pertama kali dinyatakan selesai. Akhir periode adalah waktu selesai ditambah 90 hari. Endpoint detail guest sebelumnya tidak mengirim kedua tanggal ini, sementara frontend hanya mengenali `visa_expiry_date` untuk menampilkan countdown.

Endpoint `POST /api/v1/guest/jamaah-detail/` kini menambahkan field baca-saja:

- `departure_completed_at`, `duration_of_stay_ends_at` dari catatan selesai yang sudah ada;
- `departure_information_stage`, `departure_information_stage_display`, `package_stage_display`;
- `scheduled_departure_date`, `tracking_timezone`, `server_time`.

Tidak ada migrasi, perubahan tarif, pengiriman notifikasi, atau pengisian ulang data demo. Tanggal visa resmi tidak diganti dengan tanggal masa tinggal paket. Backend web lokal dimuat ulang karena konfigurasi demo menggunakan `--noreload`.

## Perilaku UI

- Detail jamaah, status, tindakan, countdown, dan tahapan dipisahkan menjadi kartu yang konsisten.
- Masa tinggal Full Package mengikuti tanggal selesai dan akhir periode dari server. Membuka ulang tracker atau memperbarui status tidak memulai 90 hari baru.
- Counter diperbarui setiap 30 detik serta ketika tab kembali aktif/fokus. Jam server menjadi titik awal, dengan selisih waktu berjalan dari browser.
- Peringatan pada sisa 30 hari, mendesak pada sisa 10 hari, dan status berakhir setelah melewati timestamp batas. Pesan berisi tindakan berikutnya dan tautan ke kontak.
- Tanggal visa resmi tetap terpisah. Jika tersedia, batas dan peringatannya ikut ditampilkan agar tidak tertutup oleh periode masa tinggal paket.
- Visa Only memakai tanggal berlaku visa yang tercatat; tidak dipaksa menjadi 90 hari. Tanggal tanpa jam dihitung menurut zona waktu dari backend. Hari batas visa ditampilkan berbeda dari tanggal yang sudah lewat.
- Data selesai lama tanpa tanggal masa tinggal tidak dibuatkan periode baru berdasarkan hari pencarian. UI menjelaskan bahwa tanggal perlu diperiksa tim layanan.
- Tahapan memakai daftar terstruktur, label selesai/berlangsung/belum dimulai, serta `aria-current`; tidak mengandalkan warna saja. Tahap yang tidak dikenal tidak dianggap selesai.
- Checklist persiapan dan QR check-in tidak ditawarkan kembali untuk Full Package yang sudah selesai. Dokumen dan informasi pembayaran tetap tersedia. Label bus tidak lagi menggandakan kata “Bus”.

## File yang diubah pada pekerjaan ini

Frontend:

1. `src/pages/guest/CalculatorPage.tsx`
2. `src/components/guest/GuestTrackerOverview.tsx` — baru
3. `src/utils/guestTracker.ts` — baru
4. `tests/guest-tracker.test.mjs` — baru
5. Dokumen QA ini

Backend:

1. `v1/form/views.py`
2. `paket/tests_departure_completion.py`

Perubahan lokal yang sudah ada pada halaman dan komponen lain dipertahankan.

## Pengujian

Frontend: 59 tes terarah lulus pada lima berkas berikut:

```powershell
node --test tests/guest-tracker.test.mjs tests/visa-only-registration.test.mjs tests/guest-corrections.test.mjs tests/guest-currency-payment.test.mjs tests/guest-currency-view.test.mjs
pnpm exec eslint src/components/guest/GuestTrackerOverview.tsx src/utils/guestTracker.ts
pnpm run build
```

Tes tracker meliputi 90 → 89 → 60 hari, batas peringatan, kedaluwarsa, tanggal zona Riyadh, periode tidak valid, data lama tanpa periode, status dibatalkan, tahap tidak dikenal, struktur progres, serta pesan dan progress bar yang dapat diakses.

Backend: 10 tes `paket.tests_departure_completion` lulus pada database pengujian Django terpisah. Dua tes baru memeriksa respons guest serta periode yang tidak berubah setelah pencarian ulang. Tes lama juga memastikan tanggal visa tidak tertimpa dan notifikasi/catatan selesai tidak diduplikasi.

Konfigurasi demo aktif memakai zona +08:00, sedangkan satu tes lama mengharapkan serialisasi UTC literal. Rangkaian backend dijalankan kembali dengan `TIME_ZONE='UTC'` hanya pada proses pengujian dan lulus 10/10; konfigurasi layanan aktif tidak diubah.

## Pemeriksaan browser

Menggunakan halaman Calculator sebenarnya dengan API sintetis lokal terpisah pada port 5297:

- pencarian paspor → detail selesai dengan sisa 90 hari;
- perbarui status → periode tidak bergeser;
- sisa 30 hari → peringatan; sisa 10 hari → pesan mendesak;
- masa berakhir → sisa 0, progress 0%, dan pesan tindak lanjut;
- selesai tanpa timestamp → penjelasan, tanpa angka 90 yang dibuat sendiri;
- Visa Only → tanggal visa dan tahapan visa yang sesuai;
- ponsel 390 × 844 → scroll width 385 px, kartu dan timeline tidak melebar.

Screenshot sintetis: `tracker-warning-mobile-20261030.png` pada workspace artefak pengguna. Tidak menggunakan dokumen atau token pribadi untuk screenshot. Pemeriksaan ini tidak mengubah status paket/jamaah operasional.

## Batas

Periode historis tanpa catatan selesai tidak diisi ulang otomatis. Admin perlu memeriksa sumber tanggalnya sebelum data tersebut dapat memiliki countdown masa tinggal yang akurat. Peringatan pada pekerjaan ini tampil di halaman tracker; tidak menambahkan pengiriman WhatsApp/email baru.

# Pesan dan Kesan — handover FE preview

12 Oktober 2026. Scope frontend dan fixture terisolasi; bukan fitur backend yang siap produksi. Tidak ada database, akun nyata, ataupun pengiriman WhatsApp yang diubah.

## Preview owner

- Super Admin: http://127.0.0.1:5198/admin/feedback
- Staff: http://127.0.0.1:5199/admin/feedback
- Form jamaah: http://127.0.0.1:5200/pesan-dan-kesan
- Testimoni terpilih: bagian Cerita Perjalanan Mereka di http://127.0.0.1:5200/

Refresh tab yang dibuka sebelum server preview direstart agar marker baru dimuat. Tombol Lihat Form Jamaah pada preview admin membuka origin guest terpisah, tidak membawa sesi admin.

Contoh invoice: `DEMO-SELESAI-001` (boleh mengisi), `DEMO-SELESAI-004` (boleh mengisi), `DEMO-BELUM-002` (belum selesai), `DEMO-SUDAH-003` (sudah memberi masukan). Kode contoh `123456` terlihat jelas sebagai demo; tidak ada OTP yang dikirim. Demo code expiry 5 menit, resend 30 detik, max 5 percobaan. Sesi feedback hanya disimpan pada memori server demo.

## Yang diimplementasikan

- Form satu kolom, langkah invoice/verifikasi/cerita, radio rating keyboard-accessible, pesan 10–2000 karakter setelah trim, persetujuan opsional default tidak dicentang.
- Verifikasi menunjukkan identitas/konteks perjalanan setelah berhasil; sudah mengirim/belum selesai/kode salah/expired ditangani dengan response demo.
- Input tidak hilang saat request gagal. Pending mencegah kirim ganda; response stale diabaikan. Ubah invoice membersihkan rating, draft dan consent agar tidak terbawa ke jamaah lain.
- Halaman Pesan & Kesan menggunakan layout/theme existing: ringkasan, pencarian nama/teks/paket, filter paket/rating/status, cards serta detail.
- Staff membaca masukan; handler demo menolak kurasi Staff dan internal access guest. Super Admin dapat menandai ditinjau dan memilih/melepas testimoni melalui konfirmasi. Tidak ada edit isi, delete masukan, atau publikasi otomatis.
- Tanpa consent, komentar tetap masuk untuk evaluasi namun tidak dapat diterbitkan. Rating rendah tetap disimpan. Nama publik terbatas dan preview konfirmasi memberi peringatan data pribadi pada teks.
- Endpoint publik hanya mengembalikan `id`, `publicName`, `serviceLabel`, `rating`, `comment`, setelah consent/published disaring server demo. Guest tidak meminta daftar internal. Teks dirender sebagai teks, bukan HTML.
- Hanya blok testimoni homepage diganti dalam preview; aplikasi utama mempertahankan bagian statis existing dan form/kurasi nyata menampilkan belum tersedia. Tidak ada endpoint backend yang ditebak.

## Penyimpanan dan menjalankan demo

Sidecar `<seedPath>.feedback.json` bertanda `synthetic-jamaah-feedback` menggunakan store atomic existing, terpisah dari notes/tugas. Role berasal dari konfigurasi runtime, bukan payload. Guest port tidak menginjeksi token admin; `/api/*` guest dan operasi internal lain diblokir. Test menggunakan seed/sidecar private di folder temporary, bukan data preview owner.

```powershell
node scripts/preview-dashboard-demo.mjs --role admin --port 5198 --guest-port 5200
node scripts/preview-dashboard-demo.mjs --role staff --port 5199 --guest-port 5200
node scripts/preview-dashboard-demo.mjs --role guest --port 5200 --guest-port 5200
```

Minor CLI: log startup guest masih menyebut `/admin/dashboard`; gunakan URL form di atas. Tidak mengubah jalur atau akses form sebenarnya.

## Bukti QA

- `node --test tests/*.test.mjs`: 62 pass, 0 fail.
- `tests/feedback-demo.test.mjs`: invalid/null JSON, role/payload manipulation, kode salah/attempts/cooldown/expiry, kelayakan, duplicate serentak, consent dan DTO publik; 4 pass. `feedback-data.test.mjs`: 2 pass.
- `tests/feedback-browser.mjs`: 8 pass, 0 page errors. Form, validasi/keyboard/consent, fail/retry, pending, stale verification, Admin/Staff/filter, konfirmasi/cancel/failure, publish/unpublish/public view, serta cross-invoice draft reset.
- `tests/team-notes-browser.mjs`: 4 pass; `tests/dashboard-demo-flows.mjs`: 6 pass; `tests/admin-visual-browser.mjs`: 15 pass, termasuk aplikasi utama tanpa transport demo dan guest styles unchanged.
- Typecheck, focused ESLint, production build pass. Warning existing: chunk >500 kB dan 404 static/dynamic import; tidak diperluas pada fitur ini.
- Browser responsive 375/768/1440px; screenshot guest mobile, inbox Admin, detail Staff mobile, konfirmasi Admin, dan card publik diperiksa. Bukti: JSON dan PNG pada folder ini. Tidak ada token sesi/challenge dalam bukti yang di-commit.

Review independen: tidak ada Critical. Important draft/consent lintas invoice diperbaiki dengan browser test yang FAIL saat draft lama terbawa lalu PASS setelah reset; seluruh 62 unit test/build tetap lulus. Minor startup URL guest ditunda dan dicatat di atas.

## Handover backend — belum selesai

- Kirim link umum setelah server menyatakan perjalanan selesai; jadwal/durasi FE bukan sumber kelayakan.
- Verifikasi invoice menggunakan OTP tujuan WhatsApp terdaftar; challenge expiry, cooldown, attempts, throttle dan sesi terbatas.
- Ikat jamaah/pendaftaran pada sesi server; abaikan identity/role/published payload. Uniqueness feedback per pendaftaran harus atomic untuk request serentak.
- Endpoint internal list/detail/filter/pagination/totals serta kurasi khusus Super Admin. DTO publik terpisah; publish mensyaratkan consent. Pencabutan consent menghentikan publikasi dan membersihkan status secara atomic.
- Kontrak error dan response final harus dibaca sebelum menghubungkan adapter FE. Shape demo dan namespace `/__feedback_demo/*` bukan kontrak API produksi.
- Pengujian OTP, izin database/server nyata, pagination produksi dan WhatsApp belum dilakukan karena implementasinya di luar tahap FE ini.

## Keputusan eksekusi dan batas yang diterima

- Pertahankan tema maroon/cream existing; rekomendasi search bertema video/teal tidak dipakai karena tidak cocok dengan produk. Risiko: perubahan visual minor jika owner ingin arah berbeda.
- Clock injection pada handler hanya untuk pengujian expiry/cooldown; runtime default memakai waktu asli. Risiko: fixture tidak menguji clock OS.
- Guest port configurable memisahkan sesi preview; port guest harus berjalan sesuai konfigurasi. Risiko: link demo tidak tersambung jika port berbeda.
- Role preview bukan security certification produksi; akses backend nyata tetap harus diuji saat tersedia. Risiko: produksi belum boleh diaktifkan.
- Tidak menambah workflow pencabutan consent di FE; public filter sudah menolak consent false. Risiko: withdrawal memerlukan task backend/FE lanjutan.
- Data sidecar yang diedit manual menjadi consent false/published true ditolak reader internal dan tetap disaring dari publik. Risiko: fixture tidak konsisten perlu dikoreksi; backend harus atomic.
- Tidak menambah polling testimoni; refresh/fresh request mengikuti kurasi terbaru. Risiko: tab guest lama belum otomatis berubah.
- Navigasi pergi tidak membatalkan request yang sudah diterima server; UI stale diabaikan dan duplicate tetap dicegah. Risiko: pengguna perlu membuka lagi untuk mengetahui penerimaan.
- Preview memakai koleksi kecil penuh, bukan server pagination. Risiko: adapter produksi harus mengambil totals server.
- API homepage di luar testimoni sengaja diblokir pada guest demo, tanpa proxy backend. Risiko: widget info homepage kosong di demo; bukan perubahan website utama.
- Hasil docs/build diverifikasi executor, bukan diasumsikan dari reviewer yang mengecualikan Task 5. Risiko: handoff harus menggunakan bukti terbaru.

Perubahan di-commit lokal pada branch fitur existing. Tidak di-push atau di-merge pada tahap ini.

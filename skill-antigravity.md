---
name: frontend-backend-contract-audit
description: >
  Gunakan skill ini setiap kali diminta memeriksa "apakah sudah production-ready",
  mengaudit kesesuaian antara halaman/form frontend dengan endpoint backend, atau
  sebelum merge fitur baru yang melibatkan form guest-facing (registrasi, pembayaran,
  refund, atau flow lain yang punya business rule bersyarat). Skill ini TIDAK dipakai
  untuk bug fix biasa yang tidak melibatkan cross-check dokumentasi API vs UI.
trigger_examples:
  - "apakah halaman X sudah siap production"
  - "cek apakah logic frontend ini sudah sesuai backend"
  - "audit sebelum rilis fitur Y"
  - "kenapa form ini error di step terakhir"
---

# Skill: Frontend-Backend Contract Audit — Project Exit to Qatar

## Tujuan
Mencegah bug kelas "UI terlihat benar tapi diam-diam salah secara bisnis/data" yang hanya
bisa ditemukan dengan membaca kontrak API backend (bukan cuma membaca kode/dokumentasi
frontend saja). Skill ini adalah metodologi, bukan daftar bug tetap — dipakai berulang
setiap ada perubahan pada guest-facing flow.

## Kapan skill ini WAJIB dijalankan
- Sebelum menyatakan sebuah halaman/flow "production-ready".
- Sebelum merge PR yang menyentuh form registrasi, pembayaran, atau flow bersyarat
  (mis. flag `has_visa_only`, `service_type`, status invoice).
- Saat menyelidiki bug yang "tidak masuk akal" di step akhir sebuah wizard multi-step
  (indikasi kuat: validasi yang seharusnya terjadi di step awal ternyata baru terjadi di
  step akhir, atau field yang di-submit ternyata diabaikan backend).

## Langkah-langkah audit (jalankan berurutan)

### 1. Kumpulkan sumber kebenaran
- Baca dokumentasi backend (`agents.md` atau setara) — khususnya bagian **Business Rules**
  dan **API Endpoints** untuk app yang relevan (jangan cuma baca changelog, baca detail
  model & service logic-nya).
- Baca kode/dokumentasi UI untuk flow yang sama.
- **Selalu bandingkan payload yang dikirim frontend dengan payload yang didokumentasikan
  backend field-by-field.** Field yang ada di UI tapi tidak ada di payload backend (atau
  sebaliknya) adalah red flag.

### 2. Cari "hidden business logic" yang tidak terlihat dari UI
Business rule yang berbahaya biasanya bersifat **implisit dan lintas-entity** — misalnya
rule ditentukan oleh entity lain (paket, invoice) bukan oleh pilihan eksplisit user di form
saat itu. Pertanyaan wajib untuk tiap flow:
- Apakah ada flag di level data lain (bukan input form) yang diam-diam mengubah perilaku
  submit ini? (contoh nyata: `package.has_visa_only` menentukan pricing & bus assignment,
  bukan halaman/form mana yang dipakai user).
- Kalau user "salah pilih pintu masuk" (misal masuk form Full Package tapi memilih data yang
  sebenarnya untuk visa-only), apakah UI mencegahnya, atau backend diam-diam mengoreksi tanpa
  memberi tahu user?
- Apakah ada dua bentuk halaman/flow berbeda yang keduanya menulis ke entity yang sama
  (mis. dua tempat pilih paket yang seharusnya menampilkan subset berbeda)?

### 3. Cek keberadaan endpoint yang diasumsikan UI ada
UI wizard multi-step sering mengasumsikan validasi incremental (precheck, step-by-step
submit) padahal backend cuma expose satu endpoint "submit semua sekaligus di akhir".
- Grep nama endpoint yang disebut di komentar/dokumentasi frontend maupun changelog backend
  (mis. `precheck`, `register-step2`, nama-nama yang terdengar seperti route tapi ternyata
  cuma internal function).
- Kalau endpoint yang diasumsikan tidak ditemukan: JANGAN buat asumsi baru diam-diam.
  Laporkan sebagai temuan eksplisit + dua opsi (buat endpoint baru / ubah UX supaya tidak
  butuh endpoint itu), biarkan product owner memutuskan kalau ambigu.

### 4. Cek field wajib vs opsional yang mirip namanya
Model data sering punya pasangan field yang mirip (mis. `emergency_contact_indonesia`
vs `emergency_contact_saudi`, `passport_photo` vs `ktp_photo`) dengan status
wajib/opsional yang berbeda. Pastikan UI:
- Menandai field wajib backend sebagai wajib di form (required, validasi non-empty).
- Memetakan input UI generik (mis. satu field "Kontak Darurat") ke field backend yang benar,
  bukan field yang salah/opsional.

### 5. Cek konsistensi lintas halaman untuk data yang sama
- Mata uang, format tanggal, terminologi status — harus konsisten di semua halaman yang
  menampilkan data dari entity yang sama (invoice, jamaah, paket).
- Kalau backend tidak punya konsep tertentu (mis. multi-currency), tapi frontend
  menampilkannya seolah ada (mis. `SR` vs `Rp` berbeda halaman) — itu bug frontend murni,
  tandai sebagai tech debt murni UI, bukan masalah data.

### 6. Cek error handling untuk business-rule error, bukan cuma network error
- Cari kode/pesan error spesifik yang bisa dikembalikan backend untuk rule bisnis
  (kuota habis, duplikat, status tidak valid untuk aksi ini).
- Pastikan frontend menangani tiap kode ini secara spesifik dengan pesan actionable,
  bukan jatuh ke catch-all generic — terutama di flow yang melibatkan uang atau data
  legal (KTP, paspor).

### 7. Simpulkan dengan tabel prioritas
Setiap temuan dikategorikan:
- **P0 — Critical**: berdampak ke uang, data legal/sensitif, atau membuat fitur inti sama
  sekali tidak berfungsi.
- **P1 — Important**: berdampak ke UX/kualitas data tapi ada workaround atau tidak
  menyebabkan kerugian langsung.
- **P2 — Tech debt**: inkonsistensi kode/komponen yang tidak berdampak langsung ke user
  tapi meningkatkan risiko bug di masa depan.

Jangan menyatakan sebuah flow "production-ready" jika masih ada temuan P0 yang belum
diverifikasi solusinya di kode (bukan cuma di dokumentasi).

## Anti-pola yang harus dihindari saat audit ini
- Menyimpulkan "sudah sesuai" hanya dari membaca dokumentasi tanpa membaca kode aktual
  (dokumentasi bisa out of sync, seperti kasus `register-step2` yang ada di changelog tapi
  tidak di daftar endpoint resmi).
- Mengasumsikan nama field/endpoint yang terdengar masuk akal itu benar-benar ada — selalu
  verifikasi via grep/pencarian kode, bukan tebakan.
- Menandai temuan P0 sebagai "sudah fix" hanya karena UI terlihat benar, padahal belum ada
  test yang membuktikan business rule backend benar-benar dihormati end-to-end.
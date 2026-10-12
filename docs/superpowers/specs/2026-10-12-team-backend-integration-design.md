# Integrasi Laporan Tim dan Catatan Staff ke backend nyata

Tanggal: 12 Oktober 2026. Status: task owner sudah dibaca; rancangan integrasi ini menunggu review sebelum rencana implementasi. Acuan utama adalah task yang dilampirkan owner, bukan fitur tambahan pada preview.

## Tujuan dan scope

Sambungkan halaman `/admin/reports?view=team` dan lonceng AdminTopbar existing ke laporan manual serta catatan pribadi backend. Staff membuat laporan sendiri dan menerima/membaca catatan; Super Admin membaca seluruh laporan, membuat laporan sendiri, serta mengirim catatan ke satu Staff aktif. Komentar/testimoni, dashboard finansial dan guest tidak berubah.

Backend `dev` telah di-pull fast-forward ke `428455deaa9e4de68925c916dcdbb041cc3bb5b5`. Kontrak yang dibaca: `project-exit-to-Qatar/docs/team-reports-api.md` dan `docs/staff-notes-api.md`, dengan route/serializer/view/service diverifikasi. Satu cache Graphify lokal disimpan secara scoped dalam stash `a567931ba6c3d350eafe082bacc03d2c2b84b862`; tidak dihapus atau ditimpa. Tidak ada kode BE baru dalam task FE ini.

## Pilihan integrasi

1. **Direkomendasikan:** adapter authenticated existing, state catatan bersama di AdminLayout, dan bagian laporan pada komponen halaman tim existing. Data header/detail/riwayat memakai entitas/status baca yang sama. Preview tetap terpisah.
2. Fetch dan state status baca masing-masing pada header/halaman tidak dipakai: rawan count dan status berbeda serta memerlukan sinkronisasi duplikat.
3. Menghidupkan demo sebagai data produksi tidak dipakai: bertentangan dengan akses server, penerima nyata, dan kontrak baru.

## Komponen dan navigasi

- Pertahankan sidebar, AdminLayout, AdminTopbar dan entry halaman laporan existing; tidak membuat route, header, sidebar atau halaman baru.
- Halaman tim tetap mempunyai dua bagian, dengan label produksi **Laporan Tim** dan **Catatan untuk Staff**. Query `tab=notes` existing tetap membuka laporan; `tab=tasks` membuka catatan. Query `task=<id>` existing tetap dapat membuka item backend yang dituju, tanpa mengartikan catatan sebagai workflow tugas.
- Refactor terbatas pada komponen halaman tim/form/dialog existing untuk memisahkan mode preview dan live. Mode live tidak memiliki transaksi, mata uang, PDF, deadline atau tandai selesai.
- Header membuka dialog isi catatan langsung di halaman aktif. Link riwayat menuju `/admin/reports?view=team&tab=tasks`, bukan antrean approval atau halaman baru.
- Tema maroon/cream, dialog, controls dan pola layout existing dipakai; mobile/desktop, fokus keyboard, error field dan teks panjang diuji.

## Laporan manual

- Client authenticated existing memakai base `/api`; panggilan FE menggunakan `/v1/admin/reports/team-reports/` agar tidak membuat `/api/api`.
- POST hanya `title`, `body`, `report_date`, `package_label`. Author/role/transaksi tidak dikirim. Trim string sebelum validasi panjang: judul wajib <=120, isi wajib <=8000, label opsional <=120; tanggal kalender ISO valid. Historis/mendatang diperbolehkan.
- GET list menggunakan `search`, `date_from`, `date_to`, `page`, `page_size`; omit filter kosong. Rentang terbalik ditolak sebelum request. Filter `author_id` hanya untuk Super Admin, karena Staff mendapat 403 bahkan jika mengirim ID sendiri.
- Envelope list adalah `status:true`, array `data`, `pagination.count/num_pages/next/previous`; counts mengikuti server, bukan panjang halaman. Detail/POST memakai satu objek di `data`. Parse malformed response sebagai error, bukan sukses kosong.
- Daftar/detail menampilkan nama penulis snapshot, judul, isi, tanggal laporan, label perjalanan jika ada, dan created_at. Author nullable setelah akun dihapus tetap dapat dibaca dari response admin.
- Kedua role dapat membuat laporan sendiri. Sukses valid menutup form, memberi konfirmasi, dan mengambil ulang daftar; gagal tetap mempertahankan input. Tidak ada edit/delete/approval.

## Catatan pribadi Staff

- API `/v1/admin/reports/staff-notes/` untuk list/create/detail; detail GET tidak menandai baca.
- Form hanya Super Admin: satu penerima aktif, judul wajib <=120, isi wajib <=1000. Tidak ada deadline, complete, attachment, broadcast atau field identitas pengirim.
- Penerima diambil dari akun existing `/v1/accounts/users/?role=staff&is_active=true` dengan pencarian/pagination, bukan StaffContact publik atau ID900002. Server memvalidasi lagi penerima.
- Admin mendapat catatan yang dikirim sendiri; Staff mendapat catatan masuk sendiri. Tidak mengunduh dataset seluruh Staff lalu menyaring di FE.
- Envelope/field mengikuti dokumen backend, termasuk sender/recipient nullable, snapshot nama, sent_at dan read_at nullable. Riwayat mencakup sudah/belum dibaca.
- Setelah detail berhasil dirender untuk Staff, panggil PATCH `.../{id}/read/` tanpa payload. Tidak melakukan read ketika hanya membuka dropdown/tab/list atau preloading data. Admin tidak memanggil read/count yang khusus Staff.
- Gunakan read_at dari response server; read berulang tidak decrement count lokal. Ambil ulang unread-count setelah read sukses. Read gagal mempertahankan count/status dan memberi retry pada dialog.

## Satu sumber state, polling dan sesi

- State catatan dan count berada pada satu sumber bersama yang dipakai header, dialog dan halaman tim. List header dapat dibatasi halaman pertama, sementara riwayat memakai pagination server; status entitas yang sama tidak disimpan secara independen di dua komponen.
- Unread-count dari `/v1/admin/reports/staff-notes/unread-count/` adalah angka server khusus Staff, termasuk item di luar halaman pertama. Belum dimuat/gagal adalah unknown, tidak diubah menjadi nol.
- Detail sukses/read sukses memperbarui entitas bersama dan count melalui server. Hasil GET lama tidak boleh menimpa read_at yang baru dikonfirmasi. Tidak menandai sudah dibaca secara optimistis sebelum PATCH sukses.
- Refresh saat layout aktif, focus/visibility kembali, dan setiap 45 detik ketika dokumen terlihat (memenuhi batas 60 detik tanpa WebSocket). Timer/event/request dibersihkan saat unmount/logout/pergantian akun.
- Identitas state terikat token/user/role sesi existing; cache, selected dialog dan unread count dibersihkan ketika berubah. Response/request mutation sesi lama tidak boleh menyentuh akun baru atau menampilkan sukses lama. Auth/permission existing tidak diimplementasikan ulang.
- Tidak ada polling laporan finansial Staff. Account choices admin dan author filter tidak memberi kewenangan tambahan.

## Error, loading dan preview

- Field errors DRF400 ditampilkan secara dapat ditindaklanjuti; 401/403 mengikuti mekanisme auth existing. 404 detail/page mempunyai pesan/recovery, 429 tidak dianggap sukses.
- Loading, data kosong sah, filter tanpa hasil, kegagalan, retry dan pengiriman pending dibedakan. Pending mengunci double-submit dan penutupan form yang menyebabkan hilangnya input.
- Production/normal development menggunakan authenticated API saja untuk fitur tim; `/__dashboard_demo/*` hanya pada flag dan runtime preview existing. Fixture transaksi/tugas-demo tetap boleh untuk preview, tidak menjadi fallback jika server live gagal.
- Verifikasi mode live memeriksa tidak ada panel/transaksi/PDF/deadline/complete atau penerima demo yang aktif. Preview feedback/task/notes lama dijaga lewat regresi.

## Verifikasi dan batas backend

- Unit/regression: field boundaries/trim/date, parser, server pagination/search/filter, session stale response, identity clear, polling cleanup/visibility, read failure/idempotence/count unknown dan recipient pagination.
- Browser fixture: desktop/mobile/keyboard/dialog, gagal simpan mempertahankan input, badge/list sinkron, direct header open di tim/dashboard/jamaah, history/deep link, read tidak dipicu dropdown.
- Integrasi PostgreSQL/API nyata dengan fixture terisolasi: Super Admin dan dua Staff, laporan sendiri/all/filter/page, catatan kirim ke satu Staff, Staff lain tidak mendapat title/body/count, read/relogin, refresh/focus/poll. Mock/preview bukan bukti integrasi nyata.
- Cek konfigurasi development/test dan migration `reports/0002_team_report`, `reports/0003_staff_note` sebelum integrasi. Gunakan akun/data QA terisolasi, bukan mengubah akun atau record bisnis nyata. Backend implementasi/kontrak existing tidak diubah.
- Build, lint terkait dan semua test terkait dijalankan; hasil pass/fail, evidence API/browser serta temuan di luar scope dicatat sebelum handoff. Tidak ada push/merge kecuali diminta.

## Handoff proses

Perubahan menyentuh kontrak data dan sinkronisasi komponen lintas halaman, sehingga diperlakukan sebagai integrasi arsitektural. Task owner menjadi batas scope. Setelah review dokumen ini, buat rencana implementasi dengan eksekusi native di chat/workspace existing seperti fitur sebelumnya; jangan meminta ulang keputusan bisnis yang sudah tertulis pada task.

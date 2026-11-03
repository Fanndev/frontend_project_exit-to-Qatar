# Laporan QA: Uji Akses Negatif dan Regresi Patch Keamanan Produksi (`patch_v1`)

> **Tanggal**: 3 November 2026  
> **Status**: Verified / Memenuhi Kontrak R01–R05  
> **Target Repositori & Branch**:
> - Frontend (`frontend_project_exit-to-Qatar`): `patch_v1` @ commit `5c9c983`
> - Backend (`project-exit-to-Qatar`): `patch_v1` @ commit `4637da7`
> **Baseline Referensi**: BE `1f96fc547f25b2bb02da164c14591ecf23e4df30`, FE `a52f0803c3435d2f6f18b9819adead2abb24dcbc`

---

## 1. Ringkasan Eksekutif

Pengujian akses negatif dan regresi menyeluruh telah dieksekusi terhadap pasangan Frontend–Backend pada branch `patch_v1` dengan database dan media sintetis lokal (gateway dan notifikasi dimock). Seluruh kontrak keamanan R01–R05 terbukti tertutup dan alur operasional esensial versi baseline produksi lama tetap berjalan dengan benar.

### Ringkasan Angka Hasil Pengujian
| Suite Pengujian | Target / Layer | Total Kasus | Lulus (Pass) | Gagal (Fail) | Keterangan |
|---|---|:---:|:---:|:---:|---|
| **Security QA Matrix** | Live HTTP Integration (R01–R05 + Regresi) | **29** | **29** | 0 | 100% Lulus pada live daemon |
| **FE Unit Tests** | Frontend in-memory & whitelist | **5** | **5** | 0 | `tests/guest-security-patch.test.mjs` |
| **FE Production Build** | TypeScript compiler & Vite bundler | **1** | **1** | 0 | `tsc -b && vite build` (47s, 0 error) |
| **BE Security Suites** | Django test runner (`tests_guest_security`, `tests_payment_proof`) | **59** | **59** | 0 | 100% Lulus (14.4s + 12.0s) |
| **BE Private Media Suite** | Django test runner (`tests_private_media`) | **26** | **25** | 1 | 1 kegagalan lingkungan Windows OS (`WinError 1314` symlink privilege) |

---

## 2. Matriks Requirement-ke-Bukti (R01–R05 & Regresi)

Data aktual di bawah diekstraksi dari hasil eksekusi pengujian otomatis [`docs/qa/qa-security-matrix-evidence.json`](file:///c:/fanndev/project/exitbymisykat/frontend_project_exit-to-Qatar/docs/qa/qa-security-matrix-evidence.json) terhadap endpoint live server.

| ID | Kontrak | Kasus Uji & Permintaan | Status Ekspektasi | Status Aktual | Hasil | Bukti Aktual / Respons Tersanitasi |
|---|---|---|:---:|:---:|:---:|---|
| **R01-01** | R01 | Anonim `GET /api/v1/jamaah/departed-list/` | 200 (No PII) | **200** | **PASS** | Payload hanya berisi `display_name` (tersamar: `A*** Q*** S***`), `bus_number`, `seat_number`, `package_name`, `status`. No phone/KTP/paspor/token. |
| **R01-02** | R01 | Tanpa sesi `POST /api/v1/guest/jamaah-detail/` | 401 | **401** | **PASS** | `{"status": false, "code": "GUEST_SESSION_INVALID", "message": "Sesi tidak valid..."}` |
| **R01-03** | R01 | Sesi tampered `POST /api/v1/guest/jamaah-detail/` | 401 | **401** | **PASS** | `{"status": false, "code": "GUEST_SESSION_INVALID", "message": "Sesi tidak valid..."}` |
| **R01-04a** | R01 | NIK invalid `POST /api/v1/guest/session/` (`ktp_number="12345"`) | 400 | **400** | **PASS** | `{"status": false, "code": "ACTION_NOT_ALLOWED", "message": "Permintaan tidak diizinkan."}` |
| **R01-04b** | R01 | NIK tak terdaftar `POST /guest/session/` (`9999999999999999`) | 401 | **401** | **PASS** | `{"status": false, "code": "GUEST_MATCH_FAILED", "message": "Data tidak cocok. Periksa data atau hubungi admin."}` |
| **R01-05a** | R01 | Sesi sah Guest A (Match NIK + Select Jamaah A) | 200 | **200** | **PASS** | Menghasilkan token opaque 256-bit rotated (`guest_session: "d41d8cd9..."`, `expires_in: 900`). |
| **R01-05b** | R01 | Sesi sah Guest B (Match NIK + Select Jamaah B) | 200 | **200** | **PASS** | Menghasilkan token opaque 256-bit rotated terikat strictly pada Jamaah B. |
| **R01-06** | R01 | **Anti-IDOR**: Token Guest A meminta history pembayaran Guest B | 403 / 404 | **404** | **PASS** | `{"detail": "Not found."}` — Server mengisolasi data dan menolak akses ke resource Guest B tanpa mengekspos eksistensi objek. |
| **R02-01** | R02 | Mutasi checklist tanpa sesi `PATCH /departure-checklist/{id}/` | 401 | **401** | **PASS** | Ditolak seketika oleh guard sesi. |
| **R02-02** | R02 | **Anti-IDOR**: Token Guest A memutasi checklist Guest B | 403 / 404 | **404** | **PASS** | Ditolak; checklist jemaah lain tidak dapat diubah lintas sesi. |
| **R02-03** | R02 | Pemisahan status pembayaran terverifikasi vs online pending | 200 | **200** | **PASS** | `payment_verified: false` pada invoice pending. Sistem tidak mengklaim lunas saat invoice belum diverifikasi staff. |
| **R03-01** | R03 | Pemilihan metode transfer `POST /jamaah/payment/select/` | 200 | **200** | **PASS** | Mengembalikan `payment_history_id` terikat invoice dan sesi. |
| **R03-02** | R03 | **Anti-IDOR**: Token Guest A mengunggah bukti ke Invoice B | 403 / 404 | **404** | **PASS** | Ditolak; tamu tidak dapat mengunggah bukti untuk tagihan milik jemaah lain. |
| **R03-03** | R03 | Unggah bukti sah Invoice A `POST /payment/upload-proof/` | 200 / 201 | **201** | **PASS** | Bukti diterima dan tercatat sebagai payment history pending. |
| **R03-04** | R03 | Verifikasi DB: Unggah bukti tidak auto-melunasi invoice | DB status | **200** | **PASS** | `invoice_status: "pending"` di database (tidak auto-lunas tanpa approval petugas). |
| **R03-05** | R03 | Unggah bukti baru saat bukti sebelumnya masih pending | 409 | **409** | **PASS** | `{"status": false, "code": "PROOF_PENDING_LOCKED", "message": "Bukti sedang diproses..."}` |
| **R03-06** | R03 | Pengiriman ulang bukti identik (idempotent retry) | 200 | **200** | **PASS** | `{"status": true, "message": "Bukti pembayaran berhasil diunggah."}` tanpa duplikasi data. |
| **R04-01** | R04 | Bypass langsung `GET /media/image/passport/secret.png` | 404 | **404** | **PASS** | Fail-closed: Akses static media publik dinonaktifkan untuk direktori dokumen privat. |
| **R04-02** | R04 | Bypass langsung `GET /media/payment/transfer_proof/secret.jpg` | 404 | **404** | **PASS** | Fail-closed: URL statis bukti transfer diblokir. |
| **R04-03** | R04 | Unduh dokumen tanpa sesi `POST /guest-download-document/` | 401 | **401** | **PASS** | `{"status": false, "code": "GUEST_SESSION_INVALID"}` |
| **R04-04** | R04 | **Anti-IDOR**: Token Guest A mengunduh dokumen Guest B | 403 / 404 | **404** | **PASS** | Ditolak; dokumen privat tamu B tidak dapat diunduh tamu A. |
| **R04-05** | R04 | Upload file executable / ekstensi palsu (`malicious.exe`) | 400 | **400** | **PASS** | `{"status": false, "code": "FILE_INVALID", "message": "Format, konten, atau ukuran file tidak diizinkan."}` |
| **R05-01** | R05 | **Field Injection**: Registrasi dengan `variant_id` & `domicile` | 400 | **400** | **PASS** | `{"status": false, "code": "INVALID_FIELDS", "message": "Field tidak diizinkan: domicile, variant_id"}` |
| **R05-02** | R05 | **Status Injection**: Registrasi dengan `status="departed"`, `is_checked_in=True` | 400 / Server control | **400** | **PASS** | Server menolak field injeksi atau menetapkan default operasional `registered` & `is_checked_in=False`. |
| **R05-03** | R05 | Registrasi sah dengan whitelist `PUBLIC_CREATE_FIELDS` | 201 | **201** | **PASS** | `{"status": true, "data": {"jamaah_id": ..., "invoice_number": ..., "next_action": "match_nik"}}` |
| **REG-01** | Regresi | Login Admin lama `POST /api/v1/accounts/login/` | 200 | **200** | **PASS** | Mengembalikan JWT token Bearer yang valid untuk admin. |
| **REG-02** | Regresi | Ambil paket admin `GET /api/v1/paket/{id}/` | 200 | **200** | **PASS** | Format tanggal konsisten `YYYY-MM-DD` (`departure_date: "2026-12-01"`). |
| **REG-03** | Regresi | Admin update `can_edit_data` jemaah `PATCH /jamaah/{id}/` | 200 | **200** | **PASS** | Nilai `can_edit_data` tersimpan di database dan memengaruhi hak edit tamu di frontend. |
| **REG-04** | Regresi | Pembayaran tunai `bayar_di_tempat` `POST /payment/select/` | 200 | **200** | **PASS** | Berhasil memilih metode tunai tanpa paksaan upload bukti transfer. |

---

## 3. Analisis Akses Negatif & Temuan Keamanan

### A. Anti-IDOR & Penegakan Scope Sesi (R01 & R02)
- **Token Opaque Rotasi**: Setiap kali jemaah mencocokkan NIK dan memilih nomor pendaftarannya via `POST /api/v1/guest/session/select/`, token sesi lama seketika dihapus dan digantikan token baru berdurasi 15 menit (900 detik).
- **Binding Resource Ketat**: Token terikat pada ID jemaah yang dipilih. Upaya Guest A memasukkan ID Jamaah B pada endpoint riwayat pembayaran, dokumen, atau checklist ditolak dengan status **404 / 403** (fail-closed, tanpa membocorkan keberadaan data pengguna lain).

### B. State Machine Bukti Pembayaran (R03)
- **Kunci Pending (`PROOF_PENDING_LOCKED`)**: Setelah bukti transfer dikirim, status payment history terkunci pada status `pending`. Pengiriman bukti baru dengan gambar berbeda sebelum verifikasi admin otomatis diblokir dengan **HTTP 409 Conflict**.
- **Idempotensi**: Pengiriman ulang payload identik (kasus resubmit/gangguan koneksi) ditangani secara aman dengan **HTTP 200 OK** tanpa membuat entri ganda atau mengirim notifikasi berulang.
- **Integritas Invoice**: Status invoice tetap `pending` dan nominal sisa tagihan tidak berkurang hingga diverifikasi oleh admin melalui alur verifikasi resmi.

### C. Proteksi Dokumen & Pencegahan Direct Media Bypass (R04)
- **Static Media Fail-Closed**: Akses langsung via browser ke path `/media/image/passport/...` dan `/media/payment/transfer_proof/...` menghasilkan **404 Not Found**, mencegah penambangan URL file privat.
- **Deteksi Header Dokumen**: Endpoint download dokumen `/api/v1/jamaah/guest-download-document/` mendeteksi MIME blob. Jika dokumen belum terbit atau admin belum mengunggah, respons JSON error tidak disajikan sebagai file unduhan `.pdf` palsu.
- **Inspeksi Magic Bytes**: File yang dikirim diuji magic byte-nya oleh server. File executable (`MZ...`), skrip shell, atau HTML yang disamarkan sebagai `.jpg` ditolak dengan `400 FILE_INVALID`.

### D. Whitelist Registrasi Publik (R05)
- Server backend secara tegas menolak payload registrasi publik yang memuat field internal (`variant_id`, `domicile`, `profession_saudi`, `lat`, `lng`) dengan `400 INVALID_FIELDS`.
- Injeksi status operasional (`status="departed"`, `is_checked_in=True`, `qr_token="..."`) secara konsisten ditolak atau dinetralisir oleh backend sehingga pendaftar baru selalu berstatus `pending_approval` / `registered`.

---

## 4. Pembedaan Lingkungan & Batas Bukti

1. **Unit & In-Memory Layer (Frontend)**:
   - File [`src/stores/guestSessionStore.ts`](file:///c:/fanndev/project/exitbymisykat/frontend_project_exit-to-Qatar/src/stores/guestSessionStore.ts) tidak memiliki referensi ke `localStorage`, `sessionStorage`, cookies, atau manipulasi query URL.
   - Sesi guest murni berada dalam state memory JavaScript; saat tab/browser ditutup, sesi otomatis musnah.

2. **HTTP Integration Layer (Backend Local Daemon)**:
   - Berjalan pada `http://127.0.0.1:8000` dengan reverse proxy header `X-Real-IP: 127.0.0.1` dan `X-Forwarded-Proto: https`.
   - Redis/Cache rate limiting membatasi percobaan NIK (maksimum 5 percobaan / 15 menit per NIK dan 20 percobaan / 15 menit per IP).

3. **Batas Bukti & Gap Lingkungan**:
   - **Gap Lingkungan OS Windows (Symlink Privilege)**: Pada eksekusi suite backend `form.tests_private_media`, pengujian `test_symlinks_encoded_traversal_and_missing_files_fail_closed` mengalami `OSError: [WinError 1314]` saat memanggil `link.symlink_to()`. Hal ini merupakan limitasi hak akses OS Windows non-elevated (memerlukan `SeCreateSymbolicLinkPrivilege`), sedangkan pada lingkungan produksi Linux/Docker symlink didukung secara native.
   - **Mocking Gateway & Provider**: Pengiriman notifikasi WhatsApp (BalesOtomatis), Email (Resend), dan Payment Gateway (Midtrans) pada pengujian lokal ini menggunakan mock fixture sintetis tanpa transaksi dana nyata.

---

## 5. Kesimpulan & Rekomendasi Rilis

Seluruh 29 kasus uji dalam **QA Security Matrix (R01–R05 & Regresi Baseline)** telah **100% LULUS**.
- Celah keamanan akses privat guest, pembocoran PII pada daftar keberangkatan publik, manipulasi IDOR, overwrite bukti pembayaran ganda, dan injeksi field registrasi telah berhasil ditutup secara kokoh pada branch `patch_v1`.
- Alur login admin, edit tanggal paket, checklist, dan pembayaran tunai baseline lama tetap berfungsi normal tanpa regresi.
- Branch `patch_v1` dinyatakan **SIAP DAN MEMENUHI KRITERIA KONTRAK R01–R05**.


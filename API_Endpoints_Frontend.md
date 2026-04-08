# API Dokumentasi: Exit To Qatar
**Base URL:** `http://<your-domain>/api/v1`

Dokumen ini berisi daftar endpoint yang dapat dikonsumsi oleh tim Frontend. Mayoritas Endpoint membutuhkan Header `Authorization: Bearer <token_jwt>` kecuali ditandai sebagai **(Public)**.

---

## 1. Authentication
* `POST /accounts/login/` **(Public)** - Login staff/admin. (Gunakan username & password). Return: `access` dan `refresh` token.
* `POST /accounts/refresh/` **(Public)** - Refresh token yang expired.

## 2. Fitur Jamaah (Form, List, Check-in, Pindah Jadwal)
* `POST /jamaah/` **(Public)** - Pendaftaran Jamaah Baru. Begitu diklik akan auto-generate invoice & auto-assign nomor bus dan nomor kursi.
* `GET /jamaah/` - Menampilkan list semua jamaah.  
  *Support Filter Data: `?invoice__status=fully_paid`, `?package=1`, `?bus=2`, `?created_at__gte=2024-01-01`*
* `GET /jamaah/{id}/` - Detail spesifik 1 jamaah.
* `PUT / PATCH /jamaah/{id}/` - Update profil dasar jamaah.
* `DELETE /jamaah/{id}/` - (Khusus Admin) Hapus jamaah.
* `GET /jamaah/by-paket/{package_id}/` - Ambil daftar list jamaah khusus berdasarkan ketersediaan Paket tertentu.
* `PATCH /jamaah/{id}/pindah-keberangkatan/` - Memindahkan 1 Jamaah ke paket umrah lain. Payload: `{"package": ID_PAKET_BARU}`.
* `PATCH /jamaah/bulk-update/` - Update jamaah serentak (contoh memindahkan Bus massal). Payload: `[{"id": 1, "bus": 2}]`.
* `POST /jamaah/check-in/` - Endpoint Scanner gate saat hari H keberangkatan. Payload: `{"qr_token": "HURUF-ACAK-DARI-DB"}`. Me-return status kursi dan letak bus.
* `GET /jamaah/export-csv/` - Jika di-hit mereturn pop-up download file Excel (.csv). Dukung *Filter* (*Query Parameter*) sama seperti endpoint GET List.

## 3. Fitur Payment / Pembayaran (QRIS & Transfer)
* `POST /payment/qris/create/` - Create Transaksi QRIS Xendit. Payload: `{"invoice_id": 1, "payment_type": "dp"}` (payment_type valuenya `dp` atau `full`). Return gambar/string QRIS.
* `GET /payment/qris/status/{payment_history_id}/` **(Public)** - Dipakai FE untuk auto-polling setiap 5 detik agar halaman otomatis sukses saat jamaah bayar lewat HP.
* `POST /payment/bank-transfer/upload/` - Jika jamaah pilih transfer manual. Butuh **Multipart/Form-Data** Form: `invoice_id`, `payment_type`, `transfer_proof` (file gambar JPG/PNG).
* `POST /payment/bank-transfer/{payment_history_id}/verify/` - (Admin/Staff) untuk Reject atau Approve transfer yang diupload jamaah. Payload `{"action": "approve"}` / `{"action": "reject"}`. Action Approve membuat status Lunas & akan auto men-generate QR Kehadiran.
* `POST /payment/{invoice_id}/refund/` - (Khusus Admin) Refund transaksi yang dibatalkan. Default logic membutuhkan invoice status `cancelled`.
* `GET /payment/` - Cek riwayat seluruh transaksi transfer.
* `POST /payment/qris/webhook/` **(Internal)** - Tidak untuk di hit FE. Endpoint injeksi server webhook dari Xendit langsung.

## 4. Fitur Paket Travel (Keberangkatan)
* `GET /paket/` **(Public)** - Mengambil list paket yang *is_active=True*. Support filter `departure_date__gte` dan pencarian nama.
* `GET /paket/{id}/` **(Public)** - Menampilkan detail paket.
* `POST /paket/` - (Admin) Buat kloter paket.
* `PUT / PATCH /paket/{id}/` - (Admin) Edit harga, tanggal.
* `PATCH /paket/bulk-update/` - Update harga atau status on/off massal. Payload `[{"id": 1, "is_active": false}]`.
* `DELETE /paket/{id}/` - Hapus paket.

## 5. Fitur Bus & Pengelompokkan
* `GET /bus/` - Mengambil informasi seluk beluk tiap bus beserta load jamaah. Support filter `?bus_number=1`.
* `GET /bus/{id}/` - Detail Bus.
* `POST /bus/` - (Admin) Tambah Bus baru.
* `PATCH /bus/bulk-update/` - Edit kapasitas dan edit link WhatsApp Group sekaligus dari 10 bus secara bersamaan. Payload `[{"id": 1, "whatsapp_group": "https://..."}]`.
* `PATCH /bus/{id}/cancel/` - Membatalkan 1 bus sekaligus otomatis mencancel SEMUA pendaftar (jamaah) beserta tagihan (invoice) nya langsung di dalam bus tersebut.

---

> Saran untuk FE: Saat menembak Endpoint yang bersifat array list atau pagination, akan selalu me-return format JSON yang diapit object `{ count: int, next: url, previous: url, results: [ ... array of objects ... ] }`. Patokan render data Anda ada di properties `results`. Paging dapat digeser menggunakan `?page=2`.

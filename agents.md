# Project Exit to Qatar - Agent Documentation

> **⚠️ IMPORTANT - Field Naming Convention:**
> - Always use `jamaah` (with 'h' at the end) - NOT `jama`, `jamaa`, or `jam aa`
> - This applies to ALL model fields, serializers, views, services, and seed commands
> - Common mistakes: `jama=jamaah_obj` should be `jamaah=jamaah_obj`

> **Changelog:**
> - 2026-06-24: Update registration to 2-step flow (Register → Select Payment)
> - 2026-06-24: Add payment_gateway, cash, manual_transfer payment methods
> - 2026-06-24: Add POST /jamaah/payment/select/ endpoint for payment selection
> - 2026-06-24: Fix Midtrans webhook URL to /paymentgateway/webhook/
> - 2026-06-24: Migrate from Xendit to Midtrans (QRIS + Virtual Account)
> - 2026-06-03: Add get_package property and auto-sync package from departure_wave in Jamaah model
> - 2026-06-01: passport_photo required di Jamaah registration & Visa
> - 2026-06-01: Add departure_time, destination, price, dp_amount, visa_price, visa_dp, terms_and_conditions fields to DepartureWave
> - 2026-06-01: Add DepartureWave model for managing departure groups per package
> - 2026-06-01: Add VisaPackage, VisaJamaah, VisaTimeline models for visa management
> - 2026-06-01: Add departure_wave FK to Jamaah model (package derived from wave)
> - 2026-06-01: Two flows: UMROH (Jamaah) and VISA ONLY (Ekspatriat)
> - 2026-05-29: Add payment methods listing, cash payment, and payment summary endpoints
> - 2026-05-24: Add login access token only (1 day expiry), remove refresh token
> - 2026-05-24: Add visa export CSV/Excel endpoints with passport data (noor, sex, name, age, passport no, issue/expiry date, place of issue, birth info)
> - 2026-05-24: Add passport issue date, expiry date, place of issue fields to Jamaah
> - 2026-05-24: Add birth info (place_of_birth, date_of_birth) to Jamaah
> - 2026-05-24: Add custom_bank_name for CompanyBankAccount "other" option
> - 2026-05-24: Add generic payment proof upload endpoint (QRIS + bank transfer)
> - 2026-05-24: Add custom visa_days for depart endpoint (default 90)
> - 2026-05-24: Add bulk update passport_issue_date, passport_expiry_date, place_of_issue
> - 2026-05-21: Add throttle for registration endpoint (5/min) to prevent spam
> - 2026-05-21: Add CompanyBankAccount, Manual QRIS, Bank Transfer with minimum payment validation, public departed list endpoints, required fields (gender, passport_number, indonesia_address)
> - 2026-05-21: Add gender, address fields, departure tracking, soft delete, bus selection, visa countdown
> - 2026-05-01: Change by-paket endpoint to use query params (package_id/package_name)
> - 2026-04-15: Fix upload paths, schema fields, Celery task descriptions
> - 2026-04-23: Add Jamaah status fields, bulk update status, Excel export, and WhatsApp broadcast
> - 2026-04-26: Refactor views.py to services (separation of concerns), fix typos (jamaa → jamaah)
> - 2026-04-30: Add Refund & Reschedule Management (refund app, SWITCHED status, timeline tracking)
> - 2026-04-30: Add Reports & Analytics (dashboard, revenue chart, package evaluation)
> - 2026-04-30: Add seed commands (seed_data, seed_refund_data)
> - 2026-04-30: Fix serializer bugs (jamaa → jamaa, Decimal + None, ActivityLog datetime)

## Overview
Project Exit to Qatar adalah sistem manajemen perjalanan umroh berbasis Django REST Framework. Sistem ini mengelola paket perjalanan, pendaftaran jamaah, manajemen bus, invoice otomatis, check-in system, dan integrasi pembayaran melalui Midtrans dengan QRIS, Virtual Account, dan bank transfer.

## Technology Stack
- **Framework**: Django 5.x + Django REST Framework
- **Database**: PostgreSQL
- **Authentication**: JWT (Simple JWT)
- **Payments**: Midtrans Payment Gateway (QRIS + Virtual Account)
- **Notifications**: WhatsApp (Fonnte), Email (Resend)
- **Background Tasks**: Celery + Redis
- **Password Hashing**: Bcrypt
- **Server**: Gunicorn

## Project Structure

```
project-exit-to-Qatar/
├── config/                    # Django configuration
│   ├── __init__.py           # Celery app loader
│   ├── celery.py             # Celery configuration
│   ├── settings.py           # Main settings
│   ├── urls.py               # Root URL configuration
│   ├── wsgi.py               # WSGI application
│   └── asgi.py               # ASGI application
├── accounts/                  # User management app
│   └── models.py             # Custom User model
├── paket/                     # Travel package app
│   └── models.py             # TravelPackage model
├── bus/                       # Bus management app
│   └── models.py             # Bus model
├── departure/                  # Departure wave app (new)
│   └── models.py             # DepartureWave model
├── form/                      # Jamaah registration app
│   └── models.py             # Jamaah model (dengan check-in & seat)
├── invoice/                   # Invoice & payment app
│   └── models.py             # Invoice & PaymentHistory models
├── refund/                    # Refund & Reschedule app
│   └── models.py             # RefundCase & RefundTimelineItem models
├── reports/                   # Reports & Analytics app
│   └── models.py             # ActivityLog model
├── visa/                       # Visa management app (new)
│   └── models.py             # VisaPackage, VisaJamaah, VisaTimeline models
├── media/                     # Uploaded files (passport, KTP photos, transfer proof)
│   ├── image/
│   │   ├── passport/         # Passport photos
│   │   └── ktp/              # KTP photos
│   └── payment/
│       └── transfer_proof/    # Bank transfer proof images
├── v1/                        # API v1
│   ├── accounts/             # Auth endpoints
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   └── views.py
│   ├── paket/                # Package CRUD
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   ├── views.py          # Thin routing layer (~330 lines)
│   │   └── package_service.py # Business logic (~70 lines)
│   ├── bus/                  # Bus management
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   └── views.py
│   ├── form/                 # Jamaah registration + check-in
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   ├── views.py          # Thin routing layer (~490 lines)
│   │   ├── helpers.py        # Helper functions (~100 lines)
│   │   ├── registration_service.py  # Registration logic (~230 lines)
│   │   ├── transfer_service.py      # Pindah paket logic (~60 lines)
│   │   ├── checkin_service.py        # Check-in logic (~40 lines)
│   │   ├── bulk_update_service.py    # Bulk update logic (~60 lines)
│   │   └── broadcast_service.py      # WhatsApp broadcast (~35 lines)
│   ├── invoice/              # Invoice management
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   └── views.py
│   ├── payment/              # Payment (QRIS + Virtual Account + Bank Transfer)
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   ├── views.py          # Thin routing layer (~360 lines)
│   │   ├── midtrans.py       # Midtrans API helper
│   │   ├── payment_service.py     # Base payment service (~60 lines)
│   │   ├── qris_service.py        # QRIS Midtrans logic (~150 lines)
│   │   ├── virtual_account_service.py # VA Midtrans logic (~150 lines)
│   │   ├── bank_transfer_service.py # Bank transfer (~100 lines)
│   │   └── refund_service.py       # Refund logic (~35 lines)
│   ├── refund/               # Refund & Reschedule Management
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   ├── views.py
│   │   └── refund_service.py  # Refund business logic
│   ├── reports/             # Dashboard & Analytics
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   ├── views.py
│   │   └── reports_service.py # Reports business logic
│   ├── departure/           # Departure Wave management (new)
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   └── views.py
│   ├── visa/                # Visa management (new)
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   └── views.py
│   └── core/                # Shared utilities
│       ├── permissions.py   # Custom permissions
│       ├── middleware.py     # Request logging
│       ├── throttles.py     # Rate limiting
│       ├── pagination.py     # Standard pagination
│       ├── notifications.py  # WA + Email notifications
│       └── tasks.py          # Celery background tasks
├── manage.py
└── requirements.txt
```

---

## Architecture Notes

### Separation of Concerns
- **views.py**: Thin routing layer - handle HTTP request/response, permissions, serialization
- **services.py / *service.py**: Business logic - handle business rules, validasi, database operations
- **helpers.py**: Utility functions - reusable helper functions

### Service Files by App
| App | Service Files | Purpose |
|-----|--------------|---------|
| form | registration_service | Jamaah registration |
| form | transfer_service | Pindah keberangkatan |
| form | checkin_service | Check-in via QR |
| form | bulk_update_service | Bulk update Jamaah |
| form | broadcast_service | WhatsApp broadcast |
| form | helpers | Helper functions (bus assignment, seat, file hash) |
| paket | package_service | Package search, countdown |
| payment | qris_service | QRIS creation, webhook, verification (Midtrans) |
| payment | virtual_account_service | Virtual Account creation, webhook (Midtrans) |
| payment | bank_transfer_service | Bank transfer upload, verify |
| payment | refund_service | Refund processing |
| payment | payment_service | Base service (invoice update, notifications) |
| refund | refund_service | Refund/Reschedule case management, timeline tracking |
| reports | reports_service | Dashboard KPIs, revenue charts, package performance |

---

## Application Details

### 1. accounts (User Management)

**Model: User**
```python
class User(AbstractUser):
    role = models.CharField(choices=[("staff", "Staff"), ("admin", "Admin")])
```
- User adalah custom user model yang extends AbstractUser
- Memiliki field `role` untuk membedakan Admin dan Staff
- Admin: akses penuh ke semua fitur
- Staff: akses terbatas untuk operasi CRUD

**API Endpoints:**
- `POST /api/v1/accounts/login/` - Login (JWT token)
- `POST /api/v1/accounts/refresh/` - Refresh token
- `GET /api/v1/accounts/staff/` - List staff (Admin only)
- `POST /api/v1/accounts/staff/` - Create staff (Admin only)
- `GET /api/v1/accounts/staff/{id}/` - Detail staff (Admin only)
- `PUT/PATCH /api/v1/accounts/staff/{id}/` - Update staff (Admin only)
- `DELETE /api/v1/accounts/staff/{id}/` - Delete staff (Admin only)

---

### 2. paket (Travel Package)

**Model: TravelPackage**
```python
class TravelPackage(models.Model):
    name: str                    # Nama paket
    group: str                   # Grup perjalanan
    description: str             # Deskripsi
    price: Decimal               # Harga penuh
    dp: Decimal                  # Harga DP (Down Payment)
    departure_date: Date         # Tanggal keberangkatan
    quota: int                   # Kuota maksimal
    max_bus: int                 # Maksimal bus (default 3)
    terms_and_conditions: Text   # Syarat dan ketentuan
    whatsapp_group: URL          # Link grup WhatsApp
    is_active: bool              # Status aktif
    created_by: ForeignKey(User) # Admin yang buat
```

**Business Rules:**
- DP harus lebih kecil dari harga paket
- Setiap paket bisa memiliki multiple bus
- Paket tidak aktif tidak bisa didaftarkan
- Default max_bus adalah 3

**API Endpoints:**
- `GET /api/v1/paket/` - List paket (Public, dengan pagination)
- `POST /api/v1/paket/` - Create paket (Admin/Staff)
- `GET /api/v1/paket/{id}/` - Detail paket (Public)
- `PUT /api/v1/paket/{id}/` - Update paket (Admin/Staff)
- `DELETE /api/v1/paket/{id}/` - Delete paket (Admin only)

---

### 3. bus (Bus Management)

**Model: Bus**
```python
class Bus(models.Model):
    package: ForeignKey(TravelPackage)
    bus_number: int              # Nomor bus (auto-increment)
    capacity: int                # Kapasitas (default 34)
    whatsapp_group: URL          # Link grup WA bus ini
    status: str                  # "active" atau "cancelled"
```

**Computed Properties:**
- `current_count`: Jumlah jamaah aktif di bus
- `is_full`: True jika bus sudah penuh

**Business Rules:**
- Bus number auto-increment per paket
- Maksimal bus per paket sesuai `max_bus` di paket
- Kapasitas bus harus 20-34 orang
- Cancel bus akan cancel semua jamaah di dalamnya

**API Endpoints:**
- `GET /api/v1/bus/` - List bus (Admin/Staff, dengan pagination)
- `POST /api/v1/bus/` - Create bus (Admin/Staff)
- `GET /api/v1/bus/{id}/` - Detail bus (Admin/Staff)
- `PATCH /api/v1/bus/{id}/` - Update bus (Admin/Staff)
- `PATCH /api/v1/bus/{id}/cancel/` - Cancel bus (Admin only)

---

### 4. form (Jamaah Registration & Check-in)

**Model: Jamaah**
```python
class Jamaah(models.Model):
    package: ForeignKey(TravelPackage, nullable)  # Nullable - use departure_wave instead
    departure_wave: ForeignKey(DepartureWave, nullable)  # Wave based assignment (new)
    bus: ForeignKey(Bus, nullable)              # Bus assignment
    full_name: str
    ktp_number: str                            # Unique per paket
    phone: str                                 # No. HP
    email: str                                 # Email
    domicile: str                              # Kota tinggal
    profession_saudi: str                      # Pekerjaan di Saudi
    passport_photo: ImageField(upload_to='image/passport/{ktp_number}_{uuid}.{ext}')
    ktp_photo: ImageField(upload_to='image/ktp/{ktp_number}_{uuid}.{ext}', null=True, blank=True)

    # Gender
    gender: CharField(choices=[("male", "Laki-laki"), ("female", "Perempuan")], blank=True, default="")

    # Birth Info
    place_of_birth: CharField(max_length=100, blank=True, default="")
    date_of_birth: DateField(null=True, blank=True)

    # Address & Contact
    passport_number: CharField(max_length=20, blank=True, default="")
    passport_issue_date: DateField(null=True, blank=True)  # Tanggal penerbitan paspor
    passport_expiry_date: DateField(null=True, blank=True)  # Tanggal kedaluwarsa paspor
    place_of_issue: CharField(max_length=100, blank=True, default="")  # Tempat penerbitan paspor
    indonesia_address: CharField(max_length=500, blank=True, default="")
    saudi_address: CharField(max_length=500, blank=True, default="")
    emergency_contact_saudi: CharField(max_length=20, blank=True, default="")
    emergency_contact_indonesia: CharField(max_length=20)  # Required

    # Operational Status
    class JamaahStatus(models.TextChoices):
        REGISTERED = "registered", "Registered"
        ACTIVE = "active", "Active"
        DEPARTED = "departed", "Departed"
        RETURNED = "returned", "Returned"
        CANCELLED = "cancelled", "Cancelled"
        BLACKLIST = "blacklist", "Blacklist"
        SWITCHED = "switched", "Switched"

    status = models.CharField(choices=JamaahStatus.choices, default="registered")

    # Check-in & Seat allocation
    seat_number: PositiveIntegerField(null=True, blank=True)  # Auto-assign
    qr_token: CharField(unique=True, null=True, blank=True)   # Token untuk QR check-in
    is_checked_in: BooleanField
    check_in_time: DateTimeField(null=True, blank=True)

    # Departure & Visa Tracking
    departure_date: DateField(null=True, blank=True)
    visa_expiry_date: DateField(null=True, blank=True)  # Auto: departure + visa_days (default 90)
    visa_days_remaining: property  # Computed: days until visa expiry

    # Soft Delete
    is_deleted: BooleanField(default=False, db_index=True)
    deleted_at: DateTimeField(null=True, blank=True)
    deleted_by: ForeignKey(User, null=True, on_delete=SET_NULL)

**Computed Properties:**
- `get_package`: Returns package from `departure_wave.package` (priority) or `package` (legacy fallback)
- `visa_days_remaining`: Days until visa expiry

**Auto-Sync Behavior:**
- On `save()`: If `departure_wave` is set and has a package, `package` is auto-sync'd from `departure_wave.package`

**Business Rules:**
- KTP number harus 16 digit dan unique per paket
- Jamaah otomatis di-assign ke bus dan seat yang tersedia
- Tidak bisa daftar jika kuota paket penuh
- Tidak bisa daftar jika bus di paket sudah penuh
- Check-in hanya bisa dilakukan jika invoice sudah fully_paid
- QR token dibuat otomatis saat pembayaran lunas
- Required fields: `gender`, `passport_number`, `indonesia_address`

**API Endpoints:**
- `POST /api/v1/jamaah/` - Register jamaa (Public, returns `payment_info`)
- `GET /api/v1/jamaah/` - List jamaa (Admin/Staff, dengan pagination)
- `GET /api/v1/jamaah/{id}/` - Detail jamaa (Admin/Staff)
- `PUT/PATCH /api/v1/jamaah/{id}/` - Update jamaa (Admin/Staff)
- `DELETE /api/v1/jamaah/{id}/` - Delete jamaa (Admin only)
- `GET /api/v1/jamaah/by-paket/?package_id=1` - List by paket (Admin/Staff, query: package_id or package_name)
- `PATCH /api/v1/jamaah/{id}/pindah-keberangkatan/` - Pindah paket (Admin/Staff)
- `POST /api/v1/jamaah/check-in/` - Check-in via QR token (Public)
- `PATCH /api/v1/jamaah/{id}/depart/` - Mark sebagai departed (Admin/Staff, supports custom visa_days)
- `PATCH /api/v1/jamaah/bulk-update/` - Bulk update bus/is_checked_in (Admin/Staff)
- `PATCH /api/v1/jamaah/bulk-update-status/` - Bulk update status/passport info (Admin/Staff)
- `GET /api/v1/jamaah/departed-list/` - List departed jamaa for front page (Public, filter: package_id, invoice_status)
- `GET /api/v1/jamaah/all-with-visa/` - List all jamaa with visa info (Public, filter: package_id, status, invoice_status)
- `GET /api/v1/jamaah/payment-summary/` - Payment summary per package (Admin/Staff, filter: package_id)
- `GET /api/v1/jamaah/export-csv/` - Export CSV data Jamaah (Admin/Staff)
- `GET /api/v1/jamaah/export-excel/` - Export Excel data Jamaah (Admin/Staff)
- `GET /api/v1/jamaah/visa-export-csv/` - Export Visa data CSV (Admin/Staff)
- `GET /api/v1/jamaah/visa-export-excel/` - Export Visa data Excel (Admin/Staff)
- `POST /api/v1/jamaah/broadcast-whatsapp/` - Broadcast custom WA message (Admin/Staff)

**Registration Response (POST /api/v1/jamaah/):**
```json
{
    "message": "Pendaftaran berhasil. Invoice telah dibuat.",
    "data": {...},
    "payment_info": {
        "total_amount": "35000000",
        "dp_amount": "10000000",
        "bank_account": {
            "bank_name": "BRI",
            "account_number": "106201020596501",
            "account_holder_name": "PT Exit to Qatar"
        },
        "instruction": "Silakan transfer ke rekening di atas, lalu upload bukti transfer."
    }
}
```

**Departed List Response (GET /api/v1/jamaah/departed-list/):**
```json
{
    "status": true,
    "message": "Get departed Jamaah list successfully",
    "data": [
        {
            "id": 1,
            "full_name": "Irfan Maruf",
            "package_name": "Paket Umroh Reguler 2026",
            "departure_date": "2026-05-21",
            "visa_expiry_date": "2026-08-19",
            "visa_days_remaining": 90
        }
    ],
    "count": 1
}
```

---

### 5. invoice (Invoice & Payment)

**Model: CompanyBankAccount**
```python
class CompanyBankAccount(models.Model):
    bank_name: str                    # BRI, BCA, Mandiri, dll, atau 'other'
    custom_bank_name: str            # Nama bank custom jika bank_name = 'other'
    account_number: str              # Nomor rekening
    account_holder_name: str         # Nama pemilik rekening
    is_active: bool                 # Status aktif
    is_default: bool                 # Rekening default
    notes: str                      # Catatan
```

**Model: Invoice**
```python
class Invoice(models.Model):
    invoice_number: str          # Format: INV-YYYYMMDD-XXXXXX
    jamaah: OneToOneField(Jamaah)
    total_amount: Decimal        # Harga paket
    dp_amount: Decimal          # Nominal DP
    remaining_amount: Decimal    # Sisa pembayaran
    status: str                 # pending, dp_paid, fully_paid, cancelled, refunded
    due_date: Date              # Batas waktu pembayaran
    qr_code: str                # QR code payment (deprecated)
```

**Status Flow:**
```
pending → dp_paid → fully_paid
    ↓         ↓
cancelled   refunded
```

> Note: `cancelled` dan `refunded` adalah status akhir yang tidak bisa dialihkan ke status lain.

**Model: PaymentHistory**
```python
class PaymentHistory(models.Model):
    invoice: ForeignKey(Invoice)
    amount: Decimal
    payment_type: str           # "dp", "full", "refund"
    payment_method: str          # "midtrans_qris", "midtrans_va", "manual_qris", "manual_transfer", "bank_transfer", "refund"
    status: str                 # "pending", "success", "failed", "expired", "refunded"
    reference: str              # Gateway reference / admin reference
    note: str

    # Payment Gateway (Midtrans)
    gateway_transaction_id: str      # Transaction ID dari Midtrans
    gateway_qr_string: str          # QR string / QR code

    # Bank Transfer / Manual QRIS
    transfer_proof: ImageField(upload_to='payment/transfer_proof/', null=True, blank=True)
    verified_at: DateTimeField(null=True, blank=True)
```

**Business Logic:**
- Invoice dibuat otomatis saat Jamaah register
- Total amount = harga paket
- remaining_amount = total_amount (belum ada pembayaran)
- Method `update_payment()` otomatis update status dan remaining_amount
- QR token di-generate saat invoice status = "fully_paid"

**API Endpoints:**
- `GET /api/v1/invoice/` - List invoice (Admin/Staff, dengan pagination)
- `GET /api/v1/invoice/{id}/` - Detail invoice (Admin/Staff)
- `PATCH /api/v1/invoice/{id}/` - Set due_date (Admin/Staff)
- `PATCH /api/v1/invoice/{id}/cancel/` - Cancel invoice (Admin only)

---

### 6. payment (QRIS & Virtual Account)

**Payment Gateway Midtrans Endpoints:**
- `POST /api/v1/payment/qris/create/` - Buat QRIS Midtrans
- `POST /api/v1/payment/va/create/` - Buat Virtual Account Midtrans
- `POST /api/v1/payment/paymentgateway/webhook/` - Midtrans unified webhook callback (Public, no auth) - handles ALL payment types
- `GET /api/v1/payment/paymentgateway/status/{ph_id}/` - Cek status QRIS/VA (Admin/Staff)

**Manual QRIS Endpoints (Tanpa Payment Gateway):**
- `POST /api/v1/payment/qris-manual/` - Generate QRIS manual (Public)
- `POST /api/v1/payment/qris-manual/upload-proof/` - Upload bukti QRIS manual (Public)

**Company Bank Account Endpoints:**
- `GET /api/v1/payment/bank-accounts/` - List norek (Public)
- `POST /api/v1/payment/bank-accounts/` - Tambah norek (Admin)
- `GET /api/v1/payment/bank-accounts/{id}/` - Detail norek (Public)
- `PUT/PATCH /api/v1/payment/bank-accounts/{id}/` - Update norek (Admin)
- `DELETE /api/v1/payment/bank-accounts/{id}/` - Hapus norek (Admin)

**Bank Transfer Endpoints:**
- `POST /api/v1/payment/bank-transfer/upload/` - Upload bukti transfer (Public)
- `POST /api/v1/payment/bank-transfer/{ph_id}/verify/` - Admin verify/reject (Admin)

**Generic Payment Proof Upload Endpoint:**
- `POST /api/v1/payment/upload-proof/` - Upload bukti pembayaran (QRIS atau bank transfer) (Public)

**Bank Account Response (GET /api/v1/payment/bank-accounts/):**
```json
{
    "id": 1,
    "bank_name": "other",
    "custom_bank_name": "Bank Central Asia Indonesia",
    "display_bank_name": "Bank Central Asia Indonesia",
    "account_number": "123456789",
    "account_holder_name": "PT Exit to Qatar",
    "is_active": true,
    "is_default": true,
    "notes": ""
}
```

**Payment History Endpoints:**
- `GET /api/v1/payment/` - List payment history (Admin/Staff, dengan pagination)
- `GET /api/v1/payment/{id}/` - Detail history (Admin/Staff)
- `GET /api/v1/payment/by-invoice/{invoice_id}/` - History by invoice (Admin/Staff)
- `GET /api/v1/payment/by-invoice-number/{invoice_number}/` - History by invoice number (Admin/Staff)
- `POST /api/v1/payment/{invoice_id}/refund/` - Input refund manual (Admin only)

**Payment Methods Endpoints:**
- `GET /api/v1/payment/methods/` - List payment methods untuk front end (Public)
- `POST /api/v1/payment/cash/` - Input cash payment (Admin only)
- `POST /api/v1/payment/midtrans-verify/` - Double verification via Midtrans API (Admin/Staff)

**Minimum Payment Validation:**
- Custom amount (tanpa invoice): Minimum Rp 10.000
- DP payment: Minimum = dp_amount paket
- Full payment: Minimum = total_amount paket

---

### 7. refund (Refund & Reschedule Management)

**Model: RefundCase**
```python
class RefundCase(models.Model):
    # Relations
    invoice: ForeignKey(Invoice)
    jamaah: ForeignKey(Jamaah)
    package: ForeignKey(TravelPackage)
    new_package: ForeignKey(TravelPackage, nullable)  # For reschedule

    # Status Workflow
    class Status(models.TextChoices):
        PENDING_CONTACT = "pending_contact", "Menunggu Dihubungi"
        WAITING_DECISION = "waiting_decision", "Menunggu Keputusan"
        PENDING_PROCESS = "pending_process", "Menunggu Proses"
        COMPLETED = "completed", "Selesai"
        CANCELLED = "cancelled", "Dibatalkan"

    # Decision
    class Decision(models.TextChoices):
        UNDECIDED = "undecided", "Belum Decide"
        REFUND = "refund", "Refund"
        RESCHEDULE = "reschedule", "Reschedule/Pindah Paket"

    status: str                  # Current workflow status
    decision: str               # undecided, refund, reschedule
    reason: str                  # Reason for cancellation
    admin_notes: str             # Internal notes
    refund_amount: Decimal       # Estimated/actual refund amount
    created_at: DateTime
    updated_at: DateTime
```

**Model: RefundTimelineItem**
```python
class RefundTimelineItem(models.Model):
    refund_case: ForeignKey(RefundCase)

    class Type(models.TextChoices):
        INFO = "info", "Info"
        CONTACT = "contact", "Dihubungi"
        DECISION = "decision", "Keputusan"
        PROCESS = "process", "Diproses"
        DONE = "done", "Selesai"

    type: str                    # Timeline type
    label: str                   # Description e.g., "Pengajuan masuk"
    date: DateTime               # Auto-set on creation
```

**Business Rules:**
- Refund case dibuat dari invoice yang sudah ada
- Status flow: `pending_contact` → `waiting_decision` → `pending_process` → `completed`/`cancelled`
- Decision: `undecided`, `refund`, atau `reschedule`
- Jika decision = `reschedule`, harus ada `new_package_id`
- Jamaah yang reschedule akan mendapatkan status `SWITCHED`
- Setiap perubahan status otomatis membuat timeline event

**Workflow & Side Effects:**
- Status `completed` + decision `refund`: Notify finance via WhatsApp
- Status `completed` + decision `reschedule`: Switch Jamaah ke paket baru, adjust invoice
- Timeline events dibuat otomatis saat status berubah

**API Endpoints:**
- `GET /api/v1/admin/refunds/` - List refunds (Admin/Staff, filter: status, decision, search)
- `POST /api/v1/admin/refunds/` - Create manual refund request (Admin/Staff)
- `GET /api/v1/admin/refunds/{id}/` - Detail refund + timeline (Admin/Staff)
- `PATCH /api/v1/admin/refunds/{id}/details/` - Update decision & notes (Admin/Staff)
- `PATCH /api/v1/admin/refunds/{id}/status/` - Update status workflow (Admin/Staff)
- `GET /api/v1/admin/refunds/export/` - Export CSV/Excel (Admin/Staff)

**Export Columns:** ID, Nama Jamaah, No. HP, No. Invoice, Paket Asal, Paket Tujuan, Status, Decision, Refund Amount, Reason, Admin Notes, Created At

---

### 8. reports (Dashboard & Analytics)

**Model: ActivityLog**
```python
class ActivityLog(models.Model):
    class Type(models.TextChoices):
        REVENUE = "revenue", "Revenue"
        FINANCE = "finance", "Finance"
        JAMAAH = "jamaah", "Jamaah"
        OPS = "ops", "Operasional"
        SYSTEM = "system", "System"

    id: UUID (primary key)
    type: str                    # revenue, finance, jamaa, ops, system
    message: str                 # Log message
    user: str                    # User who triggered the action
    reference_id: str           # Related object ID
    reference_type: str          # Related object type
    metadata: JSONField          # Additional data
    created_at: DateTime         # Auto-set on creation
```

**PackageEvaluation (existing model in paket app):**
- Added `note` field for simple quick evaluations
- `category` now defaults to 'lainnya'
- `rating`, `issue_title`, `issue_description` now optional

**API Endpoints:**

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/admin/reports/dashboard/` | GET | Dashboard summary (KPI, payment distribution, operational, logs) |
| `/api/v1/admin/reports/revenue/` | GET | Revenue chart (daily/weekly/monthly) |
| `/api/v1/admin/reports/packages/performance/` | GET | Package performance (top sales) |
| `/api/v1/admin/reports/export/` | GET | Export reports to CSV/Excel |
| `/api/v1/admin/reports/activity-logs/` | GET | List activity logs |
| `/api/v1/admin/packages/:package_id/evaluations/` | GET/POST | List/Create package evaluations |

**Dashboard KPI Metrics:**
- `total_revenue` - Total revenue with trend
- `revenue_this_month` - Revenue this month
- `total_jamaah` - Total jamaa registrations with trend
- `total_departures` - Number of departures
- `refund_rate` - Percentage of refunds

**Date Range Filters:**
- `today`, `yesterday`, `last_7_days`, `last_30_days`
- `last_month`, `current_month`

---

## 9. departure (Gelombang Keberangkatan)

**Model: DepartureWave**
```python
class DepartureWave(models.Model):
    package: ForeignKey(TravelPackage)
    wave_number: int              # Auto-increment per package
    wave_name: str                # e.g., "Gelombang 1 - Maret 2026"
    departure_date: Date         # Tanggal keberangkatan
    departure_time: Time         # Waktu keberangkatan (NEW)
    destination: str             # Makkah, Jeddah, Madinah (NEW)
    quota: int                    # Kuota maksimal per gelombang
    is_active: bool               # Status aktif
    
    # Pricing for Jamaah (Umroh) - NEW
    price: Decimal               # Harga penuh paket (fallback: package.price)
    dp_amount: Decimal           # Nominal DP (fallback: package.dp)
    
    # Pricing for Ekspatriat (Visa Only) - NEW
    visa_price: Decimal          # Harga jasa visa saja
    visa_dp: Decimal             # DP untuk visa
    
    # Terms - NEW
    terms_and_conditions: Text    # Syarat dan ketentuan per wave
    
    created_at, updated_at: DateTime
```

**Computed Properties:**
- `current_count`: Jumlah Jamaah aktif di gelombang
- `is_full`: True jika quota sudah penuh
- `display_price`: Format harga untuk display
- `display_dp`: Format DP untuk display
- `display_visa_price`: Format visa price untuk display
- `display_visa_dp`: Format visa DP untuk display
- `display_terms`: Terms atau fallback ke package terms

**Business Rules:**
- Wave number auto-increment per package
- Jamaah di-assign ke wave saat registration
- Package diambil dari wave.departure_wave.package
- Price bisa override dari package price, atau fallback ke package
- Dua flow: UMROH (bayar price) dan VISA ONLY (bayar visa_price)

**API Endpoints:**
- `GET /api/v1/departure/waves/` - List waves (Admin/Staff, pagination)
- `POST /api/v1/departure/waves/` - Create wave (Admin/Staff)
- `GET /api/v1/departure/waves/{id}/` - Detail wave (Admin/Staff)
- `PUT/PATCH /api/v1/departure/waves/{id}/` - Update wave (Admin/Staff)
- `DELETE /api/v1/departure/waves/{id}/` - Delete wave (Admin only)
- `GET /api/v1/departure/waves/by-package/?package_id=1` - Waves by package
- `GET /api/v1/departure/waves/simple/` - Simple list for dropdown

---

## 10. visa (Visa Management)

> **IMPORTANT - New Design: Individual Visa per Person**
> - Setiap applicant = 1 visa (bukan 1 visa untuk banyak orang)
> - Tidak ada "leader" concept - semua apply secara individual
> - Banyak VisaPackage bisa untuk 1 DepartureWave

**Model: VisaPackage**
```python
class VisaPackage(models.Model):
    # Relations
    departure_wave: ForeignKey(DepartureWave)  # Many-to-one (many visas per wave)
    Jamaah: ForeignKey(Jamaah, nullable)       # Link to Jamaah if registered
    
    # Personal Info
    full_name: str             # Nama lengkap sesuai paspor
    passport_number: str        # Nomor paspor
    passport_photo: ImageField  # Foto paspor
    
    # Contact (WAJIB)
    contact_phone: str          # No. WA aktif (format: 62xxxxxxxxxx)
    emergency_phone: str        # No. WA darurat (format: 62xxxxxxxxxx)
    
    # Accommodation
    accommodation_type: str      # "brn" atau "apartemen"
    saudi_address: str          # Domisili di Saudi
    departure_from: str         # Kota keberangkatan
    
    # Visa Info
    visa_number: str            # Nomor visa (diisi setelah approve)
    visa_issue_date: DateField  # Tanggal terbit visa
    visa_expiry_date: DateField # Tanggal expire visa
    
    # Pricing (fallback ke departure_wave)
    visa_price: Decimal         # Harga jasa visa
    visa_dp: Decimal            # DP untuk visa
    
    # Payment
    amount_paid: Decimal        # Jumlah yang sudah dibayar
    payment_status: str         # unpaid, partial, paid
    payment_method: str         # cash, qris_gateway, qris_manual, manual_transfer
    payment_proof: ImageField   # Bukti transfer (untuk qris_manual/transfer)
    paid_at: DateTimeField      # Tanggal pembayaran
    
    # Status
    class Status(models.TextChoices):
        PENDING = "pending", "Menunggu"
        SUBMITTED = "submitted", "Sudah Submit"
        APPROVED = "approved", "Disetujui"
        REJECTED = "rejected", "Ditolak"
    
    status: str
    submitted_at: DateTime
    approved_at: DateTime
    rejected_at: DateTime
    rejection_reason: str
    
    # Depart tracking
    is_departed: bool           # Sudah berangkat ke Saudi
    departed_at: DateTime       # Tanggal berangkat
    
    # Other
    disclaimer_confirmed: bool  # Sudah setujui syarat & ketentuan
    admin_notes: str             # Catatan admin
    
    created_by, verified_by: FK(User)
    created_at, updated_at: DateTime
```

**Model: VisaTimeline**
```python
class VisaTimeline(models.Model):
    class Type(models.TextChoices):
        INFO = "info", "Info"
        SUBMITTED = "submitted", "Submitted"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
    
    visa_package: FK(VisaPackage)
    type: str                   # info, submitted, approved, rejected
    label: str                   # Deskripsi event
    date: DateTime               # Auto-set on creation
```

**Business Rules:**
- 1 DepartureWave bisa memiliki banyak VisaPackage (1 visa = 1 orang)
- contact_phone dan emergency_phone WAJIB diisi (format: 62xxxxxxxxxx)
- passport_photo optional - bisa pakai Jamaah's photo jika Jamaah_id diberikan
- Payment flow: Apply → Pay (cash/qris) → Submit → Approve → Depart

**Payment Methods:**
| Method | proof? | amount? | Auto-Confirm? |
|--------|--------|---------|---------------|
| `cash` | ❌ | ❌ | ✅ Ya |
| `qris_gateway` | ❌ | ❌ | ❌ Via Webhook |
| `qris_manual` | ✅ WAJIB | ✅ WAJIB | ❌ Admin confirm |
| `manual_transfer` | ✅ WAJIB | ✅ WAJIB | ❌ Admin confirm |

**API Endpoints:**

*Public (No Auth):*
- `POST /api/v1/visa/packages/apply/` - Apply visa (individual)
- `GET /api/v1/visa/packages/public_list/?wave_id=227` - List visas by wave
- `GET /api/v1/visa/packages/{id}/public_detail/` - Visa detail
- `POST /api/v1/visa/packages/{id}/pay/` - Pay visa (cash/qris_gateway/qris_manual)

*Admin/Staff (Auth):*
- `GET /api/v1/visa/packages/` - List all (paginated)
- `GET /api/v1/visa/packages/{id}/` - Detail
- `PATCH /api/v1/visa/packages/{id}/` - Update
- `POST /api/v1/visa/packages/{id}/submit/` - Submit ke Imigrasi
- `POST /api/v1/visa/packages/{id}/approve/` - Approve (set visa_number, dates)
- `POST /api/v1/visa/packages/{id}/reject/` - Reject (dengan reason)
- `POST /api/v1/visa/packages/{id}/depart/` - Mark berangkat
- `POST /api/v1/visa/packages/{id}/confirm_payment/` - Confirm manual payment
- `GET /api/v1/visa/packages/{id}/timeline/` - Get timeline
- `GET /api/v1/visa/packages/{id}/export/csv/` - Export CSV (all in wave)
- `GET /api/v1/visa/packages/{id}/export/excel/` - Export Excel (all in wave)
- `GET /api/v1/visa/packages/by-wave/{wave_id}/` - List by wave

**Complete Visa Flow:**
```
1. POST /visa/packages/apply/       → Apply visa (status: pending, payment_status: unpaid)
2. POST /visa/packages/{id}/pay/      → Bayar (cash: langsung, qris_manual: tunggu admin)
3. POST /visa/packages/{id}/submit/   → Submit ke Imigrasi (status: submitted)
4. GET  /visa/packages/{id}/export/csv/ → Export untuk Imigrasi
5. POST /visa/packages/{id}/approve/  → Approve (status: approved, set visa_number)
6. POST /visa/packages/{id}/depart/   → Berangkat (is_departed: True)
```

**Apply Visa Request (POST /visa/packages/apply/):**
```json
{
    "departure_wave_id": 227,
    "full_name": "Ahmad Fauzi",
    "passport_number": "A1234567",
    "contact_phone": "6281234567890",
    "emergency_phone": "6289876543210",
    "disclaimer": true
}
```

**Pay Visa Request (POST /visa/packages/{id}/pay/):**
```json
// Cash (auto-approve)
{"payment_type": "dp", "payment_method": "cash"}

// QRIS Gateway (via webhook)
{"payment_type": "dp", "payment_method": "qris_gateway"}

// QRIS Manual (need proof + amount)
{"payment_type": "dp", "payment_method": "qris_manual", "amount": 1400000, "payment_proof": [file]}
```

**Approve Visa Request (POST /visa/packages/{id}/approve/):**
```json
{
    "visa_number": "QTR20260001",
    "visa_issue_date": "2026-06-01",
    "visa_expiry_date": "2026-08-30"
}
```


## Core Utilities (v1/core)

### Permissions

```python
class IsAdmin:
    # User dengan role="admin"

class IsStaff:
    # User dengan role="staff"

class IsAdminOrStaff:
    # User dengan role="admin" atau "staff"
```

### Middleware

**RequestLoggingMiddleware:**
- Log semua request: method, path, user, status code, duration
- Format: `GET /api/v1/paket/ | User: admin | Status: 200 | Time: 0.15s`

### Throttling

**LoginThrottle:**
- Rate: 5 request per menit untuk login endpoint
- Mencegah brute force attack

### Pagination

**StandardResultsSetPagination:**
```python
{
    "status": true,
    "message": "Get list successfully",
    "data": [...],
    "pagination": {
        "next": "url atau null",
        "previous": "url atau null",
        "count": 100,
        "num_pages": 4
    }
}
```
- Default page_size: 25
- Max page_size: 100
- Params: `?page=1&page_size=10`

### Notifications (v1/core/notifications.py)

**WhatsApp via Fonnte:**
```python
send_whatsapp(phone: str, message: str) -> bool
```
- Phone format: '628123456789' (tanpa +)
- Country code: 62 (Indonesia)

**Email via Resend:**
```python
send_email(to: str, subject: str, html: str) -> bool
```

**Notification Triggers:**
| Trigger | Action |
|---------|--------|
| `notify_registration(jamaah)` | WA + Email setelah pendaftaran berhasil |
| `notify_payment_success(payment_history)` | WA + Email setelah pembayaran sukses |
| `notify_payment_failed(payment_history)` | WA + Email setelah transfer di-reject |
| `notify_fully_paid_qr(jamaah, qr_token)` | WA QR Code setelah lunas |

### Background Tasks (Celery - v1/core/tasks.py)

Semua notification functions memiliki corresponding Celery task untuk async execution:

| Celery Task | Fungsi |
|-------------|--------|
| `notify_registration_task(jamaah_id)` | Async notification untuk registrasi |
| `notify_payment_success_task(payment_history_id)` | Async notification untuk payment sukses |
| `notify_payment_failed_task(payment_history_id)` | Async notification untuk payment gagal |
| `notify_fully_paid_qr_task(jamaah_id, qr_token)` | Async notification QR code setelah lunas |
| `send_whatsapp_task(phone, message)` | Async kirim WA |
| `send_email_task(to, subject, html)` | Async kirim Email |

**Run Celery Worker:**
```bash
celery -A config worker --loglevel=info --pool solo
```

**Run Celery Beat (scheduled tasks):**
```bash
celery -A config beat --loglevel=info
```

---

## Business Logic Flow

### 1. Jamaah Registration Flow (2-Step)

#### Step 1: Register Jamaah
```
POST /api/v1/jamaah/
Body: package, ktp_number, full_name, gender, phone, email, domicile,
      profession_saudi, passport_photo, passport_number, indonesia_address,
      emergency_contact_indonesia, payment_type (dp/full)

Flow:
1. Validasi:
   - KTP 16 digit
   - KTP unique per paket
   - Kuota paket belum penuh
   - Paket masih aktif
   
2. Cari bus tersedia di paket:
   - Jika ada bus dengan tempat -> assign
   - Jika semua bus penuh -> error "KUOTA_HABIS"
   
3. Auto-assign seat number

4. Generate invoice: INV-YYYYMMDD-XXXXXX
   - total_amount = harga paket
   - remaining_amount = harga paket (belum bayar)
   - status = "pending"

5. Return: Jamaah data + Invoice + payment_options (list 3 metode)
```

#### Step 2: Select Payment Method
```
POST /api/v1/jamaah/payment/select/
Body: invoice_number, payment_method, payment_type

Payment Methods:
1. payment_gateway → QRIS (≤10jt) atau VA (>10jt) via Midtrans
2. cash → Instruksi bayar di kantor
3. manual_transfer → Info rekening + upload bukti
```

### 2. QRIS Payment Flow (Midtrans)

```
1. Jamaah/Frontend call POST /api/v1/payment/qris/create/
   Body: {"invoice_id": 1, "payment_type": "dp" | "full"}

2. System validasi:
   - Invoice tidak cancelled/refunded/fully_paid
   - payment_type = "dp" harus ada dp_amount
   
3. Create PaymentHistory (status = "pending")

4. Call Midtrans API: Snap/Core API for QRIS
   - payment_type: qris
   - transaction_details: order_id, gross_amount
   
5. Save Midtrans response:
   - gateway_transaction_id
   - gateway_qr_string (QR string)
   - reference (order_id)
   
6. Return QR string ke frontend untuk generate QR image

7. User scan QR dengan mobile banking

8. Midtrans webhook POST /api/v1/payment/paymentgateway/webhook/
   - payment_type in body determines handler (qris/bank_transfer)
   - No auth token - signature verification via settings
   
9. Webhook handler:
   - Check transaction_status: settlement/capture = success
   - Update PaymentHistory status = "success"
   - Update Invoice:
     - Jika dp: status = "dp_paid", remaining = total - dp
     - Jika full: status = "fully_paid", remaining = 0
       + Generate qr_token untuk Jamaah
   - Trigger notification

10. Client poll GET /api/v1/payment/paymentgateway/status/{ph_id}/ untuk status
```

### 2b. Virtual Account Payment Flow (Midtrans)

```
1. Admin/Frontend call POST /api/v1/payment/va/create/
   Body: {"invoice_id": 1, "payment_type": "dp", "bank_code": "bca"}

2. System validasi: (sama seperti QRIS)

3. Create PaymentHistory (status = "pending")

4. Call Midtrans API: Core API for VA
   - payment_type: bank_transfer
   - channel_properties: bank (bca/bni/bri/mandiri/permata/cimb)
   
5. Save Midtrans response:
   - gateway_transaction_id
   - reference (order_id)
   - va_number in note field

6. Return VA number ke frontend

7. Customer transfer ke VA number

8. Midtrans webhook POST /api/v1/payment/paymentgateway/webhook/ (unified handler)
   - payment_type = bank_transfer
   - va_numbers array in body

9. Webhook handler (same as QRIS):
   - settlement/capture = success
   - expire/cancel/deny = failed/expired
```

### 3. Bank Transfer Flow

```
1. Jamaah/Staff upload bukti transfer:
   POST /api/v1/payment/bank-transfer/upload/
   Content-Type: multipart/form-data
   Fields: invoice_id, payment_type, transfer_proof, note

2. Create PaymentHistory (status = "pending")

3. Admin verify/reject:
   POST /api/v1/payment/bank-transfer/{ph_id}/verify/
   Body: {"action": "approve" | "reject", "note": "..."}

4. Jika approve:
   - Update PaymentHistory status = "success"
   - verified_at = now()
   - Update Invoice (sama seperti QRIS)
   - Generate qr_token jika fully_paid
   - Trigger notification

5. Jika reject:
   - Update PaymentHistory status = "failed"
   - Trigger notify_payment_failed()
```

### 4. Check-in Flow

```
1. Jamaah scan QR saat keberangkatan

2. Frontend call POST /api/v1/jamaah/check-in/
   Body: {"qr_token": "..."}

3. System validasi:
   - QR token valid
   - Jamaah belum check-in
   - Invoice status = "fully_paid"

4. Update Jamaah:
   - is_checked_in = True
   - check_in_time = now()

5. Return success dengan data Jamaah
```

### 5. Bus Cancellation Flow

```
1. Admin call PATCH /api/v1/bus/{id}/cancel/
2. System cancel semua invoice jamaah aktif di bus ini
3. System set bus.status = "cancelled"
4. Return response dengan jumlah jamaah yang di-cancel
```

### 6. Jamaah Transfer Flow

```
1. Admin call PATCH /api/v1/jamaah/{id}/pindah-keberangkatan/
   Body: {"package": 3}

2. Validasi:
   - Invoice tidak fully_paid
   - Invoice tidak cancelled
   
3. System cari bus + seat tersedia di paket tujuan

4. Update Jamaah:
   - package = paket baru
   - bus = bus baru
   - seat_number = seat baru

5. Update Invoice (smart recalculation):
   - sudah_dibayar = total_amount - remaining_amount
   - total_amount = harga paket baru
   - remaining_amount = max(0, harga baru - sudah_dibayar)
   - Recalculate status berdasarkan sudah_dibayar
```

---

## Authentication & Authorization

### JWT Configuration

```python
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(days=1),  # 1 day
    "AUTH_HEADER_TYPES": ("Bearer",),
}
```

### Login Response (POST /api/v1/accounts/login/)
```json
{
    "access": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "token_type": "Bearer",
    "expires_in": 86400
}
```
- Only access token (no refresh token)
- Access token expires in 1 day

### Public Endpoints (No Auth)
- `GET /api/v1/paket/` - List paket
- `GET /api/v1/paket/{id}/` - Detail paket
- `POST /api/v1/jamaah/` - Register jamaah
- `POST /api/v1/accounts/login/` - Login (returns only access token, 1 day expiry)
- `POST /api/v1/jamaah/check-in/` - Check-in via QR
- `POST /api/v1/payment/paymentgateway/webhook/` - Midtrans webhook callback
- `POST /api/v1/payment/bank-transfer/upload/` - Upload bukti transfer
- `GET /api/v1/payment/bank-accounts/` - List norek company
- `GET /api/v1/payment/bank-accounts/{id}/` - Detail norek
- `POST /api/v1/payment/qris-manual/` - Generate QRIS manual
- `GET /api/v1/payment/methods/` - List payment methods (payment gateway, manual transfer, cash)
- `POST /api/v1/payment/qris-manual/upload-proof/` - Upload bukti QRIS manual
- `GET /api/v1/jamaah/departed-list/` - List departed jamaa with visa countdown
- `GET /api/v1/jamaah/all-with-visa/` - List all jamaa with visa info

### Admin Only
- Delete staff
- Delete paket
- Cancel invoice
- Cancel bus
- Input refund
- Verify bank transfer
- All staff management

### Admin/Staff
- CRUD paket
- CRUD bus
- CRUD Jamaah (except delete for staff)
- View invoice
- Set invoice due_date
- Bulk update Jamaah (bus, is_checked_in, status, passport, visa)
- Export CSV & Excel
- Broadcast WhatsApp
- View payment history
- QRIS status check
- Refund & Reschedule management (create, update decision/status, export)
- Cash payment input

---

## Environment Variables

```
SECRET_KEY=<django-secret-key>
DEBUG=True/False
DB_NAME=<database-name>
DB_USER=<database-user>
DB_PASSWORD=<database-password>
DB_HOST=<database-host>
DB_PORT=<database-port>

# Midtrans
MIDTRANS_SERVER_KEY=<midtrans-server-key>
MIDTRANS_CLIENT_KEY=<midtrans-client-key>
MIDTRANS_IS_SANITIZED=true
MIDTRANS_EXPIRY_DURATION=60

# Fonnte (WhatsApp)
FONNTE_TOKEN=<fonnte-api-token>

# Resend (Email)
RESEND_API_KEY=<resend-api-key>
RESEND_FROM_EMAIL=your@domain.com

# Company
COMPANY_NAME=Exit to Qatar
COMPANY_WA_NUMBER=6282339543018

# Celery
REDIS_URL=<redis-url>
```

---

## Rate Limiting

| Endpoint | Rate |
|----------|------|
| Login | 5/minute |
| Registration (Jamaah) | 5/minute |
| Authenticated User | 200/minute |
| Anonymous | 30/minute |

---

## Database Schema Summary

```
User (accounts)
├── id, username, email, password, role, is_active

TravelPackage (paket)
├── id, name, group, description, price, dp, departure_date
├── quota, max_bus, terms_and_conditions, whatsapp_group
├── is_active, created_by (FK User)

Bus (bus)
├── id, package (FK TravelPackage), bus_number, capacity
├── whatsapp_group, status
├── unique_together: [package, bus_number]

DepartureWave (departure) - NEW
├── id, package (FK TravelPackage), wave_number
├── wave_name, departure_date, quota
├── is_active, created_at, updated_at
├── unique_together: [package, wave_number]

CompanyBankAccount (invoice)
├── id, bank_name, custom_bank_name, account_number, account_holder_name
├── is_active, is_default, notes

Jamaah (form)
├── id, package (FK TravelPackage, nullable), departure_wave (FK DepartureWave, nullable) - NEW
├── bus (FK Bus, nullable)
├── full_name, ktp_number, phone, email
├── gender, passport_number, indonesia_address (required fields)
├── place_of_birth, date_of_birth (birth info)
├── passport_issue_date, passport_expiry_date, place_of_issue (passport info)
├── domicile, profession_saudi, passport_photo (upload_to='image/passport/{ktp_number}_{uuid}.{ext}')
├── ktp_photo (upload_to='image/ktp/{ktp_number}_{uuid}.{ext}')
├── status, passport_status, visa_status
├── seat_number, qr_token, is_checked_in, check_in_time
├── departure_date, visa_expiry_date
├── is_deleted, deleted_at, deleted_by (soft delete)
├── unique_together: [package, ktp_number]

VisaPackage (visa) - NEW
├── id, departure_wave (OneToOne DepartureWave)
├── visa_date, leader_name, leader_phone, leader_emergency_phone
├── accommodation_type (brn/apartemen)
├── saudi_address, departure_from, leader_passport_photo
├── status (pending/submitted/approved/rejected)
├── submitted_at, approved_at, rejected_at, rejection_reason
├── disclaimer_confirmed, admin_notes
├── created_by (FK User), verified_by (FK User)
├── created_at, updated_at

VisaJamaah (visa) - NEW
├── id, visa_package (FK VisaPackage)
├── jamaa (FK Jamaah, nullable) - bisa untuk non-Jamaah
├── full_name, passport_number, passport_photo
├── is_included, created_at, updated_at

VisaTimeline (visa) - NEW
├── id, visa_package (FK VisaPackage)
├── type (info/submitted/approved/rejected)
├── label, date

Invoice (invoice)
├── id, invoice_number (unique)
├── jamaah (OneToOne Jamaah)
├── total_amount, dp_amount, remaining_amount
├── status, due_date, qr_code (deprecated)

PaymentHistory (invoice)
├── id, invoice (FK Invoice)
├── amount, payment_type, payment_method
├── status, reference, note
├── gateway_transaction_id, gateway_qr_string
├── transfer_proof (upload_to='payment/transfer_proof/'), verified_at

RefundCase (refund)
├── id (UUID)
├── invoice (FK Invoice)
├── jamaah (FK Jamaah)
├── package (FK TravelPackage)
├── status (pending_contact, waiting_decision, pending_process, completed, cancelled)
├── decision (undecided, refund, reschedule)
├── reason, admin_notes, refund_amount
├── new_package (FK TravelPackage, nullable)
├── created_at, updated_at

RefundTimelineItem (refund)
├── id (UUID)
├── refund_case (FK RefundCase)
├── type (info, contact, decision, process, done)
├── label, date

ActivityLog (reports)
├── id (UUID)
├── type (revenue, finance, jamaa, ops, system)
├── message, user, reference_id, reference_type
├── metadata (JSONField)
├── created_at
```

---

## Notes for Agent Development

### 1. Invoice Auto-Generation
Invoice dibuat otomatis saat Jamaah register, tidak bisa dibuat manual.

### 2. Bus Selection & Auto-Assignment
- Saat register: Jamaah bisa pilih bus dengan `bus_number_input` atau auto-assign
- Saat pindah paket: Jamaah bisa pilih bus dengan `bus_number` atau auto-assign
- Validasi: bus harus ada di paket, status active, dan tidak penuh

### 3. Seat Auto-Assignment
Sistem auto-assign seat_number saat pendaftaran dan saat pindah paket.

### 4. Price Sync
Ketika Jamaah pindah paket, harga di Invoice di-update dengan smart recalculation (mengurangi sisa pembayaran).

### 5. QR Token Generation
QR token untuk check-in dibuat otomatis SAAT invoice status = "fully_paid" (bisa dari QRIS atau bank transfer approval).

### 6. Soft Delete
Sistem menggunakan soft delete untuk Jamaah:
- DELETE /api/v1/jamaah/{id}/ → set is_deleted=True, deleted_at=now(), deleted_by=user
- GET /api/v1/jamaah/ → excludes soft-deleted records
- GET /api/v1/jamaah/trash/ → list soft-deleted records
- PATCH /api/v1/jamaah/{id}/restore/ → restore soft-deleted record

### 7. Departed List & Visa Tracking
Untuk front page website yang menampilkan daftar Jamaah yang sudah berangkat:
- GET /api/v1/jamaah/departed-list/ → List departed Jamaah (Public, filter: package_id, invoice_status)
- GET /api/v1/jamaah/all-with-visa/ → List all Jamaah with visa info (Public, filter: package_id, status, invoice_status)

Query params:
- `package_id` - Filter by package ID
- `invoice_status` - Filter by invoice status (pending, dp_paid, fully_paid, cancelled, refunded)
- `status` - Filter by Jamaah status (for all-with-visa only)

Saat mark departed (PATCH /api/v1/jamaah/{id}/depart/):
- status = 'departed'
- departure_date = today (atau custom date)
- visa_expiry_date = departure_date + visa_days (default 90, bisa custom)
- visa_days_remaining = property yang dihitung otomatis

Body (optional):
```json
{
    "departure_date": "2026-05-25",
    "visa_days": 30
}
```

### 7. Image Upload
- Passport photo di-upload ke `media/image/passport/`
- KTP photo di-upload ke `media/image/ktp/`
- Pastikan folder exists dan writeable
- Media files served di development mode (DEBUG=True)

### 8. Decimal Precision
Semua harga menggunakan DecimalField dengan max_digits=15, decimal_places=2.

### 9. Timezone
Semua datetime menggunakan UTC (USE_TZ=True).

### 10. Midtrans Payment
- QR expiry default: 60 menit (configurable via MIDTRANS_EXPIRY_DURATION)
- Unified webhook URL handles QRIS, Virtual Account, and bank transfer
- Webhook signature verification via settings

### 11. Notifications
- WhatsApp via Fonnte (phone format: 628123456789)
- Email via Resend
- Notification errors di-log tapi tidak blocking main flow
- Notifications dijalankan via Celery background tasks (async)

### 12. Pagination Response Format
```json
{
    "status": true,
    "message": "Get list successfully",
    "data": [...],
    "pagination": {
        "next": "http://api/v1/jamaah/?page=2",
        "previous": null,
        "count": 100,
        "num_pages": 4
    }
}
```

### 13. Bulk Update
PATCH /api/v1/jamaah/bulk-update/ menerima array of objects:
```json
[
    {"id": 1, "bus": 2},
    {"id": 2, "is_checked_in": true}
]
```
- Hanya field `bus` dan `is_checked_in` yang bisa di-bulk update
- Setiap update bus akan auto-assign seat baru

PATCH /api/v1/jamaah/bulk-update-status/ untuk bulk update passport info:
```json
{
    "ids": [1, 2, 3],
    "status": "active",
    "passport_status": "submitted",
    "passport_issue_date": "2026-01-15",
    "passport_expiry_date": "2031-01-15",
    "place_of_issue": "Jakarta"
}
```

### 14. CSV/Excel Export
- GET /api/v1/jamaah/export-csv/ return CSV file.
- GET /api/v1/jamaah/export-excel/ return XLSX file.
Columns: ID, Nama, No. KTP, No. Telp, Paket, Tgl Keberangkatan, Nomor Bus, Nomor Kursi, Status, Status Passport, Status Visa, Status Pembayaran, Check In

### 15. Visa Export
- GET /api/v1/jamaah/visa-export-csv/ return Visa data CSV file.
- GET /api/v1/jamaah/visa-export-excel/ return Visa data XLSX file.
Columns: No., Sex, Name, Age, Passport No, Issue Date, Expiry Date, Place of Issue, Place of Birth, Date of Birth

### 15. WhatsApp Broadcast
POST /api/v1/jamaah/broadcast-whatsapp/
Payload:
```json
{
    "ids": [1, 2, 3],
    "message": "Halo {{name}}, paket anda adalah {{package}}."
}
```
- Mendukung placeholder `{{name}}` dan `{{package}}`.
- Pengiriman dilakukan secara async via Celery.

### 16. Refund & Reschedule Management
- Refund case dibuat dari invoice yang sudah ada
- Jamaah yang switch/pindah paket akan memiliki status `SWITCHED`
- Decision `reschedule` membutuhkan `new_package_id`
- Decision `refund` + status `completed` -> notify finance via WhatsApp
- Decision `reschedule` + status `completed` -> switch Jamaah ke paket baru, adjust invoice
- Timeline events dibuat otomatis setiap kali status berubah
- GET /api/v1/admin/refunds/export/ untuk export CSV/Excel

### 17. Seed Data Commands
Single command untuk seeding semua data testing (full flow):
```bash
python manage.py seed_all [--packages 3] [--buses-per-package 2] [--jamaah-per-package 5] [--refunds 3] [--paid]
```
**Full Flow yang di-seed:**
1. Admin user (admin / admin123)
2. Packages (default 3 paket umroh)
3. Buses (default 2 per package)
4. Jamaah + Invoices (default 5 per package)
5. PaymentHistory (payment distribution based on --paid flag)
6. Refund Cases (default 3)
7. Activity Logs (20 entries)

**Data Distribution per Jamaah:**
- Payment status: 30% fully_paid, 40% dp_paid, 30% pending (or 50/40/10 with --paid)
- Passport status: random (pending, submitted, approved, rejected)
- Check-in: 50% of fully_paid Jamaah get checked-in status
- QR token: generated for fully_paid Jamaah

**Options:**
- `--packages N` - Jumlah paket (default: 3)
- `--buses-per-package N` - Bus per paket (default: 2)
- `--jamaah-per-package N` - Jamaah per paket (default: 5)
- `--refunds N` - Jumlah refund cases (default: 3)
- `--paid` - Shift payment distribution toward more paid (50% fully_paid, 40% dp_paid, 10% pending)

**Usage:**
```bash
# Default seeding
python manage.py seed_all

# Custom options
python manage.py seed_all --packages 5 --jamaah-per-package 10 --paid
```

### 18. Manual Payment System (Backup/Gateway Down)

Ketika Midtrans unavailable atau customer prefers manual transfer:

**Flow Manual Transfer:**
```
1. Jamaah register → dapat payment_info dengan norek BRI
2. Jamaah transfer ke norek tersebut
3. Jamaah upload bukti transfer: POST /api/v1/payment/bank-transfer/upload/
4. Admin verify: POST /api/v1/payment/bank-transfer/{ph_id}/verify/
```

**Flow Manual QRIS:**
```
1. Jamaah generate QRIS: POST /api/v1/payment/qris-manual/
2. Jamaah scan QR dengan mobile banking
3. Jamaah upload bukti: POST /api/v1/payment/qris-manual/upload-proof/
4. Admin verify: POST /api/v1/payment/bank-transfer/{ph_id}/verify/
```

**Generic Payment Proof Upload (QRIS & Bank Transfer):**
```
POST /api/v1/payment/upload-proof/
Fields: invoice_number, payment_type, payment_method, photo, amount (optional), nama (optional), bank_name (optional)
```

**Minimum Payment Validation:**
- Custom amount (tanpa invoice): Minimum Rp 10.000
- DP payment: Minimum = dp_amount paket yang dipilih
- Full payment: Minimum = total_amount paket yang dipilih

**Company Bank Account Management:**
- Admin tambah norek di Django Admin → Invoice → Company Bank Accounts
- Norek ditampilkan saat Jamaah register (payment_info)
- Bisa multiple norek dengan salah satu sebagai default
- Jika bank_name = "other", gunakan custom_bank_name untuk nama bank

**Cash Payment (Admin only):**
```
POST /api/v1/payment/cash/
Body: { "invoice_id": 1, "payment_type": "dp" | "full", "amount": 5000000, "note": "Bayar cash di kantor" }
```
- Admin input pembayaran cash yang dilakukan customer di kantor
- Payment langsung di-mark sebagai success dan invoice di-update
- QR token di-generate jika invoice menjadi fully_paid

**Payment Methods untuk Front End:**
```
GET /api/v1/payment/methods/
```
Returns list of 3 payment options untuk render menu di front end:
1. **Payment Gateway** - QRIS / Virtual Account via Midtrans
2. **Manual Transfer** - Transfer ke rekening, upload bukti
3. **Cash** - Bayar cash di kantor

**Payment Summary per Package:**
```
GET /api/v1/jamaah/payment-summary/
GET /api/v1/jamaah/payment-summary/?package_id=1
```
Returns ringkasan pembayaran per paket (count dan total amount per status invoice).

---

## 19. Two Service Flows (UMROH vs VISA ONLY)

Sistem mendukung dua alur service yang berbeda:

### Flow 1: UMROH (Jamaah) - RECOMMENDED (2-Step)
```
Step 1: Register → Invoice
Step 2: Select Payment → Bayar
```

**API (2-Step):**
1. GET /api/v1/paket/ → List paket
2. POST /api/v1/jamaah/ → Register Jamaah (dapat invoice_number)
3. POST /api/v1/jamaah/payment/select/ → Pilih payment method:
   - `payment_gateway` → QRIS/VA via Midtrans
   - `cash` → Bayar di kantor
   - `manual_transfer` → Transfer + upload bukti

**Legacy 4-Step (still available):**
1. POST /api/v1/jamaah/register-step1/ → Upload passport + Generate QRIS
2. POST /api/v1/payment/paymentgateway/webhook/ → Simulasi bayaran
3. POST /api/v1/jamaah/register-step2/ → Complete data + Upload bukti
4. Admin approve → Jamaah registered

### Flow 2: VISA ONLY (Ekspatriat)
```
Paket → DepartureWave → Apply Visa → Tunggu Approve Imigrasi
```
- Ekspatriat bayar visa_price (lebih murah dari paket umroh)
- Tidak dapat paket travel, hanya jasa pengurusan visa
- Approval: Admin + Imigrasi manual

**API:**
1. GET /api/v1/departure/waves/ → List gelombang + visa_price
2. POST /api/v1/visa/apply/ → Apply visa (Public)
3. POST /api/v1/visa/packages/{id}/submit/ → Submit ke Imigrasi (Admin)
4. POST /api/v1/visa/packages/{id}/approve/ → Approve/Reject (Admin)

### Perbandingan:

| Aspek | UMROH (Jamaah) | VISA ONLY (Ekspatriat) |
|-------|----------------|------------------------|
| **Public Form** | `/jamaah/` (2-step) | `/visa/apply/` |
| **Payment** | payment_gateway / cash / manual_transfer | Tidak (atau DP dulu) |
| **Approval** | Sistem (auto lunas via webhook) | Admin + Imigrasi |
| **Output** | QR Token (check-in) | Status Approved |
| **Price** | `price` (Rp 25jt+) | `visa_price` (Rp 2-5jt) |

### 3 Metode Pembayaran:

| Method | Description | After Payment |
|--------|-------------|--------------|
| `payment_gateway` | QRIS (≤10jt) atau VA (>10jt) via Midtrans | Auto-confirm via webhook |
| `cash` | Bayar cash di kantor | Admin input manually |
| `manual_transfer` | Transfer ke rekening company | Admin verify bukti |

### Webhook URL (PENTING):
```
https://domain.com/api/v1/payment/paymentgateway/webhook/
```
BUKAN `/payment/qris/webhook/`

### Relasi Data:

```
TravelPackage (PAKET)
├── 1 : MANY → DepartureWave (GELOMBANG)
│   ├── price, dp_amount → untuk Jamaah
│   ├── visa_price, visa_dp → untuk Ekspatriat
│   ├── departure_time, destination → info keberangkatan
│   └── terms_and_conditions → syarat per wave
│
└── 1 : 1 → VisaPackage (VISA)
    └── 1 : MANY → VisaJamaah (ANGGOTA VISA)

Jamaah
└── FK → DepartureWave → Package (otomatis dari wave)
```

### Seed Commands:

```bash
# Reset visa data
python manage.py reset_visa_data

# Seed departure waves + visa
python manage.py seed_visa [--waves-per-package 2] [--jamaah-per-wave 25]
```


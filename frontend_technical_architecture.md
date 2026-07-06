# Frontend Technical Architecture & Configuration - Exit to Qatar

Dokumen ini menjelaskan spesifikasi teknis arsitektur kode frontend, konfigurasi global, manajemen state, perutean (routing), dan interaksi API pada aplikasi **Exit to Qatar**.

---

## 🛠️ Technology Stack & Environment
- **Framework & Libraries:** React (TypeScript), Vite (Build tool), React Router DOM (Routing).
- **Styling:** Vanilla CSS & TailwindCSS.
- **State Management:** Zustand (reaktif store).
- **HTTP Client:** Axios (untuk interaksi REST API).
- **Package Manager:** `pnpm` / `npm` / `yarn`.

---

## 📂 Project Directory Structure (Frontend)
```
src/
├── app/
│   ├── pages.ts              # Code-splitting (lazy loading imports)
│   └── router.tsx            # Pendaftaran seluruh route guest & admin
├── components/
│   ├── ui/                   # Komponen UI primitif (buttons, dialog, dll)
│   ├── MyForm.tsx            # Form generator dinamis berbasis JSON config
│   ├── MyTable.tsx           # Komponen tabel generik dengan sorting & select
│   ├── MyPagination.tsx      # Komponen navigasi pagination list data
│   └── PackageSearchCombobox.tsx # Search bar paket & gelombang reaktif
├── layouts/
│   ├── AdminLayout.tsx       # Shell utama panel admin
│   └── AdminSidebar.tsx      # Sidebar menu navigasi admin/staff
├── pages/
│   ├── admin/                # Seluruh view modul admin & staff
│   │   └── sections/         # Sub-modul (customers, visa, bus, payments, dll)
│   ├── guest/                # Seluruh view modul tamu (public pages)
│   └── error/                # Fallback pages (404, dll)
├── services/
│   └── axios.ts              # Konfigurasi Axios instance & interceptors
├── stores/                   # Zustand stores untuk global state
└── utils/                    # Helper functions (debounce, token decoder, dll)
```

---

## 🔗 HTTP Client Configuration (`src/services/axios.ts`)
Aplikasi menggunakan Axios client instance dengan dua konfigurasi ekspor utama:
1. **`publicApi`**: Digunakan untuk request publik tanpa membutuhkan token otorisasi.
2. **`api` (default export)**: Digunakan untuk request privat yang membutuhkan autentikasi JWT.

### Fitur Interceptor Utama:
- **JWT Authorization Injector:** Otomatis mengambil `accessToken` dari Zustand store (atau memulihkan dari `localStorage`) dan menyisipkannya ke header `Authorization: Bearer <token>`.
- **Token Expiration Auto-cleanup:** Melakukan decoding payload JWT token secara local. Jika mendeteksi token telah kedaluwarsa (`exp` time < waktu saat ini), token otomatis dihapus dari storage dan state dibersihkan untuk memicu pengalihan paksa ke login page.
- **Automatic Content-Type for Multipart Forms:** Jika payload data yang dikirim bertipe `FormData` (misalnya saat upload foto KTP/Paspor), interceptor akan menghapus header `Content-Type` manual agar browser dapat menyisipkan `boundary` multipart yang benar secara otomatis.
- **HTTP 429 Rate Limiter Handler:** Menangkap error respon rate limiting (status 429) dan menampilkan pesan toast peringatan global kepada pengguna secara otomatis.

---

## 🧠 State Management (Zustand Stores)
Status aplikasi dikelola secara terpusat di direktori `src/stores/`. Berikut detail store utama:

| Store File | Tanggung Jawab / State Utama |
| :--- | :--- |
| **`authStore.ts`** | Mengelola session login (`accessToken`), role (`admin` / `staff`), penanganan error autentikasi, serta fungsi log-in/log-out. |
| **`customerStore.ts`** | Mengelola state jamaah (loading, listing data, paginasi, CRUD, bulk updates). |
| **`serviceStore.ts` / `usePaketStore.ts`** | Menyimpan katalog paket keberangkatan (`services`), penanganan ketersediaan kuota, pencarian, dan countdown. |
| **`paymentStore.ts`** | Sinkronisasi riwayat transaksi, verifikasi manual, payload pembayaran QRIS/VA, & manajemen data rekening perusahaan. |
| **`busStore.ts`** | Mengelola alokasi bus per paket, load kursi terisi (`current_count`), and status bus (active/cancelled). |
| **`invoiceStore.ts`** | Manajemen status tagihan (`pending`, `dp_paid`, `fully_paid`, dll) serta kalkulasi saldo sisa tagihan. |
| **`waveStore.ts`** | Mengelola gelombang (waves) keberangkatan sebagai grouping di atas travel package. |

---

## 🗺️ Router & Route Guard (`src/app/router.tsx`)
Menggunakan **React Router DOM** dengan wrapping `<Suspense>` untuk mendukung *lazy loading* seluruh halaman guna meningkatkan performa pemuatan awal (initial bundle size reduction).

### Pengelompokan Route Utama:
* **Guest Routes (Public):**
  - `/` -> HomePage
  - `/jadwal-bus` -> Jadwal & manifest bus/layanan
  - `/infoterkini` -> Katalog destinasi wisata Qatar
  - `/calculator` -> Kalkulator masa aktif visa & countdown keberangkatan
  - `/kontak` -> Halaman bantuan & simulasi AI Bot
  - `/register` -> Form pendaftaran Full Package
  - `/daftar-visa` -> Form pendaftaran Visa Only (Strictly No-DP)
  - `/invoice-detail` & `/payment-status` -> Invoice review & polling transaksi
  - `/check-in` -> Boarding pass E-Ticket (QR code scanner)
* **Admin Routes (Private - `/admin/` namespace):**
  - `/admin/login` -> Autentikasi portal admin
  - `/admin/dashboard` -> Ringkasan KPI dan grafik pendapatan
  - `/admin/customers` -> Curated customer lists (Tab Paket vs Tab Visa Only)
  - `/admin/visas` -> Manajemen masa aktif visa & export manifest paspor
  - `/admin/invoices` & `/admin/payments` -> Keuangan, audit tagihan, & cash entries
  - `/admin/refunds` -> Peninjauan pengajuan pembatalan & reschedule
  - `/admin/buses` -> Distribusi kuota bus
  - `/admin/bank-accounts` -> Rekening bank perusahaan

---

## 🎨 Shared & Utility Components

### 1. Dinamis Form Builder (`src/components/MyForm.tsx`)
Komponen form dinamis yang di-render berdasarkan konfigurasi array JSON (`FormFieldConfig[]`).
- **Tipe Field yang Didukung:** `text`, `email`, `number`, `password`, `textarea`, `select` (searchable select dropdown), `file` (image upload), `date`, `richtext` (RichText HTML Editor), `boolean` (toggle), `currency` (Rp formatting), dan `"custom-package-search"` (integrasi PackageSearchCombobox).
- **Validasi Reaktif:** Menyediakan parser custom validation function (`validate?: (value, allValues) => string | null`) di tingkat field. Validasi terpicu secara interaktif saat input kehilangan fokus (`onBlur`) atau saat pengiriman data dilakukan.

### 2. Package Search Combobox (`src/components/PackageSearchCombobox.tsx`)
Pencarian paket terpadu dengan micro-animation interaktif.
- **Debounced Fetch:** Menerapkan fungsi `debounce` (~300ms) saat mengetik kata kunci pencarian paket untuk meminimalisasi beban API query ke endpoint `/api/v1/paket/`.
- **Filtering Kontekstual:** Menerima properti `serviceType` (`"full_package"` / `"visa_only"`) untuk menyaring daftar paket secara client-side, menjamin user hanya dapat memilih paket yang kompatibel dengan jenis layanannya.
- **Seat Allocation & Quota Check:** Menghitung sisa kursi yang tersedia secara reaktif (`quota - total_count_bus`).

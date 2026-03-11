# 🇶🇦 Exit to Qatar — Frontend Web App

> Platform pendaftaran paket relokasi ke Qatar yang modern, cepat, dan mudah digunakan.

![React](https://img.shields.io/badge/React-18.x-61DAFB?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)
![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?style=flat-square&logo=vite)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---

## 📖 Tentang Proyek

**Exit to Qatar** adalah aplikasi web yang memudahkan calon peserta untuk:

- Menjelajahi berbagai **paket relokasi** ke Qatar secara transparan
- **Mendaftar paket** dengan alur yang sederhana dan terarah
- Mendapatkan informasi lengkap sebelum mengambil keputusan

Dibangun dengan React + TypeScript untuk pengalaman pengguna yang responsif dan performa tinggi.

---

## 🚀 Fitur Utama

- 🗂️ **Katalog Paket** — Tampilkan semua paket tersedia dengan detail lengkap (harga, fasilitas, durasi)
- 📋 **Form Pendaftaran** — Multi-step form yang intuitif untuk proses daftar paket
- 🔍 **Filter & Pencarian** — Cari dan saring paket berdasarkan kategori, harga, atau fasilitas
- 📱 **Responsive Design** — Tampilan optimal di desktop, tablet, dan mobile
- ⚡ **Fast & Lightweight** — Dioptimalkan dengan Vite untuk loading yang cepat

---

## 🛠️ Tech Stack

| Teknologi                                     | Versi | Kegunaan                |
| --------------------------------------------- | ----- | ----------------------- |
| [React](https://react.dev/)                   | 18.x  | UI Framework            |
| [TypeScript](https://www.typescriptlang.org/) | 5.x   | Type Safety             |
| [Vite](https://vitejs.dev/)                   | 5.x   | Build Tool & Dev Server |
| [React Router](https://reactrouter.com/)      | 6.x   | Client-side Routing     |
| [Tailwind CSS](https://tailwindcss.com/)      | 3.x   | Styling                 |
| [Axios](https://axios-http.com/)              | —     | HTTP Client             |
| [Zustand](https://zustand-demo.pmnd.rs/)      | 4.x   | State Management        |

---

## 📁 Struktur Proyek

```
FE-EXIT-TO-QATAR/
├── public/                 # Aset statis (favicon, gambar publik)
├── src/
│   ├── app/                # Konfigurasi aplikasi (router, providers)
│   ├── assets/             # Gambar, ikon, font
│   ├── components/         # Komponen UI yang reusable
│   ├── layouts/            # Layout wrapper (MainLayout, AuthLayout, dll)
│   ├── pages/              # Halaman utama aplikasi
│   ├── services/           # API calls & HTTP client
│   ├── stores/             # State management dengan Zustand
│   ├── uiits/              # Helper functions & utilities
│   ├── index.css           # Global styles
│   └── main.tsx            # Entry point aplikasi
├── .gitignore
├── eslint.config.js        # Konfigurasi ESLint
├── index.html              # HTML template
├── package.json
├── pnpm-lock.yaml
├── README.md
├── tsconfig.app.json       # TS config untuk aplikasi
├── tsconfig.json           # TS config utama
├── tsconfig.node.json      # TS config untuk Node (Vite config)
└── vite.config.ts          # Konfigurasi Vite
```

---

## ⚙️ Cara Menjalankan Proyek

### Prasyarat

Pastikan sudah terinstal:

- [Node.js](https://nodejs.org/) versi **18+**
- [pnpm](https://pnpm.io/) — package manager yang digunakan proyek ini

```bash
# Install pnpm jika belum ada
npm install -g pnpm
```

### Instalasi

```bash
# 1. Clone repositori
git clone https://github.com/username/fe-exit-to-qatar.git
cd fe-exit-to-qatar

# 2. Install dependensi
pnpm install

# 3. Jalankan development server
pnpm dev
```

Aplikasi akan berjalan di `http://localhost:5173`

---

## 📜 Scripts

| Command           | Keterangan                  |
| ----------------- | --------------------------- |
| `pnpm dev`        | Jalankan development server |
| `pnpm build`      | Build untuk production      |
| `pnpm preview`    | Preview hasil build         |
| `pnpm lint`       | Cek kode dengan ESLint      |
| `pnpm type-check` | Cek TypeScript tanpa build  |

---

<p align="center">Made with ❤️ for a better journey to Qatar 🇶🇦</p>

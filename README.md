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

---

## 📁 Struktur Proyek

```
exit-to-qatar/
├── public/                 # Aset statis (favicon, gambar)
├── src/
│   ├── assets/             # Gambar, ikon, font
│   ├── components/         # Komponen UI yang reusable
│   │   ├── common/         # Button, Card, Modal, dll
│   │   ├── layout/         # Header, Footer, Navbar
│   │   └── packages/       # Komponen khusus paket
│   ├── pages/              # Halaman utama aplikasi
│   │   ├── Home.tsx
│   │   ├── Packages.tsx    # Daftar semua paket
│   │   ├── PackageDetail.tsx
│   │   └── Register.tsx    # Form pendaftaran
│   ├── hooks/              # Custom React hooks
│   ├── services/           # API calls & business logic
│   ├── types/              # TypeScript type definitions
│   ├── utils/              # Helper functions
│   ├── App.tsx
│   └── main.tsx
├── .env.example
├── .eslintrc.json
├── tailwind.config.ts
├── tsconfig.json
├── vite.config.ts
└── package.json
```

---

## ⚙️ Cara Menjalankan Proyek

### Prasyarat

Pastikan sudah terinstal:

- [Node.js](https://nodejs.org/) versi **18+**
- [npm](https://npmjs.com/) atau [pnpm](https://pnpm.io/)

### Instalasi

```bash
# 1. Clone repositori
git clone https://github.com/username/exit-to-qatar.git
cd exit-to-qatar

# 2. Install dependensi
npm install

# 3. Salin file environment
cp .env.example .env

# 4. Isi variabel environment di file .env
# (lihat bagian Environment Variables di bawah)

# 5. Jalankan development server
npm run dev
```

Aplikasi akan berjalan di `http://localhost:5173`

---

## 🌐 Environment Variables

Buat file `.env` di root proyek berdasarkan `.env.example`:

```env
VITE_API_BASE_URL=https://api.exittoqatar.com
VITE_APP_NAME=Exit to Qatar
```

> ⚠️ Jangan pernah commit file `.env` ke repositori. File ini sudah ada di `.gitignore`.

---

## 📜 Scripts

| Command              | Keterangan                  |
| -------------------- | --------------------------- |
| `npm run dev`        | Jalankan development server |
| `npm run build`      | Build untuk production      |
| `npm run preview`    | Preview hasil build         |
| `npm run lint`       | Cek kode dengan ESLint      |
| `npm run type-check` | Cek TypeScript tanpa build  |

---

## 🤝 Kontribusi

Kontribusi sangat disambut! Ikuti langkah berikut:

1. **Fork** repositori ini
2. Buat branch fitur baru: `git checkout -b feat/nama-fitur`
3. Commit perubahan: `git commit -m "feat: tambah fitur X"`
4. Push ke branch: `git push origin feat/nama-fitur`
5. Buat **Pull Request**

### Konvensi Commit

Gunakan format [Conventional Commits](https://www.conventionalcommits.org/):

```
feat:     Fitur baru
fix:      Perbaikan bug
docs:     Perubahan dokumentasi
style:    Perubahan styling/formatting
refactor: Refactor kode
chore:    Update dependensi / konfigurasi
```

---

## 📄 Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE).

---

## 📬 Kontak

Pertanyaan atau saran? Hubungi kami melalui:

- 📧 Email: hello@exittoqatar.com
- 🐛 Issues: [GitHub Issues](https://github.com/username/exit-to-qatar/issues)

---

<p align="center">Made with ❤️ for a better journey to Qatar 🇶🇦</p>

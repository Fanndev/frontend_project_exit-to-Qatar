# Lapangan 1 — form pengeluaran ringkas

19 Oktober 2026. Revisi visual yang disetujui owner, basis FE `6ff751a`;
disinkronkan fast-forward ke `origin/dev` `6b62eaa` (merge Visa, isi tree identik)
sebelum push. Branch `feat/lapangan-1-form-ringkas`; tidak mengubah backend/database.

## Cakupan

- Lapangan 1 memakai tab Isi/Pratinjau di semua lebar. Panel tetap mounted agar
  draft, sumber, error dan nilai input tidak hilang saat berpindah tab.
- Desktop: satu header dan satu baris per pengeluaran, termasuk mata uang serta
  total sementara. Mobile/tablet: kartu per item; kontrol tidak dipaksa ke tabel sempit.
- Label input tetap terhubung dan dapat dibaca screen reader; label berulang
  disembunyikan secara visual hanya ketika header tabel desktop tersedia.
- Contoh tarif menjadi disclosure, bukan isian default. Urutan sembilan item,
  jumlah manual per satuan dan tarif kosong tetap. SAR/IDR tidak digabung.
- Error field, konfirmasi hapus, penetapan akun, validasi sumber, backend total,
  simpan dan salin ulang tidak diubah. Format lain mempertahankan layout existing.

## Verifikasi

| Uji | Hasil |
| --- | --- |
| Baseline browser editor | 23 lulus sebelum perubahan |
| Regresi baru RED | Gagal karena tab desktop belum terlihat |
| Browser editor final | 24 lulus, termasuk semua format existing |
| Seluruh unit non-browser `tests/*.test.mjs` | 150 lulus |
| TypeScript/Vite build | Lulus; warning bundle >500KB dan mixed import 404 existing |
| ESLint ketiga file TSX berubah dan diff check | Lulus |
| Review kode independen | Tidak ada temuan tersisa; layout format lain dan kontrak data tidak berubah |
| JWT/API nyata dengan akun demo Lapangan 1 | Login, paket nyata, input, tab dan retensi isian lulus; tidak membuat laporan |
| Lebar | 375, 768, 1024, 1440 px; tidak ada input/select terpotong |
| Keyboard/error/save/copy | Navigasi tab, fokus ringkasan/link error, input bertahan saat request gagal, SAR/IDR dan Salin Lagi tanpa POST ulang dicakup suite browser |

Screenshot lokal (tidak dikomit): `.qa_runtime/report-editor/field1-form-*.png`,
`field1-live-table.png`, `field1-live-mobile.png`, `field1-live-desktop.png`.
Demo FE `http://127.0.0.1:5181`, BE QA `http://127.0.0.1:8003`.
Push disetujui owner; tidak mengubah branch/task Visa yang sudah dikirim.

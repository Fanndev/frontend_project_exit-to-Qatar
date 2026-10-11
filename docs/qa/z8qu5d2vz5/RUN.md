# Menjalankan QA z8qu5d2vz5

Checkout branch `test/z8qu5d2vz5-qa_pengelolaan_akun` di kedua repo. Jalankan dari checkout QA bersih. Branch FE berasal dari card form z8qu5d2vz4; branch BE berasal dari kontrak role/account terbaru. Jangan menjalankan fixture pada akun nyata.

Kebijakan terbaru: akun hanya dikelola Super Admin. Staff dapat login dan memakai halaman operasional, tetapi menu Staff & Akses serta seluruh URL akun dan API CRUD ditolak.

## PostgreSQL privat (PowerShell, repo BE)

Jalankan PostgreSQL dengan user Windows non-administrator; server PostgreSQL menolak proses dengan hak administrator. Jalankan hanya satu proses API browser QA supaya manifest dan header attestasi berasal dari run yang sama.

Runtime biner/database tidak dikomit. Run yang dilaporkan memakai [arsip resmi EDB PostgreSQL 18.6 Windows x64](https://get.enterprisedb.com/postgresql/postgresql-18.6-5-windows-x64-binaries.zip), SHA256 `E2246BA91D22345BC3D017586C09EDE52D9DF180B1EEB480F050445F1CAD84E2`. Download sebagai `.qa_runtime/postgres-binaries.zip`, verifikasi hash dengan `Get-FileHash`, lalu ekstrak ke `.qa_runtime` sehingga `pgsql/bin/postgres.exe` tersedia. Tidak diperlukan Windows service atau konfigurasi WSL.

```powershell
$qaBackendRoot = (Get-Location).Path
New-Item -ItemType Directory -Path .qa_runtime -Force | Out-Null
Expand-Archive -LiteralPath .qa_runtime/postgres-binaries.zip -DestinationPath .qa_runtime
# initdb hanya pada cluster baru yang belum memiliki pgdata
& .qa_runtime/pgsql/bin/initdb.exe -D .qa_runtime/pgdata -U qa_runner -A trust --encoding=UTF8 --locale=C
$qaPostgres = Start-Process -FilePath .qa_runtime/pgsql/bin/postgres.exe -ArgumentList '-D','.qa_runtime/pgdata','-h','127.0.0.1','-p','55435' -WorkingDirectory $qaBackendRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput .qa_runtime/pg-stdout.log -RedirectStandardError .qa_runtime/pg-stderr.log
$qaPostgres.Id | Set-Content .qa_runtime/pg-process-id.txt
& .qa_runtime/pgsql/bin/pg_isready.exe -h 127.0.0.1 -p 55435 -U qa_runner
# Buat sekali; jangan menimpa database lain
& .qa_runtime/pgsql/bin/createdb.exe -h 127.0.0.1 -p 55435 -U qa_runner qa_accounts_z8qu5d2vz5
```

`qa_account_settings.py` mengunci host/user/nama database QA, menonaktifkan dotenv, menempatkan media/cache/email pada runtime QA, dan mematikan kunci provider eksternal. Port default 55435 dapat diubah melalui `QA_DB_PORT`; database default `qa_accounts_z8qu5d2vz5`. `.qa_runtime/` termasuk gitignore.

## API suite (repo BE)

Gunakan Python dengan requirements proyek terpasang. Pada run ini interpreter berasal dari venv repo BE utama.

```powershell
$qaPython = 'D:/Workspace/Website Projek/back end/project-exit-to-Qatar/venv/Scripts/python.exe'
& $qaPython qa_accounts.py combined
& $qaPython qa_accounts.py native
& $qaPython qa_accounts.py new
& $qaPython qa_accounts.py case --label accounts.tests_account_access_qa.LastAdminJWTConcurrencyQA.test_mixed_parallel_last_admin_removals_leave_an_active_admin
```

Runner memakai explicit test labels agar semua test akun terjangkau tanpa mengambil suite proyek yang tidak terkait. Django membuat/menghapus `test_qa_accounts_z8qu5d2vz5`. Result JSON dan request JSONL ditulis ke `docs/qa/z8qu5d2vz5`; mode yang sama menimpa hasil run sebelumnya. Native suite belum menginstrumentasikan request-nya sendiri; bukti request rinci berasal dari tambahan suite QA.

Untuk merekam stdout/stderr, arahkan masing-masing command ke `api-<mode>.log`. Exit 0 berarti suite lulus; nonzero berarti kegagalan yang perlu diperiksa.

## API browser nyata (terminal repo BE)

```powershell
& $qaPython qa_accounts_browser_server.py
```

Entry point memeriksa nama database dan `SHOW data_directory` sama dengan cluster task, menolak username non-fixture, menjalankan migration pada database QA saja, dan menyiapkan `qa_ui_*` + kontak publik sintetis. Ia berjalan di `http://127.0.0.1:8015` dengan JWT/permission/views produk. Manifest `.qa_runtime/browser-fixtures.json` dan header `X-Account-QA-*` mengikat browser ke run/database yang sama. Password fixture tertulis di script dan bukan credential nyata.

Sebelum mengulang browser pada server yang masih berjalan:

```powershell
& $qaPython qa_accounts_browser_reset.py
```

Reset hanya memulihkan aktor fixture dikenal dan menghapus `qa_ui_created_*`; menolak database/cluster atau akun non-fixture. API dan browser suite sebaiknya dijalankan berurutan, karena native suite menggunakan transaction/cache QA tersendiri sementara browser menyimpan perubahan fixture untuk evidence.

## Browser dan regresi unit (repo FE)

Install dependency repo FE seperti workflow proyek. Runner nyata membutuhkan Playwright dan Chrome/Chromium tersedia. Pada run ini dipakai runtime bundle Codex; environment dapat menunjuk instalasi lokal lain.

```powershell
$env:QA_FIXTURE_MANIFEST = Join-Path $qaBackendRoot '.qa_runtime/browser-fixtures.json'
$env:PLAYWRIGHT_MODULE_PATH = 'C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
$env:BROWSER_EXECUTABLE_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
npm run test:qa-accounts:unit
npm run test:qa-accounts:real
```

Di terminal FE, set `$qaBackendRoot` ke checkout QA BE jika variabel tidak diwarisi terminal sebelumnya. Jika `playwright` tersedia melalui dependency standar dan browser bundlenya telah dipasang, kedua environment path opsional tersebut dapat dihilangkan.

Runner menyalakan Vite loopback port 5191 dengan proxy ke API QA; tidak memakai `VITE_API_URL` development. External network diblokir. Login dilakukan lewat UI; tidak ada token fixture/response intercept. Request direktif tambahan memakai token login yang sama. Context berbeda mengisolasi storage/throttle. Vite, browser, dan context ditutup melalui `finally` setelah probe.

Untuk diagnosis satu kasus, set `QA_CASES=UI-25` (atau ID dipisahkan koma), lalu hapus environment tersebut sebelum run penuh. Report subset bukan bukti seluruh acceptance criteria.

Output: `browser-real.json`, `browser-real-requests.json`, serta PNG per state. Hasil akhir 25 PASS, 0 FAIL/BLOCKED menghasilkan exit **0**; setiap kegagalan menghasilkan exit 1. Baseline sebelum perbaikan tetap tersedia dalam riwayat Git. Context ditutup per probe. Network fault/delay hanya dipakai untuk error/retry dan sesi tertunda; response sukses/permission tetap berasal dari server asli. Request case IDs dan redaksi JWT/password membantu review tanpa mempublikasikan credential.

## Preview manual

Run final menyediakan FE `http://127.0.0.1:5173/admin/login` dengan proxy `/api` ke BE QA `http://127.0.0.1:8015`. Akun sintetis `qa_ui_admin` (Super Admin) dan `qa_ui_staff` (Staff), password `Fixture-Accounts9!Only`. Pulihkan fixture dengan `qa_accounts_browser_reset.py` setelah probe sebelum demo. Preview menggunakan kode produk dengan database privat, tanpa akun produksi.

Untuk menyalakan FE sendiri, sementara API QA hidup, override proxy Vite melalui Node:

```javascript
import { createServer } from "vite";
const server = await createServer({ server: { host: "127.0.0.1", port: 5173, strictPort: true, proxy: { "/api": { target: "http://127.0.0.1:8015", changeOrigin: true } } } });
await server.listen();
server.printUrls();
```

Simpan script `.mjs` di repo FE, jalankan dengan Node dari repo tersebut; runtime script dapat diabaikan Git. Server BE tetap memakai entry point QA dan PostgreSQL privat di atas.

## Menghentikan runtime

Hentikan terminal Django dengan Ctrl+C. Hentikan hanya cluster privat milik QA:

```powershell
& .qa_runtime/pgsql/bin/pg_ctl.exe -D .qa_runtime/pgdata stop -m fast -w
```

Runtime diabaikan Git; evidence yang dikomit hanya berasal dari fixture sintetis. Jangan commit manifest/database/arsip biner. Periksa hasil FAIL/BLOCKED dan matrix sebelum menyatakan fitur selesai.

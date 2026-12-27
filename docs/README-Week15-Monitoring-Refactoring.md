# PPAW — Week 15: Pengujian Menyeluruh, Monitoring Performa, dan Refactoring Aplikasi

Dokumentasi milestone **Week 15** untuk aplikasi **Pustaka LIM (*Library Integrated Management*)** (`PAW-Project-LIM`) yang mencakup tindak lanjut *code review* bersama asisten, tiga sesi *refactoring*, implementasi *performance monitoring* & *structured request logging* (`X-Request-Id`, `/health`, `/ready`, `/api/metrics`), pengujian beban HTTP (*load testing*), *End-to-End Testing* (E2E), analisis log & error, dokumentasi **JSDoc**, serta pembaruan `README.md`.

---

## Ringkasan Pengembangan

Melanjutkan project dari **Week 14**, milestone **Week 15** berfokus pada evaluasi kualitas kode dan kesiapan operasional aplikasi secara menyeluruh:

1. **Code Review & Refactoring Struktural:** Menindaklanjuti seluruh catatan review asisten melalui pemisahan skema validasi Joi ke `validators/`, penyeragaman penamaan file backend (*dot-notation* termasuk `sequelize-cli.config.cjs`), ekstraksi seluruh `<script>` inline dari template EJS ke `public/js/`, pemusatan helper (`formatProduct`, `escapeHtml`), penghapusan *dead code* & dependency tak terpakai (`@google/genai`), serta penataan `docs/uml/`, `docs/tugas/`, dan `tests/unit/middlewares/`.
2. **Performance Monitoring & Structured Request Logging:** Menyematkan header pelacakan `X-Request-Id`, mencatat setiap request dalam format JSON terstruktur tanpa data sensitif, menyimpan metrik performa *in-memory* (`p50`, `p95`, `p99`, total request, distribusi HTTP status, `error5xx`, dan penggunaan memori), serta menyediakan endpoint `GET /health`, `GET /ready`, dan `GET /api/metrics`.
3. **Load Testing, E2E Testing, JSDoc, & Dokumentasi:** Menyediakan script uji beban HTTP (`scripts/load-test.js`), merekam rangkaian pengujian E2E (skenario berhasil & gagal), melengkapi dokumentasi JSDoc pada fungsi-fungsi inti, serta menyelaraskan `README.md` utama dan seluruh README mingguan di `docs/`.

Laporan lengkap beserta contoh kode sebelum/sesudah refactoring, tabel hasil pengujian, analisis log, dan seluruh bukti screenshot tersedia pada [docs/tugas/week15-tugas.md](tugas/week15-tugas.md).

---

## Rincian Implementasi Week 15

| Area | Lokasi File | Perubahan Utama |
| :--- | :--- | :--- |
| **Modularisasi & Refactoring Backend** | `validators/*.validator.js`, `middlewares/validate.middleware.js`, `config/sequelize-cli.config.cjs`, `controllers/api.controller.js`, `services/gemini.service.js`, `utils/helpers.util.js` | Memisahkan skema validasi Joi per domain, menyeragamkan penamaan *dot-notation*, melebur `chat.controller.js` & `validate-chat.middleware.js`, memusatkan `formatProduct()`, dan menghapus `book.controller.js` serta `@google/genai`. |
| **Ekstraksi Skrip Frontend (`public/js/`)** | `public/js/*.js`, `views/*.ejs`, `views/partials/*.ejs` | Memindahkan 100% `<script>` inline dari 12 template EJS ke 9 file eksternal di `public/js/`, memusatkan `escapeHtml()` di `public/js/helpers.js`, serta menghapus partial tak terpakai (`navbar.ejs`, `footer.ejs`). |
| **Monitoring & Structured Logging** | `services/metrics.service.js`, `middlewares/logger.middleware.js`, `controllers/monitoring.controller.js`, `routes/monitoring.routes.js`, `app.js` | Menambahkan header `X-Request-Id`, log JSON terstruktur tanpa query/kredensial sensitif, pencatatan metrik `p50`/`p95`/`p99`/`error5xx`/`memoryUsage`, serta endpoint `GET /health`, `GET /ready`, dan `GET /api/metrics`. |
| **Load Testing** | `scripts/load-test.js`, `package.json` | Menambahkan script Node.js (`npm run load-test`) untuk menguji beban HTTP paralel dengan output tabel `p50`, `p95`, `p99`, `RPS`, `HTTP Status`, dan rekapitulasi error. |
| **Automated Testing & JSDoc** | `tests/unit/services/metrics.service.test.js`, `tests/unit/middlewares/logger.middleware.test.js`, `tests/integration/app.test.js`, `services/`, `controllers/`, `middlewares/`, `utils/` | Menambahkan unit & integration test untuk fitur monitoring/logger (total **11 file, 80 test lulus**) serta menambahkan dokumentasi **JSDoc** pada fungsi-fungsi inti. |
| **Penataan Dokumentasi** | `README.md`, `docs/README-Week*.md`, `docs/uml/`, `docs/tugas/week15-tugas.md` | Menyatukan `uml/` dan `tugas/` ke dalam `docs/`, memperbarui seluruh tautan relatif, memperbarui `README.md` utama, dan menyusun laporan Week 15. |

---

## Ringkasan Hasil Pengujian

### 1. Video End-to-End Testing (E2E)
- **Tautan Video:** [Video E2E Testing Kelompok 2.mp4](https://1drv.ms/v/c/e3ab690160c2be1b/IQC2nq6pEVxJQ777oC86Op7YASgsyEfISOcTy8tYFBp_-hQ?e=Ub81sf)
- Memperagakan alur lengkap dari startup server (`npm run dev`), skenario gagal login (`401`), login pustakawan (`/admin`), skenario gagal validasi tambah buku tahun `9999` (`400`), tambah buku berhasil (`BOK-017: Murder in the Mews`), verifikasi halaman `/admin/members`, `/admin/peminjaman`, dan `/admin/status`, alur member (cari buku di `/katalog` → pinjam di `/jadwal/17` → tercatat di `/log-peminjaman`), tanya **Asisten Pustaka AI**, hingga pengecekan `/health`, `/ready`, `/api/metrics`, dan log JSON di terminal.

### 2. Hasil Load Testing (`npm run load-test`)
Konfigurasi: `http://localhost:3000`, `200` request per endpoint (total `1.000` request), concurrency `20`, timeout `5000 ms`.

| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `/health` | 19.24 ms | 62.25 ms | 65.72 ms | 653.66 | `200: 200` |
| `/` | 16.21 ms | 18.50 ms | 20.24 ms | 1176.33 | `302: 200` |
| `/login` | 90.47 ms | 116.98 ms | 145.72 ms | 208.19 | `200: 200` |
| `/ready` | 26.92 ms | 64.19 ms | 67.60 ms | 611.45 | `200: 200` |
| `/api/metrics` | 22.76 ms | 26.28 ms | 26.85 ms | 861.96 | `200: 200` |

- **Rekapitulasi Status:** `2xx: 800`, `3xx: 200` (redirect normal `GET /` → `/login`), `4xx: 0`, `5xx: 0`, `Timeout: 0`, `Network Error: 0`.
- **Memori Server Pasca Load Test:** `RSS = 112.07 MB`, `Heap Used = 34.69 MB`.

### 3. Hasil Pengujian Otomatis (`npm test`)

```bash
npm test
```

- **11 test files passed (11)**
- **80 tests passed (80)**

---

## Daftar Screenshot Pengujian (`docs/tugas/tugas15/`)

Seluruh tangkapan layar beserta analisis lengkap dimuat pada [docs/tugas/week15-tugas.md](tugas/week15-tugas.md):
- `w15-1-tampilan-katalog.png` — Tampilan halaman Katalog Buku (`/katalog`) Pustaka LIM terbaru.
- `w15-2-unit-integration-test.png` — Hasil pengujian ulang unit & integration test (`npm test`: 11/11 file, 80/80 test lulus).
- `w15-3-load-testing.png` — Hasil pengujian beban HTTP (`npm run load-test`) beserta tabel `p50`, `p95`, `p99`, `RPS`, rekapitulasi status, dan ringkasan `GET /api/metrics`.
- `w15-4-endpoint-metrics.png` — Tampilan respons JSON `GET /api/metrics` pada browser beserta `requestId` dan `memoryUsage`.
- `w15-5-structured-request-log.png` — Log request JSON terstruktur (`timestamp`, `request_id`, `method`, `path`, `status`, `response_time_ms`) pada terminal server.

---

## Checklist Week 15

- [x] Melanjutkan repository project sebelumnya (`PAW-Project-LIM`) tanpa membuat repository baru.
- [x] Melakukan *code review* bersama asisten dan menindaklanjuti seluruh temuan review.
- [x] Melakukan minimal dua sesi refactoring (3 sesi terdokumentasi) beserta pengujian ulang (`npm test`: 80/80 lulus).
- [x] Melakukan End-to-End Testing pada server nyata dan menyertakan tautan video pengujian (skenario berhasil & gagal).
- [x] Mengimplementasikan `X-Request-Id`, *structured JSON request logging*, dan endpoint monitoring (`/health`, `/ready`, `/api/metrics`).
- [x] Membuat dan menjalankan script *load testing* (`scripts/load-test.js`) serta menganalisis log & error.
- [x] Menambahkan dokumentasi **JSDoc** pada fungsi-fungsi inti dan memperbarui `README.md` beserta dokumentasi di `docs/`.
- [x] Dokumentasi laporan lengkap tersedia di [docs/tugas/week15-tugas.md](tugas/week15-tugas.md).

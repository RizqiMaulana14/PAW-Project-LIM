# Week 15 — Pengujian Menyeluruh, Monitoring Performa, dan Refactoring Aplikasi (LIM)

Laporan praktikum **Week 15** mata kuliah Praktikum Pengembangan Aplikasi Web (**PPAW**) pada aplikasi **Pustaka LIM (*Library Integrated Management*)** yang mencakup hasil *code review* bersama asisten, sesi *refactoring*, pengujian ulang, *End-to-End Testing*, *performance monitoring* & *request logging*, *load testing*, analisis log & error, implementasi **JSDoc**, serta pembaruan dokumentasi `README.md`.

---

## 1. Identitas Project dan Deskripsi Aplikasi

| Atribut | Keterangan |
| :--- | :--- |
| **Nama Aplikasi** | **Pustaka LIM** (*Library Integrated Management*) |
| **Kelompok** | Kelompok 2 |
| **Anggota & NIM** | 1. Rizqi Maulana Fitrah (`20240140113`)<br>2. Muhammad Rasyid Ridha Aqimuddin (`20240140151`)<br>3. Rizki Fadhil Budiastanto (`20240140112`)<br>4. Akhmad Rezky Utama (`20240140261`)<br>5. Faid Arya Pamungkas (`20240140108`)<br>6. Muhammad Lutfi Sirajul Huda (`20240140134`) |
| **Tautan Repository** | https://github.com/RizqiMaulana14/PAW-Project-LIM |
| **Tanggal Evaluasi** | 27 Desember 2026 |

### Deskripsi Singkat & Fungsi Utama
**Pustaka LIM** adalah aplikasi web manajemen perpustakaan terpadu yang melayani dua peran pengguna (`pustakawan` dan `member`) melalui autentikasi JWT (*HttpOnly Cookie*) dan kontrol akses RBAC. Fungsi utama aplikasi meliputi:
1. **Katalog & Pencarian Buku:** Menampilkan daftar koleksi buku beserta filter kategori, status ketersediaan, dan pencarian kata kunci berbasis PostgreSQL.
2. **Transaksi Peminjaman & Pembatalan Buku:** Proses peminjaman dan pembatalan secara atomik (*Sequelize transaction*) yang otomatis memperbarui status ketersediaan buku.
3. **Panel Administrasi Pustakawan:** Pengelolaan data buku (CRUD), akun member, pemantauan log peminjaman, dan halaman status sistem.
4. **Asisten Pustaka AI (Google Gemini):** Chatbot interaktif dengan *guardrails* domain perpustakaan dan penanganan error API.
5. **Integrasi Telegram Bot:** Notifikasi transaksi peminjaman/pembatalan otomatis ke admin serta *bot commands* (`/start`, `/statistik`, `/kategori`, `/cari`) berbasis *shared service* DRY.
6. **Keamanan & Observabilitas:** Validasi Joi + sanitasi input, HTML escaping, CSP, *structured JSON request logging* dengan `X-Request-Id`, serta endpoint monitoring `/health`, `/ready`, dan `/api/metrics`.

### Teknologi yang Digunakan
- **Backend:** Node.js (ESM), Express.js `^5.3.0`, `cookie-parser`, `dotenv`
- **Frontend & View Engine:** EJS `^7.0.2`, Tailwind CSS (CDN), Vanilla JavaScript eksternal (`public/js/`)
- **Database & ORM:** PostgreSQL (`pg`) + Sequelize `^6.37.8` & `sequelize-cli`
- **Keamanan & Autentikasi:** Joi `^18.3.2`, `jsonwebtoken`, `bcrypt`, CSP headers
- **Integrasi Eksternal:** `@google/generative-ai` (Google Gemini), `node-telegram-bot-api` (Telegram Long Polling)
- **Pengujian & Performa:** Vitest `5.1.2`, Supertest `^7.3.2`, `@vitest/coverage-v8`, serta script load testing Node.js (`scripts/load-test.js`)

### Tampilan Aplikasi
![Tampilan Katalog Buku Pustaka LIM](tugas15/w15-1-tampilan-katalog.png)

*Keterangan Gambar:* Halaman utama Katalog Buku (`/katalog`) Pustaka LIM menampilkan pencarian koleksi, filter kategori, daftar buku beserta status ketersediaan (*Tersedia* / *Dipinjam*), tombol peminjaman, dan widget **Tanya Pustaka AI**.

---

## 2. Hasil Review Kode Bersama Asisten

Sesi *code review* bersama asisten dilakukan dengan meninjau struktur folder repository GitHub dan isi kode pada direktori `config/`, `controllers/`, `database/`, `docs/`, `middlewares/`, `migrations/`, `models/`, `public/`, `views/`, `routes/`, dan `services/`.

### Ringkasan Temuan & Rekomendasi Asisten

| Area / Folder | Temuan Asisten | Rekomendasi Perbaikan | Status |
| :--- | :--- | :--- | :---: |
| `config/` | Penamaan file tidak seragam: `appConfig.js` memiliki akhiran `Config`, `sequelize-cli.cjs` berbeda sendiri, sementara file lain tidak berakhiran `config`. | Seragamkan seluruh penamaan file konfigurasi (semua memakai akhiran `.config` atau tanpa akhiran). | Selesai |
| `controllers/` & `services/` | Campuran gaya penamaan antara *camelCase* (`apiControllers.js`, `homeController.js`) dan *dot-notation* (`chat.controller.js`, `gemini.service.js`). | Pilih satu gaya penamaan yang konsisten di seluruh folder project. | Selesai |
| `docs/`, `assets/`, `tugas/` | Folder diagram UML (`assets/uml/`) dan laporan (`tugas/`) masih terpisah di root project. | Satukan aset UML dan laporan tugas ke dalam folder `docs/` (`docs/uml/` dan `docs/tugas/`). | Selesai |
| `middlewares/validate.js` | File `validate.js` mencampurkan banyak skema validasi sekaligus sehingga tanggung jawabnya kurang jelas. | Perjelas fungsi middleware validasi dan pisahkan skema validasi per domain. | Selesai |
| `public/` & `views/` | Folder `public/` belum memiliki folder `js/`; kode JavaScript masih ditulis inline (`<script>`) di dalam template EJS (disorot khusus pada `views/adminMembers.ejs` dan `views/adminStatus.ejs`). | Pindahkan seluruh JavaScript inline di dalam `views/` ke file eksternal pada `public/js/`. | Selesai |

### Contoh Kode Sebelum & Sesudah Perbaikan

#### A. Pemisahan JavaScript Inline dari Template View (`views/adminStatus.ejs` → `public/js/adminStatus.js`)

**Sebelum perbaikan (`views/adminStatus.ejs`):**
```html
<!-- Kode JavaScript bercampur langsung di dalam template EJS -->
<script>
  document.addEventListener('DOMContentLoaded', () => {
    fetchLiveSystemStatus();
  });

  async function fetchLiveSystemStatus() {
    const res = await fetch('/api/status');
    const data = await res.json();
    // ... manipulasi DOM langsung di dalam file .ejs
  }
</script>
```

**Sesudah perbaikan (`views/adminStatus.ejs` & `public/js/adminStatus.js`):**
```html
<!-- views/adminStatus.ejs: template bersih tanpa inline script -->
<script src="/js/adminStatus.js"></script>
```
```js
// public/js/adminStatus.js: terpisah rapi di folder aset statis public/js/
document.addEventListener('DOMContentLoaded', () => {
  fetchLiveSystemStatus();
});

async function fetchLiveSystemStatus() {
  const refreshIcon = document.getElementById('statusRefreshIcon');
  if (refreshIcon) refreshIcon.classList.add('fa-spin');
  // ... sinkronisasi status sistem dari /api/status
}
```

#### B. Pemisahan Skema Validasi Joi (`middlewares/validate.js` → `validators/*.validator.js` + `middlewares/validate.middleware.js`)

**Sebelum perbaikan:**
- Seluruh skema Joi (`createProductSchema`, `updateProductSchema`, `createLoanSchema`, `createMemberSchema`, `loginSchema`, dll.) beserta middleware `validate()` bertumpuk dalam satu file `middlewares/validate.js`, sementara `validateChatInput` berada di file terpisah `middlewares/validateChatInput.js`.

**Sesudah perbaikan:**
- Skema validasi dipisah berdasarkan domain pada folder `validators/` (`auth.validator.js`, `chat.validator.js`, `common.validator.js`, `loan.validator.js`, `member.validator.js`, `product.validator.js`).
- `middlewares/validate.middleware.js` berfokus murni pada tanggung jawab middleware (`validate` dan `validateChatInput`).

---

## 3. Sesi Refactoring Aplikasi

Berdasarkan hasil *code review* asisten dan evaluasi lanjutan Week 15, dilakukan **3 sesi refactoring** terstruktur:

### Sesi Refactoring 1 — Modularisasi Validasi, Konsistensi Penamaan, & Eliminasi Duplikasi (*DRY*)
- **Bagian yang diperbaiki:** `config/`, `controllers/`, `middlewares/`, `models/`, `routes/`, `seeders/`, `services/`, `utils/`, `validators/`, dan `package.json` (commit `40aebc6`, `d45f98e`, `8e6f7e1`, `f099f9c`, `abc4703`, `9fc6f68`).
- **Alasan perubahan:** Menindaklanjuti temuan asisten terkait inkonsistensi penamaan file, `validate.js` yang terlalu padat, duplikasi fungsi `formatProduct()` antara `api.controller.js` dan `home.controller.js`, `classifyAiError()` yang seharusnya berada di layer service, serta keberadaan file/dependency tidak terpakai (`controllers/book.controller.js`, `@google/genai`).
- **Hasil perubahan:**
  - Seluruh file backend seragam memakai konvensi *dot-notation* (`*.config.js`, `sequelize-cli.config.cjs`, `*.controller.js`, `*.middleware.js`, `*.model.js`, `*.routes.js`, `*.seeder.js`, `*.service.js`, `*.util.js`, `*.validator.js`).
  - `chat.controller.js` dilebur ke `controllers/api.controller.js` dan `classifyAiError` dipindah ke `services/gemini.service.js`.
  - `formatProduct()` dipusatkan di `utils/helpers.util.js`, `validate-chat.middleware.js` dilebur ke `middlewares/validate.middleware.js`, serta dead code dan dependency tak terpakai dihapus.

### Sesi Refactoring 2 — Ekstraksi Skrip Frontend (`public/js/`), Penataan `docs/`, & Restrukturisasi Test
- **Bagian yang diperbaiki:** Seluruh template `views/*.ejs`, `views/partials/*.ejs`, `public/js/`, `docs/uml/`, `docs/tugas/`, dan `tests/unit/` (commit `a10e9cf`, `629bfa6`, `8735fb1`, `1ecdb9a`).
- **Alasan perubahan:** Menindaklanjuti catatan asisten agar seluruh JavaScript yang semula ditulis inline di `views/` dipindahkan ke `public/js/`, aset UML dan tugas disatukan di dalam `docs/`, serta menghilangkan duplikasi fungsi `escapeHtml()` di beberapa halaman.
- **Hasil perubahan:**
  - **0 blok `<script>` inline tersisa** pada seluruh file `.ejs`. Seluruh skrip frontend dipisah menjadi 9 file eksternal di `public/js/` (`admin.js`, `adminMembers.js`, `adminStatus.js`, `chatWidget.js`, `helpers.js`, `index.js`, `login.js`, `sidebar.js`, `tailwind.config.js`).
  - Partial tak terpakai (`navbar.ejs`, `footer.ejs`) dihapus, dan `escapeHtml()` dipusatkan pada `public/js/helpers.js` yang dimuat dari `views/partials/head.ejs`.
  - Seluruh diagram UML (`docs/uml/`) dan laporan mingguan (`docs/tugas/`) tertata di dalam `docs/` beserta perbaikan seluruh tautan relatif pada `README.md` dan `docs/README-Week*.md`.
  - Penempatan test dirapikan (`tests/unit/middlewares/logger.middleware.test.js`, `validate.middleware.test.js`, dan `tests/unit/controllers/api.chat.controller.test.js`).

### Sesi Refactoring 3 — Peningkatan Observabilitas, Request Tracing (`X-Request-Id`), & Monitoring Performa
- **Bagian yang diperbaiki:** `middlewares/logger.middleware.js`, `app.js`, serta penambahan `services/metrics.service.js`, `controllers/monitoring.controller.js`, dan `routes/monitoring.routes.js`.
- **Alasan perubahan:** Logger HTTP sebelumnya hanya mencetak teks warna terminal tanpa ID pelacakan per request dan belum merekam metrik performa agregat (`p50`, `p95`, `p99`, `error 5xx`, `memory usage`) maupun menyediakan endpoint *health/readiness check*.
- **Hasil perubahan:**
  - Setiap request kini menyematkan header `X-Request-Id` unik dan menghasilkan *structured JSON log* (`timestamp`, `request_id`, `method`, `path`, `status`, `response_time_ms`) tanpa mencatat *query string* maupun kredensial sensitif.
  - Tersedia endpoint monitoring publik `GET /health`, `GET /ready` (cek koneksi PostgreSQL), dan `GET /api/metrics`.

---

## 4. Hasil Pengujian Ulang Setelah Refactoring

Setelah seluruh sesi refactoring selesai, dilakukan pengujian ulang menyeluruh secara otomatis (`npm test`) maupun terhadap server aplikasi yang berjalan nyata (`npm run dev`).

### A. Pengujian Otomatis (`npm test` — Vitest + Supertest)
- **Status:** **Berjalan tanpa error — 11/11 test file lulus, 80/80 test cases PASS** (durasi `2.93s`).
- **Cakupan modul yang diuji ulang:**
  - *Unit tests:* `helpers.util.test.js` (13), `gemini.service.test.js` (5), `metrics.service.test.js` (2), `logger.middleware.test.js` (2), `validate.middleware.test.js` (8), `api.chat.controller.test.js` (5), `api.controller.test.js` (6).
  - *Integration tests:* `app.test.js` (7 — termasuk `/health`, `/ready` 200 & 503, `/api/metrics`, `X-Request-Id`, halaman web `/katalog`, `/jadwal/7`, `/log-peminjaman`, `/admin`, dan 404/redirect), `chat.test.js` (9), `peminjaman.test.js` (8), `produk.test.js` (15).

![Hasil Pengujian Ulang Unit & Integration Test](tugas15/w15-2-unit-integration-test.png)

*Keterangan Gambar:* Eksekusi `npm test` pasca seluruh sesi refactoring menunjukkan 11 test file dan 80 test case lulus 100% tanpa regresi.

### B. Pengujian Ulang Fungsional di Browser
Seluruh fitur yang terdampak pemisahan skrip `public/js/` (`/login`, `/admin`, `/admin/members`, `/admin/peminjaman`, `/admin/status`, `/katalog`, `/jadwal/:id`, `/log-peminjaman`, dan widget **Asisten Pustaka AI**) serta endpoint monitoring (`/health`, `/ready`, `/api/metrics`) telah diuji kembali pada server lokal yang terhubung ke PostgreSQL `db_lim_library` dan seluruhnya berjalan normal tanpa error.

---

## 5. Link Video End-to-End Testing

> **Tautan Video E2E Testing (OneDrive):** [Video E2E Testing Kelompok 2.mp4](https://1drv.ms/v/c/e3ab690160c2be1b/IQC2nq6pEVxJQ777oC86Op7YASgsyEfISOcTy8tYFBp_-hQ?e=Ub81sf)

### Rangkaian Skenario E2E yang Diuji pada Video (Durasi 03:18)
| No | Timestamp | Alur / Fitur | Jenis Skenario | Input & Langkah | Hasil yang Diterima | Status |
| :-: | :---: | :--- | :---: | :--- | :--- | :---: |
| 1 | `00:11–00:15` | Menjalankan Server Aplikasi | **Berhasil** | Menjalankan `npm run dev` pada terminal VS Code | Server aktif di `http://localhost:3000`, koneksi PostgreSQL `db_lim_library` terhubung, Telegram Bot aktif | Berhasil |
| 2 | `00:19–00:31` | Login Pustakawan (Password Salah) | **Gagal** (Auth ditolak) | Akses `http://localhost:3000` (redirect ke `/login`), input `pustakawan@lim.ac.id` dengan password salah | UI menampilkan *"Email atau password salah."* dan log terminal mencatat `POST /api/auth/login` status `401` dengan `request_id` | Berhasil |
| 3 | `00:32–00:41` | Login Pustakawan & Panel Admin | **Berhasil** | Login dengan kredensial valid `pustakawan@lim.ac.id` | Redirect ke `/admin`, tabel koleksi buku dimuat normal melalui `public/js/admin.js` | Berhasil |
| 4 | `00:42–01:36` | Tambah Buku Baru — Input Tahun Invalid | **Gagal** (Validasi Joi ditolak) | Input buku *"Murder in the Mews"* (`Agatha Christie`) dengan Tahun Terbit `9999` (dan `2999`) | Alert *"Gagal: Validasi gagal: Tahun terbit maksimal tahun 2100."* dan terminal mencatat `POST /api/produk` status `400` | Berhasil |
| 5 | `01:37–01:42` | Tambah Buku Baru — Input Valid | **Berhasil** | Memperbaiki Tahun Terbit menjadi `2000` lalu klik Simpan | Toast *"Berhasil Ditambahkan"*, buku baru `BOK-017: Murder in the Mews` tersimpan di PostgreSQL dan muncul di tabel `/admin` | Berhasil |
| 6 | `01:44–01:55` | Verifikasi Halaman Admin Pasca Refactoring | **Berhasil** | Membuka `/admin/members`, `/admin/peminjaman`, dan `/admin/status`, lalu Logout | Seluruh halaman termuat normal (`Connected`, uptime aktif, daftar member & pinjaman tampil) menggunakan skrip di `public/js/` | Berhasil |
| 7 | `01:55–02:23` | Alur Member: Cari, Pinjam, & Log Peminjaman | **Berhasil** | Login `naya@lim.ac.id` → cari `"murder"` di `/katalog` → buka `/jadwal/17` → klik *Konfirmasi Peminjaman* → cek `/log-peminjaman` | Toast *"Buku berhasil dipinjam!"*, buku *"Murder in the Mews"* tercatat di tab *Sedang dipinjam* di PostgreSQL | Berhasil |
| 8 | `02:24–02:32` | Asisten Pustaka AI (Gemini) | **Berhasil** | Membuka widget *Tanya Pustaka AI* dan menanyakan *"Buku apa saja yang sedang tersedia untuk dipinjam?"* | AI merespons akurat dengan daftar buku tersedia dari database dalam format plain text | Berhasil |
| 9 | `02:36–03:18` | Endpoint Monitoring & Structured Logs | **Berhasil** | Mengakses `/health`, `/ready`, `/api/metrics` di browser lalu memeriksa log terminal | Seluruh endpoint mengembalikan JSON valid (`ok`, `ready`, metrik `p50/p95/p99` & `memoryUsage`), dan terminal mencatat log JSON dengan `request_id` | Berhasil |

---

## 6. Konfigurasi dan Hasil Load Testing

Pengujian beban dilakukan terhadap server aplikasi nyata (`http://localhost:3000` terhubung ke PostgreSQL lokal `db_lim_library`) menggunakan script Node.js [scripts/load-test.js](../../scripts/load-test.js) (`npm run load-test`).

### Konfigurasi Pengujian
- **Target URL:** `http://localhost:3000`
- **Jumlah Request:** `200` request per endpoint (total `1.000` request)
- **Concurrency:** `20` worker paralel
- **Timeout per Request:** `5000 ms`
- **Endpoint yang Diuji:** `/health`, `/`, `/login`, `/ready`, dan `/api/metrics`

### Tabel Hasil Load Testing

| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `/health` | 19.24 ms | 62.25 ms | 65.72 ms | 653.66 | `200: 200` |
| `/` | 16.21 ms | 18.50 ms | 20.24 ms | 1176.33 | `302: 200` |
| `/login` | 90.47 ms | 116.98 ms | 145.72 ms | 208.19 | `200: 200` |
| `/ready` | 26.92 ms | 64.19 ms | 67.60 ms | 611.45 | `200: 200` |
| `/api/metrics` | 22.76 ms | 26.28 ms | 26.85 ms | 861.96 | `200: 200` |

![Hasil Load Testing HTTP pada Terminal](tugas15/w15-3-load-testing.png)

*Keterangan Gambar:* Output `npm run load-test` menampilkan tabel latensi (`p50`, `p95`, `p99`), throughput (`RPS`), distribusi HTTP status, rekapitulasi error (`0` error), serta ringkasan metrik server dari `GET /api/metrics`.

### Ringkasan Metrik Server (`GET /api/metrics` Tepat Pasca Load Test)
- **Total Request Tercatat:** `1.000` request
- **Server-side Response Time:** `p50 = 12.59 ms`, `p95 = 66.15 ms`, `p99 = 85.29 ms`, `avg = 19.54 ms`, `min = 0.77 ms`, `max = 106.67 ms`
- **Distribusi HTTP Status:** `200: 800`, `302: 200`
- **Error 5xx:** `0`
- **Penggunaan Memori Proses Node.js:** `RSS = 112.07 MB`, `Heap Total = 60.05 MB`, `Heap Used = 34.69 MB`, `External = 4.65 MB`

---

## 7. Analisis Log, Error, dan Kendala

### Bukti Endpoint Monitoring (`/api/metrics`) & Structured Request Log
Selama pengujian, `middlewares/logger.middleware.js` mencatat setiap request dalam format JSON terstruktur dengan `request_id` unik tanpa mencatat password, cookie JWT, query parameter sensitif, maupun API key.

![Tampilan Endpoint GET /api/metrics di Browser](tugas15/w15-4-endpoint-metrics.png)

*Keterangan Gambar:* Respons `GET /api/metrics` di browser (`requestId: req-ad2c964f`) menampilkan ringkasan `totalRequests` (`1004`), persentil `p50`/`p95`/`p99`, pengelompokan status (`2xx`, `3xx`, `4xx`, `5xx`), `error5xx: 0`, dan `memoryUsage`.

![Log Request JSON Terstruktur di Terminal Server](tugas15/w15-5-structured-request-log.png)

*Keterangan Gambar:* Log request JSON terstruktur pada terminal server yang memuat `timestamp`, `request_id`, `method`, `path`, `status`, dan `response_time_ms`.

### Rekapitulasi Status & Error Pengujian Load Testing (`1.000` Request)

| Status | Jumlah | Keterangan |
| :--- | :---: | :--- |
| `200 OK` | `800` | Request berhasil pada `/health`, `/login`, `/ready`, dan `/api/metrics`. |
| `302 Found` | `200` | Redirect normal pada `GET /` menuju `/login` untuk request tanpa sesi login (sesuai middleware `requireAuth`). |
| `4xx` | `0` | Tidak ditemukan client error selama rangkaian load testing. |
| `5xx` | `0` | Tidak ditemukan server error selama rangkaian load testing. |
| `Timeout` | `0` | Tidak ada request yang melewati batas waktu `5000 ms`. |
| `Network Error` | `0` | Seluruh koneksi ke server berhasil terhubung. |

### Analisis Hasil & Catatan Pengujian
1. **Status Pengujian Load Testing:** Seluruh `1.000` request pada pengujian beban berjalan **tanpa error** (`0` error `4xx`, `0` error `5xx`, `0` timeout, dan `0` gagal koneksi).
2. **Perbandingan Performa Endpoint:**
   - Endpoint ringan *in-memory* (`/`, `/api/metrics`, `/health`) mencapai throughput tinggi (`653–1.176 RPS`) dengan median di bawah `23 ms`.
   - Endpoint `/ready` (`p50 = 26.92 ms`, `p99 = 67.60 ms`, `RPS = 611.45`) melakukan pengecekan koneksi langsung ke PostgreSQL (`sequelize.authenticate()`), namun tetap stabil melayani 20 request paralel tanpa satu pun error atau timeout.
   - Endpoint `/login` (`p50 = 90.47 ms`, `RPS = 208.19`) memiliki latensi lebih tinggi karena melakukan rendering template EJS di sisi server.
3. **Analisis Log Tambahan Saat Eksplorasi Browser (`w15-4-endpoint-metrics.png` & `w15-5-structured-request-log.png`):**
   - Setelah load testing selesai (saat akses manual dari browser), tercatat 1 status `404` pada `req-68fd40f8` akibat salah ketik path `/api-metrics` (seharusnya `/api/metrics`) — handler 404 JSON menanganinya dengan aman tanpa menyebabkan `5xx`.
   - Pada sesi E2E testing, status `401` (`POST /api/auth/login`) dan `400` (`POST /api/produk`) muncul **sesuai skenario negatif yang disengaja** untuk menguji penolakan login salah dan validasi Joi.
   - Tidak ditemukan error `5xx` maupun error berulang yang mengganggu jalannya aplikasi.

---

## 8. Implementasi JSDoc

Dokumentasi **JSDoc** telah diterapkan pada fungsi-fungsi inti di berbagai layer aplikasi agar parameter, tipe data, dan nilai kembaliannya mudah dipahami oleh developer lain:
- `services/metrics.service.js`: `calculatePercentile`, `recordRequestMetric`, `getMetricsSnapshot`, `resetMetrics`
- `services/library.service.js`: `getLibraryStatistics`, `getLibraryTotalPerCategory`, `searchBookLibraryStatus`
- `services/gemini.service.js`: `generateChatResponse`, `classifyAiError`
- `controllers/monitoring.controller.js`: `getHealth`, `getReady`, `getMetrics`
- `middlewares/logger.middleware.js`: `resolveRequestId`, `logger`
- `middlewares/validate.middleware.js`: `validate`, `validateChatInput`
- `utils/helpers.util.js`: `formatTimestamp`, `formatUptime`, `filterItems`, `getStatusColor`, `sanitizeText`, `sanitizeObject`, `formatProduct`
- `scripts/load-test.js`: `parseConfig`, `percentile`, `sendSingleRequest`, `runEndpointBenchmark`, `fetchServerMetrics`

### Contoh Implementasi JSDoc dari Aplikasi

Cuplikan dari `services/library.service.js`:
```js
/**
 * Mencari buku pada katalog berdasarkan kata kunci judul, penulis, kode buku, atau nama kategori.
 * @param {string} keyword - Kata kunci pencarian buku.
 * @param {number} [limit=10] - Jumlah maksimum hasil yang dikembalikan.
 * @returns {Promise<Array<{id: number, kode: string, nama: string, penulis: string, kategori: string, status: string, lokasi_rak: string}>>} Daftar buku yang cocok dengan kata kunci.
 */
export async function searchBookLibraryStatus(keyword, limit = 10) {
  const q = typeof keyword === 'string' ? keyword.trim() : '';
  if (!q) return [];
  // ... query pencarian Sequelize
}
```

Cuplikan dari `services/metrics.service.js`:
```js
/**
 * Menghitung nilai persentil (misalnya p50, p95, p99) dari array angka yang sudah terurut menaik.
 * @param {number[]} sortedValues - Array durasi dalam milidetik yang sudah diurutkan secara menaik.
 * @param {number} percentile - Nilai persentil antara 0 hingga 100.
 * @returns {number} Nilai persentil yang dibulatkan hingga 2 angka desimal.
 */
export function calculatePercentile(sortedValues, percentile) {
  if (!Array.isArray(sortedValues) || sortedValues.length === 0) return 0;
  const clamped = Math.min(Math.max(percentile, 0), 100);
  const index = Math.ceil((clamped / 100) * sortedValues.length) - 1;
  const safeIndex = Math.max(0, Math.min(index, sortedValues.length - 1));
  return Number(sortedValues[safeIndex].toFixed(2));
}
```

---

## 9. Ringkasan Perubahan `README.md` dan Dokumentasi Aplikasi

Pembaruan dilakukan pada [README.md](../../README.md) utama serta seluruh dokumentasi mingguan di folder `docs/` agar 100% sesuai dengan kondisi aktual aplikasi pasca refactoring dan implementasi Week 15:

1. **Penambahan Bagian Fitur Utama & Ringkasan Endpoint:** Menjelaskan seluruh fitur yang benar-benar tersedia (JWT + RBAC, katalog & peminjaman transaksional, panel admin, Gemini AI, Telegram Bot, keamanan web, serta monitoring performa) beserta tabel endpoint `/health`, `/ready`, `/api/metrics`, halaman web, dan REST API.
2. **Pembaruan Struktur Folder & Dependency:** Menyelaraskan pohon folder dengan hasil refactoring (`docs/tugas/`, `docs/uml/`, `public/js/`, `validators/`, `scripts/load-test.js`, `seeders/database.seeder.js`, serta penghapusan `@google/genai` dan file tak terpakai).
3. **Pembaruan Panduan Instalasi, Migrasi, & Pengujian:** Menambahkan prasyarat Node.js/PostgreSQL, perintah `npm run migrate`, `npm run seed`, `npm test`, `npm run coverage`, serta panduan menjalankan `npm run load-test`.
4. **Penambahan Dokumentasi Week 15 & Penyelarasan README Pekan Sebelumnya:** Menambahkan [docs/README-Week15-Monitoring-Refactoring.md](../README-Week15-Monitoring-Refactoring.md) beserta laporan lengkap `docs/tugas/week15-tugas.md`, menyertakan tautan video E2E Testing, serta memperbaiki seluruh tautan relatif dan penamaan direktori `tugas/` → `docs/tugas/` pada `docs/README-Week8-CRUD.md` hingga `docs/README-Week14-Telegram.md`.

# Week 11 — Pengujian Library Integrated Management

## Unit testing
Vitest menguji logika aplikasi secara terpisah menggunakan fixture (`tests/fixtures/katalog.js`) dan mock untuk ketergantungan database Sequelize serta SDK Google Gemini. Cakupan unit test meliputi:
- `tests/unit/utils/helpers.test.js`: pencarian katalog (`filterItems`), format durasi server (`formatUptime`), format tanggal WIB (`formatTimestamp`), dan warna status HTTP (`getStatusColor`).
- `tests/unit/utils/validate.test.js`: skema validasi Joi untuk produk, parameter ID, peminjaman (`validate.js`), serta validasi input chat (`validateChatInput.js`).
- `tests/unit/utils/logger.test.js`: pencatatan request HTTP pada middleware `logger.js`.
- `tests/unit/services/gemini.service.test.js`: penyusunan konteks buku dari database, fallback katalog kosong/error DB, dan error handling saat respons AI kosong.
- `tests/unit/controllers/apiControllers.test.js` & `chat.controller.test.js`: pengujian controller API produk, kategori, peminjaman, status server, dan chat AI.

Perintah yang digunakan adalah `npm run test:unit`.

![Hasil unit testing](tugas11/w11-unit-testing.png)

## Integration testing
Supertest mengirim request HTTP ke router Express proyek (`route -> middleware logger & Joi -> controller -> model/service mock -> response`):
- `tests/integration/chat.test.js`: `POST /api/chat` untuk jawaban sukses (`200`), validasi input gagal (`400`), gangguan API key (`503`), dan respons kosong AI (`500`).
- `tests/integration/produk.test.js`: `GET /api/status`, `GET /api/produk`, `GET /api/produk/:id`, `POST /api/produk`, `PUT /api/produk/:id`, `DELETE /api/produk/:id`, dan `GET /api/kategori` (`200`, `201`, `400`, `404`).
- `tests/integration/peminjaman.test.js`: `GET /api/peminjaman`, `POST /api/peminjaman`, dan `DELETE /api/peminjaman/:id` (`200`, `201`, `400`, `404`).
- `tests/integration/app.test.js`: integrasi penuh melalui `app.js` dan `webRoutes` (`/api/status`, `/katalog`, `/jadwal/7`, `/log-peminjaman`, `/admin`, serta handler `404`).

Perintah yang digunakan adalah `npm run test:integration`.

![Hasil integration testing](tugas11/w11-integration-testing.png)

## Code coverage
Perintah `npm run coverage` menghitung cakupan JavaScript backend menggunakan provider `v8`. Nilai berikut diambil dari bagian **Coverage summary** pada terminal (`10 test files, 63 tests passed`):

| Statements | Branches | Functions | Lines |
| --- | --- | --- | --- |
| 81.29% | 65.76% | 92% | 81.2% |

![Ringkasan code coverage](tugas11/w11-code-coverage.png)

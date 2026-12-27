# PPAW — Week 11: Implementasi Unit Testing, Integration Testing, dan Code Coverage

Dokumentasi implementasi **Unit Testing**, **Integration Testing**, dan **Code Coverage** menggunakan **Vitest**, **Supertest**, dan **@vitest/coverage-v8** pada project **Pustaka LIM (Library Integrated Management)** (`PAW-Project-LIM`).

---

## Ringkasan Pengembangan

Melanjutkan project dari minggu-minggu sebelumnya, milestone **Week 11** menambahkan rangkaian pengujian otomatis untuk memastikan fungsi individual maupun integrasi antar-komponen Express (`route -> middleware -> controller -> service/model -> response`) berjalan sesuai spesifikasi serta mengukur cakupan kode (*code coverage*).

---

## Teknologi & Konfigurasi Testing

| Komponen | Keterangan |
| :--- | :--- |
| **Test Runner** | `vitest` (`5.1.2`) |
| **HTTP Integration Client** | `supertest` (`^7.3.2`) |
| **Coverage Provider** | `@vitest/coverage-v8` (`5.1.2`) |
| **Konfigurasi** | `vitest.config.js` (environment `node`, setup file `tests/setup/test-setup.js`, reporter `text`, `text-summary`, `html`) |

### Script Pengujian (`package.json`)

```json
{
  "test": "vitest run",
  "test:unit": "vitest run tests/unit --reporter=verbose",
  "test:integration": "vitest run tests/integration --reporter=verbose",
  "coverage": "vitest run --coverage"
}
```

---

## Struktur Folder Testing

```text
LIM/
├── tests/
│   ├── fixtures/
│   │   └── katalog.js                       # Data dummy katalog buku, kategori, & peminjaman
│   ├── setup/
│   │   └── test-setup.js                    # Set NODE_ENV=test & vi.clearAllMocks() sebelum tiap test
│   ├── unit/
│   │   ├── controllers/
│   │   │   ├── apiControllers.test.js       # Unit test controller status, produk, kategori, peminjaman
│   │   │   └── chat.controller.test.js      # Unit test controller POST /api/chat (200, 503, 500)
│   │   ├── services/
│   │   │   └── gemini.service.test.js       # Unit test context builder DB & generateChatResponse
│   │   └── utils/
│   │       ├── helpers.test.js              # Unit test filterItems, formatUptime, formatTimestamp, getStatusColor
│   │       ├── logger.test.js               # Unit test middleware logger HTTP
│   │       └── validate.test.js             # Unit test skema validasi Joi & validateChatInput
│   └── integration/
│       ├── app.test.js                      # Integration test app.js & webRoutes (/katalog, /jadwal/7, /log-peminjaman, /admin, 404)
│       ├── chat.test.js                     # Integration test POST /api/chat (401, 200, 400, 503, 500)
│       ├── peminjaman.test.js               # Integration test GET/POST/DELETE /api/peminjaman
│       └── produk.test.js                   # Integration test /api/status, CRUD /api/produk, & /api/kategori
├── docs/tugas/
│   ├── week11-tugas.md                      # Laporan resmi Week 11 beserta 3 screenshot bukti pengujian
│   └── tugas11/
│       ├── w11-unit-testing.png             # Screenshot Unit Testing
│       ├── w11-integration-testing.png      # Screenshot Integration Testing
│       └── w11-code-coverage.png            # Screenshot Code Coverage
└── vitest.config.js                         # Konfigurasi Vitest & V8 coverage
```

---

## Cakupan Pengujian

### 1. Unit Testing (`tests/unit/` — 6 file, 32 test case)
Menguji unit fungsi, middleware, service, dan controller secara terisolasi menggunakan mock untuk Sequelize dan Google Gemini SDK:
- `helpers.test.js` (11 test): Pencarian katalog (`filterItems`), format durasi (`formatUptime`), format tanggal WIB (`formatTimestamp`), dan warna status ANSI (`getStatusColor`).
- `validate.test.js` (6 test): Validasi Joi untuk `createProductSchema`, `updateProductSchema`, `productIdParamSchema`, `createLoanSchema`, dan `validateChatInput`.
- `logger.test.js` (2 test): Pencatatan method, path/`req.url`, status HTTP, dan pemanggilan `next()`.
- `gemini.service.test.js` (4 test): Penyusunan konteks katalog dari database, fallback katalog kosong/error DB, dan error jika respons AI kosong.
- `chat.controller.test.js` (3 test): Status `200`, `503` (API Key bermasalah), dan `500` (kesalahan umum).
- `apiControllers.test.js` (6 test): `getStatus`, `getProduk`, `getProdukById`, `createProduk`, `updateProduk`, `deleteProduk`, `getKategori`, serta transaksi `peminjaman`.

### 2. Integration Testing (`tests/integration/` — 4 file, 34 test case)
Menguji alur HTTP end-to-end menggunakan **Supertest** (`route -> middleware auth/RBAC/logger/Joi -> controller -> model/service mock -> response`):
- `produk.test.js` (15 test): `GET /api/status`, `GET /api/produk`, `GET /api/produk/:id`, `POST /api/produk`, `PUT /api/produk/:id`, `DELETE /api/produk/:id`, dan `GET /api/kategori` (termasuk RBAC `403`, validasi `400`, dan `404`).
- `peminjaman.test.js` (8 test): `GET /api/peminjaman`, `POST /api/peminjaman`, dan `DELETE /api/peminjaman/:id` (`401`, `200`, `201`, `400`, `404`).
- `chat.test.js` (7 test): `POST /api/chat` (`401`, `200`, `400` input kosong / >500 karakter / tanpa `message`, `503`, `500`).
- `app.test.js` (4 test): Integrasi `app.js` & `webRoutes` (`/api/status`, `/api/tidak-ada` 404 JSON, render HTML `/katalog`, `/jadwal/7`, `/log-peminjaman`, `/admin`, serta redirect route web tak dikenal).

### 3. Code Coverage & Dokumentasi (`docs/tugas/week11-tugas.md`)
Hasil pengukuran coverage menggunakan `npm run coverage` yang terdokumentasi pada [docs/tugas/week11-tugas.md](tugas/week11-tugas.md) (beserta screenshot di `docs/tugas/tugas11/`: `w11-unit-testing.png`, `w11-integration-testing.png`, dan `w11-code-coverage.png`):

| Statements | Branches | Functions | Lines |
| :---: | :---: | :---: | :---: |
| `81.29%` | `65.76%` | `92%` | `81.2%` |

---

## Cara Menjalankan Pengujian

```bash
# Menjalankan seluruh unit test
npm run test:unit

# Menjalankan seluruh integration test
npm run test:integration

# Menjalankan seluruh test (unit + integration)
npm test

# Menjalankan test sekaligus mengukur code coverage
npm run coverage
```

> **Catatan**: Integration test menggunakan `supertest` yang melakukan *bind* ke port lokal `127.0.0.1` secara dinamis, sehingga harus dijalankan di environment yang mengizinkan koneksi loopback lokal.

---

## Repository & Ketentuan Commit

- **Repository Project**: Melanjutkan repository `PAW-Project-LIM`
- **Repository Referensi**: `https://github.com/Kakonoomoide/PAW-ANTARA-WEEK10`
- **Commit pada Repo**:
  - `7556101` — `Week11(test): configure vitest, test setup, and code coverage`
  - `d38f7b2` — `Week11(test): implement unit testing for utils, middlewares, services, and controllers`
  - `21d5f7a` — `Week11(test): add integration testing for produk, peminjaman, chat, and app routes`
  - `a33eb14` — `Week11(docs): add week11 testing report and screenshots`

---

## Checklist Week 11

- [x] Melanjutkan project sebelumnya tanpa membuat repository baru.
- [x] Unit testing diimplementasikan dengan Vitest pada `tests/unit/`.
- [x] Integration testing diimplementasikan dengan Supertest pada `tests/integration/`.
- [x] Fixtures dan setup test dipisahkan pada `tests/fixtures/` dan `tests/setup/`.
- [x] Code coverage dikonfigurasi dengan `@vitest/coverage-v8` (`vitest.config.js`).
- [x] File laporan dan tiga screenshot pengujian tersedia di [docs/tugas/week11-tugas.md](tugas/week11-tugas.md).
- [x] Perubahan kode dan dokumentasi telah di-commit dan di-push ke GitHub.

# Pustaka LIM — Library Integrated Management

Pustaka LIM (*Library Integrated Management*) merupakan aplikasi web manajemen perpustakaan yang dikembangkan sebagai project berkelanjutan mata kuliah Praktikum Pengembangan Aplikasi Web (PPAW) oleh Kelompok 2. Aplikasi ini dibangun menggunakan Node.js (ESM), Express.js, EJS, Tailwind CSS, dan PostgreSQL (Sequelize ORM) untuk mengelola katalog buku, kategori, peminjaman, serta data member dengan autentikasi JWT & otorisasi RBAC (`pustakawan` dan `member`). Aplikasi ini juga terintegrasi dengan Google Gemini AI sebagai asisten pustaka, Telegram Bot (*Long Polling* & notifikasi transaksi otomatis berbasis *shared service* DRY), menerapkan validasi/sanitasi keamanan web (Joi, HTML escaping, CSP), dilengkapi *unit* & *integration testing* (Vitest + Supertest), *performance monitoring* (`X-Request-Id`, structured request logging, `/health`, `/ready`, `/api/metrics`), script *load testing* HTTP, serta dokumentasi kode JSDoc.

Repository ini merupakan **Project Berkelanjutan** mata kuliah Praktikum Pengembangan Aplikasi Web (**PPAW**) oleh **Kelompok 2**.

---

## Anggota Kelompok 2

| No | Nama Mahasiswa | NIM |
| :-: | :--- | :-: |
| 1 | Rizqi Maulana Fitrah | `20240140113` |
| 2 | Muhammad Rasyid Ridha Aqimuddin | `20240140151` |
| 3 | Rizki Fadhil Budiastanto | `20240140112` |
| 4 | Akhmad Rezky Utama | `20240140261` |
| 5 | Faid Arya Pamungkas | `20240140108` |
| 6 | Muhammad Lutfi Sirajul Huda | `20240140134` |

---

## Fitur Utama

- **Autentikasi & Otorisasi (JWT + RBAC):** Login/logout aman berbasis JWT dalam HttpOnly Cookie dengan pemisahan hak akses antara peran `pustakawan` dan `member`.
- **Katalog & Pencarian Buku:** Daftar koleksi buku terhubung PostgreSQL dengan filter kategori, status ketersediaan, serta pencarian teks (*parameterized query* Sequelize).
- **Manajemen Peminjaman Transaksional:** Pengajuan dan pembatalan peminjaman buku berbasis transaksi atomik Sequelize dengan pembaruan status ketersediaan buku secara konsisten.
- **Panel Administrasi Pustakawan:** CRUD koleksi buku, manajemen akun member, pemantauan seluruh riwayat peminjaman, dan halaman status sistem.
- **Asisten Pustaka AI (Google Gemini):** Widget chat interaktif yang menjawab pertanyaan seputar katalog buku dengan *guardrails* domain, klasifikasi error API (429/503/500), dan pencatatan latensi.
- **Integrasi Telegram Bot:** Notifikasi otomatis ke admin saat terjadi peminjaman atau pembatalan buku, serta perintah admin (`/start`, `/statistik`, `/kategori`, `/cari`) berbasis *shared service* DRY.
- **Keamanan Web:** Sanitasi input server-side, validasi Joi terpusat di `validators/`, HTML escaping (`<%= %>` & `escapeHtml` di `public/js/helpers.js`), serta header keamanan & Content Security Policy (CSP).
- **Monitoring Performa & Observabilitas:** Header pelacakan `X-Request-Id`, *structured JSON request logging* tanpa data sensitif, endpoint `/health`, `/ready`, dan `/api/metrics` (p50, p95, p99, total request, status HTTP, error 5xx, penggunaan memori), serta script uji beban (`npm run load-test`).

---

## Dokumentasi README Tiap Pekan

Setiap milestone pengembangan didokumentasikan secara terpisah pada direktori `docs/`:

| Pekan / Tahap | Topik | Dokumentasi |
| :--- | :--- | :--- |
| **Week 7** | Integrasi Frontend, REST API, dan Middleware Logger | [docs/README-Week7.md](docs/README-Week7.md) |
| **Project Berkelanjutan (Database & CRUD)** | Integrasi Database PostgreSQL (Sequelize ORM) dan Implementasi CRUD | [docs/README-Week8-CRUD.md](docs/README-Week8-CRUD.md) |
| **Project Berkelanjutan (Generative AI)** | Integrasi Generative AI menggunakan Google Gemini & Guardrails | [docs/README-Week9-10-Gemini.md](docs/README-Week9-10-Gemini.md) |
| **Week 11 (Testing & Coverage)** | Implementasi Unit Testing, Integration Testing, dan Code Coverage | [docs/README-Week11-Testing.md](docs/README-Week11-Testing.md) |
| **Week 12 (Web Security)** | Validasi Input Server-Side, Sanitasi, HTML Escaping, SQLi, XSS, & CSP | [docs/README-Week12-Security.md](docs/README-Week12-Security.md) |
| **Week 13 (Evaluasi Generative AI)** | Evaluasi Relevansi, Guardrail, Error Handling API AI, Latency, & Konsistensi Prompt | [docs/README-Week13-AI-Evaluation.md](docs/README-Week13-AI-Evaluation.md) |
| **Week 14 (Integrasi Telegram Bot)** | Notifikasi Proses Bisnis Otomatis, Admin Bot Commands, Long Polling, & Reuse Logic (DRY) | [docs/README-Week14-Telegram.md](docs/README-Week14-Telegram.md) |
| **Week 15 (Refactoring, Monitoring, & Load Testing)** | Code Review, Refactoring, Performance Monitoring, Load Testing, JSDoc, & E2E | [docs/README-Week15-Monitoring-Refactoring.md](docs/README-Week15-Monitoring-Refactoring.md) |

> Laporan tugas mingguan tersedia di: [docs/tugas/Tugas8.md](docs/tugas/Tugas8.md), [docs/tugas/week11-tugas.md](docs/tugas/week11-tugas.md), [docs/tugas/week12-tugas.md](docs/tugas/week12-tugas.md), [docs/tugas/week13-tugas.md](docs/tugas/week13-tugas.md), [docs/tugas/week14-tugas.md](docs/tugas/week14-tugas.md), [docs/tugas/week15-tugas.md](docs/tugas/week15-tugas.md), tautan [Video E2E Testing Kelompok 2](https://1drv.ms/v/c/e3ab690160c2be1b/IQC2nq6pEVxJQ777oC86Op7YASgsyEfISOcTy8tYFBp_-hQ?e=Ub81sf), serta kumpulan **Structural & Behavioral Diagram UML** di [docs/uml/diagram-uml.md](docs/uml/diagram-uml.md).

---

## Ringkasan Teknologi & Dependency

- **Runtime & Backend**: Node.js (ESM), Express.js (`^5.3.0`), `cookie-parser` (`^1.4.7`), `dotenv` (`^18.0.9`)
- **View Engine & Styling**: EJS (`^7.0.2`), Tailwind CSS (via CDN)
- **Database & ORM**: PostgreSQL (`pg` `^8.23.1`, `pg-hstore` `^2.3.4`) + Sequelize (`^6.37.8`) & `sequelize-cli` (`^6.6.5`)
- **Validasi & Keamanan**: Joi (`^18.3.2`), sanitasi server-side (`sanitizeText`/`sanitizeObject`), HTML escaping (`<%= %>` & `public/js/helpers.js`), *parameterized query* Sequelize, serta security headers & CSP
- **Autentikasi & Otorisasi**: `jsonwebtoken` (`^9.0.3`) via HttpOnly Cookie, `bcrypt` (`^6.0.0`), & RBAC (`pustakawan`, `member`)
- **Generative AI**: Google Gemini API (`@google/generative-ai` `^0.24.1`)
- **Integrasi Messaging & Bot**: Telegram Bot API (`node-telegram-bot-api` `^2.5.0`, Long Polling)
- **Testing & Performance**: Vitest (`5.1.2`), Supertest (`^7.3.2`), `@vitest/coverage-v8` (`5.1.2`), serta script load testing Node.js (`scripts/load-test.js`)

---

## Struktur Folder Project

```text
LIM/
├── config/                 # Konfigurasi app, auth/JWT, RBAC, PostgreSQL, Sequelize CLI, Gemini API, & Telegram Bot
├── controllers/            # Handler web EJS, REST API, auth, member, AI chat, & monitoring performa
├── database/               # Skema SQL PostgreSQL (schema_postgres.sql)
├── docs/                   # README tiap pekan, laporan tugas (docs/tugas/), & diagram UML (docs/uml/)
├── middlewares/            # Structured HTTP logger (X-Request-Id), sanitasi & validasi Joi, autentikasi JWT, & RBAC
├── migrations/             # Migrasi skema database, indeks, & constraint Sequelize CLI
├── models/                 # Model Sequelize (User, Kategori, Produk, Peminjaman)
├── public/                 # Aset statis frontend (style.css & skrip eksternal terpisah di public/js/)
├── routes/                 # Routing monitoring, web EJS, API CRUD, auth, member, & chat AI
├── scripts/                # Script utilitas & uji beban HTTP (load-test.js)
├── seeders/                # Seeder data awal idempoten (database.seeder.js)
├── services/               # Shared service perpustakaan (DRY), metrik performa, Google Gemini AI, & Telegram Bot
├── tests/                  # Unit test (controllers, middlewares, services, utils), integration test, fixtures, & setup
├── utils/                  # Fungsi helper terdokumentasi JSDoc (timestamp WIB, uptime, filter, sanitasi, format produk)
├── validators/             # Skema validasi Joi terpisah per domain (auth, chat, common, loan, member, product)
├── views/                  # Template EJS bersih tanpa inline script & partials (head, sidebar, chatWidget)
├── .env.example            # Contoh konfigurasi environment variables
├── app.js                  # Entry point Express.js
├── package.json            # Metadata project, dependencies, dan scripts
└── vitest.config.js        # Konfigurasi Vitest & V8 code coverage
```

---

## Persyaratan & Cara Menjalankan Project

### Prasyarat
- **Node.js** v20+ dan **npm**
- **PostgreSQL** aktif pada host/port lokal atau server yang dikonfigurasi

### 1. Instalasi Dependencies

```bash
npm install
```

### 2. Konfigurasi Environment (`.env`)

Salin `.env.example` menjadi `.env`, lalu sesuaikan kredensial PostgreSQL, `JWT_SECRET`, `GEMINI_API_KEY`, serta `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID`:

```bash
cp .env.example .env
```

Variabel yang digunakan pada `.env`:

```env
PORT=3000
NODE_ENV=development
APP_NAME="Library Integrated Management (LIM)"

DB_DIALECT=postgres
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_NAME=db_lim_library

GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
SIMULATE_AI_QUOTA_EXCEEDED=false

JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=1d

TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TELEGRAM_CHAT_ID=your_telegram_admin_chat_id_here
```

> Pastikan file `.env` tidak di-commit ke repository (sudah tercantum pada `.gitignore`).

### 3. Persiapan Database (Migrasi & Seeding)

Pastikan database PostgreSQL (`db_lim_library`) sudah dibuat, lalu jalankan migrasi (opsional jika menggunakan Sequelize CLI) dan seeder untuk pengisian data awal:

```bash
# Menjalankan migrasi Sequelize CLI
npm run migrate

# Sinkronisasi tabel & pengisian data awal idempoten
npm run seed
```

Akun bawaan hasil seeder (`seeders/database.seeder.js`):
- **Pustakawan**: `pustakawan@lim.ac.id` / `pustakawan123`
- **Member**: `naya@lim.ac.id` / `member123`

### 4. Menjalankan Server

```bash
# Mode development (nodemon)
npm run dev

# Mode produksi
npm start
```

Akses aplikasi melalui browser di `http://localhost:3000`.

---

## Ringkasan Endpoint Utama

### Endpoint Monitoring & Kesehatan Server (Publik)
| Method | Endpoint | Keterangan |
| :---: | :--- | :--- |
| `GET` | `/health` | Memeriksa apakah proses server aktif dan merespons request (menyertakan `X-Request-Id` & `uptime`). |
| `GET` | `/ready` | Memeriksa kesiapan aplikasi dan koneksi database PostgreSQL (`200` jika siap, `503` jika DB terputus). |
| `GET` | `/api/metrics` | Menampilkan ringkasan metrik performa (`p50`, `p95`, `p99`, `totalRequests`, `httpStatus`, `error5xx`, `memoryUsage`). |

### Halaman Web (EJS)
- `GET /login` — Halaman masuk aplikasi.
- `GET /` — Mengarahkan otomatis ke `/admin` (pustakawan), `/katalog` (member), atau `/login` (belum login).
- `GET /katalog`, `GET /jadwal`, `GET /jadwal/:id`, `GET /log-peminjaman` — Halaman katalog, peminjaman, dan riwayat pinjam.
- `GET /admin`, `GET /admin/members`, `GET /admin/peminjaman`, `GET /admin/status` — Panel manajemen khusus pustakawan.

### REST API (`/api`)
- **Autentikasi:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Buku / Produk & Kategori:** `GET /api/produk`, `GET /api/produk/:id`, `POST /api/produk`, `PUT /api/produk/:id`, `DELETE /api/produk/:id`, `GET /api/kategori` *(alias `/api/books` juga tersedia)*
- **Peminjaman:** `GET /api/peminjaman`, `POST /api/peminjaman`, `DELETE /api/peminjaman/:id`
- **Member (Pustakawan):** `GET /api/members`, `POST /api/members`, `DELETE /api/members/:id`
- **AI Chat & Status:** `POST /api/chat`, `GET /api/status`

---

## Pengujian & Load Testing

### 1. Unit Testing, Integration Testing, & Coverage

```bash
# Semua test (unit + integration)
npm test

# Hanya unit test
npm run test:unit

# Hanya integration test
npm run test:integration

# Pengukuran code coverage
npm run coverage
```

### 2. Uji Beban HTTP (Load Testing)

Pastikan server aplikasi sudah berjalan (`npm start` atau `npm run dev`), lalu jalankan script load testing pada terminal terpisah:

```bash
# Konfigurasi default (200 request per endpoint, concurrency 20)
npm run load-test

# Kustomisasi target, jumlah request, concurrency, dan endpoint
node scripts/load-test.js --url=http://localhost:3000 --requests=200 --concurrency=20 --endpoints=/health,/,/login,/ready,/api/metrics
```

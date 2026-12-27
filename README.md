# Pustaka LIM — Library Integrated Management

Pustaka LIM (Library Integrated Management) merupakan aplikasi web manajemen perpustakaan yang dikembangkan sebagai project berkelanjutan mata kuliah Praktikum Pengembangan Aplikasi Web (PPAW) oleh Kelompok 2. Aplikasi ini dibangun menggunakan Node.js, Express.js, EJS, Tailwind CSS, dan PostgreSQL (Sequelize ORM) untuk mengelola katalog buku, kategori, peminjaman, serta data member dengan sistem autentikasi JWT & RBAC (pustakawan dan member). Selain itu, aplikasi ini juga terintegrasi dengan Google Gemini AI sebagai asisten chat, Telegram Bot (Long Polling, notifikasi proses bisnis otomatis, dan command admin berbasis shared service DRY), menerapkan validasi dan sanitasi keamanan web (Joi, HTML escaping, CSP), serta dilengkapi unit dan integration testing menggunakan Vitest dan Supertest.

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

> Dokumentasi tugas tambahan juga tersedia di [docs/tugas/Tugas8.md](docs/tugas/Tugas8.md), laporan pengujian Week 11 di [docs/tugas/week11-tugas.md](docs/tugas/week11-tugas.md), laporan pengujian keamanan Week 12 di [docs/tugas/week12-tugas.md](docs/tugas/week12-tugas.md), laporan evaluasi integrasi AI Week 13 di [docs/tugas/week13-tugas.md](docs/tugas/week13-tugas.md), laporan integrasi Telegram Bot Week 14 di [docs/tugas/week14-tugas.md](docs/tugas/week14-tugas.md), serta kumpulan **Structural & Behavioral Diagram UML** di [docs/uml/diagram-uml.md](docs/uml/diagram-uml.md).

---

## Ringkasan Teknologi

- **Backend**: Node.js (ESM), Express.js (`^5.3.0`)
- **View Engine & Styling**: EJS (`^7.0.2`), Tailwind CSS (via CDN)
- **Database & ORM**: PostgreSQL (`pg`) + Sequelize (`^6.37.8`)
- **Validasi & Keamanan**: Joi (`^18.3.2`), sanitasi input server-side (`sanitizeText`/`sanitizeObject`), HTML escaping (`<%= %>` & `escapeHtml`), *parameterized query* Sequelize, serta security headers & Content Security Policy (CSP)
- **Autentikasi & Otorisasi**: JWT (`jsonwebtoken`) via HttpOnly Cookie, `bcrypt`, & RBAC (`pustakawan`, `member`)
- **Generative AI**: Google Gemini API (`@google/generative-ai`)
- **Integrasi Messaging & Bot**: Telegram Bot API (`node-telegram-bot-api` `^2.5.0`, Long Polling)
- **Testing & Coverage**: Vitest (`5.1.2`), Supertest (`^7.3.2`), `@vitest/coverage-v8` (`5.1.2`)

---

## Struktur Folder Project

```text
LIM/
├── config/                 # Konfigurasi app, auth/JWT, RBAC, PostgreSQL, Sequelize CLI, Gemini API, & Telegram Bot
├── controllers/            # Logika handler web EJS, REST API, auth, member, & AI chat
├── database/               # Skema SQL PostgreSQL (schema_postgres.sql)
├── docs/                   # README tiap pekan, laporan tugas (docs/tugas/), & diagram UML (docs/uml/)
├── middlewares/            # Logger HTTP, sanitasi & validasi Joi, autentikasi JWT, & RBAC
├── migrations/             # Migrasi skema database, indeks, & constraint Sequelize CLI
├── models/                 # Model Sequelize (User, Kategori, Produk, Peminjaman)
├── public/                 # Aset statis frontend (style.css & skrip eksternal di public/js/)
├── routes/                 # Routing web EJS, API CRUD, auth, member, & chat AI
├── seeders/                # Seeder data awal idempoten (database.seeder.js)
├── services/               # Shared service perpustakaan (DRY), Google Gemini AI, & Telegram Bot
├── tests/                  # Unit test, integration test, fixtures, & setup Vitest
├── utils/                  # Fungsi helper (timestamp WIB, uptime, filter, sanitasi, format produk, warna status)
├── validators/             # Skema validasi Joi (auth, chat, common, loan, member, product)
├── views/                  # Template EJS & partials (head, sidebar, chatWidget)
├── .env.example            # Contoh environment variables
├── app.js                  # Entry point Express.js
├── package.json            # Metadata project, dependencies, dan scripts
└── vitest.config.js        # Konfigurasi Vitest & V8 code coverage
```

---

## Cara Menjalankan Project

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

### 3. Persiapan Database & Seeding

Pastikan database PostgreSQL (`db_lim_library`) sudah dibuat, kemudian jalankan seeder untuk sinkronisasi tabel dan pengisian data awal:

```bash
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

### 5. Menjalankan Pengujian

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

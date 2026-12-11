# PPAW — Week 7: Integrasi Frontend, REST API, dan Middleware Logger

Dokumentasi implementasi **Week 7** pada project **Pustaka LIM (Library Integrated Management)** (`PAW-Project-LIM`).

---

## Deskripsi Tugas

Membangun aplikasi web sederhana berbasis arsitektur **Model-View-Controller (MVC)** menggunakan **Node.js**, **Express.js**, **EJS**, dan **Tailwind CSS (CDN)** yang mencakup:
1. Halaman frontend yang berjalan secara lokal dan merender data dari backend.
2. Endpoint REST API JSON (`GET /api/status` dan `GET /api/produk` / alias `GET /api/books`).
3. Middleware logger untuk mencatat setiap request HTTP yang masuk ke terminal backend.

---

## Ketentuan Teknologi & Arsitektur

| Komponen | Implementasi pada LIM |
| :--- | :--- |
| **Backend** | Node.js (ESM) dengan Express.js (`app.js`) |
| **View Engine** | EJS (`views/` + `views/partials/`) |
| **CSS Framework** | Tailwind CSS via CDN (`https://cdn.tailwindcss.com` pada `views/partials/head.ejs`) |
| **Arsitektur** | MVC (`config/`, `models/`, `middlewares/`, `controllers/`, `routes/`, `views/`, `utils/`) |
| **Port Lokal** | `http://localhost:3000` (konfigurasi melalui `PORT` di `.env` / `config/appConfig.js`) |

---

## Struktur Folder Week 7

```text
LIM/
├── config/
│   └── appConfig.js        # Konfigurasi aplikasi (nama app, port, apiPrefix, info kelompok)
├── models/                 # Pengelolaan data (tahap awal Week 7 menggunakan data statis array)
├── middlewares/
│   └── logger.js           # Middleware pencatatan HTTP request di terminal
├── controllers/
│   ├── apiControllers.js   # Handler endpoint REST API (/api/status, /api/produk)
│   ├── bookControllers.js  # Handler data buku
│   └── homeController.js   # Handler render halaman frontend EJS
├── routes/
│   ├── apiRoutes.js        # Definisi routing REST API
│   └── webRoutes.js        # Definisi routing halaman web EJS
├── views/
│   ├── partials/           # Komponen reusable (head.ejs, navbar.ejs, sidebar.ejs, footer.ejs)
│   ├── index.ejs           # Halaman utama / beranda
│   └── katalog.ejs         # Halaman katalog buku dari backend
├── utils/
│   └── helpers.js          # Helper format timestamp WIB, format uptime, filter data, warna status
├── app.js                  # Entry point inisialisasi Express, middleware, routes, dan server
└── package.json            # Dependencies dan script npm (start, dev)
```

---

## Implementasi Fitur Utama

### 1. Halaman Frontend (EJS + Tailwind CSS)
- Template EJS dirender oleh Express.js melalui `app.set('view engine', 'ejs')`.
- Styling menggunakan **Tailwind CSS CDN** pada `views/partials/head.ejs` serta ikon Font Awesome 6.
- Data koleksi buku dikirim dari backend ke template EJS sehingga tampilan katalog bersifat dinamis.
- Dapat diakses secara lokal melalui `http://localhost:3000` setelah server dijalankan (`npm run dev` atau `npm start`).

### 2. Endpoint REST API
Backend menyediakan endpoint JSON melalui `routes/apiRoutes.js` dan `controllers/apiControllers.js`:

- **`GET /api/status`**
  Mengirimkan status aplikasi/server dalam format JSON (nama aplikasi, versi, environment, uptime, timestamp WIB, dan status koneksi).
  Contoh response:
  ```json
  {
    "status": "success",
    "code": 200,
    "app": "Library Integrated Management (LIM)",
    "version": "2.0.0",
    "environment": "development",
    "uptime": "12 detik",
    "timestamp": "2026-11-01 00:39:41 WIB"
  }
  ```

- **`GET /api/produk`** (tersedia juga rute alias `GET /api/books`)
  Mengirimkan daftar data produk/koleksi buku dalam format array JSON.
  Contoh response:
  ```json
  [
    {
      "id": 1,
      "kode": "BOK-001",
      "nama": "Laut Bercerita",
      "penulis": "Leila S. Chudori",
      "kategori": "Action & Adventure",
      "status": "Tersedia",
      "lokasi_rak": "Rak Fiksi-01",
      "tahun": 2017
    }
  ]
  ```

> **Catatan Perkembangan**: Pada implementasi awal Week 7 (commit `ee8a12d` & `94704d3`), data buku masih berupa array statis di `models/data.js` dan endpoint utama bernama `/api/books`. Pada pengembangan selanjutnya, data dimigrasikan ke database dan endpoint `/api/produk` ditambahkan dengan `/api/books` dipertahankan sebagai alias.

### 3. Middleware Logger (`middlewares/logger.js`)
Dipasang secara global pada `app.js` (`app.use(logger)`) sebelum route agar setiap request yang masuk tercatat di console/terminal backend:
- **Metode HTTP**: `GET`, `POST`, `PUT`, `DELETE`, dll. (`req.method`)
- **Path / Endpoint**: `req.originalUrl || req.url`
- **Status Response HTTP**: `res.statusCode` dengan pewarnaan ANSI (`getStatusColor`)
- **Timestamp & Durasi**: `formatTimestamp()` (format `YYYY-MM-DD HH:mm:ss WIB`) serta latensi eksekusi dalam `ms` saat event `res.on('finish')` dipicu.

Contoh output log di terminal:
```text
[2026-11-01 00:55:47 WIB] GET /api/status -> 200 (4ms)
[2026-11-01 00:56:02 WIB] GET /api/produk -> 200 (7ms)
```

---

## Cara Menjalankan & Pengujian Singkat

```bash
npm install
npm run dev
```

Uji endpoint melalui browser, Postman, atau `curl`:
- Buka `http://localhost:3000` untuk halaman frontend.
- Buka/request `http://localhost:3000/api/status` dan `http://localhost:3000/api/produk` untuk memeriksa output JSON serta memantau log di terminal.

---

## Repository & Ketentuan Commit

- **Nama Repository Kelompok**: `PAW-Project-LIM`
- **Repository Referensi**: `https://github.com/Kakonoomoide/PAW-Wekk7-identity`
- **Format Commit Week 7**:
  - `Week7(feat): change ui to tailwind and fix the design`
  - `Week7(feat): add status and product API endpoints`

---

## Checklist Week 7

- [x] Halaman frontend berhasil ditampilkan melalui `http://localhost:3000`.
- [x] Endpoint `GET /api/status` mengirimkan response JSON yang valid.
- [x] Endpoint `GET /api/produk` (dan alias `GET /api/books`) mengirimkan array JSON.
- [x] Middleware logger mencatat method HTTP, path, status response, dan timestamp di terminal.
- [x] Struktur folder MVC (`config/`, `models/`, `middlewares/`, `controllers/`, `routes/`, `views/`, `utils/`, `app.js`, `package.json`) diterapkan sesuai tanggung jawab masing-masing.
- [x] Repository GitHub bersama dibuat sesuai ketentuan dan seluruh anggota kelompok diundang sebagai collaborator.
- [x] Perubahan kode telah di-commit dan di-push ke GitHub.

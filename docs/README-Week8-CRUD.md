# PPAW — Project Berkelanjutan: Integrasi Database dan Implementasi CRUD

Dokumentasi lanjutan project **Pustaka LIM (Library Integrated Management)** (`PAW-Project-LIM`) untuk milestone **Integrasi Database dan Implementasi CRUD (Create, Read, Update, Delete)**.

> Catatan penamaan: Pada repositori ini, dokumentasi awal milestone ini tersimpan pada [docs/tugas/Tugas8.md](tugas/Tugas8.md) (semula menggunakan MySQL/`mysql2`), kemudian disempurnakan dengan migrasi ke **PostgreSQL + Sequelize ORM + Validasi Joi** pada commit `Week10` (`79c7d59` & `11dc324`).

---

## Ringkasan Pengembangan

Melanjutkan fondasi **Week 7**, seluruh data aplikasi dipindahkan dari array statis ke **database relasional PostgreSQL** yang dikelola menggunakan **Sequelize ORM**, dilengkapi:
1. Skema tabel relasional dan seeder data awal (`database/schema_postgres.sql` dan `seeders/seed.js`).
2. Endpoint REST API CRUD lengkap (`GET`, `POST`, `PUT`, `DELETE`) dengan validasi input **Joi**.
3. Integrasi antarmuka frontend EJS (`views/admin.ejs`, `views/katalog.ejs`, `views/jadwal.ejs`, `views/log.ejs`) yang membaca dan mengubah data langsung di database melalui backend.
4. Middleware logger tetap aktif mencatat seluruh metode HTTP (`GET`, `POST`, `PUT`, `DELETE`).

---

## Integrasi Database

### Konfigurasi Koneksi (`config/db.js`)
- Menggunakan **Sequelize ORM** dengan dialect **PostgreSQL** (`pg` & `pg-hstore`) serta connection pool (`max: 10, min: 0, acquire: 30000, idle: 10000`).
- Kredensial database (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) dipisahkan pada file `.env` dan dilindungi dari unggahan ke GitHub melalui `.gitignore`.
- Fungsi `testDbConnection()` memverifikasi koneksi database saat server dijalankan dan ditampilkan pula pada endpoint `GET /api/status`.

### Struktur Tabel & Relasi (`database/schema_postgres.sql` & `models/`)
1. **`kategori`** (`models/kategori.js`) — `id`, `nama`, `tipe`, `deskripsi`, `created_at`, `updated_at`.
2. **`produk`** (`models/produk.js`) — `id`, `kode`, `nama`, `penulis`, `kategori_id` (FK -> `kategori.id`), `status` (`Tersedia`/`Dipinjam`), `lokasi_rak`, `tahun`, `cover_bg`, `deskripsi`, `created_at`, `updated_at`.
3. **`peminjaman`** (`models/peminjaman.js`) — `id`, `kode`, `produk_id` (FK -> `produk.id`), `user_id` (FK -> `users.id`), `peminjam_nama`, `tanggal_pinjam`, `tanggal_kembali`, `sisa_waktu`, `status`, `catatan`, `created_at`, `updated_at`.

### Data Awal / Seeding (`seeders/seed.js`)
Menjalankan perintah `npm run seed` akan menyinkronkan skema tabel dan mengisi data awal secara idempoten (56 kategori genre Fiksi & Non-Fiksi, 11 koleksi buku awal `BOK-001` s.d. `BOK-011`, serta 3 data log peminjaman `LOAN-001` s.d. `LOAN-003`).

---

## Endpoint REST API CRUD

Seluruh operasi CRUD ditangani oleh `routes/apiRoutes.js`, divalidasi dengan Joi (`middlewares/validate.js`), dan diproses melalui Sequelize model di `controllers/apiControllers.js`:

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Memeriksa status server, uptime, timestamp WIB, dan status koneksi PostgreSQL |
| `GET` | `/api/produk` | Mengambil seluruh data buku dari database (mendukung query `search`, `kategori`, `status`, `wrap=true`) |
| `GET` | `/api/produk/:id` | Mengambil detail satu buku berdasarkan `id` numerik atau `kode` buku (`BOK-001`) |
| `POST` | `/api/produk` | Menambahkan data buku baru ke database (`201 Created`) |
| `PUT` | `/api/produk/:id` | Memperbarui data buku berdasarkan `id`/`kode` di database (`200 OK`) |
| `DELETE` | `/api/produk/:id` | Menghapus data buku dari database (`200 OK`) |
| `GET` | `/api/kategori` | Mengambil seluruh daftar kategori buku |
| `GET` | `/api/peminjaman` | Mengambil daftar riwayat dan statistik peminjaman |
| `POST` | `/api/peminjaman` | Membuat transaksi peminjaman baru & memperbarui status buku menjadi `Dipinjam` |
| `DELETE` | `/api/peminjaman/:id` | Membatalkan peminjaman & mengembalikan status buku menjadi `Tersedia` |

> Endpoint `/api/books` dan `/api/books/:id` tetap disediakan sebagai alias untuk kompatibilitas. Pada versi akhir aplikasi, endpoint telah dilindungi middleware autentikasi JWT & RBAC (`middlewares/auth.js`), sehingga pengujian via Postman/Thunder Client perlu melakukan login terlebih dahulu melalui `POST /api/auth/login`.

---

## Pengembangan Frontend CRUD

Halaman frontend menggunakan **EJS** + **Tailwind CSS (CDN)** dan berkomunikasi dengan backend menggunakan **Fetch API**:
- **Katalog Buku (`views/katalog.ejs`)**: Menampilkan daftar buku langsung dari PostgreSQL dengan fitur pencarian dan filter kategori/status.
- **Panel Admin (`views/admin.ejs`)**: Antarmuka manajemen koleksi buku lengkap:
  - **Read & Status**: Kartu pemantau `GET /api/status` dan tabel koleksi `GET /api/produk`.
  - **Detail**: Modal detail buku melalui `GET /api/produk/:id`.
  - **Create**: Modal tambah buku baru (`POST /api/produk`).
  - **Update**: Modal edit buku terisi otomatis (`PUT /api/produk/:id`).
  - **Delete**: Modal konfirmasi hapus permanen (`DELETE /api/produk/:id`).
- **Jadwal & Log Peminjaman (`views/jadwal.ejs` & `views/log.ejs`)**: Formulir transaksi peminjaman dan riwayat peminjaman yang tersinkronisasi dengan database.

---

## Middleware Logger

Middleware `middlewares/logger.js` tetap berjalan dan mencatat seluruh request CRUD (`GET`, `POST`, `PUT`, `DELETE`), path endpoint, status HTTP (`200`, `201`, `400`, `404`, `500`), timestamp WIB, serta durasi eksekusi ke terminal backend.

---

## Pengujian Backend & Frontend

### Pengujian Backend (Postman / Thunder Client)
1. Login melalui `POST /api/auth/login` untuk memperoleh cookie sesi JWT (gunakan akun pustakawan `pustakawan@lim.ac.id` / `pustakawan123` untuk akses penuh CRUD).
2. Uji `GET /api/produk` dan `GET /api/produk/:id` untuk memastikan pembacaan data dari PostgreSQL.
3. Uji `POST /api/produk` dengan payload JSON valid dan periksa status `201 Created` serta data tersimpan di PostgreSQL.
4. Uji `PUT /api/produk/:id` untuk memverifikasi pembaruan data pada database.
5. Uji `DELETE /api/produk/:id` untuk memastikan data terhapus dari database.

### Pengujian Frontend
1. Jalankan server (`npm run dev`), login pada `/login`, dan buka `/admin` serta `/katalog`.
2. Tambah buku melalui modal `+ Tambah Produk Baru` dan verifikasi data langsung muncul di tabel serta tersimpan di database.
3. Edit data buku melalui tombol edit dan pastikan perubahan bertahan setelah halaman di-refresh.
4. Hapus buku melalui dialog konfirmasi dan pastikan data terhapus dari tampilan maupun database.

---

## Repository & Ketentuan Commit

- **Repository Project**: Melanjutkan repository `PAW-Project-LIM`
- **Repository Referensi**: `https://github.com/Kakonoomoide/PAW-ANTARA-WEEK9`
- **Contoh Commit pada Repo**:
  - `Week10(feat): integrasikan koneksi database`
  - `Week10(refactor): fokus pada panel admin CRUD dan skema koneksi database perpustakaan`
  - `Week10(refactor): migrasi ORM PostgreSQL, validasi Joi, perbaikan layout dan pembersihan UI`

---

## Checklist Database & CRUD

- [x] Database PostgreSQL berhasil terhubung dengan backend melalui `config/db.js`.
- [x] Database memiliki struktur tabel relasional dan data awal hasil `npm run seed`.
- [x] Endpoint Create (`POST /api/produk`) berhasil menambahkan data ke database.
- [x] Endpoint Read (`GET /api/produk` & `GET /api/produk/:id`) berhasil mengambil data dari database.
- [x] Endpoint Update (`PUT /api/produk/:id`) berhasil memperbarui data di database.
- [x] Endpoint Delete (`DELETE /api/produk/:id`) berhasil menghapus data dari database.
- [x] Seluruh operasi CRUD teruji melalui backend (Postman/Thunder Client) dan frontend (`/admin`).
- [x] Frontend menampilkan dan memperbarui data langsung dari database melalui backend.
- [x] Middleware logger tetap mencatat seluruh request CRUD (`GET`, `POST`, `PUT`, `DELETE`).
- [x] Perubahan terbaru telah di-commit dan di-push ke repository yang sama.

# PPAW — Week 14: Implementasi Integrasi Telegram pada Aplikasi Web

Dokumentasi implementasi dan pengujian integrasi **Telegram Bot** (`@lim_pustakawan_bot`) pada aplikasi **Pustaka LIM (Library Integrated Management)** (`PAW-Project-LIM`) menggunakan mekanisme **Long Polling**, notifikasi proses bisnis otomatis, *admin bot commands*, serta penerapan prinsip **DRY (*Don't Repeat Yourself*)** melalui *shared service*.

---

## Ringkasan Pengembangan

Melanjutkan project dari **Week 13**, milestone **Week 14** menghubungkan aplikasi web Pustaka LIM dengan **Telegram Bot API** (`node-telegram-bot-api` v2.5.0, ESM) sebagai kanal komunikasi dua arah antara backend perpustakaan dan admin/pustakawan:

1. **Notifikasi Otomatis Proses Bisnis:** Mengirimkan notifikasi transaksi secara otomatis ke Telegram admin setiap kali peminjaman buku baru (`POST /api/peminjaman`) atau pembatalan peminjaman (`DELETE /api/peminjaman/:id`) berhasil di-commit ke PostgreSQL, tanpa memblokir atau menggagalkan proses bisnis web apabila pengiriman ke Telegram mengalami kendala.
2. **Interaksi Admin via Bot Command:** Menyediakan perintah `/start`, `/statistik`, `/kategori`, dan `/cari <kata kunci>` yang mengambil data *real-time* dari database PostgreSQL dan dibatasi khusus untuk `TELEGRAM_CHAT_ID` admin.
3. **Mekanisme Long Polling & Reuse Logic (DRY):** Menjalankan satu instance *singleton* Long Polling bersama server Express, serta berbagi *service* query perpustakaan (`services/library.service.js`) antara antarmuka web EJS dan Telegram Bot.

Laporan lengkap beserta seluruh bukti screenshot tersedia pada [docs/tugas/week14-tugas.md](tugas/week14-tugas.md).

---

## Rincian Implementasi Telegram Bot (Week 14)

| Area | Lokasi File | Perubahan Utama |
| :--- | :--- | :--- |
| **Konfigurasi Environment** | `config/telegram.js`, `.env.example` | Membaca `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` dari `.env` lokal serta mengekspos flag `isConfigured` tanpa membocorkan kredensial di kode sumber. |
| **Shared Service (DRY)** | `services/library.service.js`, `controllers/homeController.js` | Menyediakan `getLibraryStatistics()`, `getLibraryTotalPerCategory()`, dan `searchBookLibraryStatus()` yang dipakai bersama oleh halaman web (`fetchProductStats`) dan *bot command* Telegram. |
| **Long Polling, Bot Command, & Notifikasi** | `services/telegram.service.js` | Inisialisasi *singleton* `Bot` (`startPolling()`), validasi hak akses admin (`isAdminChat`), handler `/start`, `/statistik`, `/kategori`, `/cari`, fungsi `notifyAdminPeminjaman()` & `notifyAdminPembatalanPeminjaman()` dengan `try/catch` *non-blocking*, serta isolasi otomatis pada `NODE_ENV=test`. |
| **Integrasi Proses Bisnis & Startup** | `controllers/apiControllers.js`, `app.js` | Memicu notifikasi Telegram setelah transaksi `createPeminjaman` dan `cancelPeminjaman` berhasil di PostgreSQL, serta menjalankan `startTelegramBot()` saat server Express hidup. |

---

## Ringkasan Hasil Pengujian

### 1. Notifikasi Otomatis dari Proses Bisnis Web
- **Peminjaman Buku Baru (`POST /api/peminjaman`):** Peminjaman buku *Bumi Manusia* (`BOK-004`, kode transaksi `LOAN-008`) oleh member **Naya Aulia** tercatat di `/log-peminjaman` dan langsung mengirim notifikasi `PEMINJAMAN BARU` ke Telegram admin.
- **Pembatalan Peminjaman (`DELETE /api/peminjaman/:id`):** Pembatalan transaksi `LOAN-002` mengembalikan status buku menjadi `Tersedia` dan mengirim notifikasi `PEMBATALAN PEMINJAMAN` ke Telegram admin.

### 2. Pengujian Bot Command (Data Real-Time PostgreSQL)
- `/start` — Menampilkan pesan sambutan dan daftar perintah (dengan validasi `isAdminChat`).
- `/statistik` — Menampilkan ringkasan aktual koleksi (`Total Koleksi Buku: 11`, `Buku Tersedia: 10`, `Sedang Dipinjam: 1`, `Total Kategori: 8`, `Peminjaman Aktif: 2`).
- `/kategori` — Menampilkan rekap koleksi buku pada 8 kategori beserta rincian buku tersedia dan dipinjam.
- `/cari laut bercerita` — Menampilkan `[BOK-001] Laut Bercerita`, penulis, kategori, status `Tersedia`, dan lokasi `Rak Fiksi-01`.

### 3. Ketahanan Proses Bisnis Saat Notifikasi Gagal
- Saat pengiriman notifikasi gagal (simulasi `TELEGRAM_CHAT_ID` tidak valid → `400: Bad Request: chat not found`), error ditangani oleh blok `try/catch` di `sendAdminNotification()`, sementara transaksi `POST /api/peminjaman` tetap berhasil mengembalikan `201 Created` dan menyimpan peminjaman ke database.

---

## Hasil Pengujian Otomatis (`npm test`)

```bash
npm test
```

- **10 test files passed (10)**
- **75 tests passed (75)**

---

## Daftar Screenshot Pengujian (`docs/tugas/tugas14/`)

Seluruh tangkapan layar beserta analisis lengkap dimuat pada [docs/tugas/week14-tugas.md](tugas/week14-tugas.md):
- `w14-1-botfather.png` — Pembuatan bot `@lim_pustakawan_bot` melalui `@BotFather` (token disensor).
- `w14-2-web-log-peminjaman.png` — Bukti transaksi peminjaman pada halaman `/log-peminjaman` web LIM.
- `w14-2a-bot-command-statistik-kategori.jpeg` — Respons command `/statistik`, `/kategori`, dan notifikasi pembatalan peminjaman di Telegram.
- `w14-2b-notifikasi-dan-cari.jpeg` — Notifikasi `PEMINJAMAN BARU` (`LOAN-008`) dan respons command `/cari laut bercerita` di Telegram.
- `w14-3-uji-notifikasi-gagal.png` — Bukti log terminal saat notifikasi gagal (`400: Bad Request: chat not found`), namun `POST /api/peminjaman -> 201` tetap berhasil.

---

## Checklist Week 14

- [x] Melanjutkan repository project sebelumnya (`PAW-Project-LIM`) tanpa membuat repo baru.
- [x] Pembuatan Telegram Bot melalui `@BotFather` dan penyimpanan `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` di `.env` (aman dari GitHub).
- [x] Integrasi notifikasi otomatis ke Telegram admin pada proses bisnis peminjaman & pembatalan buku.
- [x] Implementasi minimal 1 *bot command* yang mengambil data database (`/statistik`, `/kategori`, `/cari`) dengan pembatasan akses admin.
- [x] Penerapan mekanisme **Long Polling** (*singleton*) dan prinsip **DRY** melalui `services/library.service.js`.
- [x] Pengujian ketahanan aplikasi web ketika pengiriman notifikasi Telegram gagal.
- [x] Dokumentasi laporan lengkap tersedia di [docs/tugas/week14-tugas.md](tugas/week14-tugas.md).
- [x] Seluruh *unit test* dan *integration test* (`npm test`) lulus (`75/75`).

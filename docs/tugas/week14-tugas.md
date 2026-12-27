# Week 14 — Implementasi Integrasi Telegram Bot pada Aplikasi Web (LIM)

Laporan implementasi dan pengujian integrasi **Telegram Bot** (`@lim_pustakawan_bot`) pada aplikasi **Pustaka LIM (*Library Integrated Management*)** yang mencakup pengiriman notifikasi otomatis dari proses bisnis aplikasi web, implementasi *bot command* yang terhubung ke database PostgreSQL dengan pembatasan akses admin, penggunaan mekanisme **Long Polling**, serta penerapan prinsip **DRY (*Don't Repeat Yourself*)** melalui *shared service*.

---

## 1. Identitas

| Atribut | Keterangan |
| :--- | :--- |
| **Kelompok / Aplikasi** | Kelompok 2 — Pustaka LIM (*Library Integrated Management*) |
| **Anggota & NIM** | 1. Rizqi Maulana Fitrah (`20240140113`)<br>2. Muhammad Rasyid Ridha Aqimuddin (`20240140151`)<br>3. Rizki Fadhil Budiastanto (`20240140112`)<br>4. Akhmad Rezky Utama (`20240140161`)<br>5. Faid Arya Pamungkas (`20240140108`)<br>6. Muhammad Lutfi Sirajul Huda (`20240140134`) |
| **Tautan Repository** | https://github.com/RizqiMaulana14/PAW-Project-LIM |
| **Tanggal Pengujian** | 21 Desember 2026 |
| **Bot Telegram** | `LIM Bot` (`@lim_pustakawan_bot`) |
| **Library & Mekanisme** | `node-telegram-bot-api` v2.5.0 (ESM, Long Polling) |
| **Database & Shared Service** | PostgreSQL (Sequelize ORM) melalui `services/library.service.js` |

---

## 2. Pembuatan Telegram Bot

Pembuatan Telegram Bot dilakukan melalui layanan resmi **@BotFather** di Telegram dengan tahapan berikut:
1. Membuka percakapan dengan `@BotFather` dan menjalankan perintah `/newbot`.
2. Menentukan nama tampilan bot (**LIM Bot**) dan username unik (`lim_pustakawan_bot`).
3. Menerima HTTP API Token dari `@BotFather` untuk disimpan secara aman pada file `.env` lokal.
4. Membuka link bot (`t.me/lim_pustakawan_bot`) dan menekan **Start** agar bot dapat mengenali percakapan awal dengan admin.
5. Mengambil **Telegram Chat ID** admin untuk ditetapkan sebagai tujuan notifikasi otomatis dan daftar putih (*whitelist*) perintah administratif.

![Pembuatan bot @lim_pustakawan_bot melalui BotFather](tugas14/w14-1-botfather.png)

*Keterangan Gambar:* Proses pembuatan bot `@lim_pustakawan_bot` melalui `@BotFather` (bagian token API telah disensor demi menjaga keamanan kredensial).

---

## 3. Konfigurasi Environment & Keamanan Kredensial

Kredensial Telegram tidak pernah dituliskan langsung (*hardcode*) pada *source code*, melainkan dibaca melalui `environment variables` di file `.env` lokal yang telah dikecualikan oleh `.gitignore`.

### Struktur Variabel di `.env.example`
```env
# Telegram Bot Integration (Week 14)
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TELEGRAM_CHAT_ID=your_telegram_admin_chat_id_here
```

### Penjelasan Konfigurasi
- `TELEGRAM_BOT_TOKEN`: Token rahasia bot dari `@BotFather` yang digunakan oleh `services/telegram.service.js` untuk menginisialisasi instance `Bot` dan menjalankan Long Polling.
- `TELEGRAM_CHAT_ID`: ID chat Telegram milik admin/pustakawan yang digunakan untuk dua tujuan:
  1. Tujuan pengiriman notifikasi transaksi otomatis dari aplikasi web.
  2. Validasi hak akses pada fungsi `isAdminChat(chatId)` agar perintah administratif hanya dapat dijalankan oleh admin terdaftar.
- Konfigurasi dibaca secara terpusat melalui `config/telegram.js` yang menyediakan flag `telegramConfig.isConfigured` untuk memastikan aplikasi web tetap dapat berjalan normal meskipun variabel Telegram belum diisi.

---

## 4. Arsitektur Integrasi, Long Polling, dan Prinsip DRY

### A. Pemisahan Tanggung Jawab (*Separation of Concerns*)
- **`config/telegram.js`**: Membaca `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` dari `.env` serta menyediakan status kesiapan konfigurasi.
- **`services/library.service.js`** *(Shared Service — DRY)*: Berisi logika query database perpustakaan (`getLibraryStatistics`, `getLibraryTotalPerCategory`, `searchBookLibraryStatus`) yang **digunakan ulang** baik oleh antarmuka web (`controllers/homeController.js` pada `fetchProductStats`) maupun oleh bot Telegram (`services/telegram.service.js`).
- **`services/telegram.service.js`**: Mengelola siklus hidup bot (singleton Long Polling), mendaftarkan *command handler* (`/start`, `/statistik`, `/kategori`, `/cari`), memvalidasi admin, serta mengirim notifikasi ke Telegram admin secara aman (*non-blocking* dengan `try/catch`).
- **`controllers/apiControllers.js`**: Memicu `notifyAdminPeminjaman()` dan `notifyAdminPembatalanPeminjaman()` tepat **setelah** transaksi database (`runTransaction`) berhasil di-commit.
- **`app.js`**: Menjalankan `startTelegramBot()` bersamaan dengan startup server Express (dan otomatis menonaktifkannya saat `NODE_ENV=test` / Vitest berjalan).

### B. Mekanisme Long Polling
Bot dijalankan menggunakan `botInstance.startPolling()` pada lingkungan lokal tanpa memerlukan domain publik atau HTTPS *webhook*. Instance bot dijaga dengan pola *singleton* (`botInstance`) agar hanya terdapat **satu proses polling aktif** untuk satu token bot, serta dilengkapi *error boundary* (`bot.catch(...)` dan `.catch(...)` pada `startPolling`) sehingga kesalahan jaringan sementara tidak menghentikan aplikasi web.

---

## 5. Integrasi Notifikasi Proses Bisnis (Web → Telegram)

Proses bisnis yang dihubungkan dengan notifikasi Telegram adalah **Peminjaman Buku Baru** (`POST /api/peminjaman`) dan **Pembatalan Peminjaman** (`DELETE /api/peminjaman/:id`).

### Alur Kerja
1. Member login pada aplikasi web Pustaka LIM (contoh: **Naya Aulia**, `MBR-001`) dan melakukan peminjaman buku (*Bumi Manusia*, `BOK-004`) atau pembatalan peminjaman (`LOAN-002`).
2. Backend memproses transaksi secara atomik menggunakan Sequelize transaction + row lock (`createPeminjaman` / `cancelPeminjaman`).
3. Setelah data berhasil disimpan ke PostgreSQL, backend memanggil `notifyAdminPeminjaman()` atau `notifyAdminPembatalanPeminjaman()` untuk mengirimkan ringkasan transaksi ke Telegram admin.

![Proses bisnis peminjaman buku pada halaman Log Peminjaman web LIM](tugas14/w14-2-web-log-peminjaman.png)

*Keterangan Gambar:* Halaman `/log-peminjaman` pada aplikasi web LIM menunjukkan buku **Bumi Manusia** (*Pramoedya Ananta Toer*, periode `21 Desember 2026 – 28 Desember 2026`) berhasil tercatat dengan status `Sedang dipinjam` oleh member Naya Aulia.

![Notifikasi peminjaman baru, pembatalan peminjaman, dan command /cari di Telegram](tugas14/w14-2b-notifikasi-dan-cari.jpeg)

*Keterangan Gambar:* Notifikasi otomatis `PEMBATALAN PEMINJAMAN` (`LOAN-002`) dan `PEMINJAMAN BARU` (`LOAN-008`, *Bumi Manusia* `BOK-004`, periode `21 Desember 2026 – 28 Desember 2026`) diterima secara otomatis oleh admin di Telegram segera setelah proses bisnis di web berhasil.

---

## 6. Implementasi Bot Command (Telegram → Backend LIM)

Bot menyediakan perintah interaktif yang terhubung langsung ke database PostgreSQL melalui `services/library.service.js`:

| Command | Hak Akses | Fungsi |
| :--- | :--- | :--- |
| `/start` | Admin (non-admin mendapat pesan penolakan) | Menampilkan pesan sambutan dan daftar perintah yang tersedia. |
| `/statistik` | Khusus Admin (`TELEGRAM_CHAT_ID`) | Mengambil ringkasan jumlah koleksi buku, buku tersedia, sedang dipinjam, total kategori, dan peminjaman aktif via `getLibraryStatistics()`. |
| `/kategori` | Khusus Admin (`TELEGRAM_CHAT_ID`) | Menampilkan rekap jumlah buku per kategori (total, tersedia, dipinjam) via `getLibraryTotalPerCategory()`. |
| `/cari <kata kunci>` | Khusus Admin (`TELEGRAM_CHAT_ID`) | Mencari status ketersediaan dan lokasi rak buku berdasarkan judul, penulis, kode, atau kategori via `searchBookLibraryStatus()`. |

![Hasil pengujian bot command /statistik dan /kategori di Telegram](tugas14/w14-2a-bot-command-statistik-kategori.jpeg)

*Keterangan Gambar:* Pengujian command `/statistik` dan `/kategori` pada `@lim_pustakawan_bot` berhasil menampilkan data koleksi perpustakaan secara *real-time* dari database PostgreSQL LIM (11 total buku, 10 tersedia, 1 dipinjam, 8 kategori). Sementara pada screenshot sebelumnya (`w14-2b-notifikasi-dan-cari.jpeg`), command `/cari laut bercerita` mengembalikan `[BOK-001] Laut Bercerita` beserta status `Tersedia` dan lokasi `Rak Fiksi-01`.

---

## 7. Hasil Pengujian Integrasi & Analisis Kendala

### A. Ringkasan Skenario Pengujian

| No. | Skenario Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
| :-: | :--- | :--- | :--- | :-: |
| 1 | Menjalankan aplikasi web & Telegram Bot (`npm run dev`) | Server Express dan Long Polling Telegram Bot aktif bersamaan tanpa konflik. | Server berjalan di `http://localhost:3000` dan bot aktif dalam mode Long Polling. | **Lulus** |
| 2 | Proses peminjaman buku baru di web (`POST /api/peminjaman`) | Transaksi tersimpan di PostgreSQL dan notifikasi `PEMINJAMAN BARU` masuk ke Telegram admin. | Buku *Bumi Manusia* (`LOAN-008`) tersimpan di `/log-peminjaman` dan notifikasi masuk lengkap ke Telegram. | **Lulus** |
| 3 | Proses pembatalan peminjaman di web (`DELETE /api/peminjaman/:id`) | Status buku kembali `Tersedia` dan notifikasi `PEMBATALAN PEMINJAMAN` masuk ke Telegram admin. | `LOAN-002` dibatalkan dan notifikasi diterima di Telegram admin. | **Lulus** |
| 4 | Mengirim bot command `/statistik`, `/kategori`, dan `/cari laut bercerita` | Bot membalas dengan data aktual dari PostgreSQL melalui `library.service.js`. | Seluruh command dibalas akurat sesuai kondisi database saat pengujian. | **Lulus** |
| 5 | Simulasi kegagalan pengiriman notifikasi Telegram (`TELEGRAM_CHAT_ID` tidak valid) | Aplikasi web tetap memproses peminjaman hingga sukses (`201 Created`) dan mencatat error Telegram di terminal tanpa *crash*. | Terminal mencatat `[TELEGRAM] Gagal mengirim notifikasi ke admin: 400: Bad Request: chat not found`, namun `POST /api/peminjaman -> 201` tetap berhasil dan buku *Pulang* tercatat di `/log-peminjaman`. | **Lulus** |
| 6 | Automated Unit & Integration Test (`npm test`) | Seluruh 10 test suite (75 test) tetap lulus tanpa memicu polling Telegram nyata. | 10 file test / 75 test lulus (`NODE_ENV=test` menonaktifkan polling bot). | **Lulus** |

### B. Bukti Pengujian Ketahanan Saat Notifikasi Gagal

![Pengujian kegagalan notifikasi Telegram tidak mengganggu proses bisnis web](tugas14/w14-3-uji-notifikasi-gagal.png)

*Keterangan Gambar:* Saat `TELEGRAM_CHAT_ID` disimulasikan tidak valid, Telegram API mengembalikan error `400: Bad Request: chat not found` yang ditangkap dengan aman oleh blok `try/catch` di `sendAdminNotification()`. Proses bisnis peminjaman di web (`POST /api/peminjaman`) tetap mengembalikan status `201 Created` dan aplikasi tetap berjalan normal.

### C. Analisis Kendala Selama Implementasi
1. **Perbedaan API `node-telegram-bot-api` v2 (ESM)**:
   - **Kendala:** Saat menjalankan `npm run dev`, muncul `SyntaxError: The requested module 'node-telegram-bot-api' does not provide an export named 'default'` karena proyek menggunakan `node-telegram-bot-api` v2.5.0 dengan ESM (`"type": "module"`), yang tidak lagi menyediakan default export bergaya v0/v1.
   - **Solusi:** Menyesuaikan implementasi pada `services/telegram.service.js` ke API v2 menggunakan named export `import { Bot } from 'node-telegram-bot-api'`, pendaftaran command via `bot.command(...)`, pengiriman pesan via `bot.api.sendMessage(...)`, dan Long Polling via `bot.startPolling()`.
2. **Isolasi Environment Testing (Vitest)**:
   - **Kendala:** Menjalankan unit/integration test dapat memicu koneksi polling sungguhan ke server Telegram jika tidak dibatasi.
   - **Solusi:** Menambahkan guard `isTestEnvironment()` pada `startTelegramBot()` dan `sendAdminNotification()` agar seluruh 75 test Vitest berjalan cepat, deterministik, dan bebas ketergantungan jaringan eksternal.

---

## 8. Kesimpulan

Integrasi Telegram Bot pada aplikasi web **Pustaka LIM** telah berhasil diimplementasikan dan diuji secara menyeluruh. Bot `@lim_pustakawan_bot` terhubung langsung ke proses bisnis peminjaman dan pembatalan buku, mendukung perintah administratif berbasis data PostgreSQL (`/statistik`, `/kategori`, `/cari`), menerapkan prinsip **DRY** melalui `services/library.service.js`, menggunakan **Long Polling** yang aman, serta tetap menjaga keandalan proses bisnis web meskipun layanan Telegram mengalami kegagalan.

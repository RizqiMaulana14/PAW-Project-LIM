# Week 12 — Implementasi dan Pengujian Keamanan Aplikasi (LIM)

Laporan pengujian keamanan aplikasi **Pustaka LIM (Library Integrated Management)** yang meliputi **Validasi Input Server-Side**, **Sanitasi Input**, **HTML Escaping (`<%= %>` vs `<%- %>`)**, **SQL Injection**, dan **Cross-Site Scripting (XSS)** beserta perbaikan kerentanan yang ditemukan (*Sebelum vs Sesudah Perbaikan*).

---

## Ringkasan Hasil Pengujian

| No | Aspek Keamanan | Status Awal (Sebelum) | Status Akhir (Sesudah) | Ringkasan Temuan & Tindakan |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Validasi Input Server-Side** | Mayoritas Aman *(celah ID overflow)* | **Aman** | Joi menolak input kosong, tipe data salah, dan tahun > 2100. Batas integer PostgreSQL (`2147483647`) ditambahkan untuk parameter `:id` dan `kategori_id`. |
| 2 | **Sanitasi Input** | **Kurang Lengkap** *(tag HTML tersimpan mentah)* | **Aman** | `.trim()` sudah berjalan, namun tag seperti `<b>tes</b>` sebelumnya tersimpan mentah. Ditambahkan `sanitizeText()` & `sanitizeObject()` di server. |
| 3 | **HTML Escaping (`<%= %>` vs `<%- %>`)** | **Aman** | **Aman** | Seluruh view EJS menggunakan `<%= %>` (*auto-escape*). Perbandingan `<%= %>` vs `<%- %>` didokumentasikan secara lokal. |
| 4 | **SQL Injection** | **Aman** | **Aman** | Sequelize ORM (`Op.iLike`, `findAll`, `findOne`) menggunakan *parameterized query* sehingga payload `' OR '1'='1` dianggap teks biasa. |
| 5 | **XSS (Cross-Site Scripting)** | **Chat Aman / Admin & Live Search Rentan** | **Aman** | Chat AI sudah memakai `escapeHtml()`, tetapi `renderAdminTable()` & `renderKatalogCards()` sebelumnya menyuntikkan data ke `innerHTML` tanpa escape. Diperbaiki dengan `escapeHtml()`, atribut `data-*`, sanitasi backend, dan header **CSP**. |

---

## 1. Validasi Input Server-Side

### Pengujian Awal (Sebelum Perbaikan)
Pengujian dilakukan langsung melalui **Postman** ke endpoint `POST /api/produk` (melewati validasi HTML frontend) setelah login menggunakan akun Pustakawan (`POST /api/auth/login`).

- **Payload 1 (Input kosong/spasi & tipe data tidak sesuai):**
  ```json
  {
    "nama": "Sapiens",
    "penulis": " ",
    "tahun": "duaribu"
  }
  ```
  - **Respons (`400 Bad Request`):** Middleware Joi (`createProductSchema` di `middlewares/validate.js`) menolak request dengan pesan per field: `"Penulis buku tidak boleh kosong."` dan `"Tahun terbit harus berupa angka."`, sehingga data invalid tidak tersimpan ke database.

  ![Validasi server-side input kosong dan tipe data salah](tugas12/w12-1a-validasi-input-kosong-tipe.png)

- **Payload 2 (Angka sangat besar pada field `tahun`):**
  ```json
  {
    "nama": "Sapiens",
    "penulis": "Yuval",
    "tahun": 999999999
  }
  ```
  - **Respons (`400 Bad Request`):** Ditolak oleh aturan `.min(1000).max(2100)` dengan pesan `"Validasi gagal: Tahun terbit maksimal tahun 2100."`.

  ![Validasi server-side angka tahun sangat besar](tugas12/w12-1b-validasi-tahun-besar.png)

### Perbaikan & Pengujian Ulang (Sesudah Perbaikan)
- **Celah yang ditemukan:** Parameter `:id` pada `productIdParamSchema`, `loanIdParamSchema`, dan `memberIdParamSchema` belum membatasi nilai maksimum 32-bit `INTEGER` PostgreSQL (`2147483647`), sehingga URL seperti `GET /api/produk/999999999999` dapat lolos ke query database dan memicu error `500`.
- **Perbaikan (`middlewares/validate.js`):** Menambahkan batas `.max(2147483647)` untuk ID numerik serta menolak string angka murni yang melebihi batas integer.
- **Hasil Uji Ulang (`GET http://localhost:3000/api/produk/999999999999`):** Ditolak dengan status `400 Bad Request` (`"Parameter ID/Kode produk tidak valid atau melebihi batas."`).

![Validasi parameter ID melebihi batas integer ditolak 400](tugas12/w12-1c-validasi-id-overflow.png)

### Analisis Singkat
- **Status:** **Aman**.
- **Alasan:** Validasi tidak hanya mengandalkan atribut HTML (`required`, `type="number"`), melainkan diverifikasi ulang di server menggunakan Joi sebelum request mencapai controller dan PostgreSQL.

---

## 2. Sanitasi Input (*Input Sanitization*)

### Pengujian Awal (Sebelum Perbaikan)
Pengujian dilakukan ke endpoint `POST /api/members` melalui Postman agar tidak terpengaruh `.trim()` di JavaScript browser.

- **Payload:**
  ```json
  {
    "nama": " <b>tes</b> ",
    "email": " tes@lim.ac.id ",
    "password": "password123"
  }
  ```
- **Hasil Awal (`201 Created`):**
  - Spasi di awal dan akhir pada `nama` dan `email` sudah terhapus oleh `.trim()`, serta `email` menjadi huruf kecil (`"tes@lim.ac.id"`).
  - **Kerentanan yang ditemukan:** Tag HTML `<b>tes</b>` tidak dibersihkan di server dan tetap tersimpan mentah ke database sebagai `"nama": "<b>tes</b>"`.

![Sanitasi input sebelum perbaikan tag HTML masih tersimpan](tugas12/w12-2a-sanitasi-sebelum.png)

### Perbaikan & Pengujian Ulang (Sesudah Perbaikan)
- **Perbaikan (`utils/helpers.js`, `middlewares/validate.js`, `middlewares/validateChatInput.js`):** Menambahkan fungsi `sanitizeText()` dan `sanitizeObject()` yang membersihkan *null byte*, blok `<script>`/`<style>`, tag HTML (`<...>`), dan spasi tepi sebelum validasi Joi dijalankan (field `password` dikecualikan agar karakter khusus password tetap utuh).
- **Hasil Uji Ulang (`POST /api/members` dengan `"nama": " <b>tes</b> "` dan `"email": "tes2@lim.ac.id"`):**
  - Respons `201 Created` mengembalikan `"nama": "tes"`. Tag `<b>` dan `</b>` serta spasi berlebih dibersihkan di server tanpa merusak makna input yang valid.

![Sanitasi input sesudah perbaikan tag HTML dibersihkan](tugas12/w12-2b-sanitasi-sesudah.png)

### Analisis Singkat
- **Status:** **Aman** (setelah perbaikan).
- **Alasan:** Normalisasi spasi, lowercase email, dan penghapusan markup HTML dilakukan di sisi server sebelum data masuk ke proses validasi dan penyimpanan database.

---

## 3. HTML Escaping (`<%= %>` vs `<%- %>`)

Pengujian dilakukan secara lokal pada halaman `/katalog` (`views/katalog.ejs`) dengan menampilkan output `query` pencarian secara berdampingan menggunakan `<%= query %>` (*auto-escape*) dan `<%- query %>` (*raw HTML*).

- **Payload 1:** `<b>apa gitu</b>`
  - `<%= query %>` menampilkan teks literal `<b>apa gitu</b>`.
  - `<%- query %>` merender tag HTML sehingga teks menjadi tebal (**apa gitu**).

  ![Perbandingan HTML escaping payload tag bold](tugas12/w12-3a-escaping-bold.png)

- **Payload 2:** `<img src=x onerror=alert(1)>`
  - `<%= query %>` menampilkan teks literal `<img src=x onerror=alert(1)>` dengan aman.
  - `<%- query %>` merender elemen `<img>` yang gagal dimuat dan langsung mengeksekusi `alert(1)`.

  ![Perbandingan HTML escaping payload img onerror](tugas12/w12-3b-escaping-img-onerror.png)

> Setelah dokumentasi perbandingan diambil, blok demo `<%- query %>` langsung dihapus kembali sehingga seluruh template EJS aplikasi tetap menggunakan `<%= %>`.

### Analisis Singkat
- **Status:** **Aman**.
- **Alasan:** Output `<%= %>` mengonversi karakter khusus HTML (`<`, `>`, `&`, `"`, `'`) menjadi entitas teks yang aman sehingga browser tidak menafsirkannya sebagai markup atau skrip aktif. Oleh karena itu, *auto-escape* wajib menjadi standar default untuk menampilkan input pengguna.

---

## 4. SQL Injection

Pengujian dilakukan pada fitur pencarian katalog (`/katalog`) yang menjalankan query PostgreSQL melalui Sequelize ORM (`fetchProducts` pada `controllers/homeController.js` dan `getProduk` pada `controllers/apiControllers.js`).

- **Payload:** `' OR '1'='1` (diketik pada kolom pencarian lalu tekan `Enter` agar mengirim request `GET /katalog?search=%27+OR+%271%27%3D%271` ke backend).
- **Hasil Pengujian:** Aplikasi menampilkan `0 buku` (*"Tidak ada buku yang cocok dengan pencarian"*), bukan menampilkan seluruh koleksi buku.

![Pengujian SQL Injection pada pencarian katalog](tugas12/w12-4-sql-injection-katalog.png)

### Analisis Singkat
- **Status:** **Aman**.
- **Alasan:** Seluruh query database menggunakan **Sequelize ORM** (`Op.iLike`, `findAll`, `findOne`) yang secara otomatis membentuk *parameterized query / prepared statement* melalui driver `pg`. Input `' OR '1'='1` diperlakukan murni sebagai nilai data pencarian, bukan bagian dari struktur perintah SQL.

---

## 5. XSS (Cross-Site Scripting)

### Pengujian Awal (Sebelum Perbaikan)
1. **Widget Asisten Pustaka AI (`views/partials/chatWidget.ejs`):**
   - **Payload:** `<script>alert('XSS dari ' + document.cookie)</script>`
   - **Hasil:** Payload tampil sebagai teks biasa di bubble percakapan dan tidak mengeksekusi JavaScript karena fungsi `appendUserBubble()` dan `appendAiBubble()` sudah menerapkan `escapeHtml()`.

   ![Pengujian XSS pada widget AI Chat aman](tugas12/w12-5a-xss-chat-aman.png)

2. **Manajemen Koleksi Admin & Live Search Katalog (`views/admin.ejs` & `public/index.js`) — Ditemukan Rentan:**
   - **Payload:** Menambahkan buku (`BOK-012`) dengan judul `<img src=x onerror=alert('XSS')>` melalui form admin.
   - **Hasil Awal:** Karena `renderAdminTable()` (`views/admin.ejs`) dan `renderKatalogCards()` (`public/index.js`) sebelumnya menyisipkan data ke `innerHTML` tanpa `escapeHtml()`, browser langsung mengeksekusi JavaScript dan memunculkan popup `alert('XSS')` saat tabel admin dirender ulang maupun saat melakukan pencarian.

   ![Stored dan DOM XSS tereksekusi pada panel admin sebelum perbaikan](tugas12/w12-5b-xss-admin-sebelum.png)

### Perbaikan & Pengujian Ulang (Sesudah Perbaikan)
- **Perbaikan yang dilakukan:**
  1. Menambahkan fungsi `escapeHtml()` pada `renderKatalogCards()` (`public/index.js`) dan `renderAdminTable()` (`views/admin.ejs`), serta mengganti interpolasi string pada handler `onclick` menjadi atribut `data-*` (`admin.ejs`, `adminMembers.ejs`, `log.ejs`).
  2. Menerapkan sanitasi server-side (`sanitizeText`) sehingga input payload HTML murni seperti `<img src=x onerror=alert('XSS')>` langsung terhapus tag-nya dan ditolak oleh validasi Joi.
  3. Menambahkan header keamanan HTTP termasuk **Content Security Policy (CSP)**, `X-Content-Type-Options: nosniff`, dan `X-Frame-Options: DENY` di `app.js` (selain cookie JWT yang sudah memakai flag `httpOnly: true`).
- **Hasil Uji Ulang 1 (Data lama di database tidak lagi mengeksekusi skrip di UI):**
  - Saat mencari buku `BOK-012` pada `/katalog?search=img`, judul `<img src=x...` dirender sebagai teks biasa dan popup `alert('XSS')` **tidak muncul**.

  ![Tampilan katalog sesudah perbaikan tidak memicu popup XSS](tugas12/w12-5c-xss-katalog-sesudah.png)

- **Hasil Uji Ulang 2 (Input payload XSS baru ditolak oleh server):**
  - Mengirim `POST /api/produk` dengan `"nama": "<img src=x onerror=alert('XSS')>"` langsung ditolak backend dengan `400 Bad Request` (`"Validasi gagal: Nama/Judul buku tidak boleh kosong."`).

  ![Payload XSS baru ditolak backend dengan 400 Bad Request](tugas12/w12-5d-xss-ditolak-api.png)

### Analisis Singkat
- **Status:** **Aman** (setelah perbaikan).
- **Alasan:** Pertahanan berlapis (*defense-in-depth*) kini aktif di sisi backend (sanitasi + validasi Joi), sisi frontend (`<%= %>` di EJS + `escapeHtml()` saat manipulasi DOM JS), serta lapisan HTTP header (`HttpOnly` cookie JWT + `Content-Security-Policy`).

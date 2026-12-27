# PPAW — Week 12: Implementasi dan Pengujian Keamanan Aplikasi

Dokumentasi implementasi dan pengujian keamanan aplikasi (*Web Security*) meliputi **Validasi Input Server-Side**, **Sanitasi Input**, **HTML Escaping**, **SQL Injection**, **Cross-Site Scripting (XSS)**, dan **Security Headers (CSP)** pada project **Pustaka LIM (Library Integrated Management)** (`PAW-Project-LIM`).

---

## Ringkasan Pengembangan

Melanjutkan project dari **Week 11**, milestone **Week 12** melakukan audit keamanan menyeluruh (*Sebelum vs Sesudah Perbaikan*) pada fitur-fitur nyata aplikasi LIM (Login, Kelola Member, CRUD Koleksi Buku Admin, Pencarian Katalog, Peminjaman, dan Asisten AI Chat).

Dari pengujian awal ditemukan beberapa celah keamanan yang kemudian diperbaiki, diuji ulang secara manual maupun otomatis (`npm test`), serta didokumentasikan pada [docs/tugas/week12-tugas.md](tugas/week12-tugas.md).

---

## 5 Topik Keamanan & Implementasi di LIM

| Topik Keamanan | Lokasi Implementasi | Mekanisme Perlindungan |
| :--- | :--- | :--- |
| **1. Validasi Input Server-Side** | `middlewares/validate.js`, `middlewares/validateChatInput.js` | Validasi Joi untuk body & parameter URL, termasuk batas maksimum integer 32-bit PostgreSQL (`2147483647`), batas panjang `deskripsi` (`2000`), tipe data, dan field wajib. |
| **2. Sanitasi Input** | `utils/helpers.js` (`sanitizeText`, `sanitizeObject`), `middlewares/validate.js`, `middlewares/validateChatInput.js` | Pembersihan *null byte*, blok `<script>`/`<style>`, tag HTML (`<...>`), dan spasi tepi sebelum validasi Joi (field `password` dikecualikan), serta normalisasi email `.trim().toLowerCase()`. |
| **3. HTML Escaping** | `views/*.ejs`, `views/partials/*.ejs` | Seluruh template EJS menggunakan tag *auto-escape* `<%= ... %>` untuk menampilkan data pengguna/database sebagai teks literal. |
| **4. SQL Injection** | `controllers/apiControllers.js`, `controllers/homeController.js`, `controllers/authController.js`, `controllers/memberController.js` | Query PostgreSQL dijalankan melalui **Sequelize ORM** (`Op.iLike`, `findAll`, `findOne`, `findByPk`) yang otomatis menghasilkan *parameterized query / prepared statement*. |
| **5. XSS & Security Headers (CSP)** | `public/index.js`, `views/admin.ejs`, `views/adminMembers.ejs`, `views/log.ejs`, `views/partials/chatWidget.ejs`, `app.js` | Fungsi `escapeHtml()` diterapkan pada seluruh manipulasi DOM (`innerHTML`), atribut `data-*` menggantikan interpolasi string `onclick`, cookie JWT memakai `httpOnly: true`, dan Express memasang header `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, serta `Referrer-Policy`. |

---

## Ringkasan Temuan & Perbaikan (Sebelum vs Sesudah)

1. **Sanitasi Tag HTML di Backend:**
   - *Sebelum:* Input seperti `" <b>tes</b> "` memang sudah di-`.trim()`, tetapi tag `<b>` masih tersimpan mentah ke database.
   - *Sesudah:* `sanitizeObject()` membersihkan tag HTML sebelum validasi Joi sehingga `" <b>tes</b> "` menjadi `"tes"`, sedangkan payload tag murni seperti `"<img src=x onerror=alert(1)>"` menjadi kosong dan ditolak dengan `400 Bad Request`.
2. **Stored / DOM XSS pada Live Search & Tabel Admin:**
   - *Sebelum:* Widget AI Chat (`chatWidget.ejs`) sudah aman karena memakai `escapeHtml()`, tetapi `renderKatalogCards()` (`public/index.js`) dan `renderAdminTable()` (`views/admin.ejs`) masih menyuntikkan field buku ke `innerHTML` tanpa `escapeHtml()`, sehingga judul buku berisi `<img src=x onerror=alert('XSS')>` memicu `alert` di browser.
   - *Sesudah:* Seluruh nilai yang masuk ke `innerHTML` di-escape dengan `escapeHtml()`, dan handler aksi tombol memakai `this.dataset.*`.
3. **Batas Integer Parameter `:id` & Security Headers:**
   - *Sebelum:* Parameter `:id` seperti `999999999999` dapat lolos ke PostgreSQL dan memicu error `500`, serta respons HTTP belum menyertakan header CSP.
   - *Sesudah:* Parameter `:id` melebihi `2147483647` langsung ditolak `400 Bad Request` oleh Joi, dan `app.js` menonaktifkan `X-Powered-By` serta mengirim header keamanan (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

---

## Penyesuaian Pengujian Otomatis (`npm test`)

Selain pengujian manual di browser dan Postman, suite integration test Week 11 juga disesuaikan dengan middleware autentikasi JWT + RBAC (`requireAuth` dan `authorize`) serta ditambah unit/integration test keamanan baru:

- `tests/unit/utils/helpers.test.js` — Pengujian `sanitizeText()` dan `sanitizeObject()` (termasuk pengecualian field `password`).
- `tests/unit/utils/validate.test.js` — Pengujian penolakan ID integer overflow (`999999999999`), sanitasi tag HTML pada `createMemberSchema`, dan penolakan payload XSS kosong pada `createProductSchema`.
- `tests/integration/app.test.js`, `chat.test.js`, `peminjaman.test.js`, `produk.test.js` — Pemasangan `extractUser`, token JWT sesuai role (`pustakawan` / `member`), serta verifikasi header keamanan CSP pada `app.test.js`.

Hasil eksekusi `npm test`:
- **10 test files passed (10)**
- **70 tests passed (70)**

```bash
# Menjalankan seluruh unit + integration test
npm test
```

---

## Dokumentasi & Screenshot Pengujian (`docs/tugas/tugas12/`)

Laporan lengkap beserta seluruh bukti screenshot (*Sebelum vs Sesudah Perbaikan*) tersedia di [docs/tugas/week12-tugas.md](tugas/week12-tugas.md):
- `w12-1a-validasi-input-kosong-tipe.png`, `w12-1b-validasi-tahun-besar.png`, `w12-1c-validasi-id-overflow.png` — Validasi Input Server-Side (`400 Bad Request` input kosong, tipe data salah, tahun > 2100, dan ID integer overflow).
- `w12-2a-sanitasi-sebelum.png`, `w12-2b-sanitasi-sesudah.png` — Sanitasi Input (*Sebelum vs Sesudah* tag HTML dibersihkan).
- `w12-3a-escaping-bold.png`, `w12-3b-escaping-img-onerror.png` — Perbandingan HTML Escaping (`<%= %>` vs `<%- %>`) dengan payload `<b>apa gitu</b>` dan `<img src=x onerror=alert(1)>`.
- `w12-4-sql-injection-katalog.png` — Pengujian SQL Injection (`' OR '1'='1`) pada pencarian katalog (**AMAN**).
- `w12-5a-xss-chat-aman.png`, `w12-5b-xss-admin-sebelum.png`, `w12-5c-xss-katalog-sesudah.png`, `w12-5d-xss-ditolak-api.png` — Pengujian XSS pada Chat AI (**AMAN**), panel Admin sebelum perbaikan (**RENTAN**), serta tampilan katalog & penolakan API sesudah perbaikan (**AMAN**).

---

## Repository & Referensi

- **Repository Project**: Melanjutkan repository `PAW-Project-LIM`
- **Repository Referensi**: `https://github.com/Kakonoomoide/PAW-ANTARA-WEEK12`

---

## Checklist Week 12

- [x] Melanjutkan project sebelumnya tanpa membuat repository baru.
- [x] Pengujian Validasi Input Server-Side dilakukan dan celah parameter ID diperbaiki.
- [x] Pengujian Sanitasi Input dilakukan dan pembersihan tag HTML diimplementasikan.
- [x] Pengujian perbandingan HTML Escaping (`<%= %>` vs `<%- %>`) didokumentasikan dan seluruh view tetap menggunakan `<%= %>`.
- [x] Pengujian SQL Injection dilakukan dan terverifikasi aman via Sequelize *parameterized query*.
- [x] Pengujian XSS dilakukan pada Chat AI dan CRUD/Pencarian, serta celah Stored/DOM XSS + CSP diperbaiki dan diuji ulang.
- [x] Dokumentasi dan screenshot sebelum/sesudah tersedia di [docs/tugas/week12-tugas.md](tugas/week12-tugas.md).
- [x] Seluruh unit dan integration test (`npm test`) lulus (`70/70`).

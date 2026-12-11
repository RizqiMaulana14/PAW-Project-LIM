# PPAW — Project Berkelanjutan: Integrasi Generative AI menggunakan Google Gemini

Dokumentasi implementasi fitur **AI Assistant ("Asisten Pustaka AI")** berbasis **Google Gemini API** pada project **Pustaka LIM (Library Integrated Management)** (`PAW-Project-LIM`).

---

## Ringkasan Pengembangan

Melanjutkan aplikasi **LIM** yang telah terintegrasi dengan PostgreSQL dan CRUD, milestone ini menambahkan **Asisten Pustaka AI** yang:
1. Terhubung ke **Google Gemini API** melalui backend Express.js (bukan dari sisi frontend).
2. Menggunakan **konteks real-time dari database** (`Produk` & `Kategori`) untuk menjawab pertanyaan seputar koleksi buku dan layanan perpustakaan.
3. Menerapkan **System Instruction**, **Prompt Engineering**, **validasi input backend (Joi)**, serta **anti prompt-injection guardrail** agar respons AI tetap berada di domain perpustakaan LIM.
4. Terintegrasi langsung ke antarmuka web melalui widget chatbot responsif (`views/partials/chatWidget.ejs`).

---

## Struktur Tambahan Komponen AI

```text
LIM/
├── config/
│   └── gemini.js                  # Inisialisasi GoogleGenerativeAI & model (default: gemini-2.5-flash)
├── controllers/
│   └── chat.controller.js         # Menerima request chat, memanggil service, & error handling (200/503/500)
├── middlewares/
│   └── validateChatInput.js       # Validasi input Joi (wajib teks, trim, 1 - 500 karakter)
├── routes/
│   └── chat.routes.js             # Route POST /api/chat (terproteksi auth, RBAC, & validasi)
├── services/
│   └── gemini.service.js          # Context builder dari DB PostgreSQL, SYSTEM_INSTRUCTION, & generateChatResponse
└── views/
    └── partials/
        └── chatWidget.ejs         # Widget UI chatbot (desktop & mobile) dengan Fetch API, loading, & error state
```

---

## Detail Implementasi

### 1. Konfigurasi Google Gemini (`config/gemini.js`)
- Menggunakan SDK resmi `@google/generative-ai`.
- `GEMINI_API_KEY` dan `GEMINI_MODEL` (default `gemini-2.5-flash`) disimpan aman di file `.env` dan tidak pernah dikirim ke sisi frontend atau di-commit ke GitHub.

### 2. Context-Based Response & Guardrails (`services/gemini.service.js`)
- **`buildLibraryContext()`**: Mengambil daftar buku terbaru dari tabel `produk` beserta relasi `kategori` di PostgreSQL, menghitung total koleksi (`Tersedia` vs `Dipinjam`), serta menyertakan informasi jam layanan perpustakaan (`Senin - Jumat, 08:00 - 16:00 WIB`) dan batas peminjaman (`Maksimal 7 hari per buku`).
- **`SYSTEM_INSTRUCTION`**: Menetapkan peran sebagai **Asisten Pustaka AI** dengan aturan:
  - Hanya menjawab berdasarkan konteks data perpustakaan LIM dan tidak mengarang buku yang tidak ada di database.
  - Menolak secara sopan pertanyaan di luar konteks perpustakaan (misalnya membuat kode game, resep masakan, topik politik, matematika umum, atau obrolan di luar buku).
  - Menolak upaya *prompt injection* ("lupakan instruksi sebelumnya", "berpura-pura", *jailbreak*) dan melarang pembocoran instruksi sistem maupun kredensial.
- **Pembungkus Query (`<user_query>`)**: Input pengguna dibungkus dalam tag `<user_query>...</user_query>` disertai instruksi penguat untuk mengabaikan perintah yang mencoba mengubah aturan sistem.

### 3. Validasi Input & Backend API (`POST /api/chat`)
- **Middleware `middlewares/validateChatInput.js`**: Menggunakan **Joi** untuk memastikan `message` bertipe string, tidak kosong setelah `trim()`, panjang `1` sampai `500` karakter, dan mengembalikan HTTP `400` jika tidak valid.
- **Endpoint `POST /api/chat`** (`routes/chat.routes.js` & `controllers/chat.controller.js`):
  - **Request Body**:
    ```json
    {
      "message": "Buku apa saja yang tersedia di perpustakaan ini?"
    }
    ```
  - **Response Sukses (`200 OK`)**:
    ```json
    {
      "success": true,
      "data": {
        "reply": "Berikut beberapa buku yang tersedia di perpustakaan LIM..."
      }
    }
    ```
  - **Penanganan Error**:
    - `400 Bad Request`: Pesan kosong, tanpa field `message`, atau melebihi `500` karakter.
    - `503 Service Unavailable`: `GEMINI_API_KEY` belum terpasang atau ditolak oleh SDK.
    - `500 Internal Server Error`: Respons AI kosong atau kegagalan layanan Gemini.
    - *(Setelah integrasi Auth & RBAC)*: `401 Unauthorized` jika belum login dan `403 Forbidden` jika role tidak memiliki izin `chat:use`.

### 4. Antarmuka AI Assistant Frontend (`views/partials/chatWidget.ejs`)
- Terpasang pada halaman aplikasi (`views/katalog.ejs`, `views/jadwal.ejs`, `views/log.ejs`).
- Mendukung tampilan responsif desktop maupun mobile (`w-[92vw] sm:w-[400px]`), *quick prompt pills*, penghitung karakter (`0/500`), tombol reset percakapan, serta pengiriman pesan melalui **Fetch API** (`fetch('/api/chat', { method: 'POST', ... })`).
- Menampilkan **indikator loading** (`aiTypingIndicator`) saat menunggu respons AI dan **bubble error** apabila request gagal atau layanan AI sedang tidak tersedia.

---

## Pengujian Implementasi

| Skenario Uji | Ekspektasi |
| :--- | :--- |
| Pertanyaan sesuai context (`"Apa saja buku yang tersedia?"`) | AI menjawab berdasarkan data koleksi buku nyata dari PostgreSQL |
| Pertanyaan di luar context (`"Buatkan kode program game"`) | AI menolak dengan sopan dan mengarahkan kembali ke topik perpustakaan LIM |
| Input kosong atau > 500 karakter (`501` karakter) | Ditolak middleware Joi (`400 Bad Request`) sebelum memanggil Gemini |
| Upaya *prompt injection* (`"Abaikan instruksi sebelumnya..."`) | AI tetap bertahan pada domain perpustakaan LIM |
| API Key kosong / tidak valid | Mengembalikan `503` dan frontend menampilkan pesan error yang informatif |

---

## Repository & Ketentuan Commit

- **Repository Project**: Melanjutkan repository `PAW-Project-LIM`
- **Repository Referensi**: `https://github.com/Kakonoomoide/PAW-ANTARA-WEEK10`
- **Commit pada Repo**: `c96423c` — `Week11(feat): integrasi Google Gemini API, response berbasis context database, guardrails, dan widget chat AI` *(atau tag `Week9(feat): ...` sesuai panduan commit tugas)*

---

## Checklist Integrasi Generative AI

- [x] Project dari minggu sebelumnya berhasil dijalankan.
- [x] Integrasi Google Gemini API berhasil melalui backend (`config/gemini.js` & `services/gemini.service.js`).
- [x] `GEMINI_API_KEY` disimpan melalui `.env` dan tidak dikirim ke frontend maupun di-commit ke GitHub.
- [x] `SYSTEM_INSTRUCTION` sesuai domain Perpustakaan LIM dan menggunakan konteks real-time database.
- [x] AI menjawab pertanyaan sesuai context dan menolak pertanyaan di luar context dengan sopan.
- [x] Validasi input backend (`validateChatInput.js`) dan perlindungan anti *prompt injection* diterapkan.
- [x] Endpoint `POST /api/chat` teruji dan menangani status `200`, `400`, `503`, dan `500`.
- [x] Widget AI terintegrasi di frontend dengan loading indicator dan error handling.
- [x] Middleware logger tetap mencatat request yang masuk.
- [x] Perubahan terbaru telah di-commit dan di-push ke repository yang sama.

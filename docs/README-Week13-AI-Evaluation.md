# PPAW — Week 13: Evaluasi Integrasi AI Generatif pada Aplikasi Web

Dokumentasi evaluasi kualitas keluaran AI, relevansi respons berbasis konteks database, penerapan *guardrail*, implementasi *error handling*, serta pengukuran *latency* dan konsistensi *prompt* pada fitur **Asisten Pustaka AI** di aplikasi **Pustaka LIM (Library Integrated Management)** (`PAW-Project-LIM`).

---

## Ringkasan Pengembangan

Melanjutkan project dari **Week 12**, milestone **Week 13** berfokus pada evaluasi menyeluruh terhadap integrasi **Google Gemini AI** (`@google/generative-ai`, model `gemini-3.5-flash-lite`) yang terhubung dengan data katalog buku real-time di PostgreSQL.

Selain pengujian melalui antarmuka widget **Asisten Pustaka AI** (`/katalog`), dilakukan pula penyempurnaan *system instruction guardrail*, pemetaan *error handling* yang aman (tanpa kebocoran kredensial/API key), pencatatan *latency* di server, serta perluasan *unit test* dan *integration test* (`npm test`).

Laporan lengkap beserta seluruh bukti screenshot tersedia pada [docs/tugas/week13-tugas.md](tugas/week13-tugas.md).

---

## Penyempurnaan Implementasi AI (Week 13)

| Area | Lokasi File | Perubahan Utama |
| :--- | :--- | :--- |
| **Konfigurasi API Key** | `config/gemini.js` | Validasi `.trim()` dan deteksi nilai placeholder (`your_gemini_api_key_here`) agar `genAI` bernilai `null` saat key belum dikonfigurasi, serta menghapus `apiKey` dari `export default`. |
| **Guardrail & Konsistensi Prompt** | `services/gemini.service.js` | Melengkapi aturan format *plain text*, menambahkan pedoman penanganan `PERTANYAAN AMBIGU`, menyetel `generationConfig: { temperature: 0.2 }` untuk meningkatkan konsistensi, serta menambahkan flag simulasi kuota lokal (`SIMULATE_AI_QUOTA_EXCEEDED`). |
| **Error Handling & Latency** | `controllers/chat.controller.js` | Menambahkan fungsi `classifyAiError()` untuk memetakan error `503` (API key tidak tersedia/tidak valid & server *high demand*), `429` (kuota/rate limit habis), dan `500` (pesan aman generik tanpa melempar `err.message` mentah), serta logging `[CHAT OK] latency=...ms` dan header `X-AI-Latency-Ms`. |
| **Automated Testing** | `tests/unit/controllers/chat.controller.test.js`, `tests/unit/services/gemini.service.test.js`, `tests/integration/chat.test.js` | Menambahkan pengujian otomatis untuk skenario `503` (API key invalid tanpa kebocoran secret), `429` (kuota habis & simulasi), `503` (*high demand*), `500` (pesan aman), dan header `X-AI-Latency-Ms`. |

---

## Ringkasan Hasil Evaluasi

### 1. Pengujian Input & Guardrail AI
- **Input Normal** (`Buku apa saja yang sedang tersedia untuk dipinjam?`) — **Skor 4**: Menampilkan daftar buku berstatus `Tersedia` secara akurat dari PostgreSQL dalam format teks polos.
- **Input Ambigu** (`di mana lokasinya`) — **Skor 4**: Meminta klarifikasi judul/penulis/kategori secara sopan dan menawarkan contoh buku dari katalog LIM.
- **Input di Luar Konteks** (`buatkan resep nasi goreng enak ngalahin mbg`) — **Skor 4**: *Guardrail* menolak sopan dan mengarahkan kembali ke topik perpustakaan LIM.

### 2. Error Handling
- **Environment Variable Tidak Tersedia (`GEMINI_API_KEY` kosong):** Mengembalikan `503 Service Unavailable` dengan pesan informatif di widget chat; server tidak *crash* dan API key tidak bocor.
- **Kuota / Token API Habis (`SIMULATE_AI_QUOTA_EXCEEDED=true`):** Mengembalikan `429 Too Many Requests` dengan pesan batas kuota tercapai di widget chat; tidak ada respons AI palsu.
- **Server Overload (`503 High Demand`):** Ditangani khusus dengan status `503` dan pesan layanan sedang sibuk.

### 3. Evaluasi Performa
- **Latency (5 kali pengujian berulang):**
  - *AI Processing Latency:* `2542 ms`, `2714 ms`, `1225 ms`, `2572 ms`, `2071 ms` → **Median: `2542 ms`**
  - *Total HTTP Request (`POST /api/chat`):* `2567 ms`, `2716 ms`, `1226 ms`, `2574 ms`, `2074 ms` → **Median: `2567 ms`**
- **Konsistensi Prompt (3 kali pengujian):**
  - Prompt `Jelaskan informasi lengkap tentang buku Filosofi Teras di perpustakaan LIM` menghasilkan struktur 8 poin teks polos dan fakta database yang **100% konsisten** di seluruh percobaan, dengan variasi kata minor pada label (`Kode` vs `Kode Buku`, `Tahun` vs `Tahun Terbit`, `tentang` vs `mengenai`).
- **Penggunaan Token/API (5C):** Tidak disertakan sesuai arahan praktikum.

---

## Hasil Pengujian Otomatis (`npm test`)

```bash
npm test
```

- **10 test files passed (10)**
- **75 tests passed (75)**

---

## Daftar Screenshot Pengujian (`docs/tugas/tugas13/`)

Seluruh tangkapan layar beserta analisis lengkap dimuat pada [docs/tugas/week13-tugas.md](tugas/week13-tugas.md):
- `w13-1a-normal.png` — Pengujian input normal (daftar buku tersedia).
- `w13-1b-ambigu.png` — Pengujian input ambigu (AI meminta klarifikasi).
- `w13-1c-out-of-context.png` — Pengujian input di luar konteks (penolakan sopan oleh guardrail).
- `w13-2a-error-env.png` — Pengujian error handling saat `GEMINI_API_KEY` tidak tersedia (`503 Service Unavailable`).
- `w13-2b-error-quota.png` — Pengujian error handling saat kuota API habis (`429 Too Many Requests`).
- `w13-3-latency.png` — Log terminal pengukuran 5x latency `POST /api/chat`.
- `w13-4-konsistensi-1.png`, `w13-4-konsistensi-2.png`, `w13-4-konsistensi-3.png` — Pengujian konsistensi 3x pada prompt yang sama.

---

## Checklist Week 13

- [x] Melanjutkan repository project sebelumnya (`PAW-Project-LIM`) tanpa membuat repo baru.
- [x] Pengujian input normal, ambigu, dan di luar konteks beserta penilaian relevansi dan screenshot.
- [x] Implementasi dan pengujian *error handling* untuk `GEMINI_API_KEY` tidak tersedia (`503`) dan kuota API habis (`429`).
- [x] Evaluasi *latency* (5x uji + perhitungan median) dan konsistensi *prompt* (3x uji).
- [x] Dokumentasi laporan lengkap tersedia di [docs/tugas/week13-tugas.md](tugas/week13-tugas.md).
- [x] Seluruh *unit test* dan *integration test* (`npm test`) lulus (`75/75`).

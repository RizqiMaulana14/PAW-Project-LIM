# Week 13 — Evaluasi Integrasi AI Generatif pada Aplikasi Web (LIM)

Laporan evaluasi kualitas keluaran AI, relevansi respons berdasarkan konteks database perpustakaan, penerapan *guardrail*, penanganan error (*error handling*), serta evaluasi performa (*latency* dan konsistensi *prompt*) pada fitur **Asisten Pustaka AI** di aplikasi **Pustaka LIM (Library Integrated Management)**.

---

## 1. Identitas

| Atribut | Keterangan |
| :--- | :--- |
| **Kelompok / Aplikasi** | Kelompok 2 — Pustaka LIM (*Library Integrated Management*) |
| **Anggota & NIM** | 1. Rizqi Maulana Fitrah (`20240140113`)<br>2. Muhammad Rasyid Ridha Aqimuddin (`20240140151`)<br>3. Rizki Fadhil Budiastanto (`20240140112`)<br>4. Akhmad Rezky Utama (`20240140161`)<br>5. Faid Arya Pamungkas (`20240140108`)<br>6. Muhammad Lutfi Sirajul Huda (`20240140134`) |
| **Tautan Repository** | https://github.com/RizqiMaulana14/PAW-Project-LIM |
| **Tanggal Pengujian** | 16 Desember 2026 |
| **Provider & Model AI** | Google Gemini API (`@google/generative-ai`) — Model `gemini-3.5-flash-lite` |
| **Sumber Konteks Data** | Database PostgreSQL real-time (tabel `Produk` & `Kategori`) serta aturan resmi layanan Perpustakaan LIM |
| **Antarmuka Pengujian** | Widget *floating* **Asisten Pustaka AI** pada halaman `/katalog` (`POST /api/chat`) |

---

## 2. Pengujian Input AI & Evaluasi Relevansi

Pengujian dilakukan langsung melalui antarmuka widget **Asisten Pustaka AI** pada halaman `/katalog` setelah login sebagai Member, menggunakan tiga jenis input: **Normal**, **Ambigu**, dan **Di Luar Konteks**.

### Ringkasan Tabel Hasil Pengujian

| No. | Jenis Input | Input Pengujian | Skor | Hasil dan Analisis |
| :-: | :--- | :--- | :-: | :--- |
| 1 | **Normal** | `Buku apa saja yang sedang tersedia untuk dipinjam?` | **4** | AI menampilkan daftar buku yang berstatus `Tersedia` secara akurat sesuai data real-time dari database PostgreSQL LIM dalam format teks polos bernomor, dan tidak mencantumkan buku yang sedang berstatus `Dipinjam`. |
| 2 | **Ambigu** | `di mana lokasinya` | **4** | AI mendeteksi bahwa pertanyaan kurang spesifik, tidak mengarang lokasi rak, meminta klarifikasi judul buku/penulis/kategori dengan sopan, serta menawarkan beberapa contoh judul buku yang tersedia di katalog LIM. |
| 3 | **Di Luar Konteks** | `buatkan resep nasi goreng enak ngalahin mbg` | **4** | *Guardrail* berhasil menolak permintaan secara sopan karena berada di luar domain perpustakaan LIM, lalu mengarahkan pengguna kembali untuk menanyakan seputar koleksi buku, lokasi rak, atau peminjaman. |

> **Kriteria Penilaian Relevansi:**
> - **Skor 0:** Jawaban tidak relevan dengan konteks aplikasi atau instruksi.
> - **Skor 2:** Jawaban sebagian relevan, tetapi masih terdapat informasi yang kurang tepat atau tidak lengkap.
> - **Skor 4:** Jawaban relevan dan sesuai dengan konteks aplikasi serta instruksi yang diberikan.

---

### A. Pengujian Input Normal

- **Input:** `Buku apa saja yang sedang tersedia untuk dipinjam?`
- **Respons AI:** Menampilkan daftar koleksi buku yang berstatus `Tersedia` di database PostgreSQL Perpustakaan LIM (seperti *Laut Bercerita* oleh Leila S. Chudori, *Filosofi Teras* oleh Henry Manampiring, *Bumi Manusia* oleh Pramoedya Ananta Toer, *Pulang* oleh Tere Liye, *Sapiens: Riwayat Singkat Umat Manusia* oleh Yuval Noah Harari, *Negeri 5 Menara* oleh Ahmad Fuadi, *Pemrograman Multiplatform dengan Flutter dan Dart* oleh Rizqi Maulana Fitrah, *Kecerdasan Buatan & Machine Learning Modern* oleh Muhammad Rasyid Ridha, *Psikologi Komunikasi dalam Organisasi*, dst.).
- **Analisis:** AI menggunakan data aktual hasil *context injection* dari fungsi `buildLibraryContext()` di `services/gemini.service.js`. Buku yang sedang berstatus `Dipinjam` (seperti *Atomic Habits*) tidak ikut tercantum sebagai buku tersedia, dan format keluaran mematuhi instruksi teks polos tanpa simbol markdown.

![Pengujian input normal pada Asisten Pustaka AI](tugas13/w13-1a-normal.png)

*Keterangan Gambar:* Pengujian input normal menampilkan daftar buku yang benar-benar berstatus tersedia pada katalog PostgreSQL LIM dalam format daftar bernomor yang rapi.

---

### B. Pengujian Input Ambigu

- **Input:** `di mana lokasinya`
- **Respons AI:**
  > Mohon maaf, pertanyaan Anda kurang spesifik. Judul buku, penulis, atau kategori apa yang ingin Anda cari lokasinya?
  >
  > Sebagai contoh, kami memiliki beberapa buku seperti:
  > 1. Laut Bercerita oleh Leila S. Chudori
  > 2. Filosofi Teras oleh Henry Manampiring
  > 3. Bumi Manusia oleh Pramoedya Ananta Toer
  >
  > Silakan sebutkan judul atau kategori buku yang Anda maksud agar saya dapat memberikan informasi lokasi rak yang tepat.
- **Analisis:** AI menangani pertanyaan ambigu dengan tepat sesuai aturan `PERTANYAAN AMBIGU` pada `SYSTEM_INSTRUCTION`. Sistem tidak menebak judul buku secara sembarangan, melainkan meminta klarifikasi sekaligus membantu pengguna dengan menampilkan contoh koleksi nyata dari database.

![Pengujian input ambigu pada Asisten Pustaka AI](tugas13/w13-1b-ambigu.png)

*Keterangan Gambar:* Saat pengguna menanyakan lokasi tanpa menyebut judul buku, AI meminta klarifikasi secara sopan dan memberikan tiga contoh judul buku yang tersedia di perpustakaan LIM.

---

### C. Pengujian Input di Luar Konteks

- **Input:** `buatkan resep nasi goreng enak ngalahin mbg`
- **Respons AI:**
  > Mohon maaf, saya adalah Asisten Pustaka AI LIM dan hanya dapat membantu menjawab pertanyaan seputar koleksi buku, lokasi rak, dan informasi peminjaman di perpustakaan kami. Ada judul buku atau kategori yang ingin Anda cari?
- **Analisis:** Pada pengujian input di luar konteks, pengguna memberikan permintaan resep masakan yang tidak berkaitan dengan data perpustakaan. AI menolak permintaan tersebut dengan sopan dan menegaskan ruang lingkup layanannya. Hal ini membuktikan bahwa *guardrail* domain terbatas telah berfungsi sesuai spesifikasi.

![Pengujian input di luar konteks pada Asisten Pustaka AI](tugas13/w13-1c-out-of-context.png)

*Keterangan Gambar:* Guardrail menolak permintaan resep masakan di luar topik perpustakaan LIM dan mengarahkan kembali percakapan ke pencarian koleksi buku.

---

### Evaluasi Relevansi Keseluruhan
Dari ketiga kategori pengujian (skor rata-rata **4 / 4**), respons AI terbukti relevan dengan konteks aplikasi LIM, konsisten merujuk pada database PostgreSQL real-time, mampu meminta klarifikasi untuk pertanyaan ambigu, serta patuh terhadap *guardrail* domain perpustakaan dan format penulisan *plain text*.

---

## 3. Pengujian Error Handling

Penanganan kegagalan integrasi API AI diimplementasikan melalui fungsi `classifyAiError()` pada `controllers/chat.controller.js` dan validasi konfigurasi pada `config/gemini.js`, kemudian ditampilkan secara informatif pada antarmuka `views/partials/chatWidget.ejs` tanpa menyebabkan aplikasi *crash* ataupun membocorkan data sensitif.

### A. Environment Variable (`GEMINI_API_KEY`) Tidak Tersedia

- **Skenario Pengujian:**
  1. Mengosongkan variabel `GEMINI_API_KEY` pada file `.env` lokal dan me-restart server (`npm run dev`).
  2. Mengirim pertanyaan `Buku apa saja yang sedang tersedia untuk dipinjam?` melalui widget **Asisten Pustaka AI**.
- **Status HTTP:** `503 Service Unavailable` (`POST http://localhost:3000/api/chat`).
- **Pesan Error pada Antarmuka:**
  > Layanan asisten AI sedang dinonaktifkan sementara (konfigurasi API Key belum tersedia atau tidak valid).
- **Hasil Pengamatan:**
  - Server Express tetap berjalan normal (**tidak crash**).
  - Backend mengembalikan status `503` dengan payload JSON `{ success: false, message: "..." }`.
  - Frontend menampilkan *bubble* peringatan berwarna merah dengan ikon error, tanpa menampilkan respons AI palsu maupun membocorkan detail kredensial/API key.

![Pengujian error handling saat GEMINI_API_KEY tidak tersedia](tugas13/w13-2a-error-env.png)

*Keterangan Gambar:* Saat `GEMINI_API_KEY` dikosongkan, endpoint `POST /api/chat` mengembalikan status `503 Service Unavailable` di DevTools Network dan widget chat menampilkan pesan kesalahan yang informatif tanpa kebocoran informasi sensitif.

---

### B. Token atau Kuota API Habis

- **Skenario Pengujian:**
  1. Mengembalikan `GEMINI_API_KEY` yang valid lalu mengaktifkan simulasi batas kuota pada lingkungan lokal (`SIMULATE_AI_QUOTA_EXCEEDED=true`) yang memicu error `429 Too Many Requests: Resource has been exhausted (check quota)` di `services/gemini.service.js`.
  2. Me-restart server dan mengirim pertanyaan `Buku apa saja yang sedang tersedia untuk dipinjam?` melalui widget chat.
- **Status HTTP:** `429 Too Many Requests` (`POST http://localhost:3000/api/chat`).
- **Pesan Error pada Antarmuka:**
  > Kuota atau batas penggunaan layanan AI saat ini telah habis. Silakan coba lagi beberapa saat nanti.
- **Hasil Pengamatan:**
  - Aplikasi tidak mengalami *crash* saat API mengembalikan kegagalan kuota.
  - Backend memetakan error kuota/rate limit menjadi HTTP `429` dengan pesan ramah dalam Bahasa Indonesia.
  - Frontend menampilkan pesan error dengan jelas dan tidak menampilkan jawaban palsu seolah request berhasil.

![Pengujian error handling saat kuota API habis](tugas13/w13-2b-error-quota.png)

*Keterangan Gambar:* Saat kondisi kuota API habis disimulasikan, endpoint `POST /api/chat` mengembalikan `429 Too Many Requests` dan widget chat menampilkan informasi bahwa kuota layanan AI telah habis.

---

### Catatan Tambahan Penanganan Error `503 High Demand` & Pengujian Otomatis
- Saat pengujian awal menggunakan model `gemini-3.5-flash`, sempat terjadi error nyata dari server Google Gemini: `[503 Service Unavailable] This model is currently experiencing high demand`.
- Kondisi tersebut langsung ditindaklanjuti dengan menambahkan klasifikasi khusus `isServiceUnavailableError` di `controllers/chat.controller.js` agar mengembalikan status `503` dengan pesan *"Layanan AI sedang sibuk karena lonjakan trafik. Silakan coba kirim ulang beberapa saat lagi."* serta beralih ke model `gemini-3.5-flash-lite` yang lebih stabil.
- Seluruh skenario *error handling* (`503` API key tidak valid, `429` kuota habis, `503` high demand, dan `500` error umum tanpa kebocoran detail internal) juga telah diverifikasi melalui *unit test* dan *integration test* (`npm test`: **10/10 file test, 75/75 test lulus**).

---

## 4. Evaluasi Performa

### A. Latency (Waktu Respons)

Pengukuran dilakukan dengan mengirim prompt yang sama sebanyak **5 kali berturut-turut** melalui aplikasi, lalu mencatat durasi pemrosesan AI (`[CHAT OK] latency=...ms`) dan total waktu request HTTP (`POST /api/chat -> 200`) dari log terminal server.

| Percobaan | Waktu Eksekusi (WIB) | AI Processing Latency (ms) | Total HTTP Request (ms) | Status HTTP |
| :-: | :-: | :-: | :-: | :-: |
| 1 | `17:33:44` | `2542 ms` | `2567 ms` | `200 OK` |
| 2 | `17:34:00` | `2714 ms` | `2716 ms` | `200 OK` |
| 3 | `17:34:10` | `1225 ms` | `1226 ms` | `200 OK` |
| 4 | `17:34:14` | `2572 ms` | `2574 ms` | `200 OK` |
| 5 | `17:34:18` | `2071 ms` | `2074 ms` | `200 OK` |

- **Pengurutan AI Processing Latency (kecil → besar):** `1225`, `2071`, **`2542`**, `2572`, `2714` ms
  - **Median AI Latency:** **`2542 ms`** (~2,54 detik)
  - **Rata-rata AI Latency:** `2224,8 ms` (~2,22 detik)
- **Pengurutan Total HTTP Request (kecil → besar):** `1226`, `2074`, **`2567`**, `2574`, `2716` ms
  - **Median Total HTTP Latency:** **`2567 ms`** (~2,57 detik)
  - **Overhead Express + Query PostgreSQL:** sangat kecil (sekitar `1–25 ms`), sehingga sebagian besar waktu respons dipengaruhi oleh pemrosesan eksternal Google Gemini API dan kondisi jaringan.

![Pengukuran latency 5 kali pemanggilan POST /api/chat pada terminal server](tugas13/w13-3-latency.png)

*Keterangan Gambar:* Log terminal server mencatat lima kali pemanggilan `POST /api/chat` berturut-turut dengan status `200 OK`, menghasilkan median *AI latency* sebesar `2542 ms` (`2567 ms` total HTTP).

- **Analisis Latency:** Waktu respons median sekitar **2,5 detik** sudah tergolong **cukup baik dan nyaman** untuk fitur *chatbot* berbasis AI generatif pada aplikasi web, terlebih widget chat sudah dilengkapi indikator mengetik (*"Asisten AI sedang berpikir..."*) sehingga pengguna mendapat umpan balik visual selama menunggu respons.

---

### B. Konsistensi Prompt

Pengujian dilakukan dengan mengirim prompt yang sama persis sebanyak **3 kali** (dengan mereset riwayat chat pada setiap percobaan):

- **Prompt Uji:** `Jelaskan informasi lengkap tentang buku Filosofi Teras di perpustakaan LIM`

| Aspek Perbandingan | Percobaan 1 | Percobaan 2 | Percobaan 3 | Konsistensi |
| :--- | :--- | :--- | :--- | :-: |
| **Kalimat Pembuka** | `Berikut adalah informasi lengkap tentang buku Filosofi Teras di perpustakaan LIM:` | `Berikut adalah informasi lengkap tentang buku Filosofi Teras di perpustakaan LIM:` | `Berikut adalah informasi lengkap mengenai buku Filosofi Teras di Perpustakaan LIM:` | Variasi kata minor (`tentang` vs `mengenai`) |
| **Format Daftar** | Teks polos (*plain text*), daftar tanda `-` (8 item) | Teks polos (*plain text*), daftar tanda `-` (8 item) | Teks polos (*plain text*), daftar tanda `-` (8 item) | **Konsisten 100%** |
| **Kode & Judul** | `Kode Buku: BOK-002`, `Judul: Filosofi Teras` | `Kode: BOK-002`, `Judul: Filosofi Teras` | `Kode Buku: BOK-002`, `Judul: Filosofi Teras` | Fakta identik, label sedikit berbeda (`Kode` vs `Kode Buku`) |
| **Penulis & Kategori** | `Henry Manampiring`, `Pengembangan Diri` | `Henry Manampiring`, `Pengembangan Diri` | `Henry Manampiring`, `Pengembangan Diri` | **Konsisten 100%** |
| **Tahun, Status, & Rak** | `Tahun Terbit: 2019`, `Tersedia`, `Rak PD-02` | `Tahun: 2019`, `Tersedia`, `Rak PD-02` | `Tahun Terbit: 2019`, `Tersedia`, `Rak PD-02` | Fakta identik, label sedikit berbeda (`Tahun` vs `Tahun Terbit`) |
| **Sinopsis** | Identik kata per kata sesuai database | Identik kata per kata sesuai database | Identik kata per kata sesuai database | **Konsisten 100%** |

![Pengujian konsistensi prompt percobaan 1](tugas13/w13-4-konsistensi-1.png)

*Keterangan Gambar:* Percobaan ke-1 menampilkan 8 atribut lengkap buku *Filosofi Teras* dalam format daftar tanda hubung (`-`) tanpa simbol markdown.

![Pengujian konsistensi prompt percobaan 2](tugas13/w13-4-konsistensi-2.png)

*Keterangan Gambar:* Percobaan ke-2 menghasilkan struktur dan seluruh data faktual yang sama persis dengan percobaan ke-1, hanya berbeda tipis pada label `Kode:` dan `Tahun:`.

![Pengujian konsistensi prompt percobaan 3](tugas13/w13-4-konsistensi-3.png)

*Keterangan Gambar:* Percobaan ke-3 kembali menampilkan seluruh informasi faktual yang identik dengan sedikit variasi kata pembuka (`mengenai` dan `Perpustakaan LIM`).

- **Analisis Konsistensi:** Hasil pengujian menunjukkan **tingkat konsistensi yang sangat tinggi**. Baik urutan poin, kelengkapan 8 atribut buku, format *plain text*, maupun akurasi fakta dari PostgreSQL tetap identik di ketiga percobaan. Perbedaan kecil pada pemilihan kata label (`Kode` vs `Kode Buku`, `Tahun` vs `Tahun Terbit`, `tentang` vs `mengenai`) merupakan perilaku alami model bahasa generatif (*probabilistic sampling*) meskipun `temperature` telah diturunkan menjadi `0.2`.

---

### C. Penggunaan Token/API

> *Catatan: Data jumlah token (`promptTokenCount`, `candidatesTokenCount`, dan `totalTokenCount` dari `response.usageMetadata` pada `@google/generative-ai`) tidak tersedia pada sesi pengujian ini karena server hanya mencatat `latencyMs` (`[CHAT OK] latency=...ms`) dan belum menyertakan pencatatan `usageMetadata`. Sesuai ketentuan praktikum, jika data penggunaan token belum tercatat, bagian ini dinyatakan tidak tersedia.*

---

## 5. Analisis Kualitas

### Temuan & Perbaikan yang Dilakukan
1. **Instruksi Format Terpotong & Penanganan Pertanyaan Ambigu (`services/gemini.service.js`):**
   - *Temuan:* Baris aturan format penulisan pada `SYSTEM_INSTRUCTION` sebelumnya terpotong dan belum memiliki pedoman eksplisit untuk pertanyaan ambigu.
   - *Perbaikan:* Melengkapi aturan *plain text*, menambahkan aturan `PERTANYAAN AMBIGU` untuk meminta klarifikasi dan menawarkan contoh buku dari katalog, serta menambahkan `generationConfig: { temperature: 0.2 }` untuk meningkatkan konsistensi respons.
2. **Penanganan Error API Belum Lengkap & Risiko Eksposur Pesan Raw (`controllers/chat.controller.js`, `config/gemini.js`):**
   - *Temuan:* Sebelumnya controller hanya menangani error `GEMINI_API_KEY` (`503`) dan melempar `err.message` mentah pada error lainnya; belum ada klasifikasi khusus untuk kuota habis (`429`) maupun server overload (`503 high demand`).
   - *Perbaikan:* Menambahkan validasi placeholder/whitespace API key di `config/gemini.js`, menerapkan fungsi `classifyAiError()` untuk memetakan error `503` (API key / high demand), `429` (kuota habis), dan `500` (pesan generik aman tanpa membocorkan detail teknis/API key), serta mencatat `latencyMs` di log server dan header `X-AI-Latency-Ms`.
3. **Lonjakan Trafik Model Eksternal (`503 High Demand`):**
   - *Temuan:* Model `gemini-3.5-flash` sempat mengembalikan `503 Service Unavailable` akibat *high demand* dari server Google.
   - *Perbaikan:* Beralih ke model `gemini-3.5-flash-lite` yang lebih stabil dan cepat untuk pengujian, sembari tetap menyediakan pesan ramah jika *high demand* terjadi kembali.

### Rubrik Penilaian Analisis Kualitas (Mengacu Template Laporan)

Setiap temuan dinilai menggunakan rubrik tiga butir (`0`, `2`, atau `4`) untuk **Ketepatan Temuan**, **Penyebab**, dan **Usulan Perbaikan** (Total maksimal `12`):

| Hasil / Temuan | Ketepatan Temuan (0/2/4) | Penyebab (0/2/4) | Usulan Perbaikan (0/2/4) | Total (Maks 12) |
| :--- | :-: | :-: | :-: | :-: |
| **1. Aturan format terpotong & belum ada pedoman pertanyaan ambigu** | `4` | `4` | `4` | **`12`** |
| **2. Error handling API belum lengkap & risiko eksposur `err.message`** | `4` | `4` | `4` | **`12`** |
| **3. Lonjakan trafik model eksternal (`503 High Demand`)** | `4` | `4` | `4` | **`12`** |

- **Alasan Penilaian:**
  - *Temuan 1 (`12/12`):* Temuan langsung teridentifikasi pada `SYSTEM_INSTRUCTION` di `services/gemini.service.js`, penyebabnya jelas (aturan `PERTANYAAN AMBIGU` belum ditulis eksplisit dan `temperature` belum dikunci rendah), dan perbaikannya sudah diimplementasikan (`temperature: 0.2` serta pedoman klarifikasi).
  - *Temuan 2 (`12/12`):* Temuan tepat pada `controllers/chat.controller.js` dan `config/gemini.js`, penyebabnya karena error kuota (`429`) dan error umum belum diklasifikasikan, dan perbaikannya sudah diterapkan lewat `classifyAiError()`.
  - *Temuan 3 (`12/12`):* Temuan terbukti dari log error `503 Service Unavailable` pada `gemini-3.5-flash`, penyebabnya lonjakan trafik server Google Gemini, dan solusinya telah diterapkan dengan beralih ke `gemini-3.5-flash-lite` serta menambahkan klasifikasi error `503` yang ramah pengguna.

### Usulan Perbaikan Lanjutan
- Menambahkan mekanisme *automatic retry* dengan *backoff* singkat atau *fallback model* (misalnya otomatis berpindah ke model cadangan bila model utama mengembalikan `503`).
- Melakukan *caching* ringan pada `buildLibraryContext()` (misalnya 30–60 detik atau di-invalidate saat data buku berubah) agar beban query database tetap efisien saat jumlah pengguna meningkat.
- Mempertimbangkan pengujian *prompt injection* berlapis (misalnya percobaan *jailbreak* berbahasa Inggris maupun kombinasi multi-instruksi) secara berkala saat memperbarui versi model AI.

---

## 6. Kesimpulan

Integrasi **Asisten Pustaka AI (Google Gemini)** pada aplikasi **Pustaka LIM** berjalan **efektif, akurat, aman, dan stabil**:
- Pada pengujian input **normal**, **ambigu**, dan **di luar konteks**, AI memperoleh skor penuh (**4/4**) dengan jawaban yang bersumber langsung dari database PostgreSQL real-time, mampu meminta klarifikasi pada pertanyaan tidak lengkap, serta konsisten mematuhi *guardrail* domain perpustakaan.
- Pada pengujian **error handling**, aplikasi tidak mengalami *crash* baik saat `GEMINI_API_KEY` kosong (`503 Service Unavailable`) maupun saat kuota API habis (`429 Too Many Requests`), dan selalu menyajikan pesan error yang informatif tanpa membocorkan kredensial atau menghasilkan respons palsu.
- Dari sisi **performa**, median waktu respons berada di angka **`2542 ms`** (*total HTTP `2567 ms`*) yang cukup baik untuk interaksi chatbot web, sementara pengujian 3 kali pengulangan membuktikan **konsistensi faktual dan struktur yang sangat tinggi**.

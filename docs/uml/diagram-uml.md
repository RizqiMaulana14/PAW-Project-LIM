# Diagram UML — Pustaka LIM (Library Integrated Management)

Dokumentasi **Structural Diagram** dan **Behavioral Diagram** untuk project **Pustaka LIM** (*Node.js, Express.js, EJS, PostgreSQL Sequelize ORM, JWT + RBAC, Google Gemini AI, serta Vitest + Supertest*).

Diagram ditulis dengan **Mermaid** agar dapat dirender langsung di GitHub, VS Code (ekstensi Mermaid), maupun mermaid.live. Setiap diagram juga tersedia sebagai file `.mmd` terpisah pada folder `structure/` dan `behavior/`.

---

## A. Structural Diagram

### A1. Class Diagram

Menggambarkan model domain database (`User`, `Kategori`, `Produk`, `Peminjaman`), middleware keamanan (`AuthMiddleware`, `ValidateMiddleware`, `ValidateChatInput`), helper sanitasi (`Helpers`), controller, serta service AI (`GeminiService`) beserta relasinya.

> Sumber file: [structure/class-diagram.mmd](structure/class-diagram.mmd)

```mermaid
classDiagram
direction LR

class User {
  +int id
  +string kode_anggota
  +string nama
  +string email
  +string password
  +string role
}

class Kategori {
  +int id
  +string nama
  +string deskripsi
}

class Produk {
  +int id
  +string kode
  +string nama
  +string penulis
  +int kategori_id
  +string status
  +string lokasi_rak
  +int tahun
  +string cover_bg
  +string deskripsi
}

class Peminjaman {
  +int id
  +string kode
  +int produk_id
  +int user_id
  +string peminjam_nama
  +string tanggal_pinjam
  +string tanggal_kembali
  +string sisa_waktu
  +string status
  +string catatan
}

class AuthMiddleware {
  +extractUser(req, res, next)
  +requireAuth(req, res, next)
  +authorize(permissions)
}

class ValidateMiddleware {
  +validate(schema, source)
  +createProductSchema
  +updateProductSchema
  +createLoanSchema
  +loginSchema
  +createMemberSchema
}

class ValidateChatInput {
  +validateChatInput(req, res, next)
}

class Helpers {
  +sanitizeText(value) string
  +sanitizeObject(data, excludedKeys) object
  +filterItems(items, query, fields) List
  +formatTimestamp(date) string
  +formatUptime(seconds) string
}

class AuthController {
  +login(req, res)
  +logout(req, res)
  +getMe(req, res)
}

class MemberController {
  +getMembers(req, res)
  +createMember(req, res)
  +deleteMember(req, res)
}

class ApiControllers {
  +getStatus(req, res)
  +getProduk(req, res)
  +getProdukById(req, res)
  +createProduk(req, res)
  +updateProduk(req, res)
  +deleteProduk(req, res)
  +getKategori(req, res)
  +getPeminjaman(req, res)
  +createPeminjaman(req, res)
  +cancelPeminjaman(req, res)
}

class HomeController {
  +getLoginPage(req, res)
  +getKatalog(req, res)
  +getJadwalPinjam(req, res)
  +getLogPeminjaman(req, res)
  +getAdminPanel(req, res)
  +getAdminMembers(req, res)
}

class ChatController {
  +postChatMessage(req, res)
}

class GeminiService {
  +buildLibraryContext() string
  +generateChatResponse(userMessage) string
}

Kategori "1" --> "0..*" Produk : mengelompokkan
Produk "1" --> "0..*" Peminjaman : dicatat pada
User "1" --> "0..*" Peminjaman : mengajukan
AuthController --> User : autentikasi JWT dan bcrypt
MemberController --> User : CRUD member
ApiControllers --> Produk : CRUD buku
ApiControllers --> Kategori : baca/buat kategori
ApiControllers --> Peminjaman : kelola transaksi
HomeController --> Produk : render katalog dan admin
HomeController --> Peminjaman : render jadwal dan log
HomeController --> User : render kelola member
ChatController --> GeminiService : proses pertanyaan AI
GeminiService --> Produk : muat konteks katalog
GeminiService --> Kategori : muat konteks kategori
ValidateMiddleware --> Helpers : sanitasi sebelum validasi
ValidateChatInput --> Helpers : sanitasi pesan chat
ApiControllers ..> AuthMiddleware : diproteksi RBAC
MemberController ..> AuthMiddleware : khusus pustakawan
ChatController ..> AuthMiddleware : wajib login
```

---

### A2. Component Diagram

Menunjukkan hubungan antara lapisan client browser, server Express.js (security headers, logger, JWT/RBAC, validasi/sanitasi, controller, service AI, ORM), database PostgreSQL, Google Gemini API, dan suite pengujian Vitest.

> Sumber file: [structure/component-diagram.mmd](structure/component-diagram.mmd)

```mermaid
flowchart LR
  subgraph BROWSER["Browser (Klien)"]
    VIEWS["EJS Views (login, katalog, jadwal, log, admin, adminMembers)"]
    CHATUI["partials/chatWidget.ejs (escapeHtml)"]
    CLIENTJS["public/index.js (Live Search & escapeHtml)"]
  end

  subgraph SERVER["Server Node.js + Express (app.js)"]
    SEC["Security Headers (CSP, X-Frame-Options, nosniff)"]
    LOG["middlewares/logger.js"]
    AUTH["middlewares/auth.js (JWT HttpOnly & RBAC)"]
    VAL["middlewares/validate.js & validateChatInput.js (Joi + Sanitasi)"]
    ROUTES["routes/ (webRoutes, authRoutes, memberRoutes, apiRoutes, chat.routes)"]
    CTRL["controllers/ (home, auth, member, api, chat)"]
    SERV["services/gemini.service.js (Context Builder & Guardrail)"]
    ORM["models/index.js (Sequelize ORM)"]
  end

  subgraph DATA["Basis Data"]
    PG[("PostgreSQL: users, kategori, produk, peminjaman")]
  end

  subgraph EXT["Layanan AI Eksternal"]
    GEMINI["Google Gemini API (HTTPS)"]
  end

  subgraph TESTS["Pengujian Otomatis (Vitest + Supertest)"]
    UNIT["tests/unit/ (utils, services, controllers)"]
    INTEG["tests/integration/ (app, produk, peminjaman, chat)"]
  end

  VIEWS --> CLIENTJS
  VIEWS --> CHATUI
  CLIENTJS -- "HTTP + JSON / Cookie JWT" --> SEC
  CHATUI -- "POST /api/chat" --> SEC
  SEC --> LOG --> AUTH --> ROUTES
  ROUTES --> VAL --> CTRL
  CTRL --> SERV
  CTRL --> ORM
  SERV --> ORM
  ORM -- "Parameterized Query" --> PG
  SERV -. "HTTPS + API Key" .-> GEMINI
  INTEG -- "Supertest HTTP" --> SEC
  UNIT -. "Mock Sequelize & Gemini" .-> CTRL
```

---

### A3. Package Diagram

Pembagian direktori dan ketergantungan antar-paket/modul dalam repository **LIM**.

> Sumber file: [structure/package-diagram.mmd](structure/package-diagram.mmd)

```mermaid
flowchart TB
  subgraph PVIEW["views/ & public/"]
    V1["login.ejs, katalog.ejs, jadwal.ejs, log.ejs, admin.ejs, adminMembers.ejs"]
    V2["partials/ (head, sidebar, chatWidget)"]
    V3["public/index.js, public/style.css"]
  end

  subgraph PRT["routes/"]
    R1["webRoutes.js, authRoutes.js, memberRoutes.js, apiRoutes.js, chat.routes.js"]
  end

  subgraph PMW["middlewares/"]
    M1["logger.js, auth.js, validate.js, validateChatInput.js"]
  end

  subgraph PCT["controllers/"]
    C1["homeController.js, authController.js, memberController.js, apiControllers.js, chat.controller.js"]
  end

  subgraph PSV["services/ & utils/"]
    S1["services/gemini.service.js"]
    U1["utils/helpers.js"]
  end

  subgraph PMD["models/, config/, database/, seeders/"]
    D1["models/ (index, user, kategori, produk, peminjaman)"]
    D2["config/ (appConfig, auth, db, gemini, rbac)"]
    D3["database/schema_postgres.sql & seeders/seed.js"]
  end

  subgraph PTS["tests/"]
    T1["unit/, integration/, fixtures/, setup/"]
  end

  PVIEW -. "HTTP / & /api" .-> PRT
  PRT --> PMW
  PRT --> PCT
  PMW --> U1
  PMW --> D2
  PCT --> PSV
  PCT --> PMD
  PSV --> PMD
  PTS --> PRT
  PTS --> PMW
  PTS --> PCT
  PTS --> PSV
  PTS --> U1
```

---

### A4. Deployment Diagram

Lingkungan eksekusi dan koneksi antar-node: Browser klien, server Node.js/Express, database PostgreSQL, Google Gemini API, dan lingkungan testing Vitest.

> Sumber file: [structure/deployment-diagram.mmd](structure/deployment-diagram.mmd)

```mermaid
flowchart LR
  subgraph N1["Perangkat Klien (Browser)"]
    BR["Web Browser (Render EJS, Tailwind CDN, public/index.js)"]
  end

  subgraph N2["Server Aplikasi (localhost / Node.js)"]
    NODE["Node.js + Express.js (app.js, Port 3000)"]
    ENV[".env (DB Config, JWT_SECRET, GEMINI_API_KEY)"]
  end

  subgraph N3["Server Basis Data"]
    PG[("PostgreSQL (db_lim_library, Port 5432)")]
  end

  subgraph N4["Layanan Cloud Eksternal"]
    GEMINI["Google Gemini API (HTTPS)"]
  end

  subgraph N5["Lingkungan Pengujian"]
    VITEST["npm test (Vitest + Supertest + @vitest/coverage-v8)"]
  end

  BR -- "HTTP :3000 (HTML / JSON + HttpOnly Cookie)" --> NODE
  NODE -- "TCP :5432 (Sequelize + pg)" --> PG
  NODE -. "membaca konfigurasi" .-> ENV
  NODE -. "HTTPS (AI Chat Request)" .-> GEMINI
  VITEST -. "menguji unit & integrasi Express" .-> NODE
```

---

## B. Behavioral Diagram

### B1. Use Case Diagram

Aktor **Member**, **Pustakawan**, **Google Gemini API**, dan **Pengembang / Penguji** beserta kapabilitas utama di sistem LIM.

> Sumber file: [behavior/use-case-diagram.mmd](behavior/use-case-diagram.mmd)

```mermaid
flowchart LR
  M(["Member"])
  P(["Pustakawan"])
  AI(["Google Gemini API"])
  T(["Pengembang / Penguji"])

  subgraph SYS["Sistem Pustaka LIM (Library Integrated Management)"]
    UC1(["Login & Logout JWT"])
    UC2(["Cari & Lihat Katalog Buku"])
    UC3(["Cek Jadwal & Pinjam Buku"])
    UC4(["Lihat Log & Batalkan Peminjaman"])
    UC5(["Tanya Asisten Pustaka AI"])
    UC6(["Kelola Koleksi Buku (CRUD)"])
    UC7(["Kelola Data Member"])
    UC8(["Pantau Status Server & DB"])
    UC9(["Validasi, Sanitasi, & RBAC"])
    UC10(["Jalankan Unit & Integration Test"])
    UC11(["Uji Keamanan (SQLi, XSS, Escaping)"])
  end

  M --> UC1
  M --> UC2
  M --> UC3
  M --> UC4
  M --> UC5

  P --> UC1
  P --> UC2
  P --> UC3
  P --> UC4
  P --> UC5
  P --> UC6
  P --> UC7
  P --> UC8

  T --> UC10
  T --> UC11

  UC3 -. "include" .-> UC9
  UC5 -. "include" .-> UC9
  UC6 -. "include" .-> UC9
  UC7 -. "include" .-> UC9
  UC5 --> AI
```

---

### B2. Activity Diagram (Peminjaman Buku)

Alur proses peminjaman buku mulai dari memilih buku di katalog, pengecekan konflik jadwal di UI, verifikasi JWT & RBAC, sanitasi dan validasi Joi, pengecekan ketersediaan di PostgreSQL, hingga pencatatan transaksi dan pembaruan status buku.

> Sumber file: [behavior/activity-diagram.mmd](behavior/activity-diagram.mmd)

```mermaid
flowchart TD
  S((Mulai)) --> A["Pengguna membuka /katalog & memilih buku"]
  A --> B["Buka halaman /jadwal/:id & pilih tanggal pinjam"]
  B --> C{"Jadwal bentrok di UI?"}
  C -- "Ya" --> D["Tampilkan peringatan konflik jadwal"]
  D --> B
  C -- "Tidak" --> E["Klik Konfirmasi & kirim POST /api/peminjaman"]
  E --> F{"Autentikasi JWT & RBAC valid?"}
  F -- "Tidak (401/403)" --> G["Tolak akses / arahkan ke login"]
  F -- "Ya" --> H["Sanitasi input (sanitizeObject) & validasi Joi"]
  H --> I{"Data request valid?"}
  I -- "Tidak (400)" --> J["Kirim 400 Bad Request beserta detail error"]
  I -- "Ya" --> K["Query buku di PostgreSQL (Produk.findOne)"]
  K --> L{"Buku ditemukan?"}
  L -- "Tidak (404)" --> M["Kirim 404 Buku tidak ditemukan"]
  L -- "Ya" --> N{"Status buku 'Tersedia'?"}
  N -- "Tidak (Dipinjam)" --> O["Kirim 400 Buku sedang tidak tersedia"]
  N -- "Ya" --> P["Simpan transaksi baru ke tabel peminjaman"]
  P --> Q["Update status buku di tabel produk menjadi 'Dipinjam'"]
  Q --> R["Kirim 201 Created & redirect ke /log-peminjaman"]
  G --> Z((Selesai))
  J --> Z
  M --> Z
  O --> Z
  R --> Z
```

---

### B3. Sequence Diagram (Aplikasi)

Urutan interaksi antar-komponen secara kronologis pada dua alur inti LIM: **Transaksi Peminjaman Buku** dan **Tanya Asisten Pustaka AI**.

> Sumber file: [behavior/sequence-diagram.mmd](behavior/sequence-diagram.mmd)

```mermaid
sequenceDiagram
  actor U as Pengguna (Member / Pustakawan)
  participant B as Browser (EJS & public/index.js)
  participant MW as Auth, RBAC & Validate (Joi + Sanitasi)
  participant API as ApiControllers / ChatController
  participant GS as GeminiService
  participant DB as PostgreSQL (Sequelize ORM)
  participant LLM as Google Gemini API

  Note over U,LLM: Skenario 1 — Transaksi Peminjaman Buku
  U->>B: Pilih tanggal & klik Konfirmasi Peminjaman
  B->>MW: POST /api/peminjaman + Cookie JWT
  MW->>MW: extractUser, requireAuth, authorize(LOANS_CREATE)
  MW->>MW: sanitizeObject & validasi createLoanSchema
  MW->>API: createPeminjaman(req, res)
  API->>DB: Produk.findOne({ id / kode })
  DB-->>API: Data buku (status: Tersedia)
  API->>DB: Peminjaman.create(...)
  DB-->>API: Record peminjaman baru (LOAN-xxx)
  API->>DB: book.update({ status: 'Dipinjam' })
  DB-->>API: OK
  API-->>B: 201 Created (JSON)
  B-->>U: Tampilkan toast & arahkan ke /log-peminjaman

  Note over U,LLM: Skenario 2 — Tanya Asisten Pustaka AI
  U->>B: Ketik pertanyaan di Chat Widget & kirim
  B->>B: appendUserBubble(escapeHtml(text))
  B->>MW: POST /api/chat + Cookie JWT
  MW->>MW: requireAuth, authorize(CHAT_USE), validateChatInput
  MW->>API: postChatMessage(req, res)
  API->>GS: generateChatResponse(message)
  GS->>DB: Produk.findAll (include Kategori)
  DB-->>GS: Daftar koleksi buku real-time
  GS->>LLM: generateContent(systemInstruction + context + user_query)
  LLM-->>GS: Teks jawaban AI
  GS-->>API: reply
  API-->>B: 200 OK { success: true, data: { reply } }
  B->>B: appendAiBubble(escapeHtml(reply))
  B-->>U: Tampilkan jawaban aman di UI
```

---

### B4. Sequence Diagram (Pengujian Otomatis)

Urutan eksekusi pengujian otomatis (`npm test`) menggunakan **Vitest**, **Supertest**, token JWT uji, serta mock Sequelize & Google Gemini SDK.

> Sumber file: [behavior/sequence-pengujian.mmd](behavior/sequence-pengujian.mmd)

```mermaid
sequenceDiagram
  actor T as Pengembang / Penguji
  participant V as Vitest (npm test)
  participant IT as Integration Test (app / produk / peminjaman / chat)
  participant ST as Supertest
  participant APP as Express App + Auth & Validate Middleware
  participant CTRL as Controllers & GeminiService
  participant MOCK as Mock Sequelize & Gemini SDK

  T->>V: Jalankan npm test
  V->>IT: Eksekusi suite unit & integration test (70 test)
  IT->>IT: Sign JWT token uji (pustakawan / member)
  IT->>MOCK: Siapkan mock return value (Produk, Kategori, Peminjaman, genAI)
  IT->>ST: Kirim request HTTP + Cookie / Bearer Token
  ST->>APP: Request ke endpoint (/api/produk, /api/peminjaman, /api/chat, web)
  APP->>APP: Pasang header keamanan (CSP, nosniff, DENY)
  APP->>APP: extractUser, requireAuth, authorize, sanitizeObject & Joi
  APP->>CTRL: Teruskan ke handler controller
  CTRL->>MOCK: Panggil model Sequelize / generateContent tiruan
  MOCK-->>CTRL: Data fixture / error simulasi
  CTRL-->>APP: Respons JSON / HTML
  APP-->>ST: Status HTTP, headers, & body
  ST-->>IT: Hasil respons HTTP
  IT->>IT: Assert status (200/201/400/401/403/404), body, & header CSP
  V-->>T: Laporan kelulusan (10 file, 70 test passed)
```

---

### B5. State Diagram

Siklus perubahan status ketersediaan buku (`Produk`) dan status transaksi peminjaman (`Peminjaman`) pada database PostgreSQL.

> Sumber file: [behavior/state-diagram.mmd](behavior/state-diagram.mmd)

```mermaid
stateDiagram-v2
  [*] --> Tersedia : Buku ditambahkan (POST /api/produk)

  Tersedia --> Dipinjam : Konfirmasi peminjaman (POST /api/peminjaman)
  Dipinjam --> Tersedia : Peminjaman dibatalkan (DELETE /api/peminjaman/:id) atau dikembalikan

  state Dipinjam {
    [*] --> SedangDipinjam
    SedangDipinjam --> JatuhTempo : Melewati batas tanggal kembali
    SedangDipinjam --> Dibatalkan : Dibatalkan oleh peminjam / pustakawan
    SedangDipinjam --> Dikembalikan : Buku dikembalikan
    JatuhTempo --> Dikembalikan : Buku dikembalikan
    Dibatalkan --> [*]
    Dikembalikan --> [*]
  }

  Tersedia --> [*] : Buku dihapus (DELETE /api/produk/:id)
```

---

## Catatan

- Penamaan kelas, fungsi, middleware, route, dan model merujuk langsung pada source code project **LIM**.
- Diagram **Use Case** dan **Component** ditulis menggunakan sintaks `flowchart` Mermaid karena Mermaid tidak menyediakan tipe diagram terpisah untuk kedua jenis tersebut.

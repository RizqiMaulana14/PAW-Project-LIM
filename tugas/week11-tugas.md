# Week 11 — Pengujian Library Integrated Management

## Unit testing
Vitest menguji pencarian katalog berdasarkan penulis, pencarian tanpa hasil, kata kunci kosong, serta konversi durasi server. Perintah yang digunakan adalah `npm run test:unit`.

![Hasil unit testing](./bukti/unit.png)

## Integration testing
Supertest mengirim request HTTP ke router Express proyek. Untuk chat, request melewati validasi Joi, controller, dan service. Pengujian mencakup jawaban berhasil (200), input salah (400), gangguan API key (503), dan jawaban kosong dari AI (500). Untuk detail buku, pengujian mencakup kode ditemukan (200), buku tidak ditemukan (404), dan kode terlalu panjang (400). Model database dan SDK Google diganti dengan mock. Perintah yang digunakan adalah `npm run test:integration`.

![Hasil integration testing](./bukti/integration.png)

## Code coverage
Perintah `npm run coverage` menghitung cakupan JavaScript backend, termasuk file yang belum diuji. Nilai berikut diambil dari bagian **Coverage summary** pada terminal.

| Statements | Branches | Functions | Lines |
| --- | --- | --- | --- |
| …% | …% | …% | …% |

![Ringkasan code coverage](./bukti/coverage.png)

Test mencakup pencarian, respons chat, dan pembacaan detail buku. Proses tambah, ubah, dan hapus buku serta transaksi peminjaman belum diuji oleh suite ini.

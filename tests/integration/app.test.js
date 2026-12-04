import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../app.js';
import { testDbConnection } from '../../config/db.js';
import { Kategori, Peminjaman, Produk } from '../../models/index.js';
import { buku, katalogList, kategoriList, loanActive, loanHistory } from '../fixtures/katalog.js';

vi.mock('../../models/index.js', () => ({
  Produk: {
    findAll: vi.fn(),
    findOne: vi.fn(),
    count: vi.fn()
  },
  Kategori: {
    findAll: vi.fn(),
    count: vi.fn()
  },
  Peminjaman: {
    findAll: vi.fn(),
    count: vi.fn()
  },
  syncDatabase: vi.fn()
}));

vi.mock('../../config/db.js', () => ({
  sequelize: {},
  testDbConnection: vi.fn()
}));

vi.mock('../../config/gemini.js', () => ({
  genAI: null,
  GEMINI_MODEL: 'gemini-test'
}));

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  testDbConnection.mockResolvedValue({ connected: true, message: 'Terhubung' });
  Produk.findAll.mockResolvedValue(katalogList);
  Produk.findOne.mockResolvedValue(buku);
  Produk.count.mockResolvedValue(2);
  Kategori.findAll.mockResolvedValue(kategoriList);
  Kategori.count.mockResolvedValue(2);
  Peminjaman.findAll.mockResolvedValue([loanActive]);
  Peminjaman.count.mockResolvedValue(1);
});

describe('Integrasi Aplikasi Express (app.js & webRoutes)', () => {
  it('GET /api/status berjalan melewati logger dan apiRoutes', async () => {
    const res = await request(app).get('/api/status');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
  });

  it('GET /api/tidak-ada mengembalikan 404 JSON', async () => {
    const res = await request(app).get('/api/tidak-ada');

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ status: 'error', code: 404 });
  });

  it('GET halaman web /katalog, /jadwal/7, /log-peminjaman, dan /admin merender HTML (200)', async () => {
    Peminjaman.findAll
      .mockResolvedValueOnce([loanActive])
      .mockResolvedValueOnce([loanHistory]);

    const resKatalog = await request(app).get('/katalog');
    expect(resKatalog.status).toBe(200);
    expect(resKatalog.text).toContain('Negeri 5 Menara');

    const resJadwal = await request(app).get('/jadwal/7');
    expect(resJadwal.status).toBe(200);

    const resLog = await request(app).get('/log-peminjaman');
    expect(resLog.status).toBe(200);

    const resAdmin = await request(app).get('/admin');
    expect(resAdmin.status).toBe(200);
  });

  it('GET route web yang tidak dikenal mengarahkan ke /katalog', async () => {
    const res = await request(app).get('/halaman-tidak-ada');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/katalog');
  });
});

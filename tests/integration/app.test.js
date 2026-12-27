import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../app.js';
import { authConfig } from '../../config/auth.config.js';
import { testDbConnection } from '../../config/db.config.js';
import { ROLES } from '../../config/rbac.config.js';
import { Kategori, Peminjaman, Produk } from '../../models/index.js';
import { buku, katalogList, kategoriList, loanActive, loanHistory } from '../fixtures/katalog.fixture.js';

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
  User: {},
  syncDatabase: vi.fn()
}));

vi.mock('../../config/db.config.js', () => ({
  sequelize: {},
  testDbConnection: vi.fn()
}));

vi.mock('../../config/gemini.config.js', () => ({
  genAI: null,
  GEMINI_MODEL: 'gemini-test'
}));

const pustakawanToken = jwt.sign(
  { id: 1, kode_anggota: 'ADM-001', nama: 'Admin Pustaka', email: 'admin@lim.ac.id', role: ROLES.PUSTAKAWAN },
  authConfig.jwtSecret,
  { expiresIn: '1h' }
);

const memberToken = jwt.sign(
  { id: 2, kode_anggota: 'MBR-001', nama: 'Naya Aulia', email: 'naya@lim.ac.id', role: ROLES.MEMBER },
  authConfig.jwtSecret,
  { expiresIn: '1h' }
);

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
  it('GET /api/status berjalan melewati logger dan apiRoutes untuk pustakawan', async () => {
    const res = await request(app)
      .get('/api/status')
      .set('Cookie', `${authConfig.cookieName}=${pustakawanToken}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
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

    const resKatalog = await request(app)
      .get('/katalog')
      .set('Cookie', `${authConfig.cookieName}=${pustakawanToken}`);
    expect(resKatalog.status).toBe(200);
    expect(resKatalog.text).toContain('Negeri 5 Menara');

    const resJadwal = await request(app)
      .get('/jadwal/7')
      .set('Cookie', `${authConfig.cookieName}=${pustakawanToken}`);
    expect(resJadwal.status).toBe(200);

    const resLog = await request(app)
      .get('/log-peminjaman')
      .set('Cookie', `${authConfig.cookieName}=${pustakawanToken}`);
    expect(resLog.status).toBe(200);

    const resAdmin = await request(app)
      .get('/admin')
      .set('Cookie', `${authConfig.cookieName}=${pustakawanToken}`);
    expect(resAdmin.status).toBe(200);
  });

  it('GET route web yang tidak dikenal mengarahkan sesuai status autentikasi dan role', async () => {
    const resGuest = await request(app).get('/halaman-tidak-ada');
    expect(resGuest.status).toBe(302);
    expect(resGuest.headers.location).toBe('/login');

    const resMember = await request(app)
      .get('/halaman-tidak-ada')
      .set('Cookie', `${authConfig.cookieName}=${memberToken}`);
    expect(resMember.status).toBe(302);
    expect(resMember.headers.location).toBe('/katalog');
  });

  it('GET /health mengembalikan 200 beserta X-Request-Id dan uptime', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toMatch(/^req-/);
    expect(res.body).toMatchObject({
      status: 'ok',
      requestId: res.headers['x-request-id']
    });
    expect(typeof res.body.uptimeSeconds).toBe('number');
  });

  it('GET /ready mengembalikan 200 saat DB terhubung dan 503 saat DB terputus', async () => {
    const resOk = await request(app).get('/ready');
    expect(resOk.status).toBe(200);
    expect(resOk.body.status).toBe('ready');
    expect(resOk.body.dependencies.database.status).toBe('connected');

    testDbConnection.mockResolvedValueOnce({ connected: false, message: 'Koneksi gagal' });
    const resFail = await request(app).get('/ready');
    expect(resFail.status).toBe(503);
    expect(resFail.body.status).toBe('not_ready');
    expect(resFail.body.dependencies.database.status).toBe('disconnected');
  });

  it('GET /api/metrics mengembalikan ringkasan metrik performa (p50, p95, p99, status, memory)', async () => {
    await request(app).get('/health');
    const res = await request(app).get('/api/metrics');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.data.totalRequests).toBeGreaterThanOrEqual(1);
    expect(res.body.data.responseTimeMs).toHaveProperty('p50');
    expect(res.body.data.responseTimeMs).toHaveProperty('p95');
    expect(res.body.data.responseTimeMs).toHaveProperty('p99');
    expect(res.body.data).toHaveProperty('error5xx');
    expect(res.body.data.memoryUsage).toHaveProperty('rssMb');
  });
});

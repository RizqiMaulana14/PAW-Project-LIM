import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authConfig } from '../../config/auth.config.js';
import { testDbConnection } from '../../config/db.config.js';
import { ROLES } from '../../config/rbac.config.js';
import { extractUser } from '../../middlewares/auth.middleware.js';
import { Kategori, Produk } from '../../models/index.js';
import apiRoutes from '../../routes/api.routes.js';
import { buku, katalogList, kategoriList } from '../fixtures/katalog.fixture.js';

vi.mock('../../models/index.js', () => ({
  sequelize: {
    transaction: (fn) => fn({ LOCK: { UPDATE: 'UPDATE' } })
  },
  Produk: {
    findAll: vi.fn(),
    findOne: vi.fn(),
    findByPk: vi.fn(),
    create: vi.fn(),
    max: vi.fn()
  },
  Kategori: {
    findAll: vi.fn(),
    findOrCreate: vi.fn()
  },
  Peminjaman: {}
}));
vi.mock('../../config/db.config.js', () => ({ testDbConnection: vi.fn() }));

const app = express();
app.use(express.json());
app.use(extractUser);
app.use('/api', apiRoutes);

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

beforeEach(() => vi.resetAllMocks());

describe('GET /api/status', () => {
  it('403 | menolak akses status server untuk role member', async () => {
    const res = await request(app)
      .get('/api/status')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(403);
  });

  it('200 | mengembalikan status server dan status koneksi database', async () => {
    testDbConnection.mockResolvedValue({ connected: true, message: 'Terhubung' });
    const res = await request(app)
      .get('/api/status')
      .set('Authorization', `Bearer ${pustakawanToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'success',
      code: 200,
      database: { status: 'connected', dialect: 'postgres' }
    });
  });

  it('200 | tetap merespons dengan status disconnected bila database mati', async () => {
    testDbConnection.mockResolvedValue({ connected: false, message: 'Refused' });
    const res = await request(app)
      .get('/api/status')
      .set('Authorization', `Bearer ${pustakawanToken}`);

    expect(res.status).toBe(200);
    expect(res.body.database.status).toBe('disconnected');
  });
});

describe('GET /api/produk', () => {
  it('200 | mengembalikan daftar seluruh buku dan mendukung wrap=true', async () => {
    Produk.findAll.mockResolvedValue(katalogList);

    const resArray = await request(app)
      .get('/api/produk')
      .set('Authorization', `Bearer ${memberToken}`);
    expect(resArray.status).toBe(200);
    expect(resArray.body).toHaveLength(2);

    const resWrap = await request(app)
      .get('/api/produk?wrap=true&kategori=1&status=Tersedia&search=Negeri')
      .set('Authorization', `Bearer ${memberToken}`);
    expect(resWrap.status).toBe(200);
    expect(resWrap.body).toMatchObject({ status: 'success', total: 2 });
  });
});

describe('GET /api/produk/:id', () => {
  it('200 | mencari berdasarkan kode dan mengirim detail buku', async () => {
    Produk.findOne.mockResolvedValue(buku);
    const res = await request(app)
      .get('/api/produk/' + buku.kode)
      .set('Authorization', `Bearer ${memberToken}`);

    expect(Produk.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: { kode: buku.kode }
    }));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      kode: buku.kode, title: buku.nama, author: buku.penulis, kategori: 'Novel'
    });
  });

  it('404 | memberi tahu pengguna ketika buku tidak ditemukan', async () => {
    Produk.findOne.mockResolvedValue(null);
    const res = await request(app)
      .get('/api/produk/999')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ status: 'error', code: 404 });
    expect(res.body.message).toContain('999');
  });

  it('400 | menolak kode di atas 50 karakter sebelum kueri', async () => {
    const res = await request(app)
      .get('/api/produk/' + 'x'.repeat(51))
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'id' })
    ]));
    expect(Produk.findOne).not.toHaveBeenCalled();
  });
});

describe('POST /api/produk', () => {
  it('201 | menambahkan buku baru setelah lolos validasi Joi', async () => {
    Produk.max.mockResolvedValue(8);
    Produk.create.mockResolvedValue({ id: 9 });
    Produk.findByPk.mockResolvedValue({
      ...buku,
      id: 9,
      kode: 'BOK-009',
      nama: 'Laskar Pelangi',
      penulis: 'Andrea Hirata'
    });

    const res = await request(app)
      .post('/api/produk')
      .set('Authorization', `Bearer ${pustakawanToken}`)
      .send({ nama: 'Laskar Pelangi', penulis: 'Andrea Hirata', kategori_id: 1 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      status: 'success',
      code: 201,
      data: { kode: 'BOK-009', nama: 'Laskar Pelangi' }
    });
  });

  it('400 | menolak payload kosong melalui middleware validasi Joi', async () => {
    const res = await request(app)
      .post('/api/produk')
      .set('Authorization', `Bearer ${pustakawanToken}`)
      .send({ nama: 'Tanpa Penulis' });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
    expect(Produk.create).not.toHaveBeenCalled();
  });
});

describe('PUT /api/produk/:id', () => {
  it('200 | memperbarui data buku yang ditemukan', async () => {
    const mockRecord = { ...buku, update: vi.fn().mockResolvedValue(true) };
    Produk.findOne.mockResolvedValue(mockRecord);
    Produk.findByPk.mockResolvedValue({ ...buku, lokasi_rak: 'Rak Baru-01' });

    const res = await request(app)
      .put('/api/produk/7')
      .set('Authorization', `Bearer ${pustakawanToken}`)
      .send({ lokasi_rak: 'Rak Baru-01' });

    expect(res.status).toBe(200);
    expect(mockRecord.update).toHaveBeenCalledOnce();
    expect(res.body.data.lokasi_rak).toBe('Rak Baru-01');
  });

  it('404 | menolak pembaruan jika buku tidak ditemukan', async () => {
    Produk.findOne.mockResolvedValue(null);
    const res = await request(app)
      .put('/api/produk/999')
      .set('Authorization', `Bearer ${pustakawanToken}`)
      .send({ nama: 'Baru' });

    expect(res.status).toBe(404);
  });

  it('400 | menolak pembaruan dengan body kosong', async () => {
    const res = await request(app)
      .put('/api/produk/7')
      .set('Authorization', `Bearer ${pustakawanToken}`)
      .send({});

    expect(res.status).toBe(400);
    expect(Produk.findOne).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/produk/:id', () => {
  it('200 | menghapus buku yang ada dari database', async () => {
    const mockRecord = { ...buku, destroy: vi.fn().mockResolvedValue(true) };
    Produk.findOne.mockResolvedValue(mockRecord);

    const res = await request(app)
      .delete('/api/produk/7')
      .set('Authorization', `Bearer ${pustakawanToken}`);

    expect(res.status).toBe(200);
    expect(mockRecord.destroy).toHaveBeenCalledOnce();
    expect(res.body.data).toMatchObject({ id: 7, kode: buku.kode });
  });

  it('404 | mengembalikan 404 bila buku yang akan dihapus tidak ditemukan', async () => {
    Produk.findOne.mockResolvedValue(null);
    const res = await request(app)
      .delete('/api/produk/999')
      .set('Authorization', `Bearer ${pustakawanToken}`);

    expect(res.status).toBe(404);
  });
});

describe('GET /api/kategori', () => {
  it('200 | mengembalikan daftar kategori buku', async () => {
    Kategori.findAll.mockResolvedValue(kategoriList);
    const res = await request(app)
      .get('/api/kategori')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });
});

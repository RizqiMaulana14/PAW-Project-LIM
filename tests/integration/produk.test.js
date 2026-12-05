import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { testDbConnection } from '../../config/db.js';
import { Kategori, Produk } from '../../models/index.js';
import apiRoutes from '../../routes/apiRoutes.js';
import { buku, katalogList, kategoriList } from '../fixtures/katalog.js';

vi.mock('../../models/index.js', () => ({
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
vi.mock('../../config/db.js', () => ({ testDbConnection: vi.fn() }));

const app = express();
app.use(express.json());
app.use('/api', apiRoutes);

beforeEach(() => vi.resetAllMocks());

describe('GET /api/status', () => {
  it('200 | mengembalikan status server dan status koneksi database', async () => {
    testDbConnection.mockResolvedValue({ connected: true, message: 'Terhubung' });
    const res = await request(app).get('/api/status');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'success',
      code: 200,
      database: { status: 'connected', dialect: 'postgres' }
    });
  });

  it('200 | tetap merespons dengan status disconnected bila database mati', async () => {
    testDbConnection.mockResolvedValue({ connected: false, message: 'Refused' });
    const res = await request(app).get('/api/status');

    expect(res.status).toBe(200);
    expect(res.body.database.status).toBe('disconnected');
  });
});

describe('GET /api/produk', () => {
  it('200 | mengembalikan daftar seluruh buku dan mendukung wrap=true', async () => {
    Produk.findAll.mockResolvedValue(katalogList);

    const resArray = await request(app).get('/api/produk');
    expect(resArray.status).toBe(200);
    expect(resArray.body).toHaveLength(2);

    const resWrap = await request(app).get('/api/produk?wrap=true&kategori=1&status=Tersedia&search=Negeri');
    expect(resWrap.status).toBe(200);
    expect(resWrap.body).toMatchObject({ status: 'success', total: 2 });
  });
});

describe('GET /api/produk/:id', () => {
  it('200 | mencari berdasarkan kode dan mengirim detail buku', async () => {
    Produk.findOne.mockResolvedValue(buku);
    const res = await request(app).get('/api/produk/' + buku.kode);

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
    const res = await request(app).get('/api/produk/999');

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ status: 'error', code: 404 });
    expect(res.body.message).toContain('999');
  });

  it('400 | menolak kode di atas 50 karakter sebelum kueri', async () => {
    const res = await request(app).get('/api/produk/' + 'x'.repeat(51));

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
      .send({ nama: 'Laskar Pelangi', penulis: 'Andrea Hirata', kategori_id: 1 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      status: 'success',
      code: 201,
      data: { kode: 'BOK-009', nama: 'Laskar Pelangi' }
    });
  });

  it('400 | menolak payload kosong melalui middleware validasi Joi', async () => {
    const res = await request(app).post('/api/produk').send({ nama: 'Tanpa Penulis' });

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
      .send({ lokasi_rak: 'Rak Baru-01' });

    expect(res.status).toBe(200);
    expect(mockRecord.update).toHaveBeenCalledOnce();
    expect(res.body.data.lokasi_rak).toBe('Rak Baru-01');
  });

  it('404 | menolak pembaruan jika buku tidak ditemukan', async () => {
    Produk.findOne.mockResolvedValue(null);
    const res = await request(app).put('/api/produk/999').send({ nama: 'Baru' });

    expect(res.status).toBe(404);
  });

  it('400 | menolak pembaruan dengan body kosong', async () => {
    const res = await request(app).put('/api/produk/7').send({});

    expect(res.status).toBe(400);
    expect(Produk.findOne).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/produk/:id', () => {
  it('200 | menghapus buku yang ada dari database', async () => {
    const mockRecord = { ...buku, destroy: vi.fn().mockResolvedValue(true) };
    Produk.findOne.mockResolvedValue(mockRecord);

    const res = await request(app).delete('/api/produk/7');

    expect(res.status).toBe(200);
    expect(mockRecord.destroy).toHaveBeenCalledOnce();
    expect(res.body.data).toMatchObject({ id: 7, kode: buku.kode });
  });

  it('404 | mengembalikan 404 bila buku yang akan dihapus tidak ditemukan', async () => {
    Produk.findOne.mockResolvedValue(null);
    const res = await request(app).delete('/api/produk/999');

    expect(res.status).toBe(404);
  });
});

describe('GET /api/kategori', () => {
  it('200 | mengembalikan daftar kategori buku', async () => {
    Kategori.findAll.mockResolvedValue(kategoriList);
    const res = await request(app).get('/api/kategori');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });
});

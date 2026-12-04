import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiRoutes from '../../routes/apiRoutes.js';
import { Produk } from '../../models/index.js';
import { buku } from '../fixtures/katalog.js';

vi.mock('../../models/index.js', () => ({
  Produk: { findOne: vi.fn() },
  Kategori: {},
  Peminjaman: {}
}));
vi.mock('../../config/db.js', () => ({ testDbConnection: vi.fn() }));

const app = express();
app.use('/api', apiRoutes);

beforeEach(() => vi.resetAllMocks());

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

import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authConfig } from '../../config/auth.config.js';
import { ROLES } from '../../config/rbac.config.js';
import { extractUser } from '../../middlewares/auth.middleware.js';
import { Peminjaman, Produk } from '../../models/index.js';
import apiRoutes from '../../routes/api.routes.js';
import { buku, bukuDipinjam, loanActive, loanHistory } from '../fixtures/katalog.fixture.js';

vi.mock('../../models/index.js', () => ({
  sequelize: {
    transaction: (fn) => fn({ LOCK: { UPDATE: 'UPDATE' } })
  },
  Produk: {
    findOne: vi.fn(),
    update: vi.fn()
  },
  Kategori: {},
  Peminjaman: {
    findAll: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    count: vi.fn(),
    max: vi.fn()
  }
}));
vi.mock('../../config/db.config.js', () => ({ testDbConnection: vi.fn() }));

const app = express();
app.use(express.json());
app.use(extractUser);
app.use('/api', apiRoutes);

const memberToken = jwt.sign(
  { id: 2, kode_anggota: 'MBR-001', nama: 'Naya Aulia', email: 'naya@lim.ac.id', role: ROLES.MEMBER },
  authConfig.jwtSecret,
  { expiresIn: '1h' }
);

beforeEach(() => vi.resetAllMocks());

describe('GET /api/peminjaman', () => {
  it('401 | menolak akses daftar peminjaman tanpa autentikasi', async () => {
    const res = await request(app).get('/api/peminjaman');

    expect(res.status).toBe(401);
  });

  it('200 | mengembalikan daftar peminjaman aktif, riwayat, dan statistik', async () => {
    Peminjaman.findAll
      .mockResolvedValueOnce([loanActive])
      .mockResolvedValueOnce([loanHistory]);
    Peminjaman.count.mockResolvedValueOnce(1).mockResolvedValueOnce(1);

    const res = await request(app)
      .get('/api/peminjaman')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'success',
      stats: { activeCount: 1, historyCount: 1 }
    });
    expect(res.body.sedangDipinjam).toHaveLength(1);
    expect(res.body.riwayat).toHaveLength(1);
  });
});

describe('POST /api/peminjaman', () => {
  it('201 | membuat transaksi peminjaman baru dan mengubah status buku', async () => {
    const mockBook = { ...buku, update: vi.fn().mockResolvedValue(true) };
    Produk.findOne.mockResolvedValue(mockBook);
    Peminjaman.max.mockResolvedValue(2);
    Peminjaman.create.mockResolvedValue({
      id: 3,
      kode: 'LOAN-003',
      tanggal_pinjam: '15 Juni 2025',
      tanggal_kembali: '22 Juni 2025'
    });

    const res = await request(app)
      .post('/api/peminjaman')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        bookId: 7,
        startDate: '15 Juni 2025',
        endDate: '22 Juni 2025'
      });

    expect(res.status).toBe(201);
    expect(mockBook.update).toHaveBeenCalledWith(
      { status: 'Dipinjam' },
      expect.objectContaining({ transaction: expect.any(Object) })
    );
    expect(res.body.data).toMatchObject({ kode: 'LOAN-003', bookId: 7 });
  });

  it('400 | menolak peminjaman jika bookId tidak disertakan', async () => {
    const res = await request(app)
      .post('/api/peminjaman')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({});

    expect(res.status).toBe(400);
    expect(Produk.findOne).not.toHaveBeenCalled();
  });

  it('404 | mengembalikan 404 ketika buku yang akan dipinjam tidak ada', async () => {
    Produk.findOne.mockResolvedValue(null);
    const res = await request(app)
      .post('/api/peminjaman')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ bookId: 999 });

    expect(res.status).toBe(404);
  });

  it('400 | menolak peminjaman apabila buku berstatus Dipinjam', async () => {
    Produk.findOne.mockResolvedValue(bukuDipinjam);
    const res = await request(app)
      .post('/api/peminjaman')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ bookId: 8 });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('tidak tersedia');
  });
});

describe('DELETE /api/peminjaman/:id', () => {
  it('200 | membatalkan peminjaman dan mengembalikan status buku menjadi Tersedia', async () => {
    const mockLoan = { ...loanActive, update: vi.fn().mockResolvedValue(true) };
    Peminjaman.findOne.mockResolvedValue(mockLoan);
    Produk.update.mockResolvedValue([1]);

    const res = await request(app)
      .delete('/api/peminjaman/1')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(200);
    expect(mockLoan.update).toHaveBeenCalledWith(
      { status: 'Dibatalkan', catatan: 'Dibatalkan oleh pengguna' },
      expect.objectContaining({ transaction: expect.any(Object) })
    );
    expect(Produk.update).toHaveBeenCalledWith(
      { status: 'Tersedia' },
      expect.objectContaining({ where: { id: loanActive.produk_id }, transaction: expect.any(Object) })
    );
  });

  it('404 | mengembalikan 404 bila data peminjaman tidak ditemukan', async () => {
    Peminjaman.findOne.mockResolvedValue(null);
    const res = await request(app)
      .delete('/api/peminjaman/999')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(404);
  });
});

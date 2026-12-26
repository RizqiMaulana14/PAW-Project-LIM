import { describe, expect, it, vi } from 'vitest';
import { testDbConnection } from '../../../config/db.config.js';
import {
  cancelPeminjaman,
  createPeminjaman,
  createProduk,
  deleteProduk,
  getKategori,
  getPeminjaman,
  getProduk,
  getProdukById,
  getStatus,
  updateProduk
} from '../../../controllers/api.controller.js';
import { Kategori, Peminjaman, Produk } from '../../../models/index.js';
import { buku, bukuDipinjam, kategoriList, loanActive, loanHistory } from '../../fixtures/katalog.fixture.js';

vi.mock('../../../models/index.js', () => ({
  sequelize: {
    transaction: (fn) => fn({ LOCK: { UPDATE: 'UPDATE' } })
  },
  Produk: {
    findAll: vi.fn(),
    findOne: vi.fn(),
    findByPk: vi.fn(),
    create: vi.fn(),
    max: vi.fn(),
    update: vi.fn()
  },
  Kategori: {
    findAll: vi.fn(),
    findOrCreate: vi.fn()
  },
  Peminjaman: {
    findAll: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    count: vi.fn(),
    max: vi.fn()
  }
}));

vi.mock('../../../config/db.config.js', () => ({
  testDbConnection: vi.fn()
}));

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Controller API (apiControllers)', () => {
  it('getStatus mengembalikan info server dan status database', async () => {
    testDbConnection.mockResolvedValue({ connected: true, message: 'OK' });
    const res = createMockRes();

    await getStatus({}, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'success',
        code: 200,
        database: expect.objectContaining({ status: 'connected' })
      })
    );
  });

  it('getProduk mendukung wrap=true dan menangani error database (500)', async () => {
    Produk.findAll.mockResolvedValue([buku]);
    const resOk = createMockRes();
    await getProduk({ query: { wrap: 'true', kategori: 'Novel', status: 'Tersedia', search: 'Negeri' } }, resOk);
    expect(resOk.status).toHaveBeenCalledWith(200);
    expect(resOk.json).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'success', total: 1 })
    );

    Produk.findAll.mockRejectedValue(new Error('DB error'));
    const resErr = createMockRes();
    await getProduk({ query: {} }, resErr);
    expect(resErr.status).toHaveBeenCalledWith(500);
  });

  it('getProdukById menangani pencarian numerik dan error 500', async () => {
    Produk.findOne.mockResolvedValue(buku);
    const resOk = createMockRes();
    await getProdukById({ params: { id: '7' } }, resOk);
    expect(resOk.status).toHaveBeenCalledWith(200);

    Produk.findOne.mockRejectedValue(new Error('Query gagal'));
    const resErr = createMockRes();
    await getProdukById({ params: { id: '7' } }, resErr);
    expect(resErr.status).toHaveBeenCalledWith(500);
  });

  it('createProduk membuat kategori via nama, generate kode otomatis, dan menangani 500', async () => {
    const mockCreated = { id: 11, update: vi.fn().mockResolvedValue(true) };
    Kategori.findOrCreate.mockResolvedValue([{ id: 3, nama: 'Sains' }]);
    Produk.create.mockResolvedValue(mockCreated);
    Produk.findByPk.mockResolvedValue({ ...buku, id: 11, kode: 'BOK-011' });

    const resOk = createMockRes();
    await createProduk(
      { body: { title: 'Kosmos', author: 'Carl Sagan', category: 'Sains' } },
      resOk
    );
    expect(Kategori.findOrCreate).toHaveBeenCalledOnce();
    expect(Produk.create).toHaveBeenCalledWith(
      expect.objectContaining({ kategori_id: 3 }),
      expect.objectContaining({ transaction: expect.any(Object) })
    );
    expect(mockCreated.update).toHaveBeenCalledWith(
      { kode: 'BOK-011' },
      expect.objectContaining({ transaction: expect.any(Object) })
    );
    expect(resOk.status).toHaveBeenCalledWith(201);

    Produk.create.mockRejectedValue(new Error('Insert gagal'));
    const resErr = createMockRes();
    await createProduk({ body: { nama: 'Test', penulis: 'Tester' } }, resErr);
    expect(resErr.status).toHaveBeenCalledWith(500);
  });

  it('updateProduk, deleteProduk, dan getKategori menangani sukses dan error 500', async () => {
    const mockItem = {
      ...buku,
      update: vi.fn().mockResolvedValue(true),
      destroy: vi.fn().mockResolvedValue(true)
    };
    Produk.findOne.mockResolvedValue(mockItem);
    Produk.findByPk.mockResolvedValue(mockItem);
    Kategori.findOrCreate.mockResolvedValue([{ id: 1, nama: 'Novel' }]);

    const resUpd = createMockRes();
    await updateProduk({ params: { id: '7' }, body: { kategori: 'Novel', tahun: 2020 } }, resUpd);
    expect(resUpd.status).toHaveBeenCalledWith(200);

    const resDel = createMockRes();
    await deleteProduk({ params: { id: '7' } }, resDel);
    expect(resDel.status).toHaveBeenCalledWith(200);

    Kategori.findAll.mockResolvedValue(kategoriList);
    const resCat = createMockRes();
    await getKategori({}, resCat);
    expect(resCat.status).toHaveBeenCalledWith(200);

    Kategori.findAll.mockRejectedValue(new Error('Cat error'));
    const resCatErr = createMockRes();
    await getKategori({}, resCatErr);
    expect(resCatErr.status).toHaveBeenCalledWith(500);
  });

  it('getPeminjaman, createPeminjaman, dan cancelPeminjaman menangani skenario valid dan gagal', async () => {
    Peminjaman.findAll
      .mockResolvedValueOnce([loanActive])
      .mockResolvedValueOnce([loanHistory]);
    Peminjaman.count.mockResolvedValueOnce(1).mockResolvedValueOnce(1);

    const resList = createMockRes();
    await getPeminjaman({}, resList);
    expect(resList.status).toHaveBeenCalledWith(200);
    expect(resList.json).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'success', stats: { activeCount: 1, historyCount: 1 } })
    );

    Produk.findOne.mockResolvedValueOnce(bukuDipinjam);
    const resBorrowed = createMockRes();
    await createPeminjaman({ body: { bookId: 8 } }, resBorrowed);
    expect(resBorrowed.status).toHaveBeenCalledWith(400);

    const mockBook = { ...buku, update: vi.fn().mockResolvedValue(true) };
    Produk.findOne.mockResolvedValueOnce(mockBook);
    Peminjaman.max.mockResolvedValue(5);
    Peminjaman.create.mockResolvedValue({
      id: 6,
      kode: 'LOAN-006',
      tanggal_pinjam: 'Hari ini',
      tanggal_kembali: '14 hari ke depan'
    });
    const resBorrowOk = createMockRes();
    await createPeminjaman({ body: { bookId: '7' } }, resBorrowOk);
    expect(resBorrowOk.status).toHaveBeenCalledWith(201);

    const mockLoan = { ...loanActive, update: vi.fn().mockResolvedValue(true) };
    Peminjaman.findOne.mockResolvedValueOnce(mockLoan);
    Produk.update.mockResolvedValue([1]);
    const resCancel = createMockRes();
    await cancelPeminjaman({ params: { id: '1' } }, resCancel);
    expect(resCancel.status).toHaveBeenCalledWith(200);
  });
});

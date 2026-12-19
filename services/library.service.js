// Shared service query perpustakaan (prinsip DRY untuk Web, API, dan Bot Telegram)
import { Op } from 'sequelize';
import { Produk, Peminjaman, Kategori } from '../models/index.js';

// Hitung ringkasan statistik global perpustakaan
export async function getLibraryStatistics() {
  const [totalBooks, availableBooks, borrowedBooks, totalCategories, activeLoans] = await Promise.all([
    Produk.count(),
    Produk.count({ where: { status: 'Tersedia' } }),
    Produk.count({ where: { status: 'Dipinjam' } }),
    Kategori.count(),
    Peminjaman.count({
      where: {
        status: { [Op.in]: ['Sedang dipinjam', 'Jatuh tempo'] }
      }
    })
  ]);

  return {
    totalBooks,
    availableBooks,
    borrowedBooks,
    totalCategories,
    activeLoans
  };
}

// Hitung jumlah produk per kategori (hanya kategori yang memiliki buku)
export async function getLibraryTotalPerCategory() {
  const categories = await Kategori.findAll({
    attributes: ['id', 'nama'],
    include: [{
      model: Produk,
      as: 'produkList',
      attributes: ['id', 'status'],
      required: true
    }],
    order: [['nama', 'ASC']]
  });

  return categories.map((cat) => {
    const books = cat.produkList || [];
    const total = books.length;
    const available = books.filter((b) => b.status === 'Tersedia').length;
    const borrowed = total - available;

    return {
      kategoriId: cat.id,
      kategori: cat.nama,
      total,
      available,
      borrowed
    };
  });
}

// Cari status & lokasi rak buku berdasarkan kata kunci (judul, penulis, kode, atau kategori)
export async function searchBookLibraryStatus(keyword, limit = 10) {
  const q = typeof keyword === 'string' ? keyword.trim() : '';
  if (!q) return [];

  const pattern = `%${q}%`;
  const books = await Produk.findAll({
    where: {
      [Op.or]: [
        { nama: { [Op.iLike]: pattern } },
        { penulis: { [Op.iLike]: pattern } },
        { kode: { [Op.iLike]: pattern } },
        { '$kategoriRel.nama$': { [Op.iLike]: pattern } }
      ]
    },
    include: [{
      model: Kategori,
      as: 'kategoriRel',
      attributes: ['nama']
    }],
    limit,
    order: [['id', 'ASC']]
  });

  return books.map((b) => ({
    id: b.id,
    kode: b.kode || `BOK-${String(b.id).padStart(3, '0')}`,
    nama: b.nama,
    penulis: b.penulis,
    kategori: b.kategoriRel?.nama || 'Umum',
    status: b.status,
    lokasi_rak: b.lokasi_rak || 'Rak Umum'
  }));
}

export default {
  getLibraryStatistics,
  getLibraryTotalPerCategory,
  searchBookLibraryStatus
};

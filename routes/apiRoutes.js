// Rute REST API CRUD dengan validasi JOI dan Sequelize ORM
import express from 'express';
import {
  getStatus,
  getProduk,
  getProdukById,
  createProduk,
  updateProduk,
  deleteProduk,
  getKategori,
  getPeminjaman,
  createPeminjaman,
  cancelPeminjaman
} from '../controllers/apiControllers.js';
import {
  validate,
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
  createLoanSchema,
  loanIdParamSchema
} from '../middlewares/validate.js';
import { requireAuth, authorize } from '../middlewares/auth.js';
import { PERMISSIONS } from '../config/rbac.js';

const router = express.Router();

// GET /api/status - Status server dan koneksi database (Khusus Pustakawan)
router.get('/status', requireAuth, authorize(PERMISSIONS.SYSTEM_STATUS), getStatus);

// 1. GET /api/produk - Mengambil seluruh data produk
router.get('/produk', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getProduk);

// 2. GET /api/produk/:id - Mengambil detail satu data berdasarkan ID dengan validasi param
router.get('/produk/:id', requireAuth, authorize(PERMISSIONS.BOOKS_READ), validate(productIdParamSchema, 'params'), getProdukById);

// 3. POST /api/produk - Menambahkan data baru dengan validasi body JOI (Khusus Pustakawan)
router.post('/produk', requireAuth, authorize(PERMISSIONS.BOOKS_CREATE), validate(createProductSchema, 'body'), createProduk);

// 4. PUT /api/produk/:id - Memperbarui data dengan validasi param dan body JOI (Khusus Pustakawan)
router.put(
  '/produk/:id',
  requireAuth,
  authorize(PERMISSIONS.BOOKS_UPDATE),
  validate(productIdParamSchema, 'params'),
  validate(updateProductSchema, 'body'),
  updateProduk
);

// 5. DELETE /api/produk/:id - Menghapus data berdasarkan ID dengan validasi param JOI (Khusus Pustakawan)
router.delete('/produk/:id', requireAuth, authorize(PERMISSIONS.BOOKS_DELETE), validate(productIdParamSchema, 'params'), deleteProduk);

// GET /api/kategori - Mengambil daftar seluruh kategori
router.get('/kategori', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getKategori);

// GET & POST /api/peminjaman - Transaksi dan riwayat peminjaman
router.get('/peminjaman', requireAuth, authorize(PERMISSIONS.LOANS_READ), getPeminjaman);
router.post('/peminjaman', requireAuth, authorize(PERMISSIONS.LOANS_CREATE), validate(createLoanSchema, 'body'), createPeminjaman);
router.delete('/peminjaman/:id', requireAuth, authorize(PERMISSIONS.LOANS_CANCEL), validate(loanIdParamSchema, 'params'), cancelPeminjaman);

// Rute alias (/api/books) untuk kompatibilitas
router.get('/books', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getProduk);
router.get('/books/:id', requireAuth, authorize(PERMISSIONS.BOOKS_READ), validate(productIdParamSchema, 'params'), getProdukById);
router.post('/books', requireAuth, authorize(PERMISSIONS.BOOKS_CREATE), validate(createProductSchema, 'body'), createProduk);
router.put(
  '/books/:id',
  requireAuth,
  authorize(PERMISSIONS.BOOKS_UPDATE),
  validate(productIdParamSchema, 'params'),
  validate(updateProductSchema, 'body'),
  updateProduk
);
router.delete('/books/:id', requireAuth, authorize(PERMISSIONS.BOOKS_DELETE), validate(productIdParamSchema, 'params'), deleteProduk);

export default router;

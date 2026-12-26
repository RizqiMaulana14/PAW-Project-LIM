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
} from '../controllers/api.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createProductSchema,
  updateProductSchema,
  productIdParamSchema
} from '../validators/product.validator.js';
import {
  createLoanSchema,
  loanIdParamSchema
} from '../validators/loan.validator.js';
import { requireAuth, authorize } from '../middlewares/auth.middleware.js';
import { PERMISSIONS } from '../config/rbac.config.js';

const router = express.Router();

router.get('/status', requireAuth, authorize(PERMISSIONS.SYSTEM_STATUS), getStatus);

router.get('/produk', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getProduk);

router.get('/produk/:id', requireAuth, authorize(PERMISSIONS.BOOKS_READ), validate(productIdParamSchema, 'params'), getProdukById);

router.post('/produk', requireAuth, authorize(PERMISSIONS.BOOKS_CREATE), validate(createProductSchema, 'body'), createProduk);

router.put(
  '/produk/:id',
  requireAuth,
  authorize(PERMISSIONS.BOOKS_UPDATE),
  validate(productIdParamSchema, 'params'),
  validate(updateProductSchema, 'body'),
  updateProduk
);

router.delete('/produk/:id', requireAuth, authorize(PERMISSIONS.BOOKS_DELETE), validate(productIdParamSchema, 'params'), deleteProduk);

router.get('/kategori', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getKategori);

router.get('/peminjaman', requireAuth, authorize(PERMISSIONS.LOANS_READ), getPeminjaman);
router.post('/peminjaman', requireAuth, authorize(PERMISSIONS.LOANS_CREATE), validate(createLoanSchema, 'body'), createPeminjaman);
router.delete('/peminjaman/:id', requireAuth, authorize(PERMISSIONS.LOANS_CANCEL), validate(loanIdParamSchema, 'params'), cancelPeminjaman);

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

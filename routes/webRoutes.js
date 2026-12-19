// Rute antarmuka Web frontend EJS dengan proteksi RBAC
import express from 'express';
import {
  getLoginPage,
  getKatalog,
  getJadwalPinjam,
  getLogPeminjaman,
  getAdminPanel,
  getAdminMembers,
  getAdminPeminjaman,
  getAdminStatus,
  getHome
} from '../controllers/homeController.js';
import { requireAuth, authorize } from '../middlewares/auth.js';
import { PERMISSIONS } from '../config/rbac.js';

const router = express.Router();

// Halaman Login
router.get('/login', getLoginPage);

// Halaman Beranda (redirect sesuai role)
router.get('/', requireAuth, getHome);

// Halaman Katalog Buku (Dapat diakses Member & Pustakawan)
router.get('/katalog', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getKatalog);

// Halaman Jadwal & Form Peminjaman
router.get('/jadwal', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getJadwalPinjam);
router.get('/jadwal/:id', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getJadwalPinjam);

// Halaman Log Peminjaman (Member)
router.get('/log-peminjaman', requireAuth, authorize(PERMISSIONS.LOANS_READ), getLogPeminjaman);
router.get('/log', requireAuth, authorize(PERMISSIONS.LOANS_READ), getLogPeminjaman);

// Halaman Panel Pustakawan / Admin (Khusus Pustakawan)
router.get('/admin', requireAuth, authorize(PERMISSIONS.BOOKS_CREATE), getAdminPanel);
router.get('/admin/members', requireAuth, authorize(PERMISSIONS.MEMBERS_READ), getAdminMembers);
router.get('/admin/peminjaman', requireAuth, authorize(PERMISSIONS.BOOKS_CREATE), getAdminPeminjaman);
router.get('/admin/status', requireAuth, authorize(PERMISSIONS.SYSTEM_STATUS), getAdminStatus);

export default router;

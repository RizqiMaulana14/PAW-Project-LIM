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
} from '../controllers/home.controller.js';
import { requireAuth, authorize } from '../middlewares/auth.middleware.js';
import { PERMISSIONS } from '../config/rbac.config.js';

const router = express.Router();

router.get('/login', getLoginPage);

router.get('/', requireAuth, getHome);

router.get('/katalog', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getKatalog);

router.get('/jadwal', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getJadwalPinjam);
router.get('/jadwal/:id', requireAuth, authorize(PERMISSIONS.BOOKS_READ), getJadwalPinjam);

router.get('/log-peminjaman', requireAuth, authorize(PERMISSIONS.LOANS_READ), getLogPeminjaman);
router.get('/log', requireAuth, authorize(PERMISSIONS.LOANS_READ), getLogPeminjaman);

router.get('/admin', requireAuth, authorize(PERMISSIONS.BOOKS_CREATE), getAdminPanel);
router.get('/admin/members', requireAuth, authorize(PERMISSIONS.MEMBERS_READ), getAdminMembers);
router.get('/admin/peminjaman', requireAuth, authorize(PERMISSIONS.BOOKS_CREATE), getAdminPeminjaman);
router.get('/admin/status', requireAuth, authorize(PERMISSIONS.SYSTEM_STATUS), getAdminStatus);

export default router;

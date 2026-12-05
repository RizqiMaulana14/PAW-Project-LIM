// Rute autentikasi login, logout, dan profil
import express from 'express';
import { login, logout, getMe } from '../controllers/authController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate, loginSchema } from '../middlewares/validate.js';

const router = express.Router();

router.post('/auth/login', validate(loginSchema, 'body'), login);
router.post('/auth/logout', logout);
router.get('/auth/me', requireAuth, getMe);

export default router;

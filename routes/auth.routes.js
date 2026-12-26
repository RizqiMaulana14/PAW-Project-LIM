import express from 'express';
import { login, logout, getMe } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { loginSchema } from '../validators/auth.validator.js';

const router = express.Router();

router.post('/auth/login', validate(loginSchema, 'body'), login);
router.post('/auth/logout', logout);
router.get('/auth/me', requireAuth, getMe);

export default router;

// Rute endpoint untuk AI Assistant
import express from 'express';
import { postChatMessage } from '../controllers/chat.controller.js';
import { validateChatInput } from '../middlewares/validateChatInput.js';
import { requireAuth, authorize } from '../middlewares/auth.js';
import { PERMISSIONS } from '../config/rbac.js';

const router = express.Router();

// POST /api/chat - Mengirim pesan ke AI Assistant dengan autentikasi, RBAC, dan validasi input
router.post('/chat', requireAuth, authorize(PERMISSIONS.CHAT_USE), validateChatInput, postChatMessage);

export default router;

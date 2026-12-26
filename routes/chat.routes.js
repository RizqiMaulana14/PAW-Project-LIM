import express from 'express';
import { postChatMessage } from '../controllers/chat.controller.js';
import { validateChatInput } from '../middlewares/validate-chat.middleware.js';
import { requireAuth, authorize } from '../middlewares/auth.middleware.js';
import { PERMISSIONS } from '../config/rbac.config.js';

const router = express.Router();

router.post('/chat', requireAuth, authorize(PERMISSIONS.CHAT_USE), validateChatInput, postChatMessage);

export default router;

import express from 'express';
import { getMembers, createMember, deleteMember } from '../controllers/member.controller.js';
import { requireAuth, authorize } from '../middlewares/auth.middleware.js';
import { PERMISSIONS } from '../config/rbac.config.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createMemberSchema, memberIdParamSchema } from '../validators/member.validator.js';

const router = express.Router();

router.get('/members', requireAuth, authorize(PERMISSIONS.MEMBERS_READ), getMembers);
router.post('/members', requireAuth, authorize(PERMISSIONS.MEMBERS_CREATE), validate(createMemberSchema, 'body'), createMember);
router.delete('/members/:id', requireAuth, authorize(PERMISSIONS.MEMBERS_DELETE), validate(memberIdParamSchema, 'params'), deleteMember);

export default router;

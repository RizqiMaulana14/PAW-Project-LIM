// Rute manajemen member khusus pustakawan (RBAC)
import express from 'express';
import { getMembers, createMember, deleteMember } from '../controllers/memberController.js';
import { requireAuth, authorize } from '../middlewares/auth.js';
import { PERMISSIONS } from '../config/rbac.js';
import { validate, createMemberSchema, memberIdParamSchema } from '../middlewares/validate.js';

const router = express.Router();

router.get('/members', requireAuth, authorize(PERMISSIONS.MEMBERS_READ), getMembers);
router.post('/members', requireAuth, authorize(PERMISSIONS.MEMBERS_CREATE), validate(createMemberSchema, 'body'), createMember);
router.delete('/members/:id', requireAuth, authorize(PERMISSIONS.MEMBERS_DELETE), validate(memberIdParamSchema, 'params'), deleteMember);

export default router;

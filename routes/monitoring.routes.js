import express from 'express';
import { getHealth, getReady, getMetrics } from '../controllers/monitoring.controller.js';

const router = express.Router();

router.get('/health', getHealth);
router.get('/ready', getReady);
router.get('/api/metrics', getMetrics);

export default router;

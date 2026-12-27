import { appConfig } from '../config/app.config.js';
import { testDbConnection } from '../config/db.config.js';
import { getMetricsSnapshot } from '../services/metrics.service.js';
import { formatUptime } from '../utils/helpers.util.js';

/**
 * Handler endpoint GET /health untuk memeriksa apakah proses server aktif dan dapat merespons request.
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @returns {void}
 */
export const getHealth = (req, res) => {
  const uptimeSeconds = process.uptime();

  res.status(200).json({
    status: 'ok',
    service: appConfig.appName,
    version: appConfig.version,
    environment: appConfig.env,
    uptime: formatUptime(uptimeSeconds),
    uptimeSeconds: Math.floor(uptimeSeconds),
    requestId: req.requestId || null,
    timestamp: new Date().toISOString()
  });
};

/**
 * Handler endpoint GET /ready untuk memeriksa kesiapan aplikasi beserta dependensi database PostgreSQL.
 * Mengembalikan HTTP 200 apabila database terhubung atau HTTP 503 apabila database tidak tersedia.
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @returns {Promise<void>}
 */
export const getReady = async (req, res) => {
  const dbStatus = await testDbConnection();
  const isReady = Boolean(dbStatus?.connected);

  res.status(isReady ? 200 : 503).json({
    status: isReady ? 'ready' : 'not_ready',
    service: appConfig.appName,
    requestId: req.requestId || null,
    timestamp: new Date().toISOString(),
    dependencies: {
      database: {
        status: isReady ? 'connected' : 'disconnected',
        dialect: appConfig.db.dialect,
        name: appConfig.db.name,
        message: dbStatus?.message || (isReady ? 'Database siap' : 'Database tidak terhubung')
      }
    }
  });
};

/**
 * Handler endpoint GET /api/metrics untuk menampilkan ringkasan metrik performa aplikasi
 * (p50, p95, p99, total request, status HTTP, error 5xx, dan penggunaan memori).
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @returns {void}
 */
export const getMetrics = (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: appConfig.appName,
    requestId: req.requestId || null,
    data: getMetricsSnapshot()
  });
};

export default {
  getHealth,
  getReady,
  getMetrics
};

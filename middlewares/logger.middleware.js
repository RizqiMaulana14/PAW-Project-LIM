import crypto from 'crypto';
import { recordRequestMetric } from '../services/metrics.service.js';

/**
 * Membuat atau memvalidasi identitas unik request (X-Request-Id).
 * @param {string|undefined} incomingId - Nilai header X-Request-Id dari client apabila tersedia.
 * @returns {string} ID request yang aman untuk pelacakan log.
 */
function resolveRequestId(incomingId) {
  if (typeof incomingId === 'string') {
    const cleaned = incomingId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (cleaned.length >= 4 && cleaned.length <= 64) {
      return cleaned;
    }
  }
  return `req-${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * Middleware HTTP request logging dan pelacakan performa.
 * Menyematkan header `X-Request-Id`, mengukur durasi request, memperbarui metrik
 * performa in-memory, serta mencetak log JSON terstruktur tanpa data sensitif.
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @param {import('express').NextFunction} next - Fungsi untuk melanjutkan ke middleware berikutnya.
 * @returns {void}
 */
const logger = (req, res, next) => {
  const method = req.method;
  const rawUrl = req.originalUrl || req.url || '/';
  const safePath = String(rawUrl).split('?')[0];
  const requestId = resolveRequestId(req.headers?.['x-request-id']);
  const startTimeNs = process.hrtime.bigint();

  req.requestId = requestId;
  if (typeof res.setHeader === 'function') {
    res.setHeader('X-Request-Id', requestId);
  }

  res.on('finish', () => {
    const statusCode = res.statusCode;
    const durationMs = Number((Number(process.hrtime.bigint() - startTimeNs) / 1e6).toFixed(2));

    recordRequestMetric({ statusCode, durationMs });

    const logEntry = {
      timestamp: new Date().toISOString(),
      request_id: requestId,
      method,
      path: safePath,
      status: statusCode,
      response_time_ms: durationMs
    };

    console.log(JSON.stringify(logEntry));
  });

  next();
};

export default logger;

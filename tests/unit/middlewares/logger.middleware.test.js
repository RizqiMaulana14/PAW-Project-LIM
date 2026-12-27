import { EventEmitter } from 'events';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import logger from '../../../middlewares/logger.middleware.js';
import { getMetricsSnapshot, resetMetrics } from '../../../services/metrics.service.js';

describe('Middleware logger HTTP', () => {
  beforeEach(() => {
    resetMetrics();
  });

  it('memanggil next(), menyematkan X-Request-Id, dan mencatat log JSON terstruktur saat response selesai', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = { method: 'GET', originalUrl: '/api/produk?token=secret123', headers: {} };
    const res = new EventEmitter();
    res.statusCode = 200;
    res.setHeader = vi.fn();
    const next = vi.fn();

    logger(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.requestId).toMatch(/^req-/);
    expect(res.setHeader).toHaveBeenCalledWith('X-Request-Id', req.requestId);

    res.emit('finish');
    expect(consoleSpy).toHaveBeenCalledOnce();
    const parsedLog = JSON.parse(consoleSpy.mock.calls[0][0]);
    expect(parsedLog).toMatchObject({
      request_id: req.requestId,
      method: 'GET',
      path: '/api/produk',
      status: 200
    });
    expect(parsedLog.path).not.toContain('secret123');
    expect(typeof parsedLog.response_time_ms).toBe('number');

    const snapshot = getMetricsSnapshot();
    expect(snapshot.totalRequests).toBe(1);
    expect(snapshot.httpStatus['200']).toBe(1);
  });

  it('tetap memakai req.url dan mempertahankan X-Request-Id valid dari client', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = {
      method: 'POST',
      url: '/api/chat',
      headers: { 'x-request-id': 'client-trace-001' }
    };
    const res = new EventEmitter();
    res.statusCode = 400;
    res.setHeader = vi.fn();
    const next = vi.fn();

    logger(req, res, next);
    res.emit('finish');

    const parsedLog = JSON.parse(consoleSpy.mock.calls[0][0]);
    expect(parsedLog).toMatchObject({
      request_id: 'client-trace-001',
      method: 'POST',
      path: '/api/chat',
      status: 400
    });
    expect(res.setHeader).toHaveBeenCalledWith('X-Request-Id', 'client-trace-001');
  });
});

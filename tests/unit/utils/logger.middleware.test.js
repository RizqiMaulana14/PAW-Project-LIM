import { EventEmitter } from 'events';
import { describe, expect, it, vi } from 'vitest';
import logger from '../../../middlewares/logger.middleware.js';

describe('Middleware logger HTTP', () => {
  it('memanggil next() dan mencatat method, path, serta status saat response selesai', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = { method: 'GET', originalUrl: '/api/produk' };
    const res = new EventEmitter();
    res.statusCode = 200;
    const next = vi.fn();

    logger(req, res, next);
    expect(next).toHaveBeenCalledOnce();

    res.emit('finish');
    expect(consoleSpy).toHaveBeenCalledOnce();
    const logOutput = consoleSpy.mock.calls[0][0];
    expect(logOutput).toContain('GET');
    expect(logOutput).toContain('/api/produk');
    expect(logOutput).toContain('200');
  });

  it('tetap memakai req.url jika originalUrl tidak tersedia', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = { method: 'POST', url: '/api/chat' };
    const res = new EventEmitter();
    res.statusCode = 400;
    const next = vi.fn();

    logger(req, res, next);
    res.emit('finish');

    expect(consoleSpy.mock.calls[0][0]).toContain('POST');
    expect(consoleSpy.mock.calls[0][0]).toContain('/api/chat');
    expect(consoleSpy.mock.calls[0][0]).toContain('400');
  });
});

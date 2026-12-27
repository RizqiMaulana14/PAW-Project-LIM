import { beforeEach, describe, expect, it } from 'vitest';
import {
  calculatePercentile,
  getMetricsSnapshot,
  recordRequestMetric,
  resetMetrics
} from '../../../services/metrics.service.js';

describe('Service Metrik Performa (metrics.service.js)', () => {
  beforeEach(() => {
    resetMetrics();
  });

  it('menghitung persentil p50, p95, dan p99 secara akurat', () => {
    const samples = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(calculatePercentile(samples, 50)).toBe(50);
    expect(calculatePercentile(samples, 95)).toBe(95);
    expect(calculatePercentile(samples, 99)).toBe(99);
    expect(calculatePercentile([], 95)).toBe(0);
  });

  it('mencatat total request, distribusi status HTTP, error 5xx, dan memory usage', () => {
    recordRequestMetric({ statusCode: 200, durationMs: 10 });
    recordRequestMetric({ statusCode: 200, durationMs: 20 });
    recordRequestMetric({ statusCode: 302, durationMs: 15 });
    recordRequestMetric({ statusCode: 404, durationMs: 30 });
    recordRequestMetric({ statusCode: 500, durationMs: 80 });

    const snapshot = getMetricsSnapshot();

    expect(snapshot.totalRequests).toBe(5);
    expect(snapshot.httpStatus).toEqual({
      '200': 2,
      '302': 1,
      '404': 1,
      '500': 1
    });
    expect(snapshot.statusGroups).toEqual({
      '2xx': 2,
      '3xx': 1,
      '4xx': 1,
      '5xx': 1
    });
    expect(snapshot.error5xx).toBe(1);
    expect(snapshot.responseTimeMs.p50).toBe(20);
    expect(snapshot.responseTimeMs.p95).toBe(80);
    expect(snapshot.responseTimeMs.p99).toBe(80);
    expect(snapshot.memoryUsage.rssMb).toBeGreaterThan(0);
    expect(snapshot.memoryUsage.heapUsedMb).toBeGreaterThan(0);
  });
});

const MAX_DURATION_SAMPLES = 5000;

const metricsState = {
  startedAt: new Date().toISOString(),
  totalRequests: 0,
  error5xxCount: 0,
  statusCounts: {},
  statusGroups: {
    '2xx': 0,
    '3xx': 0,
    '4xx': 0,
    '5xx': 0
  },
  durationsMs: []
};

/**
 * Menghitung nilai persentil (misalnya p50, p95, p99) dari array angka yang sudah terurut menaik.
 * @param {number[]} sortedValues - Array durasi dalam milidetik yang sudah diurutkan secara menaik.
 * @param {number} percentile - Nilai persentil antara 0 hingga 100.
 * @returns {number} Nilai persentil yang dibulatkan hingga 2 angka desimal.
 */
export function calculatePercentile(sortedValues, percentile) {
  if (!Array.isArray(sortedValues) || sortedValues.length === 0) return 0;
  const clamped = Math.min(Math.max(percentile, 0), 100);
  const index = Math.ceil((clamped / 100) * sortedValues.length) - 1;
  const safeIndex = Math.max(0, Math.min(index, sortedValues.length - 1));
  return Number(sortedValues[safeIndex].toFixed(2));
}

/**
 * Mencatat metrik satu siklus HTTP request ke penyimpanan metrik in-memory.
 * @param {Object} entry - Data metrik request yang selesai diproses.
 * @param {number} entry.statusCode - Kode status HTTP respons.
 * @param {number} entry.durationMs - Durasi pemrosesan request dalam milidetik.
 * @returns {void}
 */
export function recordRequestMetric({ statusCode, durationMs }) {
  const code = Number(statusCode) || 0;
  const duration = Number.isFinite(durationMs) && durationMs >= 0 ? Number(durationMs.toFixed(2)) : 0;

  metricsState.totalRequests += 1;

  const codeKey = String(code);
  metricsState.statusCounts[codeKey] = (metricsState.statusCounts[codeKey] || 0) + 1;

  if (code >= 200 && code < 300) metricsState.statusGroups['2xx'] += 1;
  else if (code >= 300 && code < 400) metricsState.statusGroups['3xx'] += 1;
  else if (code >= 400 && code < 500) metricsState.statusGroups['4xx'] += 1;
  else if (code >= 500) {
    metricsState.statusGroups['5xx'] += 1;
    metricsState.error5xxCount += 1;
  }

  metricsState.durationsMs.push(duration);
  if (metricsState.durationsMs.length > MAX_DURATION_SAMPLES) {
    metricsState.durationsMs.shift();
  }
}

/**
 * Mengambil ringkasan metrik performa aplikasi terkini meliputi persentil latensi,
 * distribusi status HTTP, jumlah error 5xx, dan penggunaan memori proses Node.js.
 * @returns {Object} Snapshot metrik performa aplikasi.
 */
export function getMetricsSnapshot() {
  const sorted = [...metricsState.durationsMs].sort((a, b) => a - b);
  const sampleSize = sorted.length;
  const sum = sorted.reduce((acc, value) => acc + value, 0);
  const avg = sampleSize > 0 ? Number((sum / sampleSize).toFixed(2)) : 0;

  const mem = process.memoryUsage();
  const toMb = (bytes) => Number((bytes / (1024 * 1024)).toFixed(2));

  return {
    startedAt: metricsState.startedAt,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    totalRequests: metricsState.totalRequests,
    responseTimeMs: {
      p50: calculatePercentile(sorted, 50),
      p95: calculatePercentile(sorted, 95),
      p99: calculatePercentile(sorted, 99),
      avg,
      min: sampleSize > 0 ? sorted[0] : 0,
      max: sampleSize > 0 ? sorted[sampleSize - 1] : 0,
      sampleSize
    },
    httpStatus: { ...metricsState.statusCounts },
    statusGroups: { ...metricsState.statusGroups },
    error5xx: metricsState.error5xxCount,
    memoryUsage: {
      rssMb: toMb(mem.rss),
      heapTotalMb: toMb(mem.heapTotal),
      heapUsedMb: toMb(mem.heapUsed),
      externalMb: toMb(mem.external)
    }
  };
}

/**
 * Mengatur ulang seluruh data metrik performa di memori (digunakan untuk pengujian).
 * @returns {void}
 */
export function resetMetrics() {
  metricsState.startedAt = new Date().toISOString();
  metricsState.totalRequests = 0;
  metricsState.error5xxCount = 0;
  metricsState.statusCounts = {};
  metricsState.statusGroups = {
    '2xx': 0,
    '3xx': 0,
    '4xx': 0,
    '5xx': 0
  };
  metricsState.durationsMs = [];
}

export default {
  calculatePercentile,
  recordRequestMetric,
  getMetricsSnapshot,
  resetMetrics
};

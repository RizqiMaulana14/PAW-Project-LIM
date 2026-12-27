import http from 'http';
import https from 'https';
import { performance } from 'perf_hooks';

/**
 * Mem-parsing argumen CLI berbentuk `--key=value` untuk konfigurasi load testing.
 * @param {string[]} argv - Daftar argumen command line (`process.argv.slice(2)`).
 * @returns {Object} Konfigurasi pengujian beban yang telah dinormalisasi.
 */
function parseConfig(argv) {
  const args = {};
  for (const raw of argv) {
    if (!raw.startsWith('--')) continue;
    const eqIndex = raw.indexOf('=');
    if (eqIndex === -1) {
      args[raw.slice(2)] = 'true';
    } else {
      args[raw.slice(2, eqIndex)] = raw.slice(eqIndex + 1);
    }
  }

  const baseUrl = (args.url || process.env.LOAD_TEST_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const totalRequests = Math.max(1, Number(args.requests || process.env.LOAD_TEST_REQUESTS || 200));
  const concurrency = Math.max(1, Number(args.concurrency || process.env.LOAD_TEST_CONCURRENCY || 20));
  const timeoutMs = Math.max(500, Number(args.timeout || process.env.LOAD_TEST_TIMEOUT_MS || 5000));
  const endpointsRaw = args.endpoints || process.env.LOAD_TEST_ENDPOINTS || '/health,/,/login,/ready,/api/metrics';
  const endpoints = endpointsRaw
    .split(',')
    .map((ep) => ep.trim())
    .filter(Boolean)
    .map((ep) => (ep.startsWith('/') ? ep : `/${ep}`));

  return { baseUrl, totalRequests, concurrency, timeoutMs, endpoints };
}

/**
 * Menghitung persentil dari daftar angka terurut secara menaik.
 * @param {number[]} sortedValues - Array durasi dalam milidetik yang telah diurutkan.
 * @param {number} percentile - Nilai persentil (misal 50, 95, 99).
 * @returns {number} Nilai persentil dibulatkan 2 angka desimal.
 */
function percentile(sortedValues, percentile) {
  if (sortedValues.length === 0) return 0;
  const idx = Math.ceil((percentile / 100) * sortedValues.length) - 1;
  const safeIdx = Math.max(0, Math.min(idx, sortedValues.length - 1));
  return Number(sortedValues[safeIdx].toFixed(2));
}

/**
 * Mengirim satu HTTP GET request ke URL target dan mengukur durasi responsnya.
 * @param {string} targetUrl - URL lengkap yang akan diakses.
 * @param {number} timeoutMs - Batas waktu request dalam milidetik.
 * @returns {Promise<{statusCode: number|null, durationMs: number, errorType: string|null, errorMessage: string|null}>}
 */
function sendSingleRequest(targetUrl, timeoutMs) {
  return new Promise((resolve) => {
    const parsed = new URL(targetUrl);
    const client = parsed.protocol === 'https:' ? https : http;
    const start = performance.now();
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const req = client.request(
      {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: `${parsed.pathname}${parsed.search}`,
        method: 'GET',
        timeout: timeoutMs,
        headers: {
          'User-Agent': 'Pustaka-LIM-LoadTester/1.0'
        }
      },
      (res) => {
        res.resume();
        res.on('end', () => {
          const durationMs = performance.now() - start;
          finish({
            statusCode: res.statusCode || 0,
            durationMs,
            errorType: null,
            errorMessage: null
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      finish({
        statusCode: null,
        durationMs: performance.now() - start,
        errorType: 'timeout',
        errorMessage: `Request timeout setelah ${timeoutMs}ms`
      });
    });

    req.on('error', (err) => {
      finish({
        statusCode: null,
        durationMs: performance.now() - start,
        errorType: 'network_error',
        errorMessage: err.code || err.message
      });
    });

    req.end();
  });
}

/**
 * Menjalankan uji beban terhadap satu endpoint dengan pool worker sesuai tingkat concurrency.
 * @param {Object} params - Parameter uji beban endpoint.
 * @param {string} params.baseUrl - URL dasar server target.
 * @param {string} params.endpoint - Path endpoint yang diuji.
 * @param {number} params.totalRequests - Jumlah total request yang dikirim.
 * @param {number} params.concurrency - Jumlah worker paralel.
 * @param {number} params.timeoutMs - Batas waktu per request (ms).
 * @returns {Promise<Object>} Ringkasan hasil uji beban endpoint.
 */
async function runEndpointBenchmark({ baseUrl, endpoint, totalRequests, concurrency, timeoutMs }) {
  const targetUrl = `${baseUrl}${endpoint}`;
  const durations = [];
  const statusCounts = {};
  let timeouts = 0;
  let networkErrors = 0;
  let dispatched = 0;

  const suiteStart = performance.now();

  const worker = async () => {
    while (true) {
      const current = dispatched;
      dispatched += 1;
      if (current >= totalRequests) break;

      const result = await sendSingleRequest(targetUrl, timeoutMs);
      durations.push(result.durationMs);

      if (result.errorType === 'timeout') {
        timeouts += 1;
      } else if (result.errorType === 'network_error') {
        networkErrors += 1;
      } else {
        const key = String(result.statusCode);
        statusCounts[key] = (statusCounts[key] || 0) + 1;
      }
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, totalRequests) }, () => worker());
  await Promise.all(workers);

  const totalElapsedMs = Math.max(performance.now() - suiteStart, 0.01);
  const sorted = [...durations].sort((a, b) => a - b);
  const rps = Number((totalRequests / (totalElapsedMs / 1000)).toFixed(2));

  const statusParts = Object.entries(statusCounts)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([code, count]) => `${code}: ${count}`);
  if (timeouts > 0) statusParts.push(`timeout: ${timeouts}`);
  if (networkErrors > 0) statusParts.push(`error: ${networkErrors}`);

  return {
    endpoint,
    totalRequests,
    totalElapsedMs: Number(totalElapsedMs.toFixed(2)),
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    rps,
    statusCounts,
    timeouts,
    networkErrors,
    httpStatusSummary: statusParts.join(', ') || '-'
  };
}

/**
 * Mengambil snapshot metrik dari GET /api/metrics apabila endpoint tersedia pada server target.
 * @param {string} baseUrl - URL dasar server target.
 * @returns {Promise<Object|null>} Data metrik dari server atau null jika gagal diakses.
 */
async function fetchServerMetrics(baseUrl) {
  return new Promise((resolve) => {
    const parsed = new URL(`${baseUrl}/api/metrics`);
    const client = parsed.protocol === 'https:' ? https : http;
    const req = client.get(parsed, { timeout: 3000 }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          resolve(null);
        }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
  });
}

async function main() {
  const config = parseConfig(process.argv.slice(2));

  console.log('==================================================================');
  console.log('  Pustaka LIM — HTTP Load Testing (Week 15)');
  console.log('==================================================================');
  console.log(`Target URL     : ${config.baseUrl}`);
  console.log(`Jumlah Request : ${config.totalRequests} per endpoint`);
  console.log(`Concurrency    : ${config.concurrency}`);
  console.log(`Timeout        : ${config.timeoutMs} ms`);
  console.log(`Endpoints      : ${config.endpoints.join(', ')}`);
  console.log('------------------------------------------------------------------\n');

  const results = [];
  for (const endpoint of config.endpoints) {
    const summary = await runEndpointBenchmark({
      baseUrl: config.baseUrl,
      endpoint,
      totalRequests: config.totalRequests,
      concurrency: config.concurrency,
      timeoutMs: config.timeoutMs
    });
    results.push(summary);
  }

  console.log('Hasil Load Testing:');
  console.table(
    results.map((r) => ({
      Endpoint: r.endpoint,
      p50: `${r.p50} ms`,
      p95: `${r.p95} ms`,
      p99: `${r.p99} ms`,
      RPS: r.rps,
      'HTTP Status': r.httpStatusSummary
    }))
  );

  let ok2xx = 0;
  let redirect3xx = 0;
  let client4xx = 0;
  let server5xx = 0;
  let totalTimeouts = 0;
  let totalNetworkErrors = 0;

  for (const r of results) {
    for (const [codeStr, count] of Object.entries(r.statusCounts)) {
      const code = Number(codeStr);
      if (code >= 200 && code < 300) ok2xx += count;
      else if (code >= 300 && code < 400) redirect3xx += count;
      else if (code >= 400 && code < 500) client4xx += count;
      else if (code >= 500) server5xx += count;
    }
    totalTimeouts += r.timeouts;
    totalNetworkErrors += r.networkErrors;
  }

  console.log('\nRekapitulasi Status & Error:');
  console.table([
    { Status: '2xx (OK)', Jumlah: ok2xx, Keterangan: 'Request berhasil diproses.' },
    { Status: '3xx (Redirect)', Jumlah: redirect3xx, Keterangan: 'Redirect normal (mis. GET / -> /login saat belum autentikasi).' },
    { Status: '4xx (Client Error)', Jumlah: client4xx, Keterangan: 'Client error.' },
    { Status: '5xx (Server Error)', Jumlah: server5xx, Keterangan: 'Server error.' },
    { Status: 'Timeout', Jumlah: totalTimeouts, Keterangan: 'Request melewati batas waktu.' },
    { Status: 'Network Error', Jumlah: totalNetworkErrors, Keterangan: 'Gagal terhubung ke server.' }
  ]);

  const metricsResponse = await fetchServerMetrics(config.baseUrl);
  if (metricsResponse?.data) {
    const m = metricsResponse.data;
    console.log('\nRingkasan Server Metrics (GET /api/metrics):');
    console.log(JSON.stringify({
      totalRequests: m.totalRequests,
      responseTimeMs: m.responseTimeMs,
      httpStatus: m.httpStatus,
      error5xx: m.error5xx,
      memoryUsage: m.memoryUsage,
      uptimeSeconds: m.uptimeSeconds
    }, null, 2));
  }
}

main().catch((err) => {
  console.error('Gagal menjalankan load test:', err);
  process.exit(1);
});

import http from 'node:http';
import https from 'node:https';
import { computePercentiles, buildHistogram } from './stats.js';

function sendOnce(parsedUrl, { method, headers, body, agent, timeoutMs }) {
  const client = parsedUrl.protocol === 'https:' ? https : http;
  return new Promise((resolve) => {
    const start = performance.now();
    let bytes = 0;

    const req = client.request(
      {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
        path: `${parsedUrl.pathname}${parsedUrl.search}`,
        method,
        headers,
        agent,
        timeout: timeoutMs
      },
      (res) => {
        res.on('data', (chunk) => {
          bytes += chunk.length;
        });
        res.on('end', () => {
          resolve({
            ok: true,
            status: res.statusCode || 0,
            bytes,
            latencyMs: performance.now() - start
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('TIMEOUT'));
    });

    req.on('error', (err) => {
      resolve({
        ok: false,
        status: 0,
        bytes: 0,
        error: err.message,
        latencyMs: performance.now() - start
      });
    });

    if (body) req.write(body);
    req.end();
  });
}

/**
 * Runs a concurrent HTTP load benchmark against targetUrl.
 */
export async function runBenchmark(
  targetUrl,
  {
    requests = 200,
    concurrency = 10,
    method = 'GET',
    headers = {},
    body = null,
    timeoutMs = 5000,
    keepAlive = true
  } = {}
) {
  const parsedUrl = new URL(targetUrl);
  const AgentClass = parsedUrl.protocol === 'https:' ? https.Agent : http.Agent;
  const agent = new AgentClass({ keepAlive, maxSockets: concurrency });

  const reqHeaders = { ...headers };
  if (body && !reqHeaders['Content-Length'] && !reqHeaders['content-length']) {
    reqHeaders['Content-Length'] = Buffer.byteLength(body);
  }

  let dispatched = 0;
  const latencies = [];
  const statusCounts = {};
  let totalBytes = 0;
  let errors = 0;

  const benchStart = performance.now();

  async function worker() {
    while (true) {
      const idx = dispatched++;
      if (idx >= requests) break;

      const res = await sendOnce(parsedUrl, {
        method,
        headers: reqHeaders,
        body,
        agent,
        timeoutMs
      });

      latencies.push(res.latencyMs);
      totalBytes += res.bytes;

      if (!res.ok) {
        errors += 1;
        statusCounts.ERR = (statusCounts.ERR || 0) + 1;
      } else {
        const code = String(res.status);
        statusCounts[code] = (statusCounts[code] || 0) + 1;
      }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, requests) }, () => worker());
  await Promise.all(workers);
  agent.destroy();

  const durationSec = Math.max((performance.now() - benchStart) / 1000, 0.0001);
  const percentiles = computePercentiles(latencies);
  const histogram = buildHistogram(latencies);

  return {
    url: targetUrl,
    method,
    concurrency: Math.min(concurrency, requests),
    totalRequests: requests,
    durationSec: Number(durationSec.toFixed(3)),
    reqPerSec: Number((requests / durationSec).toFixed(1)),
    bytesPerSec: Math.round(totalBytes / durationSec),
    totalBytes,
    errors,
    statusCounts,
    latencyMs: percentiles,
    histogram
  };
}

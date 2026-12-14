import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { computePercentiles, buildHistogram, runBenchmark } from '../src/index.js';

describe('nano-bench statistics and HTTP load runner', () => {
  test('computePercentiles calculates min, mean, p50, p95, p99, and max', () => {
    const stats = computePercentiles([10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
    assert.equal(stats.count, 10);
    assert.equal(stats.min, 10);
    assert.equal(stats.mean, 55);
    assert.equal(stats.p50, 60);
    assert.equal(stats.p95, 100);
    assert.equal(stats.max, 100);
  });

  test('buildHistogram distributes samples across latency buckets', () => {
    const hist = buildHistogram([1, 2, 3, 10, 20], 4, 10);
    assert.equal(hist.length, 4);
    const total = hist.reduce((sum, b) => sum + b.count, 0);
    assert.equal(total, 5);
  });

  test('runBenchmark executes concurrent requests and tracks status codes', async () => {
    let seen = 0;
    const server = http.createServer((req, res) => {
      seen += 1;
      const status = seen <= 15 ? 200 : 429;
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: status === 200 }));
    });

    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const { port } = server.address();

    try {
      const report = await runBenchmark(`http://127.0.0.1:${port}/health`, {
        requests: 25,
        concurrency: 5
      });

      assert.equal(report.totalRequests, 25);
      assert.equal(report.errors, 0);
      assert.equal(report.statusCounts['200'], 15);
      assert.equal(report.statusCounts['429'], 10);
      assert.ok(report.reqPerSec > 0);
      assert.ok(report.latencyMs.p99 >= report.latencyMs.p50);
    } finally {
      server.close();
    }
  });
});

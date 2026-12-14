#!/usr/bin/env node
import { runBenchmark } from '../src/runner.js';

const args = process.argv.slice(2);
const getFlag = (names, fallback) => {
  for (const name of names) {
    const idx = args.indexOf(name);
    if (idx !== -1 && args[idx + 1] !== undefined) return args[idx + 1];
  }
  return fallback;
};

const url = args.find((a) => a.startsWith('http://') || a.startsWith('https://')) || 'http://127.0.0';
const requests = Number(getFlag(['-n', '--requests'], 200));
const concurrency = Number(getFlag(['-c', '--concurrency'], 10));
const method = String(getFlag(['-m', '--method'], 'GET')).toUpperCase();
const jsonOutput = args.includes('--json');

try {
  const report = await runBenchmark(url, { requests, concurrency, method });

  if (jsonOutput) {
    console.log(JSON.stringify(report, null, 2));
    process.exit(0);
  }

  const { latencyMs: l } = report;
  console.log(`\n⚡ nano-bench load report: ${report.method} ${report.url}`);
  console.log(`   Requests    : ${report.totalRequests} total (${report.concurrency} concurrent) in ${report.durationSec}s`);
  console.log(`   Throughput  : ${report.reqPerSec} req/sec · ${(report.bytesPerSec / 1024).toFixed(1)} KB/sec`);
  console.log(`   Status Codes: ${Object.entries(report.statusCounts).map(([k, v]) => `${k}=${v}`).join(' · ')}`);
  console.log(`\n⏱️  Latency Percentiles (ms):`);
  console.log(`   min=${l.min}  mean=${l.mean}  p50=${l.p50}  p90=${l.p90}  p95=${l.p95}  p99=${l.p99}  max=${l.max}`);
  console.log(`\n📊 Latency Histogram:`);
  for (const b of report.histogram) {
    const range = `${b.fromMs.toFixed(2)}-${b.toMs.toFixed(2)}ms`.padEnd(18);
    console.log(`   ${range} | ${b.bar.padEnd(24)} (${b.count})`);
  }
  console.log('');
} catch (err) {
  console.error(`Benchmark failed: ${err.message}`);
  process.exit(1);
}

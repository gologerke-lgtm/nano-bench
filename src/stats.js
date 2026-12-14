/**
 * Computes sorted latency percentiles from an array of millisecond durations.
 */
export function computePercentiles(latenciesMs) {
  if (!latenciesMs || latenciesMs.length === 0) {
    return { count: 0, min: 0, mean: 0, p50: 0, p90: 0, p95: 0, p99: 0, max: 0 };
  }

  const sorted = [...latenciesMs].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const pick = (q) => sorted[Math.min(n - 1, Math.floor(q * n))];
  const round = (v) => Number(v.toFixed(2));

  return {
    count: n,
    min: round(sorted[0]),
    mean: round(sum / n),
    p50: round(pick(0.5)),
    p90: round(pick(0.9)),
    p95: round(pick(0.95)),
    p99: round(pick(0.99)),
    max: round(sorted[n - 1])
  };
}

/**
 * Builds bucketed latency histogram rows with ASCII bars for CLI display.
 */
export function buildHistogram(latenciesMs, buckets = 6, barWidth = 24) {
  if (!latenciesMs || latenciesMs.length === 0) return [];

  const min = Math.min(...latenciesMs);
  const max = Math.max(...latenciesMs);
  const span = Math.max(max - min, 0.01);
  const step = span / buckets;

  const counts = Array.from({ length: buckets }, (_, i) => ({
    fromMs: Number((min + i * step).toFixed(2)),
    toMs: Number((min + (i + 1) * step).toFixed(2)),
    count: 0
  }));

  for (const val of latenciesMs) {
    const idx = Math.min(buckets - 1, Math.floor((val - min) / step));
    counts[idx].count += 1;
  }

  const peak = Math.max(...counts.map((b) => b.count), 1);

  return counts.map((b) => ({
    ...b,
    bar: '█'.repeat(Math.round((b.count / peak) * barWidth))
  }));
}

# nano-bench

Zero-dependency Node.js concurrent HTTP load generator and `p50`/`p95`/`p99` latency histogram CLI built on native `node:http`, `node:https`, and `performance.now()`.

## Features

- **Concurrent Keep-Alive Load Runner (`runBenchmark`)**: Drives configurable concurrent workers (`-c`) across a fixed request budget (`-n`) with HTTP keep-alive pooling.
- **Sorted Latency Percentiles (`computePercentiles`)**: Calculates `min`, `mean`, `p50`, `p90`, `p95`, `p99`, and `max` response times in milliseconds.
- **Terminal ASCII Latency Histogram (`buildHistogram`)**: Renders bucketed latency distributions alongside throughput (`req/sec`, `KB/sec`) and HTTP status code breakdowns (`200`, `429`, `5xx`).

## Quick Start

~~~bash
node ./bin/cli.js http://localhost:4100/health -n 200 -c 15
node ./bin/cli.js http://localhost:4100/health -n 100 -c 10 --json
~~~

## Test

~~~bash
npm test
~~~
